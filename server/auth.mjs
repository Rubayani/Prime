// PBKDF2 (100k iterations, SHA-256) password hashing + HS256 JWT (12h expiry)
// Zero external dependencies — built strictly on Node's node:crypto.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PBKDF2_ITERATIONS = 100_000;
const PBKDF2_KEYLEN = 32;
const JWT_TTL_SECONDS = 12 * 60 * 60; // 12 hours per Docs/06-Security-Compliance.md

function loadOrCreateJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32) {
    return process.env.JWT_SECRET;
  }
  const envPath = path.join(__dirname, '.env');
  const secret = crypto.randomBytes(32).toString('hex');
  try {
    const existing = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf-8') : '';
    const nl = existing && !existing.endsWith('\n') ? '\n' : '';
    fs.writeFileSync(envPath, `${existing}${nl}JWT_SECRET=${secret}\n`, { mode: 0o600 });
    try {
      fs.chmodSync(envPath, 0o600);
    } catch {
      // Windows chmod no-op
    }
  } catch (err) {
    console.warn('[Auth] Could not persist generated JWT_SECRET to .env:', err.message);
  }
  process.env.JWT_SECRET = secret;
  return secret;
}

const JWT_SECRET = loadOrCreateJwtSecret();

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.pbkdf2Sync(String(password), salt, PBKDF2_ITERATIONS, PBKDF2_KEYLEN, 'sha256').toString('hex');
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${salt}$${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;
  const iterations = Number(parts[1]);
  const salt = parts[2];
  const expectedHex = parts[3];
  if (!iterations || !salt || !expectedHex) return false;

  const actual = crypto.pbkdf2Sync(String(password), salt, iterations, expectedHex.length / 2, 'sha256');
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function b64urlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf-8');
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function b64urlDecode(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  return Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64');
}

export function signJwt(payload) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64urlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64urlEncode(
    JSON.stringify({
      ...payload,
      iat: now,
      exp: now + JWT_TTL_SECONDS,
    })
  );
  const data = `${header}.${body}`;
  const sig = b64urlEncode(crypto.createHmac('sha256', JWT_SECRET).update(data).digest());
  return `${data}.${sig}`;
}

export function verifyJwt(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, bodyB64, sigB64] = parts;
  const data = `${headerB64}.${bodyB64}`;

  const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(data).digest();
  let actualSig;
  try {
    actualSig = b64urlDecode(sigB64);
  } catch {
    return null;
  }
  if (actualSig.length !== expectedSig.length || !crypto.timingSafeEqual(actualSig, expectedSig)) {
    return null;
  }

  try {
    const header = JSON.parse(b64urlDecode(headerB64).toString('utf-8'));
    if (header.alg !== 'HS256') return null;
    const payload = JSON.parse(b64urlDecode(bodyB64).toString('utf-8'));
    const now = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < now) return null;
    return payload;
  } catch {
    return null;
  }
}

export function timingSafeTokenEqual(a, b) {
  if (!a || !b || typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
