/* ═══════════════════════════════════════════════════════════════
   PENGATURAN PEMBUNGKUS APLIKASI — SIM KONTRAKTOR
   Hanya file ini yang perlu Anda isi.
   ═══════════════════════════════════════════════════════════════

   EXEC_URL = URL Web App aplikasi Kontraktor yang SUDAH BERJALAN
              (yang sama dengan yang tersimpan di E-Catalog).
              Ambil dari Apps Script: Deploy → Manage deployments → salin "Web app URL".
              Harus berbentuk: https://script.google.com/macros/s/XXXX/exec

   ⚠ JANGAN membuat "New deployment" baru hanya untuk aplikasi ini.
     Pakai URL yang lama agar integrasi E-Catalog tetap utuh.
*/
window.SIMK_CONFIG = {
  EXEC_URL: 'https://script.google.com/macros/s/AKfycbyfWfAZJuXaLjhf8fMN6MmBof7MW-BdTcHX81YvARBVVVtNrz2qeeBhQs6siEWoyJbQJQ/exec',
  APP_NAME: 'SIM Kontraktor'
};
