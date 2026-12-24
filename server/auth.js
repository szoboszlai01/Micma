/* ==========================================================================
   Micma — Session, Auth & CSRF Middleware (DB-backed Sessions)
   ========================================================================== */

const crypto = require('node:crypto');
const { db } = require('./db');

const SESSION_COOKIE_NAME = 'micma_sid';
const CSRF_COOKIE_NAME = 'micma_csrf';
const SESSION_TTL_HOURS = Math.max(1, Math.min(720, Number(process.env.SESSION_TTL_HOURS) || 24));
const SESSION_SECRET = process.env.SESSION_SECRET || '';

function hashToken(rawToken) {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(String(rawToken))
    .digest('hex');
}

function getCookieOptions({ httpOnly = true, maxAgeMs = SESSION_TTL_HOURS * 3600 * 1000 } = {}) {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: maxAgeMs,
  };
}

function createSession(res, userId) {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(rawToken);
  const csrfToken = crypto.randomBytes(24).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 3600 * 1000)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ');

  db.prepare(
    `INSERT INTO sessions (user_id, token_hash, csrf_token, expires_at)
     VALUES (?, ?, ?, ?)`
  ).run(userId, tokenHash, csrfToken, expiresAt);

  res.cookie(SESSION_COOKIE_NAME, rawToken, getCookieOptions({ httpOnly: true }));
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCookieOptions({ httpOnly: false }));

  return { csrfToken, expiresAt };
}

function destroySession(req, res) {
  const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(tokenHash);
  }
  const clearOpts = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
  res.clearCookie(SESSION_COOKIE_NAME, clearOpts);
  res.clearCookie(CSRF_COOKIE_NAME, { ...clearOpts, httpOnly: false });
}

function attachAuth(req, _res, next) {
  req.user = null;
  req.session = null;

  const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (!rawToken || typeof rawToken !== 'string') {
    return next();
  }

  const tokenHash = hashToken(rawToken);
  const row = db
    .prepare(
      `SELECT
         s.id AS session_id,
         s.csrf_token,
         s.expires_at,
         u.id AS user_id,
         u.username,
         u.role,
         u.created_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?
         AND datetime(s.expires_at) > datetime('now')
       LIMIT 1`
    )
    .get(tokenHash);

  if (row) {
    req.user = {
      id: row.user_id,
      username: row.username,
      role: row.role,
      created_at: row.created_at,
    };
    req.session = {
      id: row.session_id,
      csrfToken: row.csrf_token,
      expiresAt: row.expires_at,
    };
  }
  return next();
}

function ensureCsrfCookie(req, res, next) {
  if (req.session?.csrfToken) {
    if (req.cookies?.[CSRF_COOKIE_NAME] !== req.session.csrfToken) {
      res.cookie(CSRF_COOKIE_NAME, req.session.csrfToken, getCookieOptions({ httpOnly: false }));
    }
    return next();
  }
  if (!req.cookies?.[CSRF_COOKIE_NAME]) {
    const token = crypto.randomBytes(24).toString('base64url');
    res.cookie(CSRF_COOKIE_NAME, token, getCookieOptions({ httpOnly: false }));
    req.anonymousCsrfToken = token;
  }
  return next();
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * ตรวจสอบ CSRF token สำหรับทุกคำขอที่เปลี่ยนแปลงข้อมูล (POST/PUT/PATCH/DELETE)
 * ใช้คู่กับ cookie SameSite=Lax และ header X-CSRF-Token
 */
function requireCsrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  // ตรวจ Origin/Referer เพิ่มเติมเมื่อมีส่งมา
  const origin = req.get('origin');
  if (origin) {
    const host = req.get('host');
    const allowedOrigin = process.env.APP_ORIGIN;
    let originHost = '';
    try {
      originHost = new URL(origin).host;
    } catch {
      return res.status(403).json({ error: 'คำขอไม่ถูกต้อง (Origin ไม่ถูกต้อง)' });
    }
    const okAllowed = allowedOrigin && origin === allowedOrigin;
    const okSameHost = host && originHost === host;
    if (!okAllowed && !okSameHost) {
      return res.status(403).json({ error: 'ปฏิเสธคำขอข้ามโดเมน (CSRF Protection)' });
    }
  }

  const headerToken = req.get('x-csrf-token') || '';
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME] || '';
  const expectedToken = req.session?.csrfToken || cookieToken;

  if (!headerToken || !expectedToken || !safeEqual(headerToken, expectedToken)) {
    return res.status(403).json({ error: 'CSRF token ไม่ถูกต้องหรือหมดอายุ กรุณารีเฟรชหน้าแล้วลองใหม่' });
  }
  return next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' });
  }
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'ไม่มีสิทธิ์เข้าถึง (เฉพาะผู้ดูแลระบบเท่านั้น)' });
  }
  return next();
}

module.exports = {
  SESSION_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  createSession,
  destroySession,
  attachAuth,
  ensureCsrfCookie,
  requireCsrf,
  requireAuth,
  requireAdmin,
};
