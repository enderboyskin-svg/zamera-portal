// Halaman Timeline harian
'use strict';
class Halaman extends DCLogic {
raw = this.peek();
peek() { try { return Gudang.getItem('zamera-kpi-1'); } catch (e) { return null; } }
// Akun dan hak akses datang dari server lewat Gudang
AKSES = {};
ambil(k) { try { return Gudang.getItem(k); } catch (e) { return null; } }
akunData() { return JSON.parse(this.ambil('zamera-akun-1')); }
saya() { const id = this.ambil('zamera-sesi'); return this.akunData().users.find((u) => String(u.id) === id && u.aktif) || null; }
punyaAkses(peran, k) { if (peran === 'Owner') return true; const v = (this.akunData().akses[peran] || {})[k]; return v === undefined ? !!(this.AKSES[peran] || {})[k] : v; }
boleh(k) { return Gudang.boleh(k); }
keluar() { Gudang.keluar(); }
gerbang() {
const ada = this.akunData().users.length > 0, s = this.saya();
return { bulanIni: Situs.bulan(), tanggalIni: Situs.tanggal(), kunci: !s, terbuka: !!s, adaSaya: !!s, belumAda: !ada, namaSaya: s ? s.nama : '', peranSaya: s ? Bahasa.label(s.role) : '', kelola: !!s && s.role === 'Owner', keluar: () => this.keluar(), bolehUang: this.boleh('uang'), bolehBiaya: this.boleh('biaya'), bolehOrder: this.boleh('order'), bolehTimeline: this.boleh('timeline'), bolehKeuangan: this.boleh('keuangan') };
}
// Pesan hiu: berganti tiap 5 menit, atau saat hiunya ditekan
get MSG() { return [T('Belum ada KPI bulan ini. Isi dulu di halaman KPI, ya.')]; }
get HINT() { return T("Aku Bowie. Tekan Tambah timeline untuk mengisi jadwal."); }
slot = Math.floor(Date.now() / 300000);
first = this.slot;
taps = 0;
night = this.readNight();
readNight() { try { return Gudang.getItem('zamera-malam') === '1'; } catch (e) { return false; } }
componentDidMount() {
document.addEventListener('keydown', (e) => this.tombolLayar(e));
this.clock = setInterval(() => {
const now = Math.floor(Date.now() / 300000);
if (now !== this.slot) { this.slot = now; this.forceUpdate(); }
const raw = this.peek(), ses = this.ambil('zamera-akun-1') + '|' + this.ambil('zamera-sesi');
if (this.ses !== undefined && ses !== this.ses) this.forceUpdate();
this.ses = ses;
if (raw !== this.raw) { this.raw = raw; if (this.onStore) this.onStore(); this.forceUpdate(); }
}, 1000);
}
componentWillUnmount() { clearInterval(this.clock);  }
// Kalau KPI sudah diubah, kalimat Bowie dibuat dari angka terbaru
news() {
let l = null; try { l = JSON.parse(this.raw); } catch (e) {}
if (!Array.isArray(l)) return this.MSG;
const out = [];
[T('Target studio'), 'Enderboy', 'Eira Stone', 'Averis', 'LTK Zamera', 'Anima Ao'].forEach((name, d) => {
const x = l.filter((y) => y.d === d && y.tgl.startsWith(Situs.kunci())); if (!x.length) return;
const n = Math.round(x.reduce((a, y) => a + y.persen, 0) / x.length), low = x.filter((y) => y.persen < 100).sort((a, b) => a.persen - b.persen)[0];
const j = low ? Bahasa.judul(low.judul) : ''; out.push(low ? T('{0} {1}%. Kejar {2}.', name, n, j.length > 34 ? j.slice(0, 32).replace(/\s+\S*$/, '') + '...' : j) : T('{0} {1}%. Semuanya beres!', name, n));
if (!d) x.forEach((y) => { const h = (y.desk || '').match(/^Hasil sementara (.+)\.$/); if (h && y.target && y.persen < 100 && y.judul.length < 26) out.push(T('{0} {1} dari {2}.', Bahasa.judul(y.judul), h[1], y.target)); });
});
return out.length ? out : this.MSG;
}
renderVals() {
const n = this.slot - this.first + this.taps;
const msg = this.news();
const bubble = this.HINT && n === 0 ? this.HINT : msg[(this.slot + this.taps) % msg.length];
const flipNight = () => { this.night = !this.night; try { Gudang.setItem('zamera-malam', this.night ? '1' : '0'); } catch (e) {} this.forceUpdate(); };
return { ...this.gerbang(), ...this.page(), theme: this.night ? 'night' : 'day', nightOn: this.night, sunOff: !this.night, nightText: this.night ? T('Mode siang') : T('Mode malam'), flipNight, bubble, next: () => { this.taps += 1; this.forceUpdate(); } };
}
KEY = 'zamera-timeline-2';
DIVS = [['Eira Stone', '#78A6EA', '#121015', '', /\beira(\s*stone)?\b/i], ['Enderboy', 'var(--coal1)', '#ffffff', '', /\bender\s*boy\b/i], ['LTK', '#F5A66B', '#121015', '', /\bltk(\s*zamera)?\b/i], ['Averis', '#BDA5F5', '#121015', '', /\baveriss?\b/i], ['Anima Ao', '#B59A84', '#121015', '', /\banima\s*ao\b/i], ['Umum', '#A9AAB5', '#121015', '', /\b(?:umum|general)\b/i]];
get ORANG() { return [...new Set((Gudang.sini.timeline || []).map((x) => x.pic).filter(Boolean))]; }
get HARI() { return Situs.HARI; }
get BLN() { return Situs.BLN; }
// Timeline Senin, 28 Desember dari pesan grup: [hari, divisi, pekerjaan, mulai, selesai, PIC, bagian]
SEED = [];
state = { day: Situs.hariIni(), mode: 'lihat', text: '', swap: false, picks: [], warn: '', draft: [], note: '', buka: null, form: null, sure: false, items: this.load() };
load() {
try { const v = JSON.parse(Gudang.getItem(this.KEY)); if (Array.isArray(v)) return v; } catch (e) {}
return this.SEED.map(([day, d, judul, a, b, pic, bag], i) => ({ id: i + 1, day, d, judul, a, b, pic, bag, done: false }));
}
put(items, more) { try { Gudang.setItem(this.KEY, JSON.stringify(items)); } catch (e) {} this.setState({ items, ...more }); }
date(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); }
iso(t) { return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); }
shift(iso, n) { const t = this.date(iso); t.setDate(t.getDate() + n); return this.iso(t); }
week(iso) { const t = this.date(iso), mon = this.shift(iso, -((t.getDay() + 6) % 7)); return [0, 1, 2, 3, 4, 5, 6].map((n) => this.shift(mon, n)); }
long(iso) { const t = this.date(iso); return this.HARI[t.getDay()] + ', ' + t.getDate() + ' ' + this.BLN[t.getMonth()] + ' ' + t.getFullYear(); }
// Baca satu baris: divisi, jam, durasi, PIC, lalu sisanya jadi judul
read(raw) {
let t = raw.trim(), a = null, len = null, pic = '', m;
if ((m = t.match(Situs.pola('^', '\\s*[:,\\-]\\s*')))) { pic = this.cap(m[1].toLowerCase()); t = t.replace(m[0], ''); }
const d = this.DIVS.findIndex((v) => v[4].test(t));
if (d >= 0) {
const n = this.DIVS[d][4].source;
// Nama divisi dibuang dari judul hanya kalau letaknya di awal atau di akhir
t = t.replace(new RegExp('^' + n + '\\s*[:,\\-]?\\s*', 'i'), '').replace(new RegExp('\\s*(?:-\\s*' + n + '|\\(\\s*' + n + '\\s*\\))\\s*$', 'i'), '');
}
if ((m = t.match(/\b(?:jam|pukul|at|from)?\s*(\d{1,2})(?:[.:]([0-5]\d))?\s*(?:-|sampai|s\/d|until)\s*(\d{1,2})(?:[.:]([0-5]\d))?\b/i)) && +m[3] + (+m[4] || 0) / 60 > +m[1] + (+m[2] || 0) / 60) { a = +m[1] + (+m[2] || 0) / 60; len = +m[3] + (+m[4] || 0) / 60 - a; t = t.replace(m[0], ' '); }
if (len === null && (m = t.match(/\b(\d{1,2})\s*(?:jam|hours?|hrs?)\b/i))) { len = +m[1]; t = t.replace(m[0], ' '); }
if (a === null && (m = t.match(/\b(?:mulai\s*|start\s*)?(?:jam|pukul|at)\s*(\d{1,2})(?:[.:]([0-5]\d))?\b/i))) { a = +m[1] + (+m[2] || 0) / 60; t = t.replace(m[0], ' '); }
if ((m = t.match(Situs.pola('[\\s,]+', '\\s*$')))) { pic = this.cap(m[1].toLowerCase()); t = t.replace(m[0], ''); }
t = this.rapi(t).replace(/^[\s,:;.\-]+|[\s,:;.\-]+$/g, '').replace(/\s*,(?=\s*,)/g, '').replace(/\s+/g, ' ');
return { d, a, len: len && Math.min(8, len), pic, judul: this.cap(t) };
}
cap(t) { return t ? t[0].toUpperCase() + t.slice(1) : ''; }
// Baca pesan utuh. Mengerti format "Timeline Nama:", judul bagian, dan daftar bernomor
parse(text) {
const lines = text.split('\n').map((x) => x.replace(/^\s*\*(?=\S)|\*\s*$/g, '').trim()).filter(Boolean), head = /^timeline\s+(.+?)\s*:?$/i, grouped = lines.some((x) => head.test(x));
const out = [], lost = []; let who = '', bag = '', ctx = -1;
lines.forEach((x) => {
let m = x.match(head); if (m) { who = this.cap(m[1]); bag = ''; ctx = -1; return; }
if (grouped && !who) return;
m = x.match(/^(?:[-*•]|\d+[.)])?\s*(?:\[\s*([xXvV✓]?)\s*\])?\s*(.*)$/);
if (Situs.pola('^', '\\s*:?$').test(m[2])) { who = this.cap(m[2].replace(/\s*:$/, '').toLowerCase()); bag = ''; ctx = -1; return; }
const plain = m[2] === x, v = this.read(m[2]);
if (plain && (/:$/.test(x) || (v.d >= 0 && !v.judul))) { bag = x.replace(/:$/, ''); ctx = v.d; return; }
if (!v.judul) return;
const pic = v.pic || who; let d = v.d >= 0 ? v.d : ctx, guess = false;
if (d < 0 && pic) { d = /\b(skin|minecraft|texture)\b/i.test(x) ? 1 : Situs.divisi(pic) ?? 5; guess = d < 5; }
if (d < 0) { lost.push(v.judul); return; }
out.push({ ...v, d, guess, pic: pic || Situs.picDivisi(d), bag: bag.length <= 14 ? bag : '', done: !!m[1], long: grouped && !/^(admin|update)/i.test(bag) && !/^(siapkan|kirim|cek|update|logout|merapikan|rapikan|prepare|send|check|tidy|log out)\b/i.test(v.judul) });
});
return { out, lost };
}
arrange() {
const S = this.state, { out: list, lost } = this.parse(S.text), out = [], full = [];
const old = S.swap ? [] : S.items.filter((x) => S.picks.includes(x.day));
const busy = (r, a, b) => [...out, ...old].some((x) => x.pic === r.pic && a < x.b && x.a < b);
let id = Date.now();
const add = (r, a, b) => out.push({ id: id++, d: r.d, judul: r.judul, a, b, pic: r.pic, bag: r.bag, done: r.done });
const { mulai, selesai, istirahat } = Setelan.v;
const place = (r, n) => { for (let a = mulai; a + n <= selesai; a++) if ((istirahat < 0 || a >= istirahat + 1 || a + n <= istirahat || n > 4) && !busy(r, a, a + n)) { add(r, a, a + n); return true; } return false; };
const fixed = (r) => r.a !== null && r.a >= mulai && r.a + (r.len || 1) <= selesai;
list.filter(fixed).forEach((r) => add(r, r.a, r.a + (r.len || 1)));
const rest = list.filter((r) => !fixed(r));
rest.filter((r) => r.len || !r.long).forEach((r) => place(r, r.len || 1) || full.push(r.judul));
// Pekerjaan produksi membagi rata sisa jam orangnya, paling lama 3 jam
const prod = rest.filter((r) => !r.len && r.long);
prod.forEach((r, i) => {
const free = Array.from({ length: selesai - mulai }, (_, n) => mulai + n).filter((a) => a !== istirahat && ![...out, ...old].some((x) => x.pic === r.pic && a < x.b && x.a < a + 1)).length, n = prod.slice(i).filter((x) => x.pic === r.pic).length;
let h = Math.max(1, Math.min(3, Math.floor(free / n))); while (h > 0 && !place(r, h)) h--; if (!h) full.push(r.judul);
});
if (!S.picks.length) { this.setState({ warn: T('Pilih minimal satu hari.') }); return; }
if (!out.length) { this.setState({ warn: !S.text.trim() ? T('Tulis minimal satu pekerjaan.') : full.length ? T('Jamnya sudah penuh. Pilih "Ganti jadwal lama" kalau ingin menyusun ulang.') : T('Belum jelas ini tugas siapa. Sebut nama orang atau akunnya di tiap baris.') }); return; }
const g = list.filter((r) => r.guess).map((r) => r.judul + ' (' + Bahasa.label(this.DIVS[r.d][0]) + ')');
const note = T('{0} pekerjaan sudah dapat jam. Tekan kotaknya kalau mau diubah.', out.length) + (g.length ? T(' Akunnya aku tebak dari orang dan isinya: {0}.', g.join('; ')) : '') + (lost.length ? T(' Belum masuk karena orang atau akunnya tidak disebut: {0}.', lost.join('; ')) : '') + (full.length ? T(' Belum masuk karena jamnya penuh: {0}.', full.join('; ')) : '');
this.setState({ mode: 'draft', draft: out, note, warn: '' });
}
kpi() {
const map = { 1: 1, 2: 0, 3: 3, 4: 2, 5: 4 }; let l = null;
try { l = JSON.parse(Gudang.getItem('zamera-kpi-1')); } catch (e) {}
const pre = this.state.day.slice(0, 7);
if (!Array.isArray(l)) l = [];
return l.filter((x) => x.d in map && x.persen < 100 && x.tgl.startsWith(pre)).map((x) => this.DIVS[map[x.d]][0] + ': ' + Bahasa.judul(x.judul).replace(/\s*\d+ kali sehari/i, '') + T(', 1 jam') + (x.pic ? ', ' + x.pic : ''));
}
// Jam disimpan sebagai angka: 9.5 berarti 9 lewat 30 menit
// Buang karakter tak terlihat di depan judul, biasanya terbawa dari teks yang ditempel
rapi(t) { return String(t).replace(/^[\s\p{C}\p{Z}\p{M}\u2800\u3164]+/u, '').trim(); }
menit(n) { return Math.round(n * 60); }
jam(n) { const m = this.menit(n); return Math.floor(m / 60) + (Bahasa.kini === 'id' ? '.' : ':') + String(m % 60).padStart(2, '0'); }
lama(n) { const m = this.menit(n), j = Math.floor(m / 60); return [j ? T('{0} jam', j) : '', m % 60 ? T('{0} menit', m % 60) : ''].filter(Boolean).join(' '); }
// Slider jam dan menit. Kalau mulainya digeser, selesainya ikut supaya durasinya tetap
geser(k, bagian) {
return (e) => {
const f = { ...this.state.form, err: '' }, v = +e.target.value, lama = this.menit(f[k]), baru = bagian === 'jam' ? v * 60 + lama % 60 : Math.floor(lama / 60) * 60 + v;
if (k === 'a') f.b = Math.min(1439, baru + Math.max(1, this.menit(f.b) - lama)) / 60;
f[k] = baru / 60; this.setState({ form: f });
};
}
// Folder yang ditekan membesar ke tengah layar, dan mengecil lagi ke tempatnya saat ditutup
gerak() { return Setelan.v.gerak && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 420 : 0; }
bingkai(dari, ke) { const a = dari.getBoundingClientRect(), b = ke.getBoundingClientRect(), s = Math.max(0.08, a.width / b.width); return { transformOrigin: '0 0', transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + s + ')', opacity: 0.35 }; }
bukaDetail(id, kotak) {
this.setState({ buka: id, form: null, sure: false });
requestAnimationFrame(() => {
const l = document.querySelector('.lembar'), t = document.querySelector('.tirai'), ms = this.gerak(); if (!l) return;
if (ms && kotak) { l.animate([this.bingkai(kotak, l), { transformOrigin: '0 0', transform: 'none', opacity: 1 }], { duration: ms, easing: 'cubic-bezier(.2,.85,.25,1)' }); t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' }); }
const x = l.querySelector('.tutup'); if (x) x.focus({ preventScroll: true });
});
}
tutupDetail() {
if (this.menutup || this.state.buka === null) return;
const id = this.state.buka, l = document.querySelector('.lembar'), t = document.querySelector('.tirai'), k = document.querySelector('.kotak[data-id="' + id + '"]'), ms = this.gerak() * 0.7;
const beres = () => { this.menutup = false; this.setState({ buka: null, form: null, sure: false }); requestAnimationFrame(() => { const n = document.querySelector('.kotak[data-id="' + id + '"] .nama'); if (n) n.focus({ preventScroll: true }); }); };
if (!ms || !l || !k) { beres(); return; }
this.menutup = true; t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in', fill: 'forwards' });
l.animate([{ transformOrigin: '0 0', transform: 'none', opacity: 1 }, this.bingkai(k, l)], { duration: ms, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }).onfinish = beres;
}
tombolLayar(e) {
if (this.state.buka === null) return;
if (e.key === 'Escape') { e.preventDefault(); if (this.state.form) this.setState({ form: null, sure: false }); else this.tutupDetail(); return; }
if (e.key !== 'Tab') return;
const f = [...document.querySelectorAll('.lembar button, .lembar input, .lembar select')], a = document.activeElement; if (!f.length) return;
if (!f.includes(a) || (e.shiftKey ? a === f[0] : a === f[f.length - 1])) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); }
}
detail(src, own, drafting) {
const S = this.state, x = S.buka === null ? null : src.find((y) => y.id === S.buka); if (!x) return { adaBuka: false };
const [akun, c, fg] = this.DIVS[x.d], ubah = !!S.form;
return { adaBuka: true, bisaUbah: own && !ubah, ubahOn: ubah, tutup: () => this.tutupDetail(), luar: (e) => { if (e.target.classList.contains('layar') && !this.state.form) this.tutupDetail(); }, bukaUbah: () => { this.setState({ form: { ...x }, sure: false }); setTimeout(() => { const s = document.querySelector('.ubah'); if (s) s.scrollIntoView({ block: 'nearest', behavior: this.gerak() ? 'smooth' : 'auto' }); }, 30); },
z: { judul: this.rapi(x.judul), jam: this.jam(x.a) + '-' + this.jam(x.b), c, fg, status: x.done ? T('Selesai') : T('Belum selesai'), rinci: [[T('Akun'), Bahasa.label(akun)], [T('Dikerjakan oleh'), x.pic || T('Tanpa PIC')], ...(x.day ? [[T('Tanggal'), this.long(x.day)]] : []), [T('Waktu'), T('{0} sampai {1}', this.jam(x.a), this.jam(x.b))], [T('Lama'), this.lama(x.b - x.a)], ...(x.bag ? [[T('Bagian'), Bahasa.label(x.bag)]] : []), ...(drafting ? [] : [[T('Status'), x.done ? T('Selesai') : T('Belum selesai')]])].map(([k, v]) => ({ k, v })), bisaCentang: !drafting && !ubah, on: x.done ? 'true' : 'false', tombol: x.done ? T('Batalkan selesai') : T('Tandai selesai'), centang: () => this.put(S.items.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)), {}) } };
}
page() {
const S = this.state, own = this.boleh('timeline'), F = S.form, drafting = S.mode === 'draft';
const w = this.week(S.day), src = drafting ? S.draft : S.items.filter((x) => x.day === S.day);
const cnt = (day) => { const l = S.items.filter((x) => x.day === day); return l.length ? T('{0}/{1} selesai', l.filter((x) => x.done).length, l.length) : T('Kosong'); };
const LEBAR = 58, tepi = (x) => Math.max(this.menit(x.b), this.menit(x.a) + LEBAR); // pekerjaan pendek tetap selebar 58 menit supaya terbaca
const { mulai, selesai, istirahat } = Setelan.v, dari = Math.min(mulai, ...src.map((x) => Math.floor(x.a))), sampai = Math.max(selesai, ...src.map((x) => Math.ceil(tepi(x) / 60)));
const rows = [], blocks = []; let row = 2;
const team = [...new Set([...this.ORANG, ...src.map((x) => x.pic || 'Tanpa PIC')])];
team.forEach((name) => {
// Kalau jamnya sama, yang terbaru di baris atas dan yang lama turun ke bawahnya
const baris = [];
src.filter((x) => (x.pic || 'Tanpa PIC') === name).sort((x, y) => y.id - x.id).forEach((x) => { baris.push({ x, k: Math.max(-1, ...baris.filter((q) => this.menit(x.a) < tepi(q.x) && this.menit(q.x.a) < tepi(x)).map((q) => q.k)) + 1 }); });
baris.sort((p, q) => p.x.a - q.x.a || p.k - q.k).forEach(({ x, k }) => {
const [akun, c, fg] = this.DIVS[x.d], done = x.done && !drafting;
blocks.push({ ...x, akun: Bahasa.label(akun), judul: this.rapi(x.judul), tip: [this.rapi(x.judul), T('{0} sampai {1}', this.jam(x.a), this.jam(x.b)), Bahasa.label(x.bag)].filter(Boolean).join(', '), jam: this.jam(x.a) + '-' + this.jam(x.b), col: this.menit(x.a) - dari * 60 + 2 + ' / ' + (tepi(x) - dari * 60 + 2), row: row + k, bg: done ? 'color-mix(in srgb, ' + c + ' 38%, var(--bg))' : c, fg: done ? 'var(--ink)' : fg, edge: done ? c : '#6B6878',
done, deco: done ? 'line-through' : 'none', box: done ? 'var(--ink)' : 'transparent', ink: done ? 'var(--bg)' : fg, mark: done ? 1 : 0, tickOn: !drafting, label: T(done ? 'Batalkan selesai: {0}' : 'Tandai selesai: {0}', x.judul),
tick: () => this.put(S.items.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)), {}), sembunyi: S.buka === x.id ? 0 : 1, edit: (e) => this.bukaDetail(x.id, e.target.closest('.kotak')) });
});
const n = Math.max(1, ...baris.map((q) => q.k + 1)); rows.push({ name: Bahasa.label(name), row: row + ' / ' + (row + n) }); row += n;
});
const chip = (on) => ({ on, line: on ? 'var(--acc)' : 'var(--line)', bg: on ? 'var(--accbg)' : 'transparent', fg: on ? '#ffffff' : 'var(--ink)' });
const go = (day) => this.setState({ day, form: null, ...(drafting ? {} : { mode: S.mode, picks: S.mode === 'buat' ? [day] : S.picks }) });
const set = {}; ['judul', 'd', 'pic', 'day'].forEach((k) => { set[k] = (e) => { const v = k === 'd' ? +e.target.value : e.target.value, f = { ...this.state.form, [k]: v, err: '' }; this.setState({ form: f }); }; });
const day = S.items.filter((x) => x.day === S.day);
const bentrok = F && F.pic.trim() ? (drafting ? S.draft : S.items.filter((x) => x.day === F.day)).filter((x) => x.id !== F.id && (x.pic || '').toLowerCase() === F.pic.trim().toLowerCase() && F.a < x.b && x.a < F.b) : [];
return { listOrang: Situs.orang(), dayName: drafting ? T('Rancangan untuk {0}', S.picks.map((x) => this.HARI[this.date(x).getDay()]).join(', ')) : this.long(S.day), info: drafting ? T('Belum masuk ke timeline') : day.length ? T('{0} dari {1} pekerjaan selesai', day.filter((x) => x.done).length, day.length) : T('Belum ada jadwal di hari ini'),
canMake: own && S.mode === 'lihat' && !F, make: () => this.setState({ mode: 'buat', form: null, picks: [S.day], warn: '' }),
days: w.map((x) => ({ ...chip(drafting ? S.picks.includes(x) : x === S.day), name: this.HARI[this.date(x).getDay()], date: this.date(x).getDate() + ' ' + this.BLN[this.date(x).getMonth()].slice(0, 3), count: cnt(x), pick: () => go(x) })),
prevWeek: () => go(this.shift(S.day, -7)), nextWeek: () => go(this.shift(S.day, 7)),
making: S.mode === 'buat' && !F, drafting: drafting && !F, draftNote: S.note, text: S.text, setText: (e) => this.setState({ text: e.target.value, warn: '' }), warn: S.warn,
picks: w.map((x) => ({ ...chip(S.picks.includes(x)), name: this.HARI[this.date(x).getDay()], pick: () => this.setState({ warn: '', picks: S.picks.includes(x) ? S.picks.filter((y) => y !== x) : [...S.picks, x].sort() }) })),
swaps: [[T('Tambahkan'), false], [T('Ganti jadwal lama'), true]].map(([name, v]) => ({ ...chip(S.swap === v), name, pick: () => this.setState({ swap: v, warn: '' }) })), hasOld: S.items.some((x) => S.picks.includes(x.day)), arrange: () => this.arrange(), fromKpi: () => { const l = this.kpi(); this.setState(l.length ? { text: (S.text.trim() ? S.text.trim() + '\n' : '') + l.join('\n'), warn: '' } : { warn: T('Tidak ada KPI yang belum selesai di bulan ini.') }); },
one: () => this.setState({ mode: 'lihat', form: { judul: '', d: 0, a: mulai, b: mulai + 1, pic: '', day: S.day } }), close: () => this.setState({ mode: 'lihat', draft: [], warn: '', form: null }), redo: () => this.setState({ mode: 'buat', warn: '' }),
insert: () => { let id = Date.now(); this.put([...S.items.filter((x) => !S.swap || !S.picks.includes(x.day)), ...S.picks.flatMap((x) => S.draft.map((y) => ({ ...y, id: id++, day: x })))], { mode: 'lihat', draft: [], text: '', day: S.picks.includes(S.day) ? S.day : S.picks[0] }); },
formOn: !!F && !F.id, ...this.detail(src, own, drafting), adaTgl: !!F && !drafting, bentrok: bentrok.length ? T('{0} sudah punya jadwal di jam ini: {1}.', bentrok[0].pic, bentrok.map((x) => x.judul + ' (' + T('{0} sampai {1}', this.jam(x.a), this.jam(x.b)) + ')').join(', ')) : '',
waktu: F ? [['a', T('Jam mulai')], ['b', T('Jam selesai')]].map(([k, nama]) => ({ nama, teks: this.jam(F[k]), j: Math.floor(this.menit(F[k]) / 60), m: this.menit(F[k]) % 60, idj: 't-' + k + 'j', idm: 't-' + k + 'm', lj: nama + ', ' + T('Jam').toLowerCase(), lm: nama + ', ' + T('Menit').toLowerCase(), setJ: this.geser(k, 'jam'), setM: this.geser(k, 'menit') })) : [],
durasi: F ? (F.b > F.a ? T('Lamanya {0}', this.lama(F.b - F.a)) : T('Jam selesai harus setelah jam mulai.')) : '',
f: { judul: '', d: 0, a: 9, b: 10, pic: '', day: S.day, ...F, err: (F && F.err) || '', c: this.DIVS[F ? F.d : 0][1], head: F && F.id ? T('Ubah pekerjaan') : T('Pekerjaan baru, {0}', this.long(F && /^\d{4}-\d\d-\d\d$/.test(F.day) ? F.day : S.day)) }, set,
save: () => {
const err = !F.judul.trim() ? T('Pekerjaannya belum diisi.') : F.b <= F.a ? T('Jam selesai harus setelah jam mulai.') : '';
if (err) { this.setState({ form: { ...F, err } }); return; }
if (!drafting && !/^\d{4}-\d\d-\d\d$/.test(F.day)) { this.setState({ form: { ...F, err: T('Tanggalnya belum diisi.') } }); return; }
const { err: _, ...v } = { ...F, judul: F.judul.trim(), pic: F.pic.trim(), id: F.id || Date.now(), done: !!F.done };
if (drafting) this.setState({ draft: S.draft.map((x) => (x.id === v.id ? v : x)), form: null }); else this.put(F.id ? S.items.map((x) => (x.id === v.id ? v : x)) : [...S.items, v], { form: null, day: v.day });
},
cancel: () => this.setState({ form: null, sure: false }), canDel: own && !!(F && F.id), delText: S.sure ? T('Ya, hapus pekerjaan ini') : T('Hapus'),
del: () => { if (!S.sure) { this.setState({ sure: true }); return; } if (drafting) this.setState({ draft: S.draft.filter((x) => x.id !== F.id), buka: null, form: null, sure: false }); else this.put(S.items.filter((x) => x.id !== F.id), { buka: null, form: null, sure: false }); },
rows, blocks, lanes: row - 2, end: row, kolomMenit: (sampai - dari) * 60, lebar: 112 + (sampai - dari) * 111, adaIstirahat: istirahat >= dari && istirahat < sampai, istirahat: (istirahat - dari) * 60 + 2 + ' / ' + ((istirahat + 1 - dari) * 60 + 2),
jamKolom: Array.from({ length: sampai - dari }, (_, i) => ({ t: this.jam(dari + i), k: i * 60 + 2 + ' / span 60' })), foot: drafting ? (istirahat < 0 ? '' : T('Jam istirahat {0} dibiarkan kosong, kecuali kamu menulis jamnya sendiri.', this.jam(istirahat))) : T('Centang kotak kalau sudah selesai, atau tekan nama pekerjaan untuk mengubahnya.') + (istirahat < 0 ? '' : ' ' + T('Pukul {0} jam istirahat.', this.jam(istirahat))) };
}
}
// Formulir ini dipakai untuk menambah pekerjaan dan untuk mengubahnya di dalam detail
const FORMULIR = `<h3 style="margin: 0; font-weight: 800; font-size: 24px; line-height: 1.25">{{f.head}}</h3>
<div><label for="t-judul" style="display: block; font-weight: 600; margin-bottom: 6px">Pekerjaan</label><input id="t-judul" class="fld" value="{{f.judul}}" onChange="{{set.judul}}" placeholder="Contoh: Bidding Discord"></div>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr)); gap: 18px">
<div><label for="t-pic" style="display: block; font-weight: 600; margin-bottom: 6px">Dikerjakan oleh</label><input id="t-pic" class="fld" list="dl-pic" value="{{f.pic}}" onChange="{{set.pic}}" placeholder="Nama"></div>
<div><label for="t-d" style="display: block; font-weight: 600; margin-bottom: 6px">Akun</label><select id="t-d" class="fld" value="{{f.d}}" onChange="{{set.d}}"><option value="0">Eira Stone</option><option value="1">Enderboy</option><option value="2">LTK</option><option value="3">Averis</option><option value="4">Anima Ao</option><option value="5">Umum</option></select></div>
<sc-if value="{{adaTgl}}"><div><label for="t-day" style="display: block; font-weight: 600; margin-bottom: 6px">Tanggal</label><input id="t-day" class="fld" type="date" value="{{f.day}}" onChange="{{set.day}}"></div></sc-if>
</div>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 18px 36px">
<sc-for list="{{waktu}}" as="w"><div role="group" aria-label="{{w.nama}}"><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px"><span style="font-weight: 600">{{w.nama}}</span><span style="font-weight: 900; font-size: 34px; line-height: 1.2; font-variant-numeric: tabular-nums">{{w.teks}}</span></div>
<div class="geser"><label for="{{w.idj}}">Jam</label><input id="{{w.idj}}" type="range" min="0" max="23" step="1" aria-label="{{w.lj}}" value="{{w.j}}" onChange="{{w.setJ}}"><label for="{{w.idm}}">Menit</label><input id="{{w.idm}}" type="range" min="0" max="59" step="1" aria-label="{{w.lm}}" value="{{w.m}}" onChange="{{w.setM}}"></div></div></sc-for>
</div>
<div aria-live="polite"><div style="font-weight: 600">{{durasi}}</div><div>{{bentrok}}</div></div>
<div role="alert" style="font-weight: 600; color: var(--err)">{{f.err}}</div>
<div style="display: flex; flex-wrap: wrap; gap: 12px"><button onClick="{{save}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: var(--accbg); color: #ffffff">Simpan</button><button onClick="{{cancel}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: transparent; color: var(--ink)">Batal</button><sc-if value="{{canDel}}"><button onClick="{{del}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--err); background: transparent; color: var(--err); margin-left: auto">{{delText}}</button></sc-if></div>`;
const TEMPLATE = String.raw`<div class="{{theme}}" style="min-height: 100vh; box-sizing: border-box; background: var(--bg); color: var(--ink); font-family: 'Noto Sans', system-ui, sans-serif; font-size: 16px; line-height: 1.5">
<sc-if value="{{kunci}}"><div class="tile" style="min-height: 100vh; box-sizing: border-box; display: flex; align-items: center; justify-content: center; padding: 40px 20px"><div style="width: min(100%, 480px)"><div class="step" style="width: 210px; box-sizing: border-box; background: var(--accbg); color: #ffffff; padding: 13px 38px 11px; font-weight: 800; font-size: 18px">TERKUNCI</div><div style="background: var(--accbg); padding: 14px"><div style="background: var(--card); padding: clamp(20px, 4vw, 34px)"><h1 style="margin: 0; font-weight: 900; font-size: 34px; line-height: 1.15">Masuk dulu</h1><p style="margin: 10px 0 20px; font-size: 18px">Ruang ini hanya untuk tim Zamera Studio.</p><a href="index.html" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: var(--accbg); color: #ffffff; display: inline-flex; align-items: center; text-decoration: none">Ke halaman masuk</a></div></div></div></div></sc-if>
<sc-if value="{{terbuka}}">
<header style="max-width: 1120px; margin: 0 auto; box-sizing: border-box; padding: 16px 24px 0">
<div style="display: flex; flex-wrap: wrap; gap: 4px 24px; justify-content: space-between; align-items: center">
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px"><a href="portal.html" style="display: inline-flex; align-items: center; gap: 10px; min-height: 44px; text-decoration: none; font-weight: 800; font-size: 18px"><svg aria-hidden="true" viewBox="0 0 12 12" width="24" height="24"><path fill="var(--acc)" d="M5 0h2v1h2v2h2v2h1v2h-1v5H7V8H5v4H1V7H0V5h1V3h2V1h2z"></path></svg>Kembali ke portal</a><button onClick="{{flipNight}}" aria-label="{{nightText}}" style="display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-width: 44px; min-height: 44px; padding: 0 0; border: 3px solid var(--acc); background: transparent; font-weight: 800; font-size: 16px"><sc-if value="{{sunOff}}"><svg aria-hidden="true" viewBox="0 0 10 10" width="24" height="24"><path fill="var(--acc)" d="M4 0h2v1H5v1H4v3h1v1h1v1h3V6h1v2H9v1H8v1H3V9H2V8H1V7H0V3h1V2h1V1h2z"></path></svg></sc-if><sc-if value="{{nightOn}}"><svg aria-hidden="true" viewBox="0 0 10 10" width="24" height="24"><path fill="#F2A66E" d="M3 3h4v4H3zM4 0h2v2H4zM4 8h2v2H4zM0 4h2v2H0zM8 4h2v2H8zM1 1h1v1H1zM8 1h1v1H8zM1 8h1v1H1zM8 8h1v1H8z"></path></svg></sc-if></button><div role="group" aria-label="Bahasa" style="display: inline-flex; border: 3px solid var(--acc)"><button onClick="{{bhs.keEn}}" aria-pressed="{{bhs.e.0}}" aria-label="English" lang="en" style="min-width: 42px; min-height: 38px; border: 0; padding: 0; background: {{bhs.e.1}}; color: {{bhs.e.2}}; font-weight: 800; font-size: 15px">EN</button><button onClick="{{bhs.keId}}" aria-pressed="{{bhs.i.0}}" aria-label="Bahasa Indonesia" lang="id" style="min-width: 42px; min-height: 38px; border: 0; padding: 0; background: {{bhs.i.1}}; color: {{bhs.i.2}}; font-weight: 800; font-size: 15px">ID</button></div></div>
<nav aria-label="Ruang" style="display: flex; flex-wrap: wrap; gap: 4px; margin-left: -12px"><a href="kpi.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">KPI</a><a href="order.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Order</a><a href="timeline.html" aria-current="page" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; font-weight: 800; color: var(--acc); border-bottom: 3px solid var(--acc)">Timeline harian</a><a href="target.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Target</a><a href="brief.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Brief pekerjaan</a><a href="tahunan.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Target 1 tahun</a><a href="inventaris.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Inventaris</a><sc-if value="{{bolehKeuangan}}"><a href="keuangan.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Keuangan</a></sc-if><a href="progres.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Progresku</a><sc-if value="{{kelola}}"><a href="akun.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Pengaturan</a></sc-if></nav>
</div>
<div style="margin-top: 28px; display: flex; flex-wrap: wrap; gap: 0 24px; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid var(--ink)">
<div style="flex: 1 1 460px; min-width: 0; display: flex; gap: 16px; align-items: flex-start; padding-bottom: 28px"><h1 style="margin: 0; color: var(--acc); font-weight: 900; font-size: clamp(50px, 7.6vw, 98px); line-height: 0.98; letter-spacing: -0.03em; word-spacing: 0.08em">Timeline<br>harian</h1><div style="writing-mode: vertical-rl; font-size: 20px; font-weight: 800; letter-spacing: 0.04em; margin-top: 14px">Zamera Studio</div></div>
<div style="position: relative; flex: 0 1 460px; min-width: min(100%, 300px); height: 310px"><div class="tile" style="position: absolute; left: 22%; right: 0; top: 70px; bottom: 0"></div>
<button onClick="{{next}}" aria-label="Bowie, lihat progres berikutnya" style="position: absolute; right: 3%; bottom: 0; width: calc(80% - 128px); border: 0; padding: 0; background: none"><svg aria-hidden="true" viewBox="0 0 44 34" style="width: 100%; height: auto"><path fill="#111014" d="M23 0h1v1h-1zM26 0h1v1h-1zM22 1h1v1h-1zM26 1h1v1h-1zM21 2h1v1h-1zM26 2h1v1h-1zM20 3h1v1h-1zM26 3h1v1h-1zM19 4h1v1h-1zM27 4h1v1h-1zM18 5h1v1h-1zM27 5h1v1h-1zM17 6h1v1h-1zM27 6h1v1h-1zM14 7h3v1h-3zM27 7h3v1h-3zM12 8h2v1h-2zM30 8h2v1h-2zM11 9h1v1h-1zM32 9h1v1h-1zM10 10h1v1h-1zM33 10h1v1h-1zM9 11h1v1h-1zM34 11h1v1h-1zM8 12h1v1h-1zM35 12h1v1h-1zM7 13h1v1h-1zM10 13h4v1h-4zM30 13h4v1h-4zM36 13h1v1h-1zM6 14h1v1h-1zM9 14h2v1h-2zM13 14h2v1h-2zM29 14h2v1h-2zM33 14h2v1h-2zM37 14h1v1h-1zM6 15h1v1h-1zM9 15h2v1h-2zM12 15h3v1h-3zM29 15h2v1h-2zM32 15h3v1h-3zM37 15h1v1h-1zM6 16h1v1h-1zM9 16h6v1h-6zM29 16h6v1h-6zM37 16h1v1h-1zM5 17h1v1h-1zM10 17h4v1h-4zM30 17h4v1h-4zM38 17h1v1h-1zM5 18h1v1h-1zM18 18h1v1h-1zM25 18h1v1h-1zM38 18h1v1h-1zM5 19h1v1h-1zM38 19h1v1h-1zM5 20h1v1h-1zM12 20h1v1h-1zM31 20h1v1h-1zM38 20h1v1h-1zM5 21h1v1h-1zM13 21h1v1h-1zM30 21h1v1h-1zM38 21h1v1h-1zM6 22h1v1h-1zM14 22h16v1h-16zM37 22h1v1h-1zM6 23h1v1h-1zM37 23h1v1h-1zM6 24h1v1h-1zM37 24h1v1h-1zM6 25h2v1h-2zM12 25h1v1h-1zM31 25h1v1h-1zM36 25h2v1h-2zM5 26h1v1h-1zM13 26h1v1h-1zM30 26h1v1h-1zM38 26h1v1h-1zM4 27h1v1h-1zM14 27h1v1h-1zM29 27h1v1h-1zM39 27h1v1h-1zM3 28h1v1h-1zM15 28h1v1h-1zM28 28h1v1h-1zM40 28h1v1h-1zM3 29h1v1h-1zM16 29h2v1h-2zM26 29h2v1h-2zM40 29h1v1h-1zM2 30h1v1h-1zM18 30h8v1h-8zM41 30h1v1h-1zM1 31h1v1h-1zM9 31h1v1h-1zM34 31h1v1h-1zM42 31h1v1h-1zM0 32h1v1h-1zM9 32h1v1h-1zM34 32h1v1h-1zM43 32h1v1h-1zM9 33h2v1h-2zM33 33h2v1h-2z"></path><path fill="#74839A" d="M17 7h10v1h-10zM14 8h16v1h-16zM12 9h5v1h-5zM27 9h5v1h-5zM11 10h22v1h-22zM10 11h24v1h-24zM9 12h26v1h-26zM8 13h2v1h-2zM14 13h16v1h-16zM34 13h2v1h-2zM7 14h2v1h-2zM15 14h14v1h-14zM35 14h2v1h-2zM7 15h2v1h-2zM15 15h14v1h-14zM35 15h2v1h-2zM7 16h2v1h-2zM15 16h14v1h-14zM35 16h2v1h-2zM6 17h4v1h-4zM14 17h16v1h-16zM34 17h4v1h-4zM6 18h12v1h-12zM26 18h12v1h-12zM6 19h10v1h-10zM28 19h10v1h-10zM6 20h1v1h-1zM8 20h1v1h-1zM35 20h1v1h-1zM37 20h1v1h-1zM6 21h1v1h-1zM8 21h1v1h-1zM35 21h1v1h-1zM37 21h1v1h-1zM8 22h1v1h-1zM35 22h1v1h-1zM8 23h1v1h-1zM35 23h1v1h-1zM8 24h1v1h-1zM35 24h1v1h-1zM8 25h1v1h-1zM35 25h1v1h-1zM8 26h1v1h-1zM35 26h1v1h-1zM8 27h2v1h-2zM34 27h2v1h-2zM9 28h1v1h-1zM34 28h1v1h-1zM9 29h1v1h-1zM34 29h1v1h-1zM9 30h1v1h-1zM34 30h1v1h-1z"></path><path fill="#93A2B8" d="M17 9h10v1h-10z"></path><path fill="#55627A" d="M24 0h2v1h-2zM23 1h3v1h-3zM22 2h4v1h-4zM21 3h5v1h-5zM20 4h7v1h-7zM19 5h8v1h-8zM18 6h9v1h-9zM7 20h1v1h-1zM36 20h1v1h-1zM7 21h1v1h-1zM36 21h1v1h-1zM7 22h1v1h-1zM36 22h1v1h-1zM7 23h1v1h-1zM36 23h1v1h-1zM7 24h1v1h-1zM36 24h1v1h-1zM6 26h2v1h-2zM36 26h2v1h-2zM5 27h3v1h-3zM36 27h3v1h-3zM4 28h5v1h-5zM35 28h5v1h-5zM4 29h5v1h-5zM35 29h5v1h-5zM3 30h6v1h-6zM35 30h6v1h-6zM2 31h7v1h-7zM35 31h7v1h-7zM1 32h8v1h-8zM35 32h8v1h-8zM0 33h9v1h-9zM35 33h9v1h-9z"></path><path fill="#F4F4F7" d="M19 18h6v1h-6zM16 19h12v1h-12zM9 20h3v1h-3zM13 20h18v1h-18zM32 20h3v1h-3zM9 21h1v1h-1zM14 21h16v1h-16zM34 21h1v1h-1zM9 22h3v1h-3zM32 22h3v1h-3zM9 23h3v1h-3zM32 23h3v1h-3zM9 24h3v1h-3zM32 24h3v1h-3zM9 25h3v1h-3zM32 25h3v1h-3zM9 26h4v1h-4zM31 26h4v1h-4zM10 27h4v1h-4zM30 27h4v1h-4zM10 28h5v1h-5zM29 28h5v1h-5zM10 29h6v1h-6zM28 29h6v1h-6zM10 30h8v1h-8zM26 30h8v1h-8zM10 31h24v1h-24zM10 32h24v1h-24zM11 33h22v1h-22z"></path><path fill="#F2A66E" d="M10 21h2v1h-2zM32 21h2v1h-2z"></path><path fill="#fff" d="M11 14h2v1h-2zM31 14h2v1h-2zM11 15h1v1h-1zM31 15h1v1h-1zM12 21h1v1h-1zM31 21h1v1h-1zM13 22h1v1h-1zM30 22h1v1h-1zM13 23h18v1h-18zM14 24h1v1h-1zM17 24h2v1h-2zM21 24h2v1h-2zM25 24h2v1h-2zM29 24h1v1h-1zM16 28h1v1h-1zM27 28h1v1h-1zM19 29h2v1h-2zM23 29h2v1h-2z"></path><path fill="#8E2F45" d="M12 22h1v1h-1zM31 22h1v1h-1zM12 23h1v1h-1zM31 23h1v1h-1zM12 24h2v1h-2zM15 24h2v1h-2zM19 24h2v1h-2zM23 24h2v1h-2zM27 24h2v1h-2zM30 24h2v1h-2zM13 25h18v1h-18zM14 26h16v1h-16zM15 27h14v1h-14zM17 28h10v1h-10zM18 29h1v1h-1zM21 29h2v1h-2zM25 29h1v1h-1z"></path></svg></button>
<div aria-live="polite" style="position: absolute; left: 0; top: 0; width: 226px; height: 226px; box-sizing: border-box; border: 5px solid #F2A66E; border-radius: 50%; background: var(--bg); display: flex; align-items: center; justify-content: center; text-align: center; padding: 26px; font-size: 18px; font-weight: 800; line-height: 1.35">{{bubble}}</div>
<div style="position: absolute; left: 23%; bottom: 14px; background: var(--accbg); color: #ffffff; padding: 3px 12px; font-size: 16px; font-weight: 800">Bowie</div>
<svg aria-hidden="true" viewBox="0 0 34 30" width="34" height="30" style="position: absolute; left: 187px; top: 170px; shape-rendering: auto"><path fill="var(--bg)" d="M17 0 32 27 2 17z"></path><path fill="none" stroke="#F2A66E" stroke-width="5" stroke-linejoin="round" d="M20 3 31 27 5 19"></path></svg>
</div>
</div>
</header>
<main style="max-width: 1120px; margin: 0 auto; box-sizing: border-box; padding: 36px 24px 64px">
<datalist id="dl-pic"><sc-for list="{{listOrang}}" as="c"><option value="{{c}}"></option></sc-for></datalist>
<div style="display: flex; flex-wrap: wrap; gap: 14px 24px; justify-content: space-between; align-items: flex-end">
<div><h2 style="margin: 0; font-weight: 800; font-size: 28px; line-height: 1.2">{{dayName}}</h2><div aria-live="off" style="margin-top: 4px; font-size: 17px">{{info}}</div></div>
<div style="display: flex; flex-wrap: wrap; gap: 12px 20px; align-items: center">

<sc-if value="{{canMake}}"><sc-if value="{{bolehTimeline}}"><div style="display: flex; flex-wrap: wrap; gap: 12px"><button onClick="{{make}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: transparent; color: var(--ink)">Tempel daftar</button><button onClick="{{one}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: var(--accbg); color: #ffffff">Tambah timeline</button></div></sc-if></sc-if>
</div>
</div>
<div style="margin-top: 20px; display: flex; gap: 6px">
<button onClick="{{prevWeek}}" aria-label="Minggu sebelumnya" style="flex: none; width: 48px; border: 4px solid var(--acc); background: transparent; padding: 0"><svg aria-hidden="true" viewBox="0 0 8 8" width="24" height="24" style="margin: 0 auto"><path fill="var(--acc)" d="M5 0h2v2H6v1H5v2h1v1h1v2H5V7H4V6H3V5H2V3h1V2h1V1h1z"></path></svg></button>
<div role="group" aria-label="Pilih hari" class="days"><sc-for list="{{days}}" as="d"><button aria-pressed="{{d.on}}" onClick="{{d.pick}}" style="flex: 1 0 104px; border: 4px solid {{d.line}}; background: {{d.bg}}; color: {{d.fg}}; padding: 8px 10px; text-align: left; line-height: 1.3"><span style="display: block; font-weight: 800">{{d.name}}</span><span style="display: block; font-weight: 900; font-size: 22px; white-space: nowrap">{{d.date}}</span><span style="display: block; font-size: 14px; white-space: nowrap">{{d.count}}</span></button></sc-for></div>
<button onClick="{{nextWeek}}" aria-label="Minggu berikutnya" style="flex: none; width: 48px; border: 4px solid var(--acc); background: transparent; padding: 0"><svg aria-hidden="true" viewBox="0 0 8 8" width="24" height="24" style="margin: 0 auto"><path fill="var(--acc)" d="M3 0H1v2h1v1h1v2H2v1H1v2h2V7h1V6h1V5h1V3H5V2H4V1H3z"></path></svg></button>
</div>
<sc-if value="{{making}}">
<section class="masuk" style="margin-top: 28px; border: 5px solid #F2A66E; background: var(--card); padding: clamp(18px, 3vw, 32px); display: flex; flex-direction: column; gap: 18px">
<div><h3 style="margin: 0; font-weight: 800; font-size: 26px; line-height: 1.25">Mau mengerjakan apa saja?</h3><p style="margin: 6px 0 0; font-size: 17px; max-width: 68ch">Tempel pesan timeline dari grup, atau tulis satu pekerjaan per baris dengan nama orang atau akunnya. Bowie yang mencarikan jam kosong tiap orang.</p></div>
<div><label for="t-text" style="display: block; font-weight: 600; margin-bottom: 6px">Daftar pekerjaan</label><textarea id="t-text" class="fld" rows="8" value="{{text}}" onChange="{{setText}}" placeholder="Contoh: Rani: Averis bidding Discord 1 jam"></textarea></div>
<fieldset style="border: 0; margin: 0; padding: 0"><legend style="display: block; font-weight: 600; margin-bottom: 6px; padding: 0">Pakai untuk hari</legend><div style="display: flex; flex-wrap: wrap; gap: 8px"><sc-for list="{{picks}}" as="d"><button aria-pressed="{{d.on}}" onClick="{{d.pick}}" style="min-height: 44px; padding: 0 14px; border: 3px solid {{d.line}}; background: {{d.bg}}; color: {{d.fg}}; font-weight: 600">{{d.name}}</button></sc-for></div></fieldset>
<sc-if value="{{hasOld}}"><div role="group" aria-label="Kalau hari itu sudah ada jadwal"><div style="font-weight: 600; margin-bottom: 6px">Hari itu sudah ada jadwalnya</div><div style="display: flex; flex-wrap: wrap; gap: 8px"><sc-for list="{{swaps}}" as="d"><button aria-pressed="{{d.on}}" onClick="{{d.pick}}" style="min-height: 44px; padding: 0 14px; border: 3px solid {{d.line}}; background: {{d.bg}}; color: {{d.fg}}; font-weight: 600">{{d.name}}</button></sc-for></div></div></sc-if>
<div role="alert" style="font-weight: 600; color: var(--err)">{{warn}}</div>
<div style="display: flex; flex-wrap: wrap; gap: 12px"><button onClick="{{arrange}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: var(--accbg); color: #ffffff">Susun dengan Bowie</button><button onClick="{{fromKpi}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: transparent; color: var(--ink)">Ambil dari KPI yang belum selesai</button><button onClick="{{close}}" style="border: 0; background: none; min-height: 48px; padding: 0 12px; font-weight: 800; text-decoration: underline">Batal</button></div>
</section>
</sc-if>
<sc-if value="{{drafting}}">
<section class="masuk" style="margin-top: 28px; border: 5px solid #F2A66E; background: var(--card); padding: 18px 22px; display: flex; flex-wrap: wrap; gap: 14px 28px; justify-content: space-between; align-items: center">
<div style="flex: 1 1 320px"><h3 style="margin: 0; font-weight: 800; font-size: 24px; line-height: 1.25">Ini rancangan dari Bowie</h3><p style="margin: 4px 0 0; font-size: 17px">{{draftNote}}</p></div>
<div style="display: flex; flex-wrap: wrap; gap: 12px"><button onClick="{{insert}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: var(--accbg); color: #ffffff">Masukkan ke timeline</button><button onClick="{{redo}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: transparent; color: var(--ink)">Ubah daftar</button><button onClick="{{close}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: transparent; color: var(--ink)">Batal</button></div>
</section>
</sc-if>
<sc-if value="{{formOn}}">
<section class="masuk" style="margin-top: 28px; border: 5px solid {{f.c}}; background: var(--card); padding: clamp(18px, 3vw, 32px); display: flex; flex-direction: column; gap: 18px">
${FORMULIR}
</section>
</sc-if>
<div style="margin-top: 28px; overflow-x: auto; overflow-y: hidden" tabindex="0" role="region" aria-label="Jadwal harian">
<div style="min-width: {{lebar}}px; display: grid; grid-template-columns: 112px repeat({{kolomMenit}}, minmax(0, 1fr)); grid-template-rows: auto repeat({{lanes}}, minmax(100px, auto))"><sc-for list="{{jamKolom}}" as="h"><div style="grid-column: {{h.k}}; grid-row: 1; font-weight: 800; font-size: 20px; padding: 0 0 10px 2px">{{h.t}}</div><div aria-hidden="true" style="grid-column: {{h.k}}; grid-row: 2 / {{end}}; border-left: 2px solid var(--line)"></div></sc-for><sc-if value="{{adaIstirahat}}"><div aria-hidden="true" style="grid-column: {{istirahat}}; grid-row: 2 / {{end}}; background: repeating-linear-gradient(135deg, var(--hatch) 0 8px, var(--bg) 8px 16px)"></div></sc-if>
<sc-for list="{{rows}}" as="r"><div style="grid-column: 1; grid-row: {{r.row}}; align-self: center; font-size: 18px; font-weight: 600">{{r.name}}</div></sc-for>
<sc-for list="{{blocks}}" as="b">
<div class="kotak" data-id="{{b.id}}" style="grid-column: {{b.col}}; grid-row: {{b.row}}; color: {{b.fg}}; opacity: {{b.sembunyi}}"><span class="tab" style="background: {{b.bg}}">{{b.jam}}</span>
<div class="isi" style="background: {{b.bg}}; border-bottom: 6px solid {{b.edge}}"><button class="nama" title="{{b.tip}}" onClick="{{b.edit}}"><span style="text-decoration: {{b.deco}}">{{b.judul}}</span></button>
<div class="kaki"><span>{{b.akun}}</span><sc-if value="{{b.tickOn}}"><button aria-pressed="{{b.done}}" aria-label="{{b.label}}" onClick="{{b.tick}}" style="flex: none; width: 32px; height: 44px; border: 0; background: none; padding: 10px 8px 10px 0"><span style="display: flex; align-items: center; justify-content: center; width: 24px; height: 24px; box-sizing: border-box; border: 3px solid {{b.fg}}; background: {{b.box}}"><svg aria-hidden="true" viewBox="0 0 8 8" width="16" height="16" style="opacity: {{b.mark}}"><path fill="{{b.ink}}" d="M6 1h2v2H7v1H6v1H5v1H4v1H3V6H2V5H1V4H0V3h2v1h1v1h1V4h1V3h1z"></path></svg></span></button></sc-if></div></div></div>
</sc-for>
</div>
</div>
<div style="margin-top: 16px">{{foot}}</div>
</main>
<sc-if value="{{adaBuka}}">
<div class="tirai" aria-hidden="true"></div>
<div class="layar" onClick="{{luar}}"><div class="lembar" role="dialog" aria-modal="true" aria-label="{{z.judul}}" style="color: {{z.fg}}">
<div class="atas"><span class="tab" style="background: {{z.c}}">{{z.jam}}</span><button class="tutup" aria-label="Tutup" onClick="{{tutup}}"><svg aria-hidden="true" viewBox="0 0 9 9" width="18" height="18"><path fill="currentColor" d="M0 0h2v1h1v1h1v1h1V2h1V1h1V0h2v2H8v1H7v1H6v1h1v1h1v1h1v2H7V8H6V7H5V6H4v1H3v1H2v1H0V7h1V6h1V5h1V4H2V3H1V2H0z"></path></svg></button></div>
<div class="badan" style="background: {{z.c}}">
<h2>{{z.judul}}</h2>
<dl><sc-for list="{{z.rinci}}" as="r"><dt>{{r.k}}</dt><dd>{{r.v}}</dd></sc-for></dl>
<div style="margin-top: 24px; display: flex; flex-wrap: wrap; gap: 12px"><sc-if value="{{z.bisaCentang}}"><button aria-pressed="{{z.on}}" onClick="{{z.centang}}" style="font-weight: 800; font-size: 17px; min-height: 52px; padding: 0 22px; border: 4px solid {{z.fg}}; background: #ffffff; color: #111014">{{z.tombol}}</button></sc-if><sc-if value="{{bisaUbah}}"><button onClick="{{bukaUbah}}" style="font-weight: 800; font-size: 17px; min-height: 52px; padding: 0 22px; border: 4px solid {{z.fg}}; background: transparent; color: {{z.fg}}">Ubah</button></sc-if></div>
<sc-if value="{{ubahOn}}"><section class="ubah">
${FORMULIR}
</section></sc-if>
</div></div></div>
</sc-if>
</sc-if>
</div>`;
Situs.mulai(Halaman, TEMPLATE);
