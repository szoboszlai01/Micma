(() => {
  const $ = (id) => document.getElementById(id);
  const api = window.MicmaAPI;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const videoEl = $('videoPlayer');
  const youtubeFrame = $('youtubeFrame');

  let SONGS = [];
  let index = 0;
  let activeMode = 'none'; // 'youtube' | 'video' | 'none'
  let elapsed = 0;
  let realDuration = 0;
  let maxReachedTime = 0;
  let allowRestart = false;
  let isPlaying = false;
  let rafId = null;
  let scoreTimer = null;

  const formatTime = (sec) => (api ? api.formatDuration(sec) : '00:00');

  const triggerJelly = (el) => {
    if (!el || reducedMotion.matches) return;
    el.classList.remove('is-jelly');
    void el.offsetWidth;
    el.classList.add('is-jelly');
    window.setTimeout(() => el.classList.remove('is-jelly'), 540);
  };

  document.addEventListener('click', (e) => {
    const target = e.target.closest('button, .back-pill');
    if (target) triggerJelly(target);
  });

  const renderProgress = () => {
    if (activeMode !== 'video') return;
    const total = realDuration > 0 ? realDuration : 1;
    const pct = Math.min(100, (elapsed / total) * 100);
    $('fl').style.width = `${pct}%`;
    $('pb').setAttribute('aria-valuenow', String(Math.round(pct)));
    $('cur').textContent = formatTime(elapsed);
    $('tot').textContent = formatTime(realDuration);
  };

  const tick = () => {
    if (!isPlaying || activeMode !== 'video') return;
    if (!videoEl.paused) {
      if (videoEl.currentTime < maxReachedTime - 0.5) {
        videoEl.currentTime = maxReachedTime;
      } else {
        elapsed = videoEl.currentTime;
        if (elapsed > maxReachedTime) maxReachedTime = elapsed;
      }
    }
    renderProgress();
    rafId = window.requestAnimationFrame(tick);
  };

  const startLocalVideo = () => {
    window.cancelAnimationFrame(rafId);
    const playPromise = videoEl.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          isPlaying = true;
          $('autoplayBtn').hidden = true;
          rafId = window.requestAnimationFrame(tick);
        })
        .catch(() => {
          isPlaying = false;
          $('autoplayBtn').hidden = false;
        });
    }
  };

  const showResult = () => {
    const score = 70 + Math.floor(Math.random() * 31);
    const stars = score >= 90 ? 5 : score >= 80 ? 4 : 3;
    const message =
      score >= 90
        ? 'สุดยอด! เสียงทองสุดๆ'
        : score >= 80
          ? 'เก่งมาก! ร้องได้ใจเลย'
          : 'ไม่เลวเลย! ร้องต่ออีกนิดจะเทพ';

    $('rst').textContent = '★★★★★'.slice(0, stars) + '☆☆☆☆☆'.slice(0, 5 - stars);
    $('rmsg').textContent = message;
    $('res').hidden = false;
    $('rsc').textContent = '0';

    window.clearInterval(scoreTimer);
    if (reducedMotion.matches) {
      $('rsc').textContent = String(score);
      return;
    }

    let current = 0;
    scoreTimer = window.setInterval(() => {
      current = Math.min(score, current + 3);
      $('rsc').textContent = String(current);
      if (current >= score) window.clearInterval(scoreTimer);
    }, 30);
  };

  const guardNoRewind = () => {
    if (activeMode !== 'video' || allowRestart) return;
    if (videoEl.currentTime < maxReachedTime - 0.35) {
      videoEl.currentTime = maxReachedTime;
    } else if (videoEl.currentTime > maxReachedTime) {
      maxReachedTime = videoEl.currentTime;
    }
  };

  if (videoEl) {
    videoEl.addEventListener('contextmenu', (e) => e.preventDefault());
    videoEl.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
        realDuration = videoEl.duration;
        renderProgress();
      }
    });
    videoEl.addEventListener('play', () => {
      if (activeMode !== 'video') return;
      $('autoplayBtn').hidden = true;
      isPlaying = true;
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(tick);
    });
    videoEl.addEventListener('pause', () => {
      if (activeMode !== 'video') return;
      isPlaying = false;
      window.cancelAnimationFrame(rafId);
      elapsed = Math.max(maxReachedTime, videoEl.currentTime);
      renderProgress();
    });
    videoEl.addEventListener('seeking', guardNoRewind);
    videoEl.addEventListener('timeupdate', () => {
      if (activeMode !== 'video') return;
      guardNoRewind();
      if (!isPlaying) {
        elapsed = Math.max(maxReachedTime, videoEl.currentTime);
        renderProgress();
      }
    });
    videoEl.addEventListener('ended', () => {
      if (activeMode !== 'video') return;
      isPlaying = false;
      window.cancelAnimationFrame(rafId);
      elapsed = realDuration;
      maxReachedTime = realDuration;
      renderProgress();
      showResult();
    });
  }

  // บล็อกปุ่มลัดหยุดหรือย้อนวิดีโอในโหมด MP4
  document.addEventListener('keydown', (e) => {
    if (activeMode !== 'video') return;
    if (e.target.closest('input, textarea, select')) return;
    if (['ArrowLeft', 'Home', 'j', 'J', 'k', 'K', ' ', 'MediaPlayPause'].includes(e.key)) {
      e.preventDefault();
    }
  });

  const cleanupMedia = () => {
    window.cancelAnimationFrame(rafId);
    window.clearInterval(scoreTimer);
    isPlaying = false;
    activeMode = 'none';
    elapsed = 0;
    realDuration = 0;
    maxReachedTime = 0;
    allowRestart = false;

    youtubeFrame.src = 'about:blank';
    $('youtubeStage').hidden = true;

    videoEl.pause();
    videoEl.removeAttribute('src');
    videoEl.load();
    $('videoStage').hidden = true;
    $('autoplayBtn').hidden = true;
    $('localProgressWrap').hidden = true;
    $('res').hidden = true;
  };

  const setCoverVisual = (el, song) => {
    const theme = api ? api.getCoverTheme(song) : 'c1';
    el.className = `cover ${theme} track-cover`;
    el.textContent = '';
    const thumb = api ? api.getThumbnailUrl(song) : '';
    if (thumb) {
      el.classList.add('cover--img');
      const img = document.createElement('img');
      img.src = thumb;
      img.alt = song.title;
      img.addEventListener('error', () => {
        el.classList.remove('cover--img');
        el.textContent = song.title;
      }, { once: true });
      el.appendChild(img);
    } else {
      el.textContent = song.title;
    }
  };

  const loadSong = (nextIdx) => {
    if (!SONGS.length) return;
    index = (nextIdx + SONGS.length) % SONGS.length;
    const song = SONGS[index];
    cleanupMedia();

    if (api) api.recordPlay(song.id);

    $('ti').textContent = song.title;
    $('ar').textContent = `${song.artist} · ${song.category}`;
    setCoverVisual($('cv'), song);
    $('singWrap').classList.add('is-video-mode');

    if (song.youtube_id && /^[a-zA-Z0-9_-]{11}$/.test(song.youtube_id)) {
      activeMode = 'youtube';
      $('youtubeStage').hidden = false;
      youtubeFrame.src = `https://www.youtube-nocookie.com/embed/${song.youtube_id}?autoplay=1&rel=0&modestbranding=1`;
    } else if (
      song.media_url &&
      song.media_url.startsWith('/media/') &&
      !song.media_url.includes('..') &&
      !song.media_url.includes('\\') &&
      /\.(mp4|webm|mp3|wav|ogg|m4a)$/i.test(song.media_url)
    ) {
      activeMode = 'video';
      $('videoStage').hidden = false;
      $('localProgressWrap').hidden = false;
      videoEl.src = encodeURI(song.media_url);
      renderProgress();
      startLocalVideo();
    }

    Array.from($('pick').children).forEach((btn, k) => {
      btn.setAttribute('aria-pressed', String(k === index));
    });

    try {
      const nextUrl = `${window.location.pathname}?id=${encodeURIComponent(song.id)}`;
      window.history.replaceState(null, '', nextUrl);
    } catch {
      // ignore
    }
  };

  $('autoplayBtn').addEventListener('click', () => {
    $('autoplayBtn').hidden = true;
    startLocalVideo();
  });

  $('rag').addEventListener('click', () => {
    window.clearInterval(scoreTimer);
    $('res').hidden = true;
    allowRestart = true;
    maxReachedTime = 0;
    elapsed = 0;
    videoEl.currentTime = 0;
    allowRestart = false;
    startLocalVideo();
  });

  $('rnx').addEventListener('click', () => loadSong(index + 1));

  // สร้างพื้นหลังตัวโน้ตลอยและแถบอีควอไลเซอร์
  const initBackground = () => {
    const bg = $('bg');
    const glyphs = ['♪', '♫', '★', '✦', '♬'];
    for (let k = 0; k < 18; k++) {
      const el = document.createElement('span');
      el.className = 'note';
      el.textContent = glyphs[k % glyphs.length];
      el.style.left = `${Math.random() * 96}%`;
      el.style.fontSize = `${20 + Math.random() * 30}px`;
      el.style.color = k % 3 === 0 ? 'var(--color-lyric-sung)' : 'var(--color-honey)';
      el.style.setProperty('--d', `${14 + Math.random() * 14}s`);
      el.style.setProperty('--w', `-${Math.random() * 20}s`);
      el.style.setProperty('--x', `${Math.random() * 120 - 60}px`);
      el.style.setProperty('--y', `${Math.random() * 80}%`);
      bg.appendChild(el);
    }
    const eq = document.createElement('div');
    eq.className = 'eq-strip';
    for (let k = 0; k < 36; k++) {
      const bar = document.createElement('i');
      bar.style.setProperty('--h', `${30 + Math.random() * 60}px`);
      bar.style.setProperty('--w', `-${Math.random() * 1.2}s`);
      eq.appendChild(bar);
    }
    bg.appendChild(eq);
  };

  // ค้นหาเพลงแบบดรอปดาวน์
  const searchInput = $('q');
  const dropdown = $('sr');
  let firstMatch = -1;

  const chooseSong = (k) => {
    dropdown.hidden = true;
    searchInput.value = '';
    searchInput.blur();
    firstMatch = -1;
    loadSong(k);
  };

  searchInput.addEventListener('input', () => {
    const query = searchInput.value.trim().toLowerCase();
    dropdown.textContent = '';
    if (!query) {
      dropdown.hidden = true;
      $('qe').hidden = true;
      firstMatch = -1;
      return;
    }
    firstMatch = -1;
    SONGS.forEach((song, k) => {
      if (!`${song.title} ${song.artist} ${song.category}`.toLowerCase().includes(query)) return;
      if (firstMatch < 0) firstMatch = k;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'option');
      const cover = document.createElement('span');
      cover.className = `cover ${api.getCoverTheme(song)}`;
      const info = document.createElement('span');
      const title = document.createElement('b');
      title.textContent = song.title;
      const artist = document.createElement('small');
      artist.textContent = song.artist;
      info.append(title, artist);
      const go = document.createElement('span');
      go.className = 'go-label';
      go.textContent = '▶ เลือก';
      btn.append(cover, info, go);
      btn.addEventListener('click', () => chooseSong(k));
      dropdown.appendChild(btn);
    });
    dropdown.hidden = !dropdown.children.length;
    $('qe').hidden = dropdown.children.length > 0;
  });

  $('stageSearchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (firstMatch >= 0) chooseSong(firstMatch);
  });

  const init = async () => {
    initBackground();
    try {
      SONGS = await api.listSongs();
    } catch {
      SONGS = [];
    }

    if (!SONGS.length) {
      $('stageEmpty').hidden = false;
      $('stageMain').hidden = true;
      return;
    }

    $('stageEmpty').hidden = true;
    $('stageMain').hidden = false;

    const picker = $('pick');
    picker.textContent = '';
    SONGS.forEach((song, k) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', 'false');
      const thumb = document.createElement('span');
      thumb.className = `cover ${api.getCoverTheme(song)}`;
      btn.append(thumb, document.createTextNode(song.title));
      btn.addEventListener('click', () => loadSong(k));
      picker.appendChild(btn);
    });

    const params = new URLSearchParams(window.location.search);
    const idParam = Number(params.get('id'));
    const startIdx = idParam > 0 ? Math.max(0, SONGS.findIndex((s) => Number(s.id) === idParam)) : 0;
    loadSong(startIdx);
  };

  init();
})();
