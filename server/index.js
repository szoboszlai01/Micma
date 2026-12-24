/* ==========================================================================
   Micma Karaoke — Express Server (Node.js + Express + SQLite)
   ========================================================================== */

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const multer = require('multer');

// ตรวจสอบ SESSION_SECRET ก่อนเริ่มระบบ (บังคับใน production)
if (!process.env.SESSION_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    console.error('❌ กรุณาตั้งค่า SESSION_SECRET ในไฟล์ .env สำหรับ production');
    process.exit(1);
  }
  console.warn('⚠️ ไม่พบ SESSION_SECRET ใน .env — สร้างคีย์ชั่วคราวสำหรับการรันพัฒนา');
  process.env.SESSION_SECRET = crypto.randomBytes(32).toString('hex');
}

const { db, dbPath, cleanupExpiredSessions } = require('./db');
const {
  CSRF_COOKIE_NAME,
  createSession,
  destroySession,
  attachAuth,
  ensureCsrfCookie,
  requireCsrf,
  requireAuth,
  requireAdmin,
} = require('./auth');
const {
  ALLOWED_CATEGORIES,
  ALLOWED_MEDIA_EXT_RE,
  validateUsername,
  validatePassword,
  extractYouTubeId,
  sanitizeMediaFilename,
  validateSongPayload,
  parsePositiveInt,
} = require('./validators');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = path.join(__dirname, '..');
const MEDIA_DIR = path.join(ROOT_DIR, 'media');
fs.mkdirSync(MEDIA_DIR, { recursive: true });

// ตั้งค่าการอัปโหลดไฟล์สื่อคาราโอเกะลงโฟลเดอร์ media/
const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, MEDIA_DIR),
  filename: (_req, file, cb) => {
    const rawName = Buffer.from(file.originalname || '', 'latin1').toString('utf8');
    cb(null, sanitizeMediaFilename(rawName));
  },
});

const uploadMedia = multer({
  storage: uploadStorage,
  limits: {
    fileSize: 200 * 1024 * 1024, // 200 MB
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const extOk = ALLOWED_MEDIA_EXT_RE.test(file.originalname || '');
    const mime = String(file.mimetype || '').toLowerCase();
    const mimeOk =
      !mime ||
      mime.startsWith('video/') ||
      mime.startsWith('audio/') ||
      mime === 'application/octet-stream';
    if (!extOk || !mimeOk) {
      return cb(new Error('รองรับเฉพาะไฟล์ .mp4, .webm, .mp3, .wav, .ogg, .m4a'));
    }
    return cb(null, true);
  },
});

// รองรับ reverse proxy เมื่อนำขึ้นออนไลน์ (Nginx / Render / Railway / Cloudflare)
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// ความปลอดภัย HTTP Headers (อนุญาต Google Fonts และ YouTube embed)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://www.youtube.com', 'https://s.ytimg.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https://i.ytimg.com', 'https://img.youtube.com'],
        mediaSrc: ["'self'", 'blob:'],
        frameSrc: [
          "'self'",
          'https://www.youtube.com',
          'https://www.youtube-nocookie.com',
        ],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

app.use(express.json({ limit: '64kb' }));
app.use(cookieParser());
app.use(attachAuth);
app.use(ensureCsrfCookie);

// จำกัดอัตราการเรียกเข้าสู่ระบบและสมัครสมาชิก (ป้องกัน brute-force)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'ลองเข้าสู่ระบบบ่อยเกินไป กรุณารอสักครู่ (15 นาที) แล้วลองใหม่' },
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'สมัครสมาชิกถี่เกินไป กรุณารอสักครู่แล้วลองใหม่' },
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 180,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'ส่งคำขอบ่อยเกินไป กรุณารอสักครู่' },
});

app.use('/api', apiLimiter);

// เก็บกวาด session หมดอายุทุก 30 นาที
cleanupExpiredSessions();
setInterval(cleanupExpiredSessions, 30 * 60 * 1000).unref();

// แปลงแถวเพลงให้มี youtube_id พร้อมใช้งาน (ลดโค้ดซ้ำและปลอดภัยต่อ XSS)
function serializeSong(row) {
  if (!row) return null;
  const youtube_id = row.youtube_url ? extractYouTubeId(row.youtube_url) : null;
  return {
    id: row.id,
    title: row.title,
    artist: row.artist,
    category: row.category,
    youtube_url: row.youtube_url || '',
    youtube_id: youtube_id || '',
    media_url: row.media_url || '',
    play_count: Number(row.play_count) || 0,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// -------------------- Health & Meta --------------------
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, status: 'healthy' });
});

