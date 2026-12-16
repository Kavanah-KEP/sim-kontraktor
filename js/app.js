/* ══════════════════════════════════════════════════════════════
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
    splash.classList.remove('hidden', 'fade');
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
    setTimeout(function () { if (!loaded) hideSplash(); }, 20000);
  }

  // v1.1: aplikasi di dalam memberi sinyal "siap" begitu tampilannya muncul → layar pembuka ditutup
  // tanpa menunggu seluruh grafik, font, dan foto selesai dimuat.
  window.addEventListener('message', function (e) {
    var host = '';
    try { host = new URL(e.origin).hostname; } catch (x) { return; }
    if (!/\.googleusercontent\.com$/.test(host) && host !== 'script.google.com') return;
    if (e.data && e.data.simk === 'ready') { loaded = true; hideSplash(); }
  });

  if (!URL_OK.test(EXEC_URL)) {
    hideSplash(); show('setup');
  } else {
    loadApp();
    window.addEventListener('online', function () { if (!loaded || !$('offline').classList.contains('hidden')) loadApp(); });
    window.addEventListener('offline', function () { if (!loaded) { hideSplash(); show('offline'); } });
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
