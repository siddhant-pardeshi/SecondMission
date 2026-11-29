// Minimal in-memory rate limiter for the public AI routes.
// Honest scope: per-server-instance (serverless instances do not share state).
// Deployment-appropriate global limits (edge middleware / WAF) are the next stage.
const buckets = new Map();

export function checkRateLimit(req, { limit = 30, windowMs = 300000, key = "global" } = {}) {
  const fwd = req.headers.get?.("x-forwarded-for") || "";
  const ip = fwd.split(",")[0].trim() || "local";
  const k = key + "|" + ip;
  const now = Date.now();

  // prune occasionally to avoid unbounded growth
  if (buckets.size > 800) {
    for (const [bk, bv] of buckets) if (now > bv.resetAt) buckets.delete(bk);
  }

  const b = buckets.get(k);
  if (!b || now > b.resetAt) {
    buckets.set(k, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  b.count++;
  if (b.count > limit) {
    return { ok: false, retryAfter: Math.max(1, Math.ceil((b.resetAt - now) / 1000)) };
  }
  return { ok: true };
}