app.get('/api/meta', (_req, res) => {
  res.json({ categories: ALLOWED_CATEGORIES });
});

app.get('/api/csrf', (req, res) => {
  const token = req.session?.csrfToken || req.cookies?.[CSRF_COOKIE_NAME] || req.anonymousCsrfToken || '';
  res.json({ csrfToken: token });
});

// -------------------- Auth APIs --------------------
app.get('/api/auth/me', (req, res) => {
  const csrfToken = req.session?.csrfToken || req.cookies?.[CSRF_COOKIE_NAME] || req.anonymousCsrfToken || '';
  res.json({
    user: req.user || null,
    csrfToken,
  });
});

app.post('/api/auth/register', registerLimiter, requireCsrf, async (req, res) => {
  try {
    const uCheck = validateUsername(req.body?.username);
    if (!uCheck.ok) return res.status(400).json({ error: uCheck.error });

    const pCheck = validatePassword(req.body?.password, { isLogin: false });
    if (!pCheck.ok) return res.status(400).json({ error: pCheck.error });

    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : pCheck.value;
    if (confirmPassword !== pCheck.value) {
      return res.status(400).json({ error: 'รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน' });
    }

    const exists = db
      .prepare(`SELECT id FROM users WHERE username = ? LIMIT 1`)
      .get(uCheck.value);
    if (exists) {
      return res.status(409).json({ error: 'ชื่อผู้ใช้นี้ถูกใช้งานแล้ว กรุณาใช้ชื่ออื่น' });
    }

    // สมัครผ่านหน้าเว็บได้สิทธิ์ user เท่านั้น (บังคับฝั่งเซิร์ฟเวอร์)
    const passwordHash = await bcrypt.hash(pCheck.value, 12);
    const info = db
      .prepare(`INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'user')`)
      .run(uCheck.value, passwordHash);

    const user = db
      .prepare(`SELECT id, username, role, created_at FROM users WHERE id = ?`)
      .get(info.lastInsertRowid);

    const { csrfToken } = createSession(res, user.id);
    return res.status(201).json({ user, csrfToken });
  } catch (err) {
    if (String(err.message || '').includes('UNIQUE')) {
      return res.status(409).json({ error: 'ชื่อผู้ใช้นี้ถูกใช้งานแล้ว' });
    }
    console.error('Register error:', err);
    return res.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่' });
  }
});

app.post('/api/auth/login', loginLimiter, requireCsrf, async (req, res) => {
  try {
    const uCheck = validateUsername(req.body?.username);
    const pCheck = validatePassword(req.body?.password, { isLogin: true });
    if (!uCheck.ok || !pCheck.ok) {
      return res.status(401).json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
    }

    const user = db
      .prepare(`SELECT id, username, password_hash, role, created_at FROM users WHERE username = ? LIMIT 1`)
      .get(uCheck.value);

    // ตรวจรหัสผ่านแบบคงที่เวลาป้องกันการเดาชื่อผู้ใช้
    const dummyHash = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO7e9J8uT8aZ2pI6N/q3C5S9p9r2dJ4uW';
    const match = await bcrypt.compare(pCheck.value, user ? user.password_hash : dummyHash);

    if (!user || !match) {
      return res.status(401).json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
    }

    // ลบ session เดิมของ cookie ปัจจุบันก่อนออก session ใหม่
    if (req.cookies?.micma_sid) {
      destroySession(req, res);
    }

    const { csrfToken } = createSession(res, user.id);
    return res.json({
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        created_at: user.created_at,
      },
      csrfToken,
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่' });
  }
});

app.post('/api/auth/logout', requireCsrf, (req, res) => {
  destroySession(req, res);
  const newCsrf = crypto.randomBytes(24).toString('base64url');
  res.cookie(CSRF_COOKIE_NAME, newCsrf, {
    httpOnly: false,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 24 * 3600 * 1000,
  });
  return res.json({ ok: true, csrfToken: newCsrf });
});

// -------------------- Public Songs APIs --------------------
app.get('/api/songs', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';

  const where = [];
  const params = [];

  if (q) {
    const like = `%${q}%`;
    where.push('(title LIKE ? OR artist LIKE ? OR category LIKE ?)');
    params.push(like, like, like);
  }

  if (category && category !== 'all') {
    if (!ALLOWED_CATEGORIES.includes(category)) {
      return res.json({ songs: [] });
    }
    where.push('category = ?');
    params.push(category);
  }

  const sql = `
    SELECT id, title, artist, category, youtube_url, media_url, play_count, created_at, updated_at
    FROM songs
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY id DESC
  `;
  const rows = db.prepare(sql).all(...params);
  return res.json({ songs: rows.map(serializeSong) });
});

