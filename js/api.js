/* ==========================================================================
   Micma — Frontend API Client (เชื่อมกับ Express + SQLite จริง ไม่ใช้ localStorage)
   ========================================================================== */
(() => {
  let cachedCsrf = '';

  const readCookie = (name) => {
    const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : '';
  };

  const getCsrfToken = () => readCookie('micma_csrf') || cachedCsrf;

  const ensureCsrf = async () => {
    const existing = getCsrfToken();
    if (existing) {
      cachedCsrf = existing;
      return existing;
    }
    const res = await fetch('/api/csrf', { credentials: 'same-origin' });
    if (res.ok) {
      const data = await res.json();
      cachedCsrf = data.csrfToken || '';
    }
    return cachedCsrf;
  };

  const request = async (url, options = {}) => {
    const method = (options.method || 'GET').toUpperCase();
    const headers = { ...(options.headers || {}) };

    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      const token = await ensureCsrf();
      if (token) headers['X-CSRF-Token'] = token;
    }

    const res = await fetch(url, {
      ...options,
      method,
      headers,
      credentials: 'same-origin',
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

    const isJson = (res.headers.get('content-type') || '').includes('application/json');
    const data = isJson ? await res.json() : null;

    if (data && data.csrfToken) {
      cachedCsrf = data.csrfToken;
    }

    if (!res.ok) {
      const err = new Error((data && data.error) || `คำขอไม่สำเร็จ (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  };

  // แจ้งเตือนแบบ Toast (เช่น "เร็ว ๆ นี้")
  let toastTimer = null;
  const showToast = (message) => {
    let el = document.getElementById('micmaToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'micmaToast';
      el.className = 'micma-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('is-show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      el.classList.remove('is-show');
    }, 2600);
  };

  // คำนวณธีมสีปกจากรหัสเพลงให้คงที่สวย ๆ โดยไม่ต้องเก็บในฐานข้อมูล
  const COVER_THEMES = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
  const getCoverTheme = (song) => {
    if (!song) return 'c1';
    const num = Number(song.id);
    if (Number.isInteger(num) && num >= 0) {
      return COVER_THEMES[(num - 1 + COVER_THEMES.length) % COVER_THEMES.length];
    }
    return 'c1';
  };

  const getThumbnailUrl = (song) => {
    if (song && song.youtube_id && /^[a-zA-Z0-9_-]{11}$/.test(song.youtube_id)) {
      return `https://i.ytimg.com/vi/${song.youtube_id}/hqdefault.jpg`;
    }
    return '';
  };

  const getMe = async () => {
    const data = await request('/api/auth/me');
    if (data.csrfToken) cachedCsrf = data.csrfToken;
    return data.user;
  };

  const login = (username, password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: { username, password },
    });

  const register = (username, password, confirmPassword) =>
    request('/api/auth/register', {
      method: 'POST',
      body: { username, password, confirmPassword },
    });

  const logout = () =>
    request('/api/auth/logout', { method: 'POST' });

  const listSongs = ({ q = '', category = 'all' } = {}) => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (category && category !== 'all') params.set('category', category);
    const qs = params.toString();
    return request(`/api/songs${qs ? `?${qs}` : ''}`).then((d) => d.songs || []);
  };

  const getSong = (id) =>
    request(`/api/songs/${encodeURIComponent(id)}`).then((d) => d.song);

  const recordPlay = (id) =>
    request(`/api/songs/${encodeURIComponent(id)}/play`, { method: 'POST' }).catch(() => null);

  const adminGetStats = () => request('/api/admin/stats');
  const adminListUsers = () => request('/api/admin/users').then((d) => d.users || []);
  const adminListSongs = ({ q = '', category = 'all' } = {}) => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (category && category !== 'all') params.set('category', category);
    const qs = params.toString();
    return request(`/api/admin/songs${qs ? `?${qs}` : ''}`).then((d) => d.songs || []);
  };
  const adminCreateSong = (payload) =>
    request('/api/admin/songs', { method: 'POST', body: payload }).then((d) => d.song);
  const adminUpdateSong = (id, payload) =>
    request(`/api/admin/songs/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }).then((d) => d.song);
  const adminDeleteSong = (id) =>
    request(`/api/admin/songs/${encodeURIComponent(id)}`, { method: 'DELETE' });
  const adminListMedia = () =>
    request('/api/admin/media').then((d) => d.files || []);

  const adminUploadMedia = async (file, onProgress) => {
    const token = await ensureCsrf();
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/admin/upload', true);
      xhr.withCredentials = true;
      if (token) xhr.setRequestHeader('X-CSRF-Token', token);

      if (xhr.upload && typeof onProgress === 'function') {
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            onProgress(Math.round((e.loaded / e.total) * 100));
          }
        });
      }

      xhr.addEventListener('load', () => {
        let data = null;
        try {
          data = JSON.parse(xhr.responseText);
        } catch {
          data = null;
        }
        if (xhr.status >= 200 && xhr.status < 300 && data) {
          resolve(data);
        } else {
          reject(new Error((data && data.error) || `อัปโหลดไม่สำเร็จ (${xhr.status})`));
        }
      });
      xhr.addEventListener('error', () => reject(new Error('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จระหว่างอัปโหลด')));
      xhr.addEventListener('abort', () => reject(new Error('ยกเลิกการอัปโหลดแล้ว')));

      const formData = new FormData();
      formData.append('file', file);
      xhr.send(formData);
    });
  };

  const formatBytes = (bytes) => {
    const n = Number(bytes) || 0;
    if (n <= 0) return '—';
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (isoOrSql) => {
    if (!isoOrSql) return '—';
    const normalized = String(isoOrSql).includes('T') ? isoOrSql : `${isoOrSql.replace(' ', 'T')}Z`;
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) return String(isoOrSql);
    return d.toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const formatDuration = (sec) => {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  window.MicmaAPI = {
    request,
    ensureCsrf,
    showToast,
    getCoverTheme,
    getThumbnailUrl,
    getMe,
    login,
    register,
    logout,
    listSongs,
    getSong,
    recordPlay,
    adminGetStats,
    adminListUsers,
    adminListSongs,
    adminCreateSong,
    adminUpdateSong,
    adminDeleteSong,
    adminListMedia,
    adminUploadMedia,
    formatBytes,
    formatDate,
    formatDuration,
  };
})();
