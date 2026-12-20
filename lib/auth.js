// lib/auth.js - small signed-cookie session (works in middleware AND in API routes)
// cookie value = <username>.<expiresAt>.<signature>
// The signature is an HMAC made with SESSION_SECRET, so nobody can fake or change the cookie.

export const SESSION_COOKIE = 'uf_session';
export const SESSION_HOURS = 8;

const enc = new TextEncoder();

function toBase64Url(bytes) {
  let s = '';
  bytes.forEach((b) => { s += String.fromCharCode(b); });
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function hmac(text) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) throw new Error('SESSION_SECRET missing or too short in .env.local');
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(text));
  return toBase64Url(new Uint8Array(sig));
}

// same length + compare every character, so timing does not leak where they differ
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createSessionValue(username) {
  const expires = Date.now() + SESSION_HOURS * 3600 * 1000;
  const body = `${encodeURIComponent(username)}.${expires}`;
  return `${body}.${await hmac(body)}`;
}

// returns the username, or null if the cookie is missing / changed / expired
export async function readSession(value) {
  if (!value) return null;
  const parts = value.split('.');
  if (parts.length !== 3) return null;
  const [user, expires, sig] = parts;
  const expected = await hmac(`${user}.${expires}`);
  if (!safeEqual(sig, expected)) return null;
  if (Number(expires) < Date.now()) return null;
  return decodeURIComponent(user);
}

// login check against the values in .env.local
export async function checkCredentials(username, password) {
  const u = process.env.APP_USERNAME;
  const p = process.env.APP_PASSWORD;
  if (!u || !p) throw new Error('APP_USERNAME / APP_PASSWORD missing in .env.local');
  // compare HMACs (equal length) instead of the raw strings
  const [a, b, c, d] = await Promise.all([hmac(String(username || '')), hmac(u), hmac(String(password || '')), hmac(p)]);
  return safeEqual(a, b) && safeEqual(c, d);
}
