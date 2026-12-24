/* ==========================================================================
   Micma — Input Validation & Sanitization Utilities
   ========================================================================== */

const ALLOWED_CATEGORIES = [
  'เพลงฮิต',
  'เพลงใหม่',
  'เพลงรัก',
  'เพลงเศร้า',
  'เพลงยุค 90',
  'เพลงไทยสากล',
];

const USERNAME_RE = /^[a-zA-Z0-9._-]{3,32}$/;

function validateUsername(raw) {
  const username = typeof raw === 'string' ? raw.trim() : '';
  if (!USERNAME_RE.test(username)) {
    return {
      ok: false,
      error: 'ชื่อผู้ใช้ต้องยาว 3–32 ตัวอักษร และใช้ได้เฉพาะ a-z, A-Z, 0-9, ., _, -',
    };
  }
  return { ok: true, value: username.toLowerCase() };
}

function validatePassword(raw, { isLogin = false } = {}) {
  const password = typeof raw === 'string' ? raw : '';
  if (!password) {
    return { ok: false, error: 'กรุณากรอกรหัสผ่าน' };
  }
  if (!isLogin && password.length < 8) {
    return { ok: false, error: 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร' };
  }
  if (password.length > 128) {
    return { ok: false, error: 'รหัสผ่านยาวเกินกำหนด (สูงสุด 128 ตัวอักษร)' };
  }
  return { ok: true, value: password };
}

/**
 * ตรวจสอบและดึง YouTube Video ID จากลิงก์ YouTube หลากหลายรูปแบบ
 * ปฏิเสธ URL ที่ไม่ใช่ YouTube หรือมีโปรโตคอลอันตราย เช่น javascript:
 */
function extractYouTubeId(rawUrl) {
  const input = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!input) return null;

  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  let videoId = '';

  if (host === 'youtu.be') {
    videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
  } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    if (parsed.pathname === '/watch') {
      videoId = parsed.searchParams.get('v') || '';
    } else if (parsed.pathname.startsWith('/embed/')) {
      videoId = parsed.pathname.slice('/embed/'.length).split('/')[0] || '';
    } else if (parsed.pathname.startsWith('/shorts/')) {
      videoId = parsed.pathname.slice('/shorts/'.length).split('/')[0] || '';
    } else if (parsed.pathname.startsWith('/live/')) {
      videoId = parsed.pathname.slice('/live/'.length).split('/')[0] || '';
    }
  }

  if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    return null;
  }
  return videoId;
}

function normalizeYouTubeUrl(rawUrl) {
  const id = extractYouTubeId(rawUrl);
  if (!id) return null;
  return `https://www.youtube.com/watch?v=${id}`;
}

const ALLOWED_MEDIA_EXTS = ['.mp4', '.webm', '.mp3', '.wav', '.ogg', '.m4a'];
const ALLOWED_MEDIA_EXT_RE = /\.(mp4|webm|mp3|wav|ogg|m4a)$/i;
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;

function sanitizeMediaFilename(originalName) {
  const raw = String(originalName || '').trim();
  const extMatch = raw.match(ALLOWED_MEDIA_EXT_RE);
  const ext = extMatch ? extMatch[0].toLowerCase() : '.mp4';
  const base = raw
    .replace(ALLOWED_MEDIA_EXT_RE, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 60);
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${base || 'karaoke'}-${stamp}-${rand}${ext}`;
}

function validateMediaUrl(rawUrl) {
  const input = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!input) return { ok: true, value: '' };

  if (CONTROL_CHAR_RE.test(input)) {
    return { ok: false, error: 'ชื่อไฟล์สื่อมีอักขระที่ไม่อนุญาต' };
  }

  let normalized = input;
  if (!normalized.startsWith('/media/')) {
    return { ok: false, error: 'ไฟล์สื่อในเครื่องต้องอยู่ในรูปแบบ /media/ชื่อไฟล์.mp4 หรือกดปุ่มอัปโหลดจากเครื่อง' };
  }

  const filename = normalized.slice('/media/'.length);
  if (
    !filename ||
    filename.includes('/') ||
    filename.includes('\\') ||
    filename.includes('..') ||
    !ALLOWED_MEDIA_EXT_RE.test(filename)
  ) {
    return { ok: false, error: 'ชื่อไฟล์สื่อไม่ถูกต้อง (รองรับเฉพาะ .mp4, .webm, .mp3, .wav, .ogg, .m4a ใน /media/)' };
  }

  return { ok: true, value: `/media/${filename}` };
}

function validateSongPayload(body, { allowLocalMedia = false } = {}) {
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const artist = typeof body?.artist === 'string' ? body.artist.trim() : '';
  const category = typeof body?.category === 'string' ? body.category.trim() : 'เพลงฮิต';
  const rawYoutube = typeof body?.youtube_url === 'string' ? body.youtube_url.trim() : '';
  const rawMedia = allowLocalMedia && typeof body?.media_url === 'string' ? body.media_url.trim() : '';

  if (title.length < 1 || title.length > 160) {
    return { ok: false, error: 'กรุณากรอกชื่อเพลง (1–160 ตัวอักษร)' };
  }
  if (artist.length < 1 || artist.length > 160) {
    return { ok: false, error: 'กรุณากรอกชื่อศิลปิน (1–160 ตัวอักษร)' };
  }
  if (!ALLOWED_CATEGORIES.includes(category)) {
    return { ok: false, error: 'หมวดหมู่เพลงไม่ถูกต้อง' };
  }

  let youtube_url = '';
  if (rawYoutube) {
    const normalized = normalizeYouTubeUrl(rawYoutube);
    if (!normalized) {
      return {
        ok: false,
        error: 'ลิงก์ YouTube ไม่ถูกต้อง (ตัวอย่าง: https://www.youtube.com/watch?v=xxxxxxxxxxx)',
      };
    }
    youtube_url = normalized;
  }

  const mediaCheck = validateMediaUrl(rawMedia);
  if (!mediaCheck.ok) {
    return { ok: false, error: mediaCheck.error };
  }

  if (!youtube_url && !mediaCheck.value) {
    return { ok: false, error: 'กรุณาใส่ลิงก์ YouTube ของเพลงคาราโอเกะ' };
  }

  return {
    ok: true,
    value: {
      title,
      artist,
      category,
      youtube_url,
      media_url: mediaCheck.value,
    },
  };
}

function parsePositiveInt(raw) {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

module.exports = {
  ALLOWED_CATEGORIES,
  ALLOWED_MEDIA_EXTS,
  ALLOWED_MEDIA_EXT_RE,
  validateUsername,
  validatePassword,
  extractYouTubeId,
  normalizeYouTubeUrl,
  sanitizeMediaFilename,
  validateMediaUrl,
  validateSongPayload,
  parsePositiveInt,
};
