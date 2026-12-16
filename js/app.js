/* ═══════════════════════════════════════════════════════════════
   Pembungkus aplikasi SIM Kontraktor (PWA)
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
    if (!snapShown) splash.classList.remove('hidden', 'fade');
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
    setTimeout(function () { if (!loaded) { hideSplash(); hideSnap(); } }, 20000);
  }

  // v1.1: aplikasi di dalam memberi sinyal "siap" begitu tampilannya muncul → layar pembuka ditutup
  // tanpa menunggu seluruh grafik, font, dan foto selesai dimuat.
  window.addEventListener('message', function (e) {
    var host = '';
    try { host = new URL(e.origin).hostname; } catch (x) { return; }
    if (!/\.googleusercontent\.com$/.test(host) && host !== 'script.google.com') return;
    var d = e.data || {};
    if (d.simk === 'ready') {
      loaded = true; hideSplash(); hideSnap();
      if (d.state === 'login') clearSnap();            // sudah logout / sesi habis → jangan tampilkan salinan lagi
    } else if (d.simk === 'snapshot' && typeof d.html === 'string' && d.html.length < 400000) {
      saveSnap(d);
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

  if (URL_OK.test(EXEC_URL) && navigator.onLine) showSnap();

  if (!URL_OK.test(EXEC_URL)) {
    hideSplash(); show('setup');
  } else {
    loadApp();
    window.addEventListener('online', function () { if (!loaded || !$('offline').classList.contains('hidden')) loadApp(); });
    window.addEventListener('offline', function () { if (!loaded) { hideSplash(); hideSnap(); show('offline'); } });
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
