import { NextRequest, NextResponse } from "next/server";
import { kv } from "@vercel/kv";
import { timingSafeEqual } from "node:crypto";

// Force Node.js runtime — needs `node:crypto` and `@vercel/kv` (reads process.env at access time).
export const runtime = "nodejs";
// Never cache — this is an admin read endpoint.
export const dynamic = "force-dynamic";

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;
const DEFAULT_SINCE = "30d";

function kvConfigured() {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

function constantTimeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length) {
    // Still run a constant-time compare against a same-length dummy so timing
    // doesn't leak length info on the hot path.
    const dummy = Buffer.alloc(ab.length);
    timingSafeEqual(ab, dummy);
    return false;
  }
  return timingSafeEqual(ab, bb);
}

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

function parseSinceMs(since: string, nowMs: number): number | "all" | null {
  if (since === "all") return "all";
  const match = /^(\d+)d$/.exec(since);
  if (!match) return null;
  const days = Number(match[1]);
  if (!Number.isFinite(days) || days < 0 || days > 3650) return null;
  return nowMs - days * 24 * 60 * 60 * 1000;
}

export async function GET(req: NextRequest) {
  // 1. Auth: require Authorization: Bearer <token>
  const expected = process.env.SUBMISSIONS_ADMIN_TOKEN;
  const authHeader = req.headers.get("authorization") ?? "";
  const prefix = "Bearer ";
  if (!expected || !authHeader.startsWith(prefix)) {
    return unauthorized();
  }
  const provided = authHeader.slice(prefix.length).trim();
  if (!provided || !constantTimeEqual(provided, expected)) {
    return unauthorized();
  }

  // 2. Validate query params
  const sp = req.nextUrl.searchParams;
  const type = sp.get("type");
  if (type !== "solution" && type !== "showcase") {
    return NextResponse.json(
      { error: "Missing or invalid `type` (expected `solution` or `showcase`)" },
      { status: 400 },
    );
  }

  const sinceParam = sp.get("since") ?? DEFAULT_SINCE;
  const nowMs = Date.now();
  const sinceMs = parseSinceMs(sinceParam, nowMs);
  if (sinceMs === null) {
    return NextResponse.json(
      { error: "Invalid `since` (expected `all` or `Nd`, e.g. `7d`, `30d`)" },
      { status: 400 },
    );
  }

  const limitRaw = sp.get("limit");
  let limit = DEFAULT_LIMIT;
  if (limitRaw !== null) {
    const parsed = Number(limitRaw);
    if (!Number.isFinite(parsed) || parsed < 1) {
      return NextResponse.json({ error: "Invalid `limit`" }, { status: 400 });
    }
    limit = Math.min(Math.floor(parsed), MAX_LIMIT);
  }

  // 3. KV configured?
  if (!kvConfigured()) {
    return NextResponse.json({ error: "KV not configured" }, { status: 503 });
  }

  // 4. Read from KV.
  const indexKey = `submissions:${type}:index`;

  // Pull newest-first by score (Unix ms). For `all` we go +inf..-inf.
  // upstash @vercel/kv replaces ZREVRANGEBYSCORE with `zrange(byScore, rev)`,
  // where min/max are swapped to indicate descending order.
  const minScore: number | "-inf" = sinceMs === "all" ? "-inf" : sinceMs;
  const memberKeys = (await kv.zrange<string[]>(indexKey, "+inf", minScore, {
    byScore: true,
    rev: true,
    offset: 0,
    count: limit,
  })) as string[];

  if (!memberKeys || memberKeys.length === 0) {
    return NextResponse.json({ count: 0, submissions: [] });
  }

  // Batch-fetch the payloads. mget preserves order; null indicates the entry
  // expired (TTL elapsed) but the index member wasn't pruned yet — drop those
  // and lazily zrem them so the index doesn't grow unbounded.
  const payloads = (await kv.mget<(Record<string, unknown> | null)[]>(...memberKeys)) ?? [];

  const submissions: Record<string, unknown>[] = [];
  const stale: string[] = [];
  for (let i = 0; i < memberKeys.length; i++) {
    const p = payloads[i];
    if (p) {
      submissions.push(p);
    } else {
      stale.push(memberKeys[i]);
    }
  }

  if (stale.length > 0) {
    // Best-effort lazy prune; don't block the response on it.
    kv.zrem(indexKey, ...stale).catch((err) => {
      console.warn("submissions: failed to prune stale index members", err);
    });
  }

  return NextResponse.json({ count: submissions.length, submissions });
}

const MAX_DELETE_BATCH = 100;

export async function DELETE(req: NextRequest) {
  // 1. Auth: same Bearer-token pattern as GET.
  const expected = process.env.SUBMISSIONS_ADMIN_TOKEN;
  const authHeader = req.headers.get("authorization") ?? "";
  const prefix = "Bearer ";
  if (!expected || !authHeader.startsWith(prefix)) {
    return unauthorized();
  }
  const provided = authHeader.slice(prefix.length).trim();
  if (!provided || !constantTimeEqual(provided, expected)) {
    return unauthorized();
  }

  // 2. Parse + validate body.
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "submissionIds must be a non-empty array" },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "submissionIds must be a non-empty array" },
      { status: 400 },
    );
  }

  const { type, submissionIds } = body as {
    type?: unknown;
    submissionIds?: unknown;
  };

  if (type !== "solution" && type !== "showcase") {
    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  }

  if (!Array.isArray(submissionIds) || submissionIds.length === 0) {
    return NextResponse.json(
      { error: "submissionIds must be a non-empty array" },
      { status: 400 },
    );
  }

  if (submissionIds.length > MAX_DELETE_BATCH) {
    return NextResponse.json(
      { error: `submissionIds exceeds max batch size of ${MAX_DELETE_BATCH}` },
      { status: 400 },
    );
  }

  // Every entry must be a non-empty string.
  const ids: string[] = [];
  for (const id of submissionIds) {
    if (typeof id !== "string" || id.length === 0) {
      return NextResponse.json(
        { error: "submissionIds must be a non-empty array" },
        { status: 400 },
      );
    }
    ids.push(id);
  }

  // 3. KV configured?
  if (!kvConfigured()) {
    return NextResponse.json({ error: "KV not configured" }, { status: 503 });
  }

  // 4. Build the full keys and run DEL + ZREM in a pipeline.
  const indexKey = `submissions:${type}:index`;
  const fullKeys = ids.map((id) => `submissions:${type}:${id}`);

  const pipeline = kv.pipeline();
  for (const key of fullKeys) {
    pipeline.del(key);
  }
  // ZREM accepts the full set of members in a single call.
  pipeline.zrem(indexKey, ...fullKeys);

  const results = (await pipeline.exec()) as unknown[];

  // The first N results correspond to the per-key DELs. Each returns 1 if the
  // key existed, 0 otherwise. Tolerate missing/odd shapes defensively.
  let deleted = 0;
  for (let i = 0; i < fullKeys.length; i++) {
    if (results[i] === 1) deleted += 1;
  }

  return NextResponse.json({ deleted, requested: fullKeys.length });
}
