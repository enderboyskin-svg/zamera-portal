// Portal bisa dipasang sebagai aplikasi di HP dan laptop
'use strict';
const Aplikasi = {
  tanya: null,
  terpasang() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; },
  segarkan() { if (typeof Mesin !== 'undefined' && Mesin.x) Mesin.x.forceUpdate(); },
  async pasang() { const t = this.tanya; if (!t) return; this.tanya = null; await t.prompt(); this.segarkan(); },
};
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); Aplikasi.tanya = e; Aplikasi.segarkan(); });
addEventListener('appinstalled', () => { Aplikasi.tanya = null; Aplikasi.segarkan(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('layanan.js').catch(() => {});
