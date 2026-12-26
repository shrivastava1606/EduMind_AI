import crypto from 'node:crypto';
import { getDb, updateDb } from './db.js';

export const SESSION_COOKIE_NAME = 'edumind_session';
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const SCRYPT_KEYLEN = 64;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, SCRYPT_KEYLEN, (err, derivedKey) => {
      if (err) return reject(err);
      resolve({
        salt,
        hash: derivedKey.toString('hex')
      });
    });
  });
}

export function verifyPassword(password, salt, storedHashHex) {
  return new Promise((resolve, reject) => {
    if (!password || !salt || !storedHashHex) return resolve(false);
    crypto.scrypt(password, salt, SCRYPT_KEYLEN, (err, derivedKey) => {
      if (err) return reject(err);
      const storedBuf = Buffer.from(storedHashHex, 'hex');
      if (storedBuf.length !== derivedKey.length) return resolve(false);
      resolve(crypto.timingSafeEqual(storedBuf, derivedKey));
    });
  });
}

export function generateSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) {
      cookies[key] = decodeURIComponent(val);
    }
  }
  return cookies;
}

export function extractSessionToken(req) {
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE_NAME]) {
    return cookies[SESSION_COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export function setSessionCookie(res, token) {
  const isSecure =
    process.env.COOKIE_SECURE === 'true' ||
    (process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE !== 'false');
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`
  ];
  if (isSecure) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res) {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0'
  ];
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role || 'student',
    educationLevel: user.educationLevel || 'Class 12 - Senior Secondary',
    stream: user.stream || 'General',
    targetExam: user.targetExam || '',
    weeklyGoalHours: Number(user.weeklyGoalHours) || 15,
    subjects: Array.isArray(user.subjects) ? user.subjects : [],
    activeDays: Array.isArray(user.activeDays) ? user.activeDays : [],
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

export async function createSession(userId) {
  const token = generateSessionToken();
  const tokenHash = hashToken(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();

  await updateDb((db) => {
    const nowMs = Date.now();
    // Clean up expired sessions periodically
    db.sessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > nowMs);
    db.sessions.push({
      tokenHash,
      userId,
      createdAt: now.toISOString(),
      expiresAt
    });
  });

  return { token, expiresAt };
}

export async function revokeSession(token) {
  if (!token) return;
  const tokenHash = hashToken(token);
  await updateDb((db) => {
    db.sessions = db.sessions.filter((s) => s.tokenHash !== tokenHash);
  });
}

export async function requireAuth(req, res, next) {
  try {
    const token = extractSessionToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    const tokenHash = hashToken(token);
    const db = getDb();
    const session = db.sessions.find((s) => s.tokenHash === tokenHash);
    if (!session) {
      clearSessionCookie(res);
      return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
    }
    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      await revokeSession(token);
      clearSessionCookie(res);
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }
    const user = db.users.find((u) => u.id === session.userId);
    if (!user) {
      await revokeSession(token);
      clearSessionCookie(res);
      return res.status(401).json({ error: 'Account not found. Please sign in again.' });
    }
    req.user = user;
    req.sessionToken = token;
    next();
  } catch (err) {
    console.error('[Auth] Middleware error:', err);
    return res.status(500).json({ error: 'Internal authentication error.' });
  }
}

// Simple in-memory rate limiter for auth endpoints
const authAttempts = new Map();

export function createRateLimiter({ maxAttempts = 15, windowMs = 15 * 60 * 1000 } = {}) {
  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const entry = authAttempts.get(key);
    if (!entry || now > entry.resetAt) {
      authAttempts.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > maxAttempts) {
      const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: `Too many attempts. Please wait ${Math.ceil(retryAfterSec / 60)} minute(s) and try again.`
      });
    }
    next();
  };
}
