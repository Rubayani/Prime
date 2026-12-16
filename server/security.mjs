// Security helpers: IP allowlisting, sliding-window rate limiting, security headers, CORS

const TRUSTED_PROXY_PREFIXES = ['127.0.0.1', '::1', '::ffff:127.0.0.1', '172.17.', '::ffff:172.17.'];

const ALLOWED_ORIGINS = new Set([
  'http://100.125.113.31:8080',
  'http://primemycity:8080',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://prime-6ns.pages.dev',
  'https://cycling-frame-exceptional-trackbacks.trycloudflare.com',
  ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean) : []),
]);

export function isTrustedProxyOrLocal(remoteAddr) {
  const ip = String(remoteAddr || '');
  return TRUSTED_PROXY_PREFIXES.some((p) => ip === p || ip.startsWith(p));
}

export function getClientIp(req) {
  const remote = req.socket?.remoteAddress || 'unknown';
  if (isTrustedProxyOrLocal(remote)) {
    const forwarded = req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (forwarded) return forwarded;
  }
  return remote;
}

export function getCorsHeaders(req) {
  const origin = req.headers.origin;
  if (!origin) return {};
  if (ALLOWED_ORIGINS.has(origin)) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Vary': 'Origin',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '600',
    };
  }
  return { Vary: 'Origin' };
}

export function getSecurityHeaders() {
  return {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Cache-Control': 'no-store',
  };
}

// Sliding-window in-memory rate limiter
export function createRateLimiter({ windowMs, max }) {
  const buckets = new Map();

  // Periodic cleanup to avoid memory growth
  const timer = setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [key, timestamps] of buckets.entries()) {
      const fresh = timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) buckets.delete(key);
      else buckets.set(key, fresh);
    }
  }, Math.min(windowMs, 60_000));
  timer.unref();

  return function check(key) {
    const now = Date.now();
    const cutoff = now - windowMs;
    const list = (buckets.get(key) || []).filter((t) => t > cutoff);
    if (list.length >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((list[0] + windowMs - now) / 1000));
      return { allowed: false, retryAfterSec };
    }
    list.push(now);
    buckets.set(key, list);
    return { allowed: true, retryAfterSec: 0 };
  };
}
