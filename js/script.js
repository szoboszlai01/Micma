(() => {
  const $ = (id) => document.getElementById(id);
  const api = window.MicmaAPI;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = window.matchMedia('(hover: hover)');

  let songs = [];
  let activeCategory = 'all';
  let searchDebounce = null;

  const setCoverVisual = (el, song, extraClass = '') => {
    const theme = api ? api.getCoverTheme(song) : 'c1';
    el.className = `cover ${theme}${extraClass ? ` ${extraClass}` : ''}`;
    el.textContent = '';

    const thumb = api ? api.getThumbnailUrl(song) : '';
    if (thumb) {
      el.classList.add('cover--img');
      const img = document.createElement('img');
      img.src = thumb;
      img.alt = song.title;
      img.loading = 'lazy';
      img.addEventListener('error', () => {
        el.classList.remove('cover--img');
        el.textContent = song.title;
      }, { once: true });
      el.appendChild(img);
    } else {
      el.textContent = song.title;
    }
  };

  // แสดงสถานะบัญชีที่ล็อกอินอยู่ (ดึงจาก API /api/auth/me เท่านั้น)
  const renderAccountState = async () => {
    const btn = $('accountBtn');
    const nameEl = $('accountName');
    const headerAdminBtn = $('headerAdminBtn');
    const adminLink = $('adminFooterLink');
    try {
      const user = await api.getMe();
      if (!user) {
        btn.classList.remove('has-user');
        if (nameEl) {
          nameEl.textContent = '';
          nameEl.hidden = true;
        }
        if (headerAdminBtn) headerAdminBtn.hidden = true;
        btn.setAttribute('aria-label', 'เข้าสู่ระบบ / สมัครสมาชิก');
        btn.title = 'เข้าสู่ระบบ / สมัครสมาชิก';
        if (adminLink) adminLink.hidden = false;
        placePill(activeNavIndex, true);
        return;
      }
      const isAdmin = user.role === 'admin';
      const roleLabel = isAdmin ? 'แอดมิน' : 'สมาชิก';
      btn.classList.add('has-user');
      if (nameEl) {
        nameEl.textContent = user.username;
        nameEl.hidden = false;
      }
      if (headerAdminBtn) headerAdminBtn.hidden = !isAdmin;
      btn.setAttribute('aria-label', `${user.username} (${roleLabel})`);
      btn.title = `${user.username} · ${roleLabel}`;
      placePill(activeNavIndex, true);
    } catch {
      // ไม่แสดงข้อผิดพลาดรบกวนผู้ใช้หน้าแรก
    }
  };

  // แอนิเมชันเด้งดึ๋งและอนุภาคตัวโน้ต
  const triggerJelly = (el) => {
    if (!el || reducedMotion.matches) return;
    el.classList.remove('is-jelly');
    void el.offsetWidth;
    el.classList.add('is-jelly');
    window.setTimeout(() => el.classList.remove('is-jelly'), 560);
  };

  const spawnBurst = (x, y, count = 8) => {
    if (reducedMotion.matches) return;
    const glyphs = ['♪', '♫', '★', '♥', '✦'];
    const colors = ['#6B3320', '#FFB92E', '#E28D0E', '#C95A2B'];
    for (let i = 0; i < count; i++) {
      const span = document.createElement('span');
      span.className = 'burst-particle';
      span.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
      const angle = Math.random() * Math.PI * 2;
      const dist = 46 + Math.random() * 72;
      span.style.left = `${x}px`;
      span.style.top = `${y}px`;
      span.style.color = colors[Math.floor(Math.random() * colors.length)];
      span.style.fontSize = `${15 + Math.random() * 15}px`;
      span.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      span.style.setProperty('--dy', `${Math.sin(angle) * dist - 42}px`);
      span.style.setProperty('--rot', `${Math.random() * 110 - 55}deg`);
      document.body.appendChild(span);
      span.addEventListener('animationend', () => span.remove(), { once: true });
    }
  };

  const burstAtRect = (el, count = 8) => {
    if (!el) return;
    const r = el.getBoundingClientRect();
    spawnBurst(r.left + r.width / 2, r.top + r.height / 2, count);
  };

  const renderSongs = () => {
    const query = $('q').value.trim();
    const grid = $('songs');
    const empty = $('empty');
    grid.textContent = '';

    if (!songs.length) {
      empty.hidden = false;
      empty.textContent = '';
      if (query) {
        empty.textContent = `ไม่พบเพลง “${query}” ลองพิมพ์ชื่อศิลปินหรือคำที่สั้นลง`;
      } else if (activeCategory !== 'all') {
        empty.textContent = `ยังไม่มีเพลงในหมวด “${activeCategory}”`;
      } else {
        empty.append('ยังไม่มีเพลงในระบบ · ไปเพิ่มเพลงของคุณได้ที่ ');
        const link = document.createElement('a');
        link.href = 'pages/admin.html';
        link.className = 'inline-link';
        link.textContent = 'หลังบ้านแอดมิน →';
        empty.appendChild(link);
      }
      return;
    }

    empty.hidden = true;
    songs.forEach((song) => {
      const card = document.createElement('article');
      card.className = 'song-card';
      card.dataset.id = String(song.id);

      const badge = document.createElement('span');
      badge.className = 'song-badge';
      badge.textContent = song.youtube_id ? '♪ YouTube' : '♪ คาราโอเกะ';
      card.appendChild(badge);

      const cover = document.createElement('div');
      setCoverVisual(cover, song);

      const titleEl = document.createElement('b');
      titleEl.className = 'song-title';
      titleEl.textContent = song.title;

      const artistEl = document.createElement('small');
      artistEl.className = 'song-artist';
      artistEl.textContent = song.artist;

      const singLink = document.createElement('a');
      singLink.className = 'btn-primary btn-sing';
      singLink.href = `pages/sing.html?id=${encodeURIComponent(song.id)}`;
      singLink.textContent = '▶ ร้องเพลง';

      card.addEventListener('click', (e) => {
        if (e.target.closest('.btn-sing')) return;
        burstAtRect(card, 6);
        singLink.click();
      });

      if (canHover.matches) {
        card.addEventListener('pointermove', (e) => {
          if (reducedMotion.matches || e.pointerType !== 'mouse') return;
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          card.style.setProperty('--ry', `${px * 12}deg`);
          card.style.setProperty('--rx', `${-py * 10}deg`);
        });
        card.addEventListener('pointerleave', () => {
          card.style.setProperty('--rx', '0deg');
          card.style.setProperty('--ry', '0deg');
        });
      }

      card.append(cover, titleEl, artistEl, singLink);
      grid.appendChild(card);
    });
  };

  const renderRecommendations = (allSongs) => {
    const recGrid = $('recGrid');
    const recEmpty = $('recEmpty');
    recGrid.textContent = '';

    const picks = allSongs.slice(0, 6);
    recEmpty.hidden = picks.length > 0;
    picks.forEach((song) => {
      const link = document.createElement('a');
      link.className = 'rec-tile';
      link.href = `pages/sing.html?id=${encodeURIComponent(song.id)}`;
      link.setAttribute('aria-label', `ร้องเพลง ${song.title}`);

      const cover = document.createElement('span');
      setCoverVisual(cover, song);
      link.appendChild(cover);
      recGrid.appendChild(link);
    });
  };

  const renderRanking = (allSongs) => {
    const rankList = $('rankList');
    const rankEmpty = $('rankEmpty');
    rankList.textContent = '';

    const top = [...allSongs]
      .sort((a, b) => (Number(b.play_count) || 0) - (Number(a.play_count) || 0))
      .slice(0, 3);
    rankEmpty.hidden = top.length > 0;

    top.forEach((song, idx) => {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.className = 'rank-item';
      link.href = `pages/sing.html?id=${encodeURIComponent(song.id)}`;

      const num = document.createElement('span');
      num.className = `rank-num rank-num--${idx + 1}`;
      num.textContent = String(idx + 1);

      const cover = document.createElement('span');
      setCoverVisual(cover, song, 'rank-cover');

      const info = document.createElement('span');
      info.className = 'rank-info';
      const b = document.createElement('b');
      b.textContent = song.title;
      const small = document.createElement('small');
      small.textContent = song.artist;
      info.append(b, small);

      link.append(num, cover, info);
      if (idx === 0) {
        const hot = document.createElement('span');
        hot.className = 'rank-hot';
        hot.setAttribute('aria-hidden', 'true');
        hot.textContent = '🔥';
        link.appendChild(hot);
      }

      li.appendChild(link);
      rankList.appendChild(li);
    });
  };

  const loadSongsFromServer = async ({ updateSideSections = false } = {}) => {
    try {
      const q = $('q').value.trim();
      songs = await api.listSongs({ q, category: activeCategory });
      renderSongs();
      if (updateSideSections) {
        renderRecommendations(songs);
        renderRanking(songs);
      }
    } catch (err) {
      const empty = $('empty');
      empty.hidden = false;
      empty.textContent = err.message || 'ไม่สามารถโหลดรายการเพลงจากเซิร์ฟเวอร์ได้';
    }
  };

  // หมวดหมู่และค้นหา (เรียก API จริงจาก SQLite)
  const chips = Array.from(document.querySelectorAll('.chips .chip'));
  const selectCategory = (cat) => {
    activeCategory = cat;
    chips.forEach((c) => {
      const active = (c.dataset.cat || 'all') === cat;
      c.classList.toggle('is-active', active);
      c.setAttribute('aria-pressed', String(active));
    });
  };

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      selectCategory(chip.dataset.cat || 'all');
      loadSongsFromServer();
      burstAtRect(chip, 5);
    });
  });

  $('q').addEventListener('input', () => {
    window.clearTimeout(searchDebounce);
    searchDebounce = window.setTimeout(() => loadSongsFromServer(), 180);
  });

  $('searchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    loadSongsFromServer();
    $('hits').scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  });

  $('headerSearchBtn').addEventListener('click', () => {
    $('q').focus({ preventScroll: false });
    $('q').scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
  });

  $('viewAllHits').addEventListener('click', (e) => {
    e.preventDefault();
    $('q').value = '';
    selectCategory('all');
    loadSongsFromServer({ updateSideSections: true });
    $('hits').scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  });

  $('viewAllRec').addEventListener('click', (e) => {
    e.preventDefault();
    api.showToast('เร็ว ๆ นี้ — ระบบเพลงแนะนำส่วนบุคคลกำลังพัฒนา');
  });

  // เมนูที่ยังไม่เปิดใช้งานให้แจ้ง "เร็ว ๆ นี้"
  document.querySelectorAll('[data-soon]').forEach((el) => {
    el.addEventListener('click', (e) => {
      const label = el.dataset.soon || 'ฟีเจอร์นี้';
      api.showToast(`เร็ว ๆ นี้ — ${label}`);
      if (el.getAttribute('href') === '#') e.preventDefault();
    });
  });

  // เด้งดึ๋งเมื่อคลิก + เอียงแบนเนอร์ตามเมาส์
  document.addEventListener('click', (e) => {
    const target = e.target.closest('button, .main-nav a, .section-link, .song-card, .rank-item, .hero-banner');
    if (target) triggerJelly(target);
  });

  const banner = $('heroBanner');
  if (canHover.matches) {
    banner.addEventListener('pointermove', (e) => {
      if (reducedMotion.matches || e.pointerType !== 'mouse') return;
      const r = banner.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      banner.style.transform = `perspective(1100px) rotateY(${px * 4}deg) rotateX(${-py * 3}deg) scale(1.008)`;
    });
    banner.addEventListener('pointerleave', () => {
      banner.style.transform = '';
    });
  }

  // แถบสีน้ำผึ้งเลื่อนตามเมนูที่เลือกและ Scroll Spy
  const navLinks = Array.from(document.querySelectorAll('.main-nav a'));
  const navPill = document.querySelector('.nav-pill');
  const sectionIds = ['home', 'cats', 'hits', 'fav', 'hist'];
  let activeNavIndex = -1;
  let scrollLocked = false;

  const placePill = (index, instant = false) => {
    const link = navLinks[index];
    if (!link || !navPill) return;
    if (instant || reducedMotion.matches) navPill.style.transition = 'none';
    navPill.style.left = `${link.offsetLeft}px`;
    navPill.style.top = `${link.offsetTop}px`;
    navPill.style.width = `${link.offsetWidth}px`;
    navPill.style.height = `${link.offsetHeight}px`;
    navPill.style.opacity = '1';
    if (instant || reducedMotion.matches) {
      void navPill.offsetWidth;
      navPill.style.transition = '';
    }
  };

  const setActiveNav = (index, instant = false) => {
    if (index === activeNavIndex && !instant) return;
    activeNavIndex = index;
    navLinks.forEach((link, i) => {
      const active = i === index;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    placePill(index, instant);
  };

  const updateScrollSpy = () => {
    if (scrollLocked) return;
    const threshold = window.innerHeight * 0.34;
    let current = 0;
    sectionIds.forEach((id, idx) => {
      const el = $(id);
      if (el && el.getBoundingClientRect().top <= threshold) current = idx;
    });
    if (window.scrollY < 40) current = 0;
    else if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      current = sectionIds.length - 1;
    }
    setActiveNav(current);
  };

  let rafPending = false;
  window.addEventListener('scroll', () => {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      updateScrollSpy();
    });
  }, { passive: true });
  ['wheel', 'touchmove', 'keydown'].forEach((ev) => window.addEventListener(ev, () => { scrollLocked = false; }, { passive: true }));
  navLinks.forEach((link, i) => link.addEventListener('click', () => { scrollLocked = true; setActiveNav(i); }));
  window.addEventListener('resize', () => placePill(activeNavIndex, true));

  const init = async () => {
    setActiveNav(0, true);
    updateScrollSpy();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => placePill(activeNavIndex, true));
    }
    await Promise.all([
      renderAccountState(),
      loadSongsFromServer({ updateSideSections: true }),
    ]);
  };

  init();
})();