app.get('/api/songs/:id', (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ error: 'รหัสเพลงไม่ถูกต้อง' });

  const row = db
    .prepare(
      `SELECT id, title, artist, category, youtube_url, media_url, play_count, created_at, updated_at
       FROM songs WHERE id = ? LIMIT 1`
    )
    .get(id);

  if (!row) return res.status(404).json({ error: 'ไม่พบเพลงที่ต้องการ' });
  return res.json({ song: serializeSong(row) });
});

app.post('/api/songs/:id/play', requireCsrf, (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ error: 'รหัสเพลงไม่ถูกต้อง' });

  const result = db
    .prepare(`UPDATE songs SET play_count = play_count + 1 WHERE id = ?`)
    .run(id);
  if (result.changes === 0) return res.status(404).json({ error: 'ไม่พบเพลงที่ต้องการ' });

  return res.json({ ok: true });
});

// -------------------- Admin APIs (ตรวจสิทธิ์แอดมินฝั่งเซิร์ฟเวอร์ทุก API) --------------------
app.get('/api/admin/stats', requireAdmin, (_req, res) => {
  const songCount = db.prepare(`SELECT COUNT(*) AS count FROM songs`).get().count;
  const userCount = db.prepare(`SELECT COUNT(*) AS count FROM users`).get().count;
  const adminCount = db.prepare(`SELECT COUNT(*) AS count FROM users WHERE role = 'admin'`).get().count;
  const totalPlays = db.prepare(`SELECT COALESCE(SUM(play_count), 0) AS total FROM songs`).get().total;
  res.json({ songCount, userCount, adminCount, totalPlays });
});

app.get('/api/admin/users', requireAdmin, (_req, res) => {
  const users = db
    .prepare(`SELECT id, username, role, created_at FROM users ORDER BY id DESC`)
    .all();
  res.json({ users });
});

app.get('/api/admin/songs', requireAdmin, (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';

  const where = [];
  const params = [];

  if (q) {
    const like = `%${q}%`;
    where.push('(title LIKE ? OR artist LIKE ?)');
    params.push(like, like);
  }
  if (category && category !== 'all' && ALLOWED_CATEGORIES.includes(category)) {
    where.push('category = ?');
    params.push(category);
  }

  const rows = db
    .prepare(
      `SELECT id, title, artist, category, youtube_url, media_url, play_count, created_at, updated_at
       FROM songs
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY id DESC`
    )
    .all(...params);

  res.json({ songs: rows.map(serializeSong) });
});

app.get('/api/admin/media', requireAdmin, (_req, res) => {
  try {
    const entries = fs.readdirSync(MEDIA_DIR, { withFileTypes: true });
    const files = entries
      .filter((ent) => ent.isFile() && ALLOWED_MEDIA_EXT_RE.test(ent.name))
      .map((ent) => {
        const fullPath = path.join(MEDIA_DIR, ent.name);
        const stat = fs.statSync(fullPath);
        return {
          filename: ent.name,
          media_url: `/media/${ent.name}`,
          size: stat.size,
          mtime: stat.mtime.toISOString(),
        };
      })
      .sort((a, b) => (a.mtime < b.mtime ? 1 : -1));
    return res.json({ files });
  } catch (err) {
    console.error('List media error:', err);
    return res.status(500).json({ error: 'ไม่สามารถอ่านรายการไฟล์ในโฟลเดอร์ media/ ได้' });
  }
});

