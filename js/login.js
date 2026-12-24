(() => {
  const $ = (id) => document.getElementById(id);
  const api = window.MicmaAPI;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const msg = $('msg');

  let currentUser = null;

  const EYE_OPEN =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_CLOSED =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 6.1A9.7 9.7 0 0112 6c6.4 0 10 6 10 6a17 17 0 01-3.1 3.8M6.5 7.6C3.9 9.3 2 12 2 12s3.6 6 10 6c1.5 0 2.8-.3 4-.8"/></svg>';

  document.querySelectorAll('.eye-btn').forEach((btn) => {
    btn.innerHTML = EYE_OPEN;
    btn.addEventListener('click', () => {
      const input = $(btn.dataset.t);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.innerHTML = show ? EYE_CLOSED : EYE_OPEN;
      btn.setAttribute('aria-label', show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน');
    });
  });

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

  const renderSessionState = () => {
    const box = $('sessionBox');
    const tabs = $('authTabs');
    if (currentUser) {
      box.hidden = false;
      tabs.hidden = true;
      $('login').hidden = true;
      $('signup').hidden = true;
      $('sessionText').textContent = `เข้าสู่ระบบในชื่อ ${currentUser.username} (${currentUser.role === 'admin' ? 'แอดมิน' : 'สมาชิก'})`;
      $('sessionAdminLink').hidden = currentUser.role !== 'admin';
      return true;
    }
    box.hidden = true;
    tabs.hidden = false;
    return false;
  };

  $('logoutBtn').addEventListener('click', async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    currentUser = null;
    msg.hidden = true;
    renderSessionState();
    showTab('login');
  });

  const showTab = (tab) => {
    if (currentUser) return;
    const isLogin = tab === 'login';
    $('login').hidden = !isLogin;
    $('signup').hidden = isLogin;
    $('t-login').setAttribute('aria-selected', String(isLogin));
    $('t-signup').setAttribute('aria-selected', String(!isLogin));
    msg.hidden = true;
    try {
      window.history.replaceState(null, '', `#${tab}`);
    } catch {
      // ข้ามได้
    }
  };

  $('t-login').addEventListener('click', () => showTab('login'));
  $('t-signup').addEventListener('click', () => showTab('signup'));
  document.querySelectorAll('[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => showTab(btn.dataset.go));
  });

  const setErr = (id, text) => {
    const errEl = document.querySelector(`.field-err[data-for="${id}"]`);
    const input = $(id);
    const pill = input.closest('.input-pill');
    if (errEl) errEl.textContent = text || '';
    if (pill) pill.classList.toggle('is-bad', Boolean(text));
    return !text;
  };

  const showMsg = (text, isOk = true, includeHomeLink = false) => {
    msg.className = isOk ? 'auth-msg is-ok' : 'auth-msg';
    msg.textContent = text;
    if (includeHomeLink) {
      const link = document.createElement('a');
      link.href = currentUser && currentUser.role === 'admin' ? 'admin.html' : '../index.html';
      link.className = 'auth-msg-link';
      link.textContent = currentUser && currentUser.role === 'admin' ? 'ไปหน้าแอดมิน →' : 'กลับหน้าแรก →';
      msg.append(' ', link);
    }
    msg.hidden = false;
  };

  const usernameRe = /^[a-zA-Z0-9._-]{3,32}$/;

  $('login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = $('lu').value.trim();
    const password = $('lp').value;
    const okUser = setErr('lu', usernameRe.test(username) ? '' : 'กรุณากรอกชื่อผู้ใช้ให้ถูกต้อง (3–32 ตัว)');
    const okPass = setErr('lp', password ? '' : 'กรุณากรอกรหัสผ่าน');
    if (!okUser || !okPass) return;

    $('loginSubmit').disabled = true;
    try {
      const res = await api.login(username, password);
      currentUser = res.user;
      renderSessionState();
      showMsg(`ยินดีต้อนรับกลับมา ${currentUser.username} 🎤`, true, true);
    } catch (err) {
      showMsg(err.message || 'เข้าสู่ระบบไม่สำเร็จ', false);
    } finally {
      $('loginSubmit').disabled = false;
    }
  });

  $('signup').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = $('su').value.trim();
    const password = $('sp').value;
    const confirmPassword = $('sc').value;

    const checks = [
      setErr('su', usernameRe.test(username) ? '' : 'ใช้ได้เฉพาะ a-z, 0-9, ., _, - ยาว 3–32 ตัว'),
      setErr('sp', password.length >= 8 ? '' : 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร'),
      setErr('sc', confirmPassword === password && password ? '' : 'รหัสผ่านไม่ตรงกัน'),
      (() => {
        const agreed = $('st').checked;
        document.querySelector('.field-err[data-for="st"]').textContent = agreed
          ? ''
          : 'กรุณายอมรับข้อตกลงก่อนสมัคร';
        return agreed;
      })(),
    ];
    if (!checks.every(Boolean)) return;

    $('signupSubmit').disabled = true;
    try {
      const res = await api.register(username, password, confirmPassword);
      currentUser = res.user;
      renderSessionState();
      showMsg(`สมัครสมาชิกสำเร็จ ยินดีต้อนรับ ${currentUser.username} 🎶`, true, true);
    } catch (err) {
      showMsg(err.message || 'สมัครสมาชิกไม่สำเร็จ', false);
    } finally {
      $('signupSubmit').disabled = false;
    }
  });

  document.querySelectorAll('.input-pill input').forEach((input) => {
    input.addEventListener('input', () => setErr(input.id, ''));
  });

  $('fg').addEventListener('click', (e) => {
    e.preventDefault();
    showMsg('เร็ว ๆ นี้ — ระบบรีเซ็ตรหัสผ่านยังไม่เปิดใช้งาน', false);
  });

  $('termsLink').addEventListener('click', (e) => {
    e.preventDefault();
    api.showToast('เร็ว ๆ นี้ — หน้าข้อตกลงการใช้งาน');
  });

  $('privacyLink').addEventListener('click', (e) => {
    e.preventDefault();
    api.showToast('เร็ว ๆ นี้ — หน้านโยบายความเป็นส่วนตัว');
  });

  const syncRoute = () => {
    if (renderSessionState()) return;
    showTab(window.location.hash === '#signup' ? 'signup' : 'login');
  };

  const init = async () => {
    try {
      currentUser = await api.getMe();
    } catch {
      currentUser = null;
    }
    syncRoute();
  };

  window.addEventListener('hashchange', syncRoute);
  init();
})();
