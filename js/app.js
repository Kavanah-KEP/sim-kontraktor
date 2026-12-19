/* ═══════════════════════════════════════════════════════════════
   Pembungkus aplikasi SIM Kontraktor (PWA) — v1.3
   • Memuat Web App GAS yang SAMA (URL /exec) di layar penuh.
   • Tidak menyimpan data proyek/keuangan apa pun — login & data tetap
     ditangani aplikasi GAS seperti biasa.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var cfg = window.SIMK_CONFIG || {};
  var EXEC_URL = String(cfg.EXEC_URL || '').trim();
  // Hanya alamat Web App resmi Google yang diterima (mencegah salah tempel / alamat asing)
  var URL_OK = /^https:\/\/script\.google\.com\/(a\/macros\/[A-Za-z0-9.-]+|macros)\/s\/[A-Za-z0-9_-]{20,}\/exec$/;

  var $ = function (id) { return document.getElementById(id); };
  var splash = $('splash'), wrap = $('frameWrap');
  var loaded = false, frame = null;

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  }
  function hideSplash() { splash.classList.add('fade'); setTimeout(function () { splash.classList.add('hidden'); }, 400); }
  function show(id) { $(id).classList.remove('hidden'); }
  function hide(id) { $(id).classList.add('hidden'); }

  // ── 1. Muat aplikasi ───────────────────────────────────────────
  function loadApp() {
    hide('offline');
    if (!navigator.onLine) { hideSplash(); show('offline'); return; }
    if (!snapShown && !loginShown) splash.classList.remove('hidden', 'fade');
    $('splashMsg').textContent = 'Memuat aplikasi…';
    loaded = false;
    if (frame) frame.remove();
    frame = document.createElement('iframe');
    frame.title = cfg.APP_NAME || 'SIM Kontraktor';
    // izin kamera (foto progres), lokasi, unduh berkas, layar penuh — diteruskan ke aplikasi
    frame.setAttribute('allow', 'camera; microphone; geolocation; clipboard-read; clipboard-write; fullscreen; web-share');
    frame.setAttribute('allowfullscreen', '');
    frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    frame.addEventListener('load', function () { loaded = true; hideSplash(); });
    frame.src = EXEC_URL;
    wrap.appendChild(frame);
    // koneksi lambat: beri tahu, lalu tetap tampilkan aplikasi
    setTimeout(function () { if (!loaded) $('splashMsg').textContent = 'Koneksi lambat, mohon tunggu…'; }, 8000);
    setTimeout(function () { if (!loaded) { hideSplash(); hideSnap(); hideLogin(); } }, 20000);
  }

  // v1.1: aplikasi di dalam memberi sinyal "siap" begitu tampilannya muncul → layar pembuka ditutup
  // tanpa menunggu seluruh grafik, font, dan foto selesai dimuat.
  var lastState = '', appOn = false;
  window.addEventListener('message', function (e) {
    var host = '';
    try { host = new URL(e.origin).hostname; } catch (x) { return; }
    if (!/\.googleusercontent\.com$/.test(host) && host !== 'script.google.com') return;
    var d = e.data || {};
    if (d.simk === 'ready') {
      loaded = true; hideSplash(); hideSnap();
      if (d.state === 'login') {
        clearSnap();                                   // sudah logout / sesi habis → jangan tampilkan salinan lagi
        appOn = false;
        handoffLogin(e.source, e.origin);              // v1.3: teruskan isian form masuk instan ke aplikasi
      } else {
        appOn = true; markSeen();
        hideLogin(true);
      }
      lastState = d.state;
    } else if (d.simk === 'snapshot' && typeof d.html === 'string' && d.html.length < 400000) {
      if (lastState === 'login') lsSet('simk_login_at', String(Date.now()));   // baru saja masuk
      lastState = 'app'; appOn = true; markSeen();
      if (d.persist === false) clearSnap(); else saveSnap(d);
    } else if (d.simk === 'loginsnap' && typeof d.html === 'string' && d.html.length < 200000 && typeof d.css === 'string' && d.css.length < 600000) {
      saveLoginSnap(d);
    }
  });

  // ── v1.2: salinan tampilan aplikasi (dikirim oleh aplikasi sendiri; tanpa data bisnis) ──
  var snapShown = false;
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { /* abaikan */ } }
  function attr(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function saveSnap(d) {
    var body = { html: d.html, theme: d.theme === 'dark' ? 'dark' : 'light', rootStyle: String(d.rootStyle || '').slice(0, 2000), bodyClass: String(d.bodyClass || '').slice(0, 300) };
    lsSet('simk_snap', JSON.stringify(body));
    if (Array.isArray(d.links) && typeof d.css === 'string' && d.css.length < 600000) {
      var links = d.links.filter(function (h) { return /^https:\/\/(cdn\.jsdelivr\.net|fonts\.googleapis\.com)\//.test(h); });
      lsSet('simk_snap_head', JSON.stringify({ links: links, css: d.css }));
    }
  }
  function clearSnap() { lsDel('simk_snap'); lsDel('simk_snap_head'); }
  function showSnap() {
    var s = null, h = null;
    try { s = JSON.parse(lsGet('simk_snap') || 'null'); h = JSON.parse(lsGet('simk_snap_head') || 'null'); } catch (e) { return false; }
    if (!s || !h || !s.html) return false;
    var doc = '<!DOCTYPE html><html lang="id" data-theme="' + attr(s.theme) + '" data-bs-theme="' + attr(s.theme) + '" style="' + attr(s.rootStyle) + '"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">' +
      h.links.map(function (l) { return '<link rel="stylesheet" href="' + attr(l) + '">'; }).join('') +
      '<style>' + String(h.css).replace(/<\/style/gi, '<\\/style') + '</style></head><body class="' + attr(s.bodyClass) + '">' + s.html + '</body></html>';
    var f = document.createElement('iframe');
    f.setAttribute('sandbox', '');               // tanpa skrip, tanpa akses apa pun — hanya gambar tampilan
    f.setAttribute('tabindex', '-1');
    f.title = 'Memuat';
    f.srcdoc = doc;
    var w = $('snapWrap'); w.innerHTML = ''; w.appendChild(f);
    w.classList.remove('hidden', 'fade');
    snapShown = true;
    splash.classList.add('hidden');
    setTimeout(hideSnap, 25000);                  // pengaman bila aplikasi tidak merespons
    return true;
  }
  function hideSnap() {
    if (!snapShown) return; snapShown = false;
    var w = $('snapWrap'); w.classList.add('fade');
    setTimeout(function () { w.classList.add('hidden'); w.innerHTML = ''; }, 300);
  }

  // ── v1.3: HALAMAN MASUK INSTAN ─────────────────────────────────
  // Salinan halaman masuk (hanya logo, nama perusahaan & foto). Form-nya langsung bisa diketik;
  // begitu aplikasi asli siap, isian diteruskan ke sana dan aplikasi asli yang memverifikasi.
  var loginShown = false, loginFrame = null, pend = null;
  var SESI_IDLE = 6 * 3600e3 - 10 * 60e3, SESI_MAKS = 24 * 3600e3 - 10 * 60e3;   // sama dengan batas sesi di server
  function markSeen() { if (appOn) lsSet('simk_seen', String(Date.now())); }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') markSeen(); });
  window.addEventListener('pagehide', markSeen);
  setInterval(function () { if (document.visibilityState === 'visible') markSeen(); }, 60000);
  function sesiMungkinHabis() {
    var now = Date.now(), seen = Number(lsGet('simk_seen') || 0), at = Number(lsGet('simk_login_at') || 0);
    return (seen && now - seen > SESI_IDLE) || (at && now - at > SESI_MAKS);
  }
  function saveLoginSnap(d) {
    var links = Array.isArray(d.links) ? d.links.filter(function (h) { return /^https:\/\/(cdn\.jsdelivr\.net|fonts\.googleapis\.com)\//.test(h); }) : [];
    lsSet('simk_snap_login', JSON.stringify({ html: d.html, css: d.css, links: links, theme: d.theme === 'dark' ? 'dark' : 'light',
      rootStyle: String(d.rootStyle || '').slice(0, 2000), bodyClass: String(d.bodyClass || '').slice(0, 300) }));
  }
  function buildDoc(s, links, css) {
    return '<!DOCTYPE html><html lang="id" data-theme="' + attr(s.theme) + '" data-bs-theme="' + attr(s.theme) + '" style="' + attr(s.rootStyle) + '"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">' +
      (links || []).map(function (l) { return '<link rel="stylesheet" href="' + attr(l) + '">'; }).join('') +
      '<style>' + String(css || '').replace(/<\/style/gi, '<\\/style') + '</style></head><body class="' + attr(s.bodyClass) + '">' + s.html + '</body></html>';
  }
  function showLoginSnap() {
    var s = null;
    try { s = JSON.parse(lsGet('simk_snap_login') || 'null'); } catch (e) { return false; }
    if (!s || !s.html) return false;
    var f = document.createElement('iframe');
    f.title = 'Masuk';
    f.srcdoc = buildDoc(s, s.links, s.css);       // tanpa skrip di dalamnya; tombol & isian diatur dari sini
    f.addEventListener('load', function () { wireLogin(f); });
    var w = $('loginWrap'); w.innerHTML = ''; w.appendChild(f);
    w.classList.remove('hidden', 'fade');
    loginFrame = f; loginShown = true;
    splash.classList.add('hidden');
    setTimeout(function () { if (loginShown && !pend) hideLogin(); }, 25000);   // pengaman
    return true;
  }
  function el(id) { try { return loginFrame.contentDocument.getElementById(id); } catch (e) { return null; } }
  function wireLogin(f) {
    var doc; try { doc = f.contentDocument; } catch (e) { return; }
    if (!doc || f !== loginFrame) return;
    var u = el('loginEmail'), p = el('loginPassword'), form = el('loginForm'), tog = el('pwToggle');
    if (!u || !p || !form) return;
    u.value = lsGet('simk_last_user') || '';
    (u.value ? p : u).focus();
    Array.prototype.forEach.call(doc.querySelectorAll('a'), function (a) { a.addEventListener('click', function (ev) { ev.preventDefault(); }); });
    if (tog) tog.addEventListener('click', function () {
      var show = p.type === 'password'; p.type = show ? 'text' : 'password';
      tog.innerHTML = '<i class="bi ' + (show ? 'bi-eye-slash' : 'bi-eye') + '"></i>';
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (pend) return;
      var user = u.value.trim().toLowerCase(), pw = p.value;
      if (!user) return loginErr('Username wajib diisi.', u);
      if (!pw) return loginErr('Kata sandi wajib diisi.', p);
      var er = el('loginError'); if (er) er.classList.add('d-none');
      var r = el('loginRemember');
      pend = { u: user, p: pw, r: r ? !!r.checked : true };
      lsSet('simk_last_user', user);
      var btn = el('loginBtn');
      if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner-inline"></span> Memverifikasi…'; }
    });
  }
  function loginErr(msg, focusEl) {
    var m = el('loginErrorMsg'), er = el('loginError');
    if (m) m.textContent = msg; if (er) er.classList.remove('d-none');
    if (focusEl) focusEl.focus();
  }
  // Aplikasi asli siap di halaman masuk → kirim isian (hanya ke alamat Google yang sudah diperiksa), lalu serahkan
  function handoffLogin(win, origin) {
    if (!loginShown) return;
    var u = el('loginEmail'), p = el('loginPassword'), r = el('loginRemember');
    var doc = null; try { doc = loginFrame.contentDocument; } catch (e) { /* abaikan */ }
    var act = doc && doc.activeElement ? doc.activeElement.id : '';
    try {
      if (pend) win.postMessage({ simk: 'login', u: pend.u, p: pend.p, r: pend.r }, origin);
      else if (u && p) win.postMessage({ simk: 'prefill', u: u.value, p: p.value, r: r ? !!r.checked : true,
        focus: act === 'loginPassword' ? 'password' : act === 'loginEmail' ? 'user' : (u.value ? 'password' : 'user') }, origin);
    } catch (e) { /* abaikan */ }
    if (p) p.value = '';
    pend = null;
    hideLogin(true);
  }
  function hideLogin(fast) {
    if (!loginShown) return; loginShown = false; pend = null;
    var w = $('loginWrap'); w.classList.add('fade');
    setTimeout(function () { w.classList.add('hidden'); w.innerHTML = ''; loginFrame = null; }, fast ? 120 : 300);
  }

  if (URL_OK.test(EXEC_URL) && navigator.onLine) {
    if (sesiMungkinHabis()) clearSnap();            // sesi kemungkinan sudah habis → langsung halaman masuk
    if (!showSnap()) showLoginSnap();
  }

  if (!URL_OK.test(EXEC_URL)) {
    hideSplash(); show('setup');
  } else {
    loadApp();
    window.addEventListener('online', function () { if (!loaded || !$('offline').classList.contains('hidden')) loadApp(); });
    window.addEventListener('offline', function () { if (!loaded) { hideSplash(); hideSnap(); hideLogin(); show('offline'); } });
    $('btnRetry').addEventListener('click', loadApp);
  }

  // ── 2. Service worker (hanya menyimpan tampilan pembungkus, BUKAN data) ──
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* abaikan */ }); });
  }

  // ── 3. Ajakan memasang aplikasi ────────────────────────────────
  var deferred = null, bar = $('installBar');
  var closedAt = Number(store('simk_install_closed') || 0);
  var bolehTampil = !isStandalone() && (Date.now() - closedAt > 7 * 864e5);   // tutup → muncul lagi 7 hari kemudian
  function showBar() { if (!bolehTampil) return; show('installBar'); setTimeout(function () { hide('installBar'); }, 15000); }

  window.addEventListener('beforeinstallprompt', function (e) {   // Android / Chrome / Edge
    e.preventDefault(); deferred = e;
    show('btnInstall'); showBar();
  });
  $('btnInstall').addEventListener('click', function () {
    if (!deferred) return;
    deferred.prompt();
    deferred.userChoice.finally(function () { deferred = null; hide('installBar'); });
  });
  $('btnCloseInstall').addEventListener('click', function () { store('simk_install_closed', String(Date.now())); hide('installBar'); });
  window.addEventListener('appinstalled', function () { hide('installBar'); });

  // iPhone / iPad (Safari tidak punya tombol pasang otomatis)
  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS && !isStandalone()) {
    $('installText').textContent = 'Pasang di iPhone: ketuk ikon Bagikan, lalu “Tambah ke Layar Utama”.';
    setTimeout(showBar, 2500);
  }
})();