app.post('/api/admin/upload', requireAdmin, requireCsrf, (req, res) => {
  uploadMedia.single('file')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'ไฟล์มีขนาดใหญ่เกิน 200 MB' });
      }
      return res.status(400).json({ error: err.message || 'อัปโหลดไฟล์ไม่สำเร็จ' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'กรุณาเลือกไฟล์เพลงหรือวิดีโอที่ต้องการอัปโหลด' });
    }
    const originalName = Buffer.from(req.file.originalname || req.file.filename, 'latin1').toString('utf8');
    return res.status(201).json({
      filename: req.file.filename,
      originalName,
      media_url: `/media/${req.file.filename}`,
      size: req.file.size,
    });
  });
});

app.post('/api/admin/songs', requireAdmin, requireCsrf, (req, res) => {
  const check = validateSongPayload(req.body, { allowLocalMedia: true });
  if (!check.ok) return res.status(400).json({ error: check.error });

  const { title, artist, category, youtube_url, media_url } = check.value;
  const info = db
    .prepare(
      `INSERT INTO songs (title, artist, category, youtube_url, media_url)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(title, artist, category, youtube_url, media_url);

  const created = db
    .prepare(
      `SELECT id, title, artist, category, youtube_url, media_url, play_count, created_at, updated_at
       FROM songs WHERE id = ?`
    )
    .get(info.lastInsertRowid);

  return res.status(201).json({ song: serializeSong(created) });
});

app.put('/api/admin/songs/:id', requireAdmin, requireCsrf, (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ error: 'รหัสเพลงไม่ถูกต้อง' });

  const existing = db.prepare(`SELECT id, media_url FROM songs WHERE id = ?`).get(id);
  if (!existing) return res.status(404).json({ error: 'ไม่พบเพลงที่ต้องการแก้ไข' });

  const payload = {
    ...req.body,
    media_url: req.body?.media_url !== undefined ? req.body.media_url : existing.media_url,
  };
  const check = validateSongPayload(payload, { allowLocalMedia: true });
  if (!check.ok) return res.status(400).json({ error: check.error });

  const { title, artist, category, youtube_url, media_url } = check.value;
  db.prepare(
    `UPDATE songs
     SET title = ?, artist = ?, category = ?, youtube_url = ?, media_url = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(title, artist, category, youtube_url, media_url, id);

  const updated = db
    .prepare(
      `SELECT id, title, artist, category, youtube_url, media_url, play_count, created_at, updated_at
       FROM songs WHERE id = ?`
    )
    .get(id);

  return res.json({ song: serializeSong(updated) });
});

app.delete('/api/admin/songs/:id', requireAdmin, requireCsrf, (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ error: 'รหัสเพลงไม่ถูกต้อง' });

  const result = db.prepare(`DELETE FROM songs WHERE id = ?`).run(id);
  if (result.changes === 0) return res.status(404).json({ error: 'ไม่พบเพลงที่ต้องการลบ' });

  return res.json({ ok: true });
});

// ตรวจสิทธิ์การเข้าถึง API ที่ไม่พบ
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'ไม่พบ API ที่เรียกใช้งาน' });
});

// ป้องกันการเข้าถึงไฟล์ระบบ/ฐานข้อมูล/.env ผ่าน URL
const BLOCKED_PREFIXES = ['/server', '/data', '/database', '/node_modules', '/.env', '/.git', '/package'];
app.use((req, res, next) => {
  const lower = req.path.toLowerCase();
  if (BLOCKED_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    return res.status(404).send('Not Found');
  }
  return next();
});

// เสิร์ฟไฟล์หน้าเว็บเดิมโดยตรง
app.use('/assets', express.static(path.join(ROOT_DIR, 'assets')));
app.use('/css', express.static(path.join(ROOT_DIR, 'css')));
app.use('/js', express.static(path.join(ROOT_DIR, 'js')));
app.use('/media', express.static(path.join(ROOT_DIR, 'media')));
app.use('/pages', express.static(path.join(ROOT_DIR, 'pages')));

app.get('/', (_req, res) => res.sendFile(path.join(ROOT_DIR, 'index.html')));
app.get('/index.html', (_req, res) => res.sendFile(path.join(ROOT_DIR, 'index.html')));

// Error handler กลาง (ไม่เผย stack trace ใน production)
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  if (res.headersSent) return;
  res.status(500).json({ error: 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์' });
});

// Export requireAuth kept ready for future authenticated user routes (favorites/history)
void requireAuth;

app.listen(PORT, () => {
  console.log(`🎤 Micma Karaoke server running at http://localhost:${PORT}`);
  console.log(`📦 SQLite DB: ${dbPath}`);
});
