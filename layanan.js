// Hanya menampilkan halaman "tidak ada internet". Data dan halaman lain selalu diambil langsung, tidak disimpan di sini
'use strict';
const NAMA = 'zamera-luring-1';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(NAMA).then((c) => c.add('luring.html'))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('zamera-luring-') && x !== NAMA).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => { if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match('luring.html'))); });
