import { type FreshContext } from "$fresh/server.ts";

interface BucketEntry {
  start: number;
  count: number;
}

const buckets = new Map<string, BucketEntry>();

export function getClientIp(req: Request, ctx?: FreshContext): string {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const xff = req.headers.get("x-forwarded-for") || "";
  const last = xff.split(",").pop()?.trim();
  if (last) return last;

  const addr = ctx?.remoteAddr as { hostname?: string } | undefined;
  if (addr?.hostname) return addr.hostname;

  return "unknown";
}

export function enforceRateLimit(
  req: Request,
  ctx: FreshContext,
  opts: { bucket: string; max: number; windowMs?: number },
): Response | null {
  const windowMs = opts.windowMs ?? 60_000;
  const now = Date.now();
  const key = `${opts.bucket}:${getClientIp(req, ctx)}`;
  let entry = buckets.get(key);

  if (!entry || now - entry.start > windowMs) {
    entry = { start: now, count: 0 };
  }
  entry.count += 1;
  buckets.set(key, entry);

  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (now - v.start > windowMs) buckets.delete(k);
    }
  }

  if (entry.count > opts.max) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((windowMs - (now - entry.start)) / 1000),
    );
    return new Response(
      JSON.stringify({ error: "Rate limit exceeded. Try again shortly." }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          "Retry-After": String(retryAfterSec),
        },
      },
    );
  }

  return null;
}
