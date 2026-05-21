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
  // Short random suffix to disambiguate same-ms submissions.
  return Math.random().toString(36).slice(2, 10);
}

export async function POST(req: NextRequest) {
  try {
    const { problem, workaround, frequency, email } = await req.json();

    if (!problem?.trim()) {
      return NextResponse.json({ error: "Problem is required", field: "problem" }, { status: 400 });
    }
    if (!workaround?.trim()) {
      return NextResponse.json({ error: "Workaround is required", field: "workaround" }, { status: 400 });
    }
    if (!frequency?.trim()) {
      return NextResponse.json({ error: "Frequency is required", field: "frequency" }, { status: 400 });
    }
    if (email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
      return NextResponse.json({ error: "Enter a valid email address", field: "email" }, { status: 400 });
    }

    // Always log — useful for Vercel function logs as a backup signal.
    console.log("Solution request:", {
      problem,
      workaround,
      frequency,
      email: email || "(none)",
    });

    // Graceful skip when KV is not configured. We check env BEFORE touching `kv`
    // because the default client is a Proxy that throws on first property access
    // if the env vars are missing.
    if (!kvConfigured()) {
      console.warn("submit-solution: KV not configured — skipping persistence.");
      return NextResponse.json({ ok: true });
    }

    const now = new Date();
    const submissionId = `${now.toISOString()}-${randomId()}`;
    const key = `submissions:solution:${submissionId}`;
    const indexKey = "submissions:solution:index";

    const payload = {
      submissionId,
      type: "solution" as const,
      receivedAt: now.toISOString(),
      problem: escapeHtml(String(problem).trim()),
      workaround: escapeHtml(String(workaround).trim()),
      frequency: escapeHtml(String(frequency).trim()),
      email: email?.trim() ? escapeHtml(String(email).trim()) : null,
    };

    // Note: individual entries get a TTL; the sorted-set index entries are
    // pruned lazily on read (see /api/submissions GET) since ZSETs can't TTL members.
    await kv.set(key, payload, { ex: SUBMISSION_TTL_SECONDS });
    await kv.zadd(indexKey, { score: now.getTime(), member: key });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("submit-solution error:", err);
    return NextResponse.json({ error: "Failed to submit" }, { status: 500 });
  }
}
