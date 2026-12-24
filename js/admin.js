(() => {
  const $ = (id) => document.getElementById(id);
  const api = window.MicmaAPI;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const triggerJelly = (el) => {
    if (!el || reducedMotion.matches) return;
    el.classList.remove('is-jelly');
    void el.offsetWidth;
    el.classList.add('is-jelly');
    window.setTimeout(() => el.classList.remove('is-jelly'), 540);
  };

  document.addEventListener('click', (e) => {
    const target = e.target.closest('button, .back-pill, .row-btn');
    if (target) triggerJelly(target);
  });

  const showMsg = (text, kind = 'ok') => {
    const el = $('formMsg');
    el.className = `form-msg is-${kind}`;
    el.textContent = text;
    el.hidden = false;
  };

  const hideMsg = () => {
    $('formMsg').hidden = true;
  };

  const extractYtPreviewId = (url) => {
    try {
      const parsed = new URL(url.trim());
      const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
      let id = '';
      if (host === 'youtu.be') id = parsed.pathname.split('/').filter(Boolean)[0] || '';
      else if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
        if (parsed.pathname === '/watch') id = parsed.searchParams.get('v') || '';
        else if (parsed.pathname.startsWith('/embed/')) id = parsed.pathname.slice(7).split('/')[0] || '';
        else if (parsed.pathname.startsWith('/shorts/')) id = parsed.pathname.slice(8).split('/')[0] || '';
      }
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : '';
    } catch {
      return '';
    }
  };

  const updatePreview = () => {
    const title = $('title').value.trim() || 'ชื่อเพลงของคุณ';
    const artist = $('artist').value.trim() || 'ชื่อศิลปิน';
    const ytUrl = $('youtubeUrl').value.trim();
    const mediaUrl = $('mediaUrl').value.trim();
    const ytId = extractYtPreviewId(ytUrl);

    const prevCover = $('prevCover');
    prevCover.className = 'cover c1';
    prevCover.textContent = '';

    if (ytId) {
      prevCover.classList.add('cover--img');
      const img = document.createElement('img');
      img.src = `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
      img.alt = title;
      prevCover.appendChild(img);
    } else {
      prevCover.textContent = $('title').value.trim() || 'ชื่อเพลง';
    }

    $('prevTitle').textContent = title;
    $('prevArtist').textContent = artist;
    $('prevCat').textContent = $('category').value;
    $('prevSource').textContent = ytId ? 'YouTube' : mediaUrl ? 'ไฟล์ MP4 ในเครื่อง' : 'ยังไม่ได้ระบุ';
  };

  ['title', 'artist', 'category', 'youtubeUrl', 'mediaUrl'].forEach((id) => {
    $(id).addEventListener('input', updatePreview);
    $(id).addEventListener('change', updatePreview);
  });

  const switchTab = (tab) => {
    const isSongs = tab === 'songs';
    $('panelSongs').hidden = !isSongs;
    $('panelUsers').hidden = isSongs;
    $('tabSongs').classList.toggle('is-active', isSongs);
    $('tabUsers').classList.toggle('is-active', !isSongs);
    $('tabSongs').setAttribute('aria-selected', String(isSongs));
    $('tabUsers').setAttribute('aria-selected', String(!isSongs));
  };

  $('tabSongs').addEventListener('click', () => switchTab('songs'));
  $('tabUsers').addEventListener('click', () => {
    switchTab('users');
    loadUsers();
  });

  let isUploading = false;

  // แยกชื่อเพลงและศิลปินจากชื่อไฟล์โดยอัตโนมัติ (ถ้าช่องยังว่างอยู่)
  const suggestMetaFromFilename = (rawName) => {
    const cleaned = String(rawName || '')
      .replace(/\.(mp4|webm|mp3|wav|ogg|m4a)$/i, '')
      .replace(/\[[^\]]*\]/g, '')
      .replace(/คาราโอเกะ/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const parts = cleaned.split(/\s+-\s+/);
    if (!$('title').value.trim() && parts[0]) {
      $('title').value = parts[0].trim();
    }
    if (!$('artist').value.trim() && parts[1]) {
      $('artist').value = parts[1].trim();
    }
  };

  const setMediaDisplay = (url, label = '') => {
    $('mediaUrl').value = url || '';
    if (url) {
      $('mediaDropTitle').textContent = label || url.replace(/^\/media\//, '');
      $('mediaDropMeta').textContent = `พร้อมใช้งาน: ${url}`;
      $('clearMediaBtn').hidden = false;
    } else {
      $('mediaDropTitle').textContent = 'กดเพื่อเลือกไฟล์จากเครื่อง หรือลากมาวางที่นี่';
      $('mediaDropMeta').textContent = 'รองรับไฟล์สูงสุด 200 MB · อัปโหลดเก็บลงโฟลเดอร์ media/ อัตโนมัติ';
      $('clearMediaBtn').hidden = true;
      $('existingMediaSelect').value = '';
      $('mediaFileInput').value = '';
    }
    updatePreview();
  };

  const loadMediaOptions = async () => {
    try {
      const files = await api.adminListMedia();
      const sel = $('existingMediaSelect');
      const currentVal = $('mediaUrl').value.trim();
      sel.textContent = '';

      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = files.length
        ? `หรือเลือกไฟล์ที่มีอยู่ในโฟลเดอร์ media/ (${files.length} ไฟล์)...`
        : 'ยังไม่มีไฟล์ในโฟลเดอร์ media/';
      sel.appendChild(placeholder);

      files.forEach((f) => {
        const opt = document.createElement('option');
        opt.value = f.media_url;
        opt.textContent = `${f.filename} (${api.formatBytes(f.size)})`;
        sel.appendChild(opt);
      });

      if (currentVal && files.some((f) => f.media_url === currentVal)) {
        sel.value = currentVal;
      }
    } catch {
      // ข้ามได้หากโหลดรายการไม่สำเร็จ
    }
  };

  const handleUploadFile = async (file) => {
    if (!file || isUploading) return;
    if (!/\.(mp4|webm|mp3|wav|ogg|m4a)$/i.test(file.name)) {
      showMsg('รองรับเฉพาะไฟล์ .mp4, .webm, .mp3, .wav, .ogg, .m4a', 'bad');
      return;
    }

    isUploading = true;
    $('saveBtn').disabled = true;
    $('uploadProgress').hidden = false;
    $('uploadProgressBar').style.width = '0%';
    $('uploadProgressText').textContent = 'กำลังอัปโหลด 0%';
    hideMsg();

    try {
      const result = await api.adminUploadMedia(file, (pct) => {
        $('uploadProgressBar').style.width = `${pct}%`;
        $('uploadProgressText').textContent = `กำลังอัปโหลด ${pct}%`;
      });
      $('uploadProgressBar').style.width = '100%';
      $('uploadProgressText').textContent = 'อัปโหลดเสร็จแล้ว!';
      suggestMetaFromFilename(result.originalName || file.name);
      setMediaDisplay(result.media_url, result.originalName || result.filename);
      await loadMediaOptions();
      showMsg(`อัปโหลด “${result.originalName || result.filename}” เรียบร้อยแล้ว กด “บันทึกเพลง” เพื่อเพิ่มเข้าคลังได้เลย`, 'ok');
    } catch (err) {
      showMsg(err.message || 'อัปโหลดไฟล์ไม่สำเร็จ', 'bad');
    } finally {
      isUploading = false;
      $('saveBtn').disabled = false;
      window.setTimeout(() => {
        $('uploadProgress').hidden = true;
      }, 1500);
    }
  };

  // ผูกปุ่มเลือกไฟล์และลากวาง
  const dropzone = $('mediaDropzone');
  const fileInput = $('mediaFileInput');
  dropzone.addEventListener('click', (e) => {
    if (e.target.closest('.dropzone-clear')) return;
    fileInput.click();
  });
  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener('change', () => {
    if (fileInput.files && fileInput.files[0]) {
      handleUploadFile(fileInput.files[0]);
    }
  });
  ['dragenter', 'dragover'].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add('is-drag');
    });
  });
  ['dragleave', 'drop'].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove('is-drag');
    });
  });
  dropzone.addEventListener('drop', (e) => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleUploadFile(file);
  });

  $('clearMediaBtn').addEventListener('click', () => setMediaDisplay(''));
  $('existingMediaSelect').addEventListener('change', (e) => {
    const val = e.target.value;
    if (!val) return;
    const filename = val.replace(/^\/media\//, '');
    suggestMetaFromFilename(filename);
    setMediaDisplay(val, filename);
    hideMsg();
  });

  const resetForm = () => {
    $('songForm').reset();
    $('editId').value = '';
    $('formHeading').textContent = 'เพิ่มเพลงใหม่';
    $('saveBtn').textContent = '＋ บันทึกเพลง';
    $('cancelEditBtn').hidden = true;
    setMediaDisplay('');
  };

  $('resetBtn').addEventListener('click', () => {
    resetForm();
    hideMsg();
  });
  $('cancelEditBtn').addEventListener('click', () => {
    resetForm();
    hideMsg();
  });

  const startEdit = (song) => {
    $('editId').value = String(song.id);
    $('title').value = song.title;
    $('artist').value = song.artist;
    $('category').value = song.category;
    $('youtubeUrl').value = song.youtube_url || '';
    setMediaDisplay(song.media_url || '');
    $('formHeading').textContent = `แก้ไขเพลง: ${song.title}`;
    $('saveBtn').textContent = 'บันทึกการแก้ไข';
    $('cancelEditBtn').hidden = false;
    updatePreview();
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  };

  const loadStats = async () => {
    const stats = await api.adminGetStats();
    $('statSongs').textContent = String(stats.songCount || 0);
    $('statPlays').textContent = String(stats.totalPlays || 0);
    $('statUsers').textContent = String(stats.userCount || 0);
    $('statAdmins').textContent = String(stats.adminCount || 0);
  };

  const loadSongs = async () => {
    const q = $('libSearch').value.trim();
    const category = $('libFilter').value;
    const songs = await api.adminListSongs({ q, category });

    const tbody = $('songTableBody');
    tbody.textContent = '';
    $('libEmpty').hidden = songs.length > 0;

    songs.forEach((song) => {
      const tr = document.createElement('tr');

      const tdSong = document.createElement('td');
      const cell = document.createElement('div');
      cell.className = 'table-song-cell';
      const cover = document.createElement('div');
      cover.className = `cover ${api.getCoverTheme(song)} table-cover`;
      const thumb = api.getThumbnailUrl(song);
      if (thumb) {
        cover.classList.add('cover--img');
        const img = document.createElement('img');
        img.src = thumb;
        img.alt = song.title;
        cover.appendChild(img);
      } else {
        cover.textContent = song.title;
      }
      const meta = document.createElement('div');
      const b = document.createElement('b');
      b.textContent = song.title;
      const small = document.createElement('small');
      small.textContent = song.artist;
      meta.append(b, small);
      cell.append(cover, meta);
      tdSong.appendChild(cell);

      const tdCat = document.createElement('td');
      const catTag = document.createElement('span');
      catTag.className = 'pill-tag';
      catTag.textContent = song.category;
      tdCat.appendChild(catTag);

      const tdSrc = document.createElement('td');
      const srcTag = document.createElement('span');
      srcTag.className = 'pill-tag pill-tag--audio';
      srcTag.textContent = song.youtube_id ? 'YouTube' : song.media_url ? 'MP4 ในเครื่อง' : '—';
      tdSrc.appendChild(srcTag);

      const tdPlays = document.createElement('td');
      tdPlays.textContent = `${Number(song.play_count) || 0} ครั้ง`;

      const tdDate = document.createElement('td');
      tdDate.textContent = api.formatDate(song.created_at);

      const tdAct = document.createElement('td');
      const actions = document.createElement('div');
      actions.className = 'row-actions';

      const singLink = document.createElement('a');
      singLink.className = 'row-btn row-btn--sing';
      singLink.href = `sing.html?id=${encodeURIComponent(song.id)}`;
      singLink.textContent = '▶ ร้อง';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'row-btn';
      editBtn.textContent = 'แก้ไข';
      editBtn.addEventListener('click', () => startEdit(song));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'row-btn row-btn--del';
      delBtn.textContent = 'ลบ';
      delBtn.addEventListener('click', async () => {
        if (!window.confirm(`ต้องการลบเพลง “${song.title}” ออกจากฐานข้อมูลใช่ไหม?`)) return;
        try {
          await api.adminDeleteSong(song.id);
          if ($('editId').value === String(song.id)) resetForm();
          await Promise.all([loadSongs(), loadStats()]);
          showMsg(`ลบเพลง “${song.title}” เรียบร้อยแล้ว`, 'ok');
        } catch (err) {
          showMsg(err.message || 'ลบเพลงไม่สำเร็จ', 'bad');
        }
      });

      actions.append(singLink, editBtn, delBtn);
      tdAct.appendChild(actions);
      tr.append(tdSong, tdCat, tdSrc, tdPlays, tdDate, tdAct);
      tbody.appendChild(tr);
    });
  };

  const loadUsers = async () => {
    const users = await api.adminListUsers();
    const tbody = $('userTableBody');
    tbody.textContent = '';
    $('userEmpty').hidden = users.length > 0;

    users.forEach((user) => {
      const tr = document.createElement('tr');
      const tdId = document.createElement('td');
      tdId.textContent = String(user.id);

      const tdUser = document.createElement('td');
      const b = document.createElement('b');
      b.textContent = user.username;
      tdUser.appendChild(b);

      const tdRole = document.createElement('td');
      const tag = document.createElement('span');
      tag.className = user.role === 'admin' ? 'pill-tag pill-tag--default' : 'pill-tag';
      tag.textContent = user.role === 'admin' ? 'แอดมิน' : 'สมาชิก';
      tdRole.appendChild(tag);

      const tdDate = document.createElement('td');
      tdDate.textContent = api.formatDate(user.created_at);

      tr.append(tdId, tdUser, tdRole, tdDate);
      tbody.appendChild(tr);
    });
  };

  $('libSearch').addEventListener('input', loadSongs);
  $('libFilter').addEventListener('change', loadSongs);

  $('songForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = $('editId').value.trim();
    const payload = {
      title: $('title').value.trim(),
      artist: $('artist').value.trim(),
      category: $('category').value,
      youtube_url: $('youtubeUrl').value.trim(),
      media_url: $('mediaUrl').value.trim(),
    };

    $('saveBtn').disabled = true;
    try {
      const saved = editId
        ? await api.adminUpdateSong(editId, payload)
        : await api.adminCreateSong(payload);
      resetForm();
      await Promise.all([loadSongs(), loadStats()]);
      showMsg(`${editId ? 'อัปเดต' : 'เพิ่ม'}เพลง “${saved.title}” ลงฐานข้อมูลเรียบร้อยแล้ว`, 'ok');
    } catch (err) {
      showMsg(err.message || 'บันทึกเพลงไม่สำเร็จ', 'bad');
    } finally {
      $('saveBtn').disabled = false;
    }
  });

  const init = async () => {
    updatePreview();
    try {
      const user = await api.getMe();
      if (!user) {
        $('adminGuard').hidden = false;
        $('guardTitle').textContent = 'กรุณาเข้าสู่ระบบก่อน';
        $('guardText').textContent = 'หน้านี้สำหรับผู้ดูแลระบบ (แอดมิน) เท่านั้น';
        return;
      }
      if (user.role !== 'admin') {
        $('adminGuard').hidden = false;
        $('guardTitle').textContent = 'ไม่มีสิทธิ์เข้าถึง (403)';
        $('guardText').textContent = `บัญชี “${user.username}” เป็นผู้ใช้ทั่วไป ไม่สามารถใช้งานหน้าแอดมินได้`;
        return;
      }
      $('accountLink').textContent = `${user.username} (แอดมิน)`;
      $('adminApp').hidden = false;
      await Promise.all([loadStats(), loadSongs(), loadUsers(), loadMediaOptions()]);
    } catch (err) {
      $('adminGuard').hidden = false;
      $('guardText').textContent = err.message || 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้';
    }
  };

  init();
})();
