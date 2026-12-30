// Gudang: pengganti localStorage. Halaman membaca dan menulis seperti biasa, lalu gudang menyamakannya dengan database.
'use strict';
const Gudang = {
  SINKRON: { 'zamera-kpi-1': 'kpi', 'zamera-timeline-2': 'timeline', 'zamera-order-1': 'order', 'zamera-biaya-1': 'biaya' },
  UANG: ['sepakat', 'real', 'biaya', 'bayar'],
  server: {}, sini: {}, keadaan: null, sesi: null, versi: 0, galat: '',
  lokal: { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } },

  // ---------- masuk dan keluar
  async minta(jalur, isi, { metode = 'POST', token } = {}) {
    const r = await fetch(KONFIG.url.replace(/\/$/, '') + jalur, { method: metode, headers: { apikey: KONFIG.anon, 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || KONFIG.anon) }, body: isi === undefined ? undefined : JSON.stringify(isi) });
    const teks = await r.text(); let data = null; try { data = teks ? JSON.parse(teks) : null; } catch (e) {}
    if (!r.ok) { const e = new Error((data && (data.message || data.msg || data.error_description)) || 'Gagal ' + r.status); e.status = r.status; throw e; }
    return data;
  },
  simpanSesi(t) { this.sesi = t && { akses: t.access_token, segar: t.refresh_token, habis: Date.now() + (t.expires_in - 60) * 1000, id: t.user ? t.user.id : this.sesi && this.sesi.id, email: t.user ? t.user.email : this.sesi && this.sesi.email }; this.lokal.set('zamera-masuk', this.sesi && JSON.stringify(this.sesi)); },
  surel(user) { user = user.trim().toLowerCase().replace(/^@/, ''); return user.includes('@') ? user : user + '@' + KONFIG.domain; },
  async masuk(user, sandi) { this.simpanSesi(await this.minta('/auth/v1/token?grant_type=password', { email: this.surel(user), password: sandi })); },
  async token() {
    const s = this.sesi; if (!s) throw Object.assign(new Error('Belum masuk'), { status: 401 });
    if (Date.now() < s.habis) return s.akses;
    if (!this.menyegarkan) this.menyegarkan = (async () => {
      const baru = JSON.parse(this.lokal.get('zamera-masuk') || 'null'); // tab lain mungkin sudah menyegarkan
      if (baru && baru.segar !== s.segar && Date.now() < baru.habis) this.sesi = baru;
      else this.simpanSesi(await this.minta('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.segar }));
    })().finally(() => { this.menyegarkan = null; });
    await this.menyegarkan; return this.sesi.akses;
  },
  async panggil(nama, isi) { return this.minta('/rest/v1/rpc/' + nama, isi, { token: await this.token() }); },
  async keluar() { const t = this.sesi && this.sesi.akses; this.simpanSesi(null); if (t) try { await this.minta('/auth/v1/logout', {}, { token: t }); } catch (e) {} location.replace('index.html'); },
  async gantiSandi(lama, baru) { await this.minta('/auth/v1/token?grant_type=password', { email: this.surel(this.keadaan.saya.username), password: lama }); await this.minta('/auth/v1/user', { password: baru }, { metode: 'PUT', token: await this.token() }); },

  // ---------- data
  siap() { try { this.sesi = JSON.parse(this.lokal.get('zamera-masuk') || 'null'); } catch (e) {} return !!(KONFIG.url && KONFIG.anon); },
  salin(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); },
  sama(a, b) { if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false; const k = Object.keys(a).filter((x) => a[x] !== undefined), l = Object.keys(b).filter((x) => b[x] !== undefined); return k.length === l.length && k.every((x) => this.sama(a[x], b[x])); },
  // Gabungkan perubahan dua orang. Yang dibandingkan adalah isi sebelum diubah, isi di sini, dan isi di server
  gabung(asal, sini, sana) {
    if (this.sama(sini, asal)) return sana; if (this.sama(sana, asal) || this.sama(sini, sana)) return sini;
    const berId = (l) => Array.isArray(l) && l.every((x) => x && typeof x === 'object' && x.id !== undefined);
    if (berId(sini) && berId(sana)) {
      const A = new Map((berId(asal) ? asal : []).map((x) => [x.id, x])), S = new Map(sini.map((x) => [x.id, x])), T = new Map(sana.map((x) => [x.id, x])), out = [];
      for (const id of new Set([...T.keys(), ...S.keys()])) { const a = A.get(id), s = S.get(id), t = T.get(id); if (s && t) out.push(this.gabung(a, s, t)); else if (s && (!a || !this.sama(s, a))) out.push(s); else if (t && (!a || !this.sama(t, a))) out.push(t); }
      return out;
    }
    if (sini && sana && typeof sini === 'object' && typeof sana === 'object' && !Array.isArray(sini) && !Array.isArray(sana)) {
      const a = asal && typeof asal === 'object' ? asal : {}, out = {};
      for (const k of new Set([...Object.keys(sana), ...Object.keys(sini)])) { const v = this.gabung(a[k], sini[k], sana[k]); if (v !== undefined) out[k] = v; }
      return out;
    }
    return sini;
  },
  async muat() {
    const v = await this.panggil('ambil', { p_versi: this.versi }); if (!v) return false;
    this.versi = v.versi; const berubah = JSON.stringify([v.saya, v.anggota, v.akses]) !== JSON.stringify(this.keadaan && [this.keadaan.saya, this.keadaan.anggota, this.keadaan.akses]); this.keadaan = v;
    let isiBaru = false; const ada = new Set(Object.keys(v.simpanan));
    for (const k of Object.keys(this.server)) if (!ada.has(k)) { delete this.server[k]; delete this.sini[k]; isiBaru = true; }
    for (const [k, s] of Object.entries(v.simpanan)) {
      const l = this.server[k]; if (l && l.versi >= s.versi) continue;
      const hasil = l ? this.gabung(l.isi, this.sini[k], s.isi) : this.sini[k] === undefined ? s.isi : this.gabung(undefined, this.sini[k], s.isi);
      this.server[k] = s; if (!this.sama(hasil, this.sini[k])) { this.sini[k] = this.salin(hasil); isiBaru = true; }
    }
    if (isiBaru) this.hitungOmzet();
    Setelan.terap(this.sini.setelan);
    return berubah || isiBaru;
  },
  tulis(k, isi) { if (this.sama(this.sini[k], isi)) return; this.sini[k] = this.salin(isi); clearTimeout(this.tunda); this.tunda = setTimeout(() => this.kirim(), 400); },
  async kirim() {
    if (this.mengirim) { this.lagi = true; return; } this.mengirim = true; clearTimeout(this.tunda);
    try {
      for (const k of Object.keys(this.sini)) for (let n = 0; n < 6; n++) {
        const s = this.server[k] || { isi: undefined, versi: 0 }; if (this.sama(this.sini[k], s.isi)) break;
        const kirim = this.salin(this.sini[k]), r = await this.panggil('simpan', { p_kunci: k, p_isi: kirim, p_versi: s.versi });
        if (r.ok) this.server[k] = { isi: kirim, versi: r.versi };
        else { this.sini[k] = this.salin(this.gabung(s.isi, this.sini[k], r.isi)); this.server[k] = { isi: r.isi, versi: r.versi }; this.beriTahu(); }
      }
      this.kabar('');
    } catch (e) {
      if (e.status === 401) { this.simpanSesi(null); location.replace('index.html'); }
      else if (e.status >= 400 && e.status < 500) { for (const k of Object.keys(this.sini)) { if (this.server[k]) this.sini[k] = this.salin(this.server[k].isi); else delete this.sini[k]; } this.kabar(T(e.message), true); this.beriTahu(); }
      else { this.kabar(T('Belum tersimpan, koneksi terputus. Dicoba lagi otomatis.')); this.tunda = setTimeout(() => this.kirim(), 4000); }
    }
    this.mengirim = false; if (this.lagi) { this.lagi = false; this.kirim(); }
  },
  menunggu() { return Object.keys(this.sini).some((k) => !this.sama(this.sini[k], (this.server[k] || {}).isi)); },
  kabar(teks, sebentar) { let el = document.getElementById('kabar'); if (!el) { el = document.createElement('div'); el.id = 'kabar'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = teks; el.hidden = !teks; clearTimeout(this.tutup); if (sebentar) this.tutup = setTimeout(() => { el.hidden = true; }, 6000); },
  beriTahu() { const x = Mesin.x; if (!x) return; if (x.load) { const l = x.load(); x.setState(Array.isArray(l) ? { items: l } : l); } if (x.state && x.state.biaya) x.setState({ biaya: this.sini.biaya || [] }); x.forceUpdate(); },

  // ---------- dibaca halaman
  boleh(k) { const s = this.keadaan && this.keadaan.saya; if (!s) return false; return s.role === 'Owner' || !!(this.keadaan.akses[s.role] || {})[k]; },
  getItem(k) {
    if (k === 'zamera-malam') return this.lokal.get(k) ?? (Setelan.v.malam ? '1' : '0');
    if (k === 'zamera-sesi') return this.keadaan && this.keadaan.saya ? this.keadaan.saya.id : null;
    if (k === 'zamera-akun-1') return JSON.stringify({ isi: true, akses: this.keadaan ? this.keadaan.akses : {}, users: this.keadaan ? this.keadaan.anggota.map((a) => ({ id: a.id, nama: a.nama, user: a.username, role: a.role, aktif: a.aktif, sandi: 'ada' })) : [] });
    const n = this.SINKRON[k], v = this.sini[n]; if (!n || v === undefined) return null;
    if (n !== 'order') return JSON.stringify(v);
    const u = this.sini['order-uang'] || {}, h = u.orders || {}; return JSON.stringify({ orders: (v.orders || []).map((o) => ({ sepakat: '', real: 0, ...o, ...h[o.id] })), target: u.target || {}, kurs: u.kurs || 16000 });
  },
  setItem(k, teks) {
    if (k === 'zamera-malam') { this.lokal.set(k, teks); return; }
    const n = this.SINKRON[k]; if (!n) return; const v = JSON.parse(teks);
    if (n !== 'order') { this.tulis(n, v); return; }
    const bersih = (o) => Object.fromEntries(Object.entries(o).filter(([a]) => !this.UANG.includes(a)));
    this.tulis('order', { orders: v.orders.map(bersih) });
    if (this.boleh('uang') && this.boleh('order')) this.tulis('order-uang', { orders: Object.fromEntries(v.orders.map((o) => [o.id, Object.fromEntries(this.UANG.filter((a) => o[a] !== undefined).map((a) => [a, o[a]]))])), target: v.target || {}, kurs: v.kurs || 16000 });
    this.hitungOmzet();
  },
  removeItem() {},
  async simpanSetelan(o) { const isi = { ...Setelan.v, ...o }; this.tulis('setelan', isi); Setelan.terap(isi); await this.kirim(); Setelan.terap(this.sini.setelan || Setelan.AWAL); return Object.keys(o).every((k) => (this.sini.setelan || {})[k] === o[k]); },
  // Order selesai menambah omzet dan commission akunnya di KPI. Hanya dihitung oleh yang boleh melihat harga
  hitungOmzet() {
    const l = this.sini.kpi, u = this.sini['order-uang'], o = this.sini.order; if (!Array.isArray(l) || !u || !o || !this.boleh('uang')) return;
    const angka = (t) => +String(t || '').replace(/[^0-9]/g, '') || 0, rp = (n) => 'Rp' + String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
    this.tulis('kpi', l.map((x) => {
      const m = x.d === 0 && x.judul.match(/^(Omzet|Commission) (.+)$/i); if (!m) return x;
      const own = (o.orders || []).filter((y) => y.status === 'Done' && (y.akun || '').toLowerCase() === m[2].toLowerCase() && y.selesai === x.tgl.slice(0, 7)); if (!own.length && x.base === undefined) return x;
      const uang = /^omzet$/i.test(m[1]), base = x.base === undefined ? angka(x.desk) : x.base, n = base + (uang ? Math.round(own.reduce((a, y) => a + (+((u.orders || {})[y.id] || {}).real || 0), 0) * (u.kurs || 16000)) : own.length), t = angka(x.target);
      return { ...x, base, desk: 'Hasil sementara ' + (uang ? rp(n) : n) + '.', persen: t ? Math.min(100, Math.round(n / t * 100)) : x.persen };
    }));
  },
};
const Situs = {
  // Cara menghitung progres KPI: slider (bawaan), hitung (tampil 3/12), tombol (tampil 25%), ceklis (daftar)
  // hitung dan tombol sama-sama memakai n dari jumlah, bertambah sebesar langkah tiap ditekan
  berhitung(x) { return x.cara === 'hitung' || x.cara === 'tombol'; },
  lengkapKpi(x) { return x.cara === 'tombol' && !x.jumlah ? { ...x, jumlah: 100, n: x.persen || 0, langkah: x.langkah || 10 } : x; },
  nilaiKpi(y) {
    const x = this.lengkapKpi(y), hitung = this.berhitung(x); if (!hitung && x.cara !== 'ceklis') return x;
    const d = x.daftar || [], n = hitung ? x.n || 0 : d.filter((y) => y.ok).length, dari = hitung ? x.jumlah || 1 : d.length || 1;
    return { ...x, persen: n >= dari ? 100 : Math.min(99, Math.round(n / dari * 100)) };
  },
  angkaKpi(x) { return x.cara === 'hitung' ? (x.n || 0) + '/' + (x.jumlah || 1) : x.cara === 'ceklis' ? (x.daftar || []).filter((y) => y.ok).length + '/' + (x.daftar || []).length : x.persen + '%'; },
  // Mulai lagi dari nol, dipakai saat KPI disalin
  nolKpi(y) { const x = this.lengkapKpi(y), v = { ...x, persen: 0 }; if (this.berhitung(x)) v.n = 0; if (x.cara === 'ceklis') v.daftar = (x.daftar || []).map((y) => ({ ...y, ok: false })); return v; },
  // Centang selesai di halaman Target, dan kembali ke angka sebelumnya kalau dibatalkan
  balikKpi(y) {
    const x = this.lengkapKpi(y), { was, ...v } = x, ceklis = x.cara === 'ceklis', hitung = this.berhitung(x), d = x.daftar || [];
    if (x.persen < 100) return { ...v, ...(hitung ? { n: x.jumlah || 1 } : ceklis ? { daftar: d.map((y) => ({ ...y, ok: true })) } : {}), persen: 100, was: hitung ? x.n || 0 : ceklis ? d.map((y) => !!y.ok) : x.persen };
    if (hitung) return this.nilaiKpi({ ...v, n: Number.isFinite(was) && was < x.jumlah ? was : 0 }); if (ceklis) return this.nilaiKpi({ ...v, daftar: d.map((y, i) => ({ ...y, ok: Array.isArray(was) && !was.every(Boolean) ? !!was[i] : false })) });
    return { ...v, persen: +was || 0 };
  },
  get BLN() { return ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'].map((x) => T(x)); }, get HARI() { return ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map((x) => T(x)); },
  kunci(t = new Date()) { return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0'); },
  hariIni(t = new Date()) { return this.kunci(t) + '-' + String(t.getDate()).padStart(2, '0'); },
  selisih() { const t = new Date(); return (t.getFullYear() - 2026) * 12 + t.getMonth() - 11; }, // bulan sejak Desember 2026
  bulan() { const t = new Date(); return this.BLN[t.getMonth()] + ' ' + t.getFullYear(); },
  tanggal() { const t = new Date(); return this.HARI[t.getDay()] + ', ' + t.getDate() + ' ' + this.bulan(); },
  // Nama orang diambil dari data, jadi tidak ditulis di kode
  baris() { return [...(Gudang.sini.kpi || []), ...(Gudang.sini.timeline || [])]; },
  orang() { return [...new Set([...this.baris().map((x) => x.pic), ...((Gudang.sini.order || {}).orders || []).flatMap((o) => (o.tahap || []).map((t) => t[1]))].filter(Boolean))]; },
  pola(depan, belakang, bendera = 'i') { const n = this.orang().map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|') || '(?!)'; return new RegExp(depan + '(' + n + ')' + belakang, bendera); },
  tersering(l) { const h = {}; l.forEach((x) => { h[x] = (h[x] || 0) + 1; }); return Object.keys(h).sort((a, b) => h[b] - h[a])[0]; },
  divisi(pic) { const v = this.tersering((Gudang.sini.timeline || []).filter((x) => x.pic === pic).map((x) => x.d)); return v === undefined ? undefined : +v; },
  picDivisi(d) { return this.tersering((Gudang.sini.timeline || []).filter((x) => x.d === d && x.pic).map((x) => x.pic)) || ''; },
  async mulai(Kelas, template, { terbuka = false } = {}) {
    const siap = Gudang.siap(), pesan = (t) => { document.getElementById('akar').textContent = t; };
    if (!terbuka) {
      if (!siap || !Gudang.sesi) { location.replace('index.html'); return; }
      try { await Gudang.muat(); } catch (e) { if (e.status === 401 || e.status === 403 || e.status === 400) { Gudang.simpanSesi(null); location.replace('index.html'); } else { pesan(T('Belum bisa terhubung ke database. Cek internet, lalu muat ulang halaman ini.')); } return; }
      if (!Gudang.keadaan.saya) { Gudang.simpanSesi(null); location.replace('index.html'); return; }
      const ulang = async () => { if (document.hidden) return; try { if (await Gudang.muat()) { if (!Gudang.keadaan.saya) { Gudang.keluar(); return; } Gudang.beriTahu(); } if (Gudang.menunggu() && !Gudang.mengirim) Gudang.kirim(); } catch (e) { if (e.status === 401) { Gudang.simpanSesi(null); location.replace('index.html'); } } };
      setInterval(ulang, 5000); document.addEventListener('visibilitychange', ulang);
      window.addEventListener('beforeunload', (e) => { if (Gudang.menunggu()) { Gudang.kirim(); e.preventDefault(); } });
      // Tunggu simpanan selesai sebelum pindah halaman
      document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href$=".html"]'); if (!a || !Gudang.menunggu() || e.ctrlKey || e.metaKey) return; e.preventDefault(); Promise.race([Gudang.kirim(), new Promise((r) => setTimeout(r, 3000))]).then(() => { location.href = a.href; }); });
    }
    Mesin.mulai(Kelas, template);
  },
};
