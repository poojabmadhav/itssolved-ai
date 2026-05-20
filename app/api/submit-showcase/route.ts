import { NextRequest, NextResponse } from "next/server";
import { kv } from "@vercel/kv";

// Force Node.js runtime — @vercel/kv reads process.env at access time.
export const runtime = "nodejs";

const SUBMISSION_TTL_SECONDS = 60 * 60 * 24 * 180; // 180 days

function escapeHtml(input: string) {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function kvConfigured() {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

function randomId() {
  return Math.random().toString(36).slice(2, 10);
}

export async function POST(req: NextRequest) {
  try {
    const { name, url, tagline, description, builtBy } = await req.json();

    if (
      !name?.trim() ||
      !url?.trim() ||
      !tagline?.trim() ||
      !description?.trim() ||
      !builtBy?.trim()
    ) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (!/^https?:\/\/.+/.test(url.trim())) {
      return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
    }

    console.log("Showcase submission:", { name, url, tagline, description, builtBy });

    // Graceful skip when KV is not configured. Check env BEFORE touching `kv`
    // because the default client is a Proxy that throws on first property
    // access if env vars are missing.
    if (!kvConfigured()) {
      console.warn("submit-showcase: KV not configured — skipping persistence.");
      return NextResponse.json({ ok: true });
    }

    const now = new Date();
    const submissionId = `${now.toISOString()}-${randomId()}`;
    const key = `submissions:showcase:${submissionId}`;
    const indexKey = "submissions:showcase:index";

    const payload = {
      submissionId,
      type: "showcase" as const,
      receivedAt: now.toISOString(),
      name: escapeHtml(String(name).trim()),
      url: escapeHtml(String(url).trim()),
      tagline: escapeHtml(String(tagline).trim()),
      description: escapeHtml(String(description).trim()),
      builtBy: escapeHtml(String(builtBy).trim()),
    };

    // Individual entries get a TTL; index ZSET members are pruned lazily on read.
    await kv.set(key, payload, { ex: SUBMISSION_TTL_SECONDS });
    await kv.zadd(indexKey, { score: now.getTime(), member: key });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("submit-showcase error:", err);
    return NextResponse.json({ error: "Failed to submit" }, { status: 500 });
  }
}
