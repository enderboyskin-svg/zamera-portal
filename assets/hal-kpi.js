// Halaman KPI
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
return { bulanIni: Situs.bulan(), tanggalIni: Situs.tanggal(), kunci: !s, terbuka: !!s, adaSaya: !!s, belumAda: !ada, namaSaya: s ? s.nama : '', peranSaya: s ? Bahasa.label(s.role) : '', kelola: !!s && s.role === 'Owner', keluar: () => this.keluar(), bolehUang: this.boleh('uang'), bolehBiaya: this.boleh('biaya'), bolehOrder: this.boleh('order'), bolehTimeline: this.boleh('timeline') };
}
// Pesan hiu: berganti tiap 5 menit, atau saat hiunya ditekan
get MSG() { return [T('Belum ada KPI bulan ini. Isi dulu di halaman KPI, ya.')]; }
get HINT() { return T("Aku Bowie. Pilih folder divisi untuk melihat KPI-nya."); }
slot = Math.floor(Date.now() / 300000);
first = this.slot;
taps = 0;
night = this.readNight();
readNight() { try { return Gudang.getItem('zamera-malam') === '1'; } catch (e) { return false; } }
componentDidMount() {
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
KEY = 'zamera-kpi-1';
// Isi awal dari sheet Desember: [id, divisi, judul, deskripsi, target, persen, kategori, PIC, tenggat]
SEED = [];
DIVS = [['Zamera Studio', '#5F3CC4', '#35197F', '#fff'], ['Enderboy', 'var(--coal1)', 'var(--coal2)', '#fff'], ['Eira Stone', '#78A6EA', '#2C5797', '#111014'], ['Averis', '#BDA5F5', '#8664D6', '#111014'], ['LTK Zamera', '#F5A66B', '#CC6C2B', '#111014'], ['Anima Ao', '#B59A84', '#5A4536', '#111014']];
CATS = { Penjualan: ['#8E2F45', '#fff'], Akun: ['var(--accbg)', '#fff'], Tampilan: ['#C9B3A0', '#111014'], Service: ['#7FA6E0', '#111014'], Konten: ['#F2A66E', '#111014'], Klien: ['var(--coal)', '#fff'], Riset: ['#B9A3F0', '#111014'] };
get BLN() { return Situs.BLN; }
state = { m: Math.max(0, Situs.selisih()), div: null, open: null, mode: 'bulan', who: 'Semua', bag: '', form: null, salin: null, sure: false, saved: '', items: this.load() };
onStore() { this.setState({ items: this.load() }); }
load() {
try { const v = JSON.parse(Gudang.getItem(this.KEY)); if (Array.isArray(v)) return v; } catch (e) {}
return this.SEED.map(([id, d, judul, desk, target, persen, kat, pic, tgl]) => ({ id, d, judul, desk, target, persen, kat, pic, tgl }));
}
put(items, more) {
try { Gudang.setItem(this.KEY, JSON.stringify(items)); } catch (e) {}
this.setState({ items, ...more });
}
// m = 0 berarti Desember 2026
ym(m) { const n = 11 + m; return [2026 + Math.floor(n / 12), n % 12]; }
name(m) { const [y, b] = this.ym(m); return this.BLN[b] + ' ' + y; }
pre(m) { const [y, b] = this.ym(m); return y + '-' + String(b + 1).padStart(2, '0'); }
last(m) { const [y, b] = this.ym(m); return new Date(y, b + 1, 0).getDate(); }
of(d, m) { return this.state.items.filter((x) => x.d === d && x.tgl.startsWith(this.pre(m))).sort((a, b) => (a.tgl < b.tgl ? -1 : a.tgl > b.tgl ? 1 : a.id - b.id)); }
color(k) { return this.CATS[Bahasa.asli(k || '')] || ['#8F909B', '#111014']; }
info(l) { return l.length ? T('{0} dari {1} KPI selesai', l.filter((x) => x.persen >= 100).length, l.length) : T('Belum ada KPI'); }
pendek(l) { return l.length ? T('{0} dari {1} selesai', l.filter((x) => x.persen >= 100).length, l.length) : T('Belum ada KPI'); }
avg(l) { return l.length ? Math.round(l.reduce((a, x) => a + x.persen, 0) / l.length) + '%' : ''; }
week(x) { const [y, b] = this.ym(this.state.m); const off = (new Date(y, b, 1).getDay() + 6) % 7; return Math.floor((+x.tgl.slice(8) - 1 + off) / 7); }
// Tiap KPI bisa masuk bagian Marketing atau Produksi. '-' berarti belum dipilih
BAGIAN = ['Marketing', 'Produksi'];
tombolBagian(kini, pilih, garis, isi, teks) { return this.BAGIAN.map((k) => { const on = kini === k; return { nama: Bahasa.label(k), on: on ? 'true' : 'false', bg: on ? isi : 'transparent', fg: on ? teks : garis, pilih: () => pilih(on ? '' : k) }; }); }
// Ubah satu KPI lalu hitung persennya
atur(id, o) { this.put(this.state.items.map((y) => (y.id === id ? Situs.nilaiKpi({ ...y, ...(typeof o === 'function' ? o(y) : o) }) : y)), { saved: '' }); }
caraKpi(x, t) {
const n = x.n || 0, j = x.jumlah || 1, l = x.langkah || 10, batas = (v) => Math.max(0, Math.min(9999, Math.round(v) || 0)), hitung = x.cara === 'hitung', ceklis = x.cara === 'ceklis', tombol = x.cara === 'tombol';
const tambah = (k) => this.atur(x.id, hitung ? (y) => ({ n: batas((y.n || 0) + k) }) : (y) => ({ persen: Math.max(0, Math.min(100, y.persen + k * l)) }));
return { pSlider: !hitung && !ceklis && !tombol, pHitung: hitung, pCeklis: ceklis, pTombol: tombol, angka: Situs.angkaKpi(x), idn: 'n-' + x.id, n, jumlah: j, dari: T('dari {0}', j), isiN: (e) => this.atur(x.id, { n: batas(+e.target.value) }), kurang: () => tambah(-1), tambah: () => tambah(1), lKurang: hitung ? T('Kurangi 1') : T('Kurangi {0}%', l), lTambah: hitung ? T('Tambah 1') : T('Tambah {0}%', l), tKurang: '-' + l + '%', tTambah: '+' + l + '%',
cepat: (hitung || tombol) && x.persen < 100, tCepat: hitung ? '+1' : '+' + l + '%', lCepat: (hitung ? T('Tambah 1') : T('Tambah {0}%', l)) + ', ' + Bahasa.judul(x.judul), butir: (x.daftar || []).map((y, i) => ({ t: y.t, on: y.ok ? 'true' : 'false', bg: y.ok ? t : 'transparent', centang: y.ok ? 1 : 0, warna: t === '#fff' ? '#111014' : '#ffffff', deco: y.ok ? 'line-through' : 'none', klik: () => this.atur(x.id, (z) => ({ daftar: z.daftar.map((q, k) => (k === i ? { ...q, ok: !q.ok } : q)) })) })) };
}
CARA = [['slider', 'Slider', 'Geser dari 0 sampai 100%'], ['hitung', 'Hitungan', 'Tambah satu tiap selesai, misalnya 12 kali'], ['ceklis', 'Checklist', 'Centang satu per satu'], ['tombol', 'Tombol persen', 'Sekali tekan naik sekian persen']];
caraForm(F) {
const kini = (F && F.cara) || 'slider', ubah = (o) => this.setState({ form: { ...this.state.form, ...o, err: '' } }), angka = (k) => (e) => ubah({ [k]: e.target.value });
return { cara: this.CARA.map(([k, nama, ket]) => { const on = kini === k; return { nama: T(nama), ket: T(ket), on: on ? 'true' : 'false', bg: on ? 'var(--accbg)' : 'transparent', fg: on ? '#ffffff' : 'var(--ink)', line: on ? 'var(--acc)' : 'var(--line)', pilih: () => { const f = this.state.form, tebak = ((f.target || '') + ' ' + (f.judul || '')).match(/\d+/); ubah({ cara: k, ...(k === 'hitung' && !f.jumlah ? { jumlah: tebak ? tebak[0] : '', n: f.n || 0 } : {}), ...(k === 'tombol' && !f.langkah ? { langkah: 10 } : {}) }); } }; }),
cSlider: kini === 'slider', cHitung: kini === 'hitung', cCeklis: kini === 'ceklis', cTombol: kini === 'tombol', c: { jumlah: '', n: 0, teks: '', langkah: 10, ...Object.fromEntries(Object.entries(F || {}).filter(([k, v]) => ['jumlah', 'n', 'teks', 'langkah'].includes(k) && v !== undefined)) }, setC: { jumlah: angka('jumlah'), n: angka('n'), teks: angka('teks'), langkah: angka('langkah') }, langkahCepat: [5, 10, 20, 25, 50].map((v) => ({ t: v + '%', pilih: () => ubah({ langkah: v }) })) };
}
// Bagian progres dari formulir, atau pesan salahnya
progresForm(F) {
if (F.cara === 'hitung') { const j = Math.round(+F.jumlah), n = Math.round(+F.n || 0); return !(j >= 1 && j <= 9999) ? T('Isi targetnya berapa kali.') : n < 0 ? T('Angkanya tidak boleh kurang dari 0.') : { cara: 'hitung', jumlah: j, n }; }
if (F.cara === 'ceklis') { const lama = [...(F.daftar || [])], d = String(F.teks || '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 60).map((x) => { const i = lama.findIndex((y) => y.t === x); return { t: x.slice(0, 200), ok: i >= 0 ? !!lama.splice(i, 1)[0].ok : false }; }); return d.length ? { cara: 'ceklis', daftar: d } : T('Isi minimal satu baris checklist.'); }
if (F.cara === 'tombol') { const l = Math.round(+F.langkah); return l >= 1 && l <= 100 ? { cara: 'tombol', langkah: l } : T('Isi persennya antara 1 dan 100.'); }
return {};
}
// Isi formulir memakai bahasa yang sedang dipilih
isiForm(x) { return { ...x, teks: (x.daftar || []).map((y) => y.t).join('\n'), judul: Bahasa.judul(x.judul), desk: Bahasa.desk(x.desk), kat: Bahasa.label(x.kat || '') }; }
// Salinan mulai dari nol. Hasil hitungan otomatis milik KPI lama tidak ikut
bersih({ base, was, ...x }) { return { ...Situs.nolKpi(this.isiForm(x)), desk: (x.desk || '').startsWith('Hasil sementara') ? '' : x.desk || '' }; }
salin(l, d, m) { let id = Date.now(); return l.map(({ base, was, ...x }) => ({ ...Situs.nolKpi(x), id: id++, d, desk: (x.desk || '').startsWith('Hasil sementara') ? '' : x.desk || '', tgl: this.pre(m) + '-' + String(Math.min(+x.tgl.slice(8), this.last(m))).padStart(2, '0') })); }
// Duplikat satu folder ke divisi atau bulan lain
salinan(d, m, all, go) {
const C = this.state.salin, isi = C ? this.of(C.d, C.m).length : 0, ubah = (k) => (e) => this.setState({ salin: { ...this.state.salin, [k]: +e.target.value, err: '' } });
return { salinOn: !!C && !this.state.form, bukaSalin: () => go({ salin: { d, m: m + 1, err: '' }, open: null }), tutupSalin: () => go({}),
s: { d, m, err: '', ...C, judul: T('Duplikat folder {0}, {1}', this.DIVS[d][0], this.name(m)), tombol: T('Buat {0} salinan', all.length), info: !C || (C.d === d && C.m === m) ? '' : isi ? T('Folder tujuan sudah berisi {0} KPI. Salinannya ditambahkan di situ.', isi) : T('Folder tujuan masih kosong.'), setD: ubah('d'), setM: ubah('m') },
divisi: this.DIVS.map((v, i) => ({ v: i, t: v[0] })), bulan: Array.from({ length: m + 13 }, (_, i) => ({ v: i, t: this.name(i) })),
simpanSalin: () => { if (C.d === d && C.m === m) { this.setState({ salin: { ...C, err: T('Pilih folder atau bulan yang berbeda.') } }); return; } this.put([...this.state.items, ...this.salin(all, C.d, C.m)], { salin: null, div: C.d, m: C.m, who: 'Semua', bag: '', open: null, saved: T('{0} KPI disalin ke sini', all.length) }); } };
}
page() {
const S = this.state, m = S.m, F = S.form, go = (o) => this.setState({ saved: '', salin: null, ...o });
const folders = this.DIVS.map(([name, c, dark, t], d) => {
const l = this.of(d, m), todo = l.filter((x) => x.persen < 100).sort((a, b) => a.persen - b.persen), p = [...todo, ...l.filter((x) => x.persen >= 100)];
const tx = (x) => (x ? x.persen + '% ' + Bahasa.judul(x.judul) : '');
return { name, c, dark, t, avg: this.avg(l), info: this.info(l), has: l.length ? 1 : 0, short: this.pendek(l), p1: tx(p[1]), p2: tx(p[0]), open: () => go({ div: d, open: null, who: 'Semua', bag: '', form: null }) };
});
const left = folders.filter((f) => !f.has).length;
const d = S.div === null ? 0 : S.div, all = this.of(d, m), kel = (k) => all.filter((x) => (k === '-' ? !this.BAGIAN.includes(x.bagian) : !k || x.bagian === k)), bag = S.bag === '-' && !kel('-').length ? '' : S.bag, isiBag = kel(bag), names = [...new Set(isiBag.map((x) => x.pic).filter(Boolean))].sort();
const who = names.includes(S.who) ? S.who : 'Semua', urut = (x) => (this.BAGIAN.indexOf(x.bagian) + 3) % 3, list = isiBag.filter((x) => who === 'Semua' || x.pic === who).map((x, i) => [x, i]).sort((a, b) => urut(a[0]) - urut(b[0]) || a[1] - b[1]).map(([x]) => x); // Marketing, Produksi, lalu yang belum dipilih
const rows = (l) => l.map((x, i) => { const [c, t] = this.color(x.kat), on = S.open === x.id; return { ...x, judul: Bahasa.judul(x.judul), c, t, on, cls: (on ? 'on' : '') + (i ? '' : ' first'), delay: Math.min(i, 12) * 35 + 'ms', desk: Bahasa.desk(x.desk) || T('Belum ada deskripsi.'), target: x.target || T('Belum diisi'), pic: x.pic || T('Belum diisi'), kat: Bahasa.label(x.kat) || T('Belum diisi'),
tgl: +x.tgl.slice(8) + ' ' + this.name(m), meta: (x.pic ? x.pic + ', ' : '') + +x.tgl.slice(8) + ' ' + this.BLN[this.ym(m)[1]].slice(0, 3),
adaKlip: this.BAGIAN.includes(x.bagian), klip: Bahasa.label(x.bagian), klipMark: x.bagian === 'Marketing' ? 1 : 0, klipProd: x.bagian === 'Produksi' ? 1 : 0, klipWarna: x.bagian === 'Marketing' ? '#4B2BA6' : '#8F4210', klipLogam: x.bagian === 'Marketing' ? '#8D70DE' : '#D07A35', bagian: this.tombolBagian(x.bagian, (k) => this.put(S.items.map((y) => (y.id === x.id ? { ...y, bagian: k } : y)), { saved: '' }), t, t, t === '#fff' ? '#111014' : '#ffffff'), toggle: () => go({ open: on ? null : x.id }), ...this.caraKpi(x, t), slide: (e) => this.atur(x.id, { persen: +e.target.value }), edit: () => go({ form: this.isiForm(x), sure: false }), gandakan: () => go({ form: { ...this.bersih(x), id: undefined }, sure: false }) }; });
let groups = list.length ? [{ name: '', adaNama: false, rows: rows(list) }] : [];
if (S.mode === 'minggu') {
const off = (new Date(...this.ym(m), 1).getDay() + 6) % 7, end = this.last(m);
groups = [0, 1, 2, 3, 4, 5].map((w) => { const l = list.filter((x) => this.week(x) === w), a = Math.max(1, w * 7 - off + 1), b = Math.min(end, w * 7 - off + 7); return { name: T('Minggu {0}, {1} sampai {2} {3} ({4})', w + 1, a, b, this.BLN[this.ym(m)[1]], this.info(l)), adaNama: true, rows: rows(l) }; }).filter((g) => g.rows.length);
}
const tab = (name, on, pick) => ({ name, on, pick, line: on ? 'var(--acc)' : 'transparent', fg: on ? 'var(--acc)' : 'var(--ink)' });
const set = {}; ['judul', 'desk', 'target', 'tgl', 'kat', 'pic', 'persen'].forEach((k) => { set[k] = (e) => this.setState({ form: { ...this.state.form, [k]: k === 'persen' ? +e.target.value : e.target.value, err: '' } }); });
const [fc, ft] = this.color(F && F.kat);
const pilahan = [['', T('Semua')], ['Marketing', Bahasa.label('Marketing')], ['Produksi', Bahasa.label('Produksi')], ...(kel('-').length ? [['-', T('Belum dipilih')]] : [])].map(([k, nama]) => { const l = kel(k), on = bag === k; return { nama, ket: l.length ? this.pendek(l) + ', ' + this.avg(l) : T('Belum ada KPI'), on: on ? 'true' : 'false', bg: on ? 'var(--accbg)' : 'var(--card)', fg: on ? '#ffffff' : 'var(--ink)', line: on ? 'var(--acc)' : 'var(--line)', pilih: () => go({ bag: k, who: 'Semua', open: null }) }; });
const move = (n) => go({ m: n, open: null, form: null });
const z = this.of(0, m), za = z.length ? z.reduce((a, x) => a + x.persen, 0) / z.length : 0, low = z.filter((x) => x.persen < 100).sort((a, b) => a.persen - b.persen).slice(0, 3);
const hub = { ...folders[0], blocks: Array.from({ length: 10 }, (_, i) => ({ o: i < Math.floor(za / 10) ? 1 : 0.25 })), todo: low.length ? T('Paling perlu dikejar: {0}', low.map((x) => Bahasa.judul(x.judul) + ' (' + x.persen + '%)').join(', ')) : z.length ? T('Semua target studio tercapai') : T('Tekan untuk mengisi target studio bulan ini') };
return { hub, folders: folders.slice(1), home: S.div === null, inside: S.div !== null, listOn: !F && !S.salin, formOn: !!F, adaIsi: !!all.length && !F && !S.salin, pilahan, kosongPilah: !!all.length && !list.length && !F, pesanPilah: bag === '-' ? '' : T('Belum ada KPI {0} di bulan ini. Buka satu KPI lalu pilih bagiannya, atau tekan Tambah KPI.', Bahasa.label(bag)), bagForm: this.tombolBagian(F && F.bagian, (k) => this.setState({ form: { ...this.state.form, bagian: k } }), 'var(--ink)', 'var(--accbg)', '#ffffff'), empty: !all.length, ...this.salinan(d, m, all, go), ...this.caraForm(F), groups,
note: left ? T('{0} divisi belum punya KPI bulan ini', left) : T('Semua divisi sudah punya KPI bulan ini'),
monthName: this.name(m), prevName: this.name(m - 1), noPrev: m === 0, prevDim: m === 0 ? 0.3 : 1, prev: () => m > 0 && move(m - 1), nextMonth: () => move(m + 1),
div: { name: this.DIVS[d][0], info: this.info(all) + (all.length ? T(', rata-rata {0}', this.avg(all)) : '') }, saved: S.saved ? '. ' + S.saved : '',
back: () => go({ div: null, form: null, open: null }),
modes: [tab(T('Bulanan'), S.mode === 'bulan', () => go({ mode: 'bulan' })), tab(T('Mingguan'), S.mode === 'minggu', () => go({ mode: 'minggu' }))],
who: names.length > 1 ? ['Semua', ...names].map((n) => tab(n === 'Semua' ? T('Semua PIC') : n, n === who, () => go({ who: n }))) : [],
cats: [...new Set([...Object.keys(this.CATS), ...S.items.map((x) => x.kat).filter(Boolean)])].map((x) => Bahasa.label(x)), pics: [...new Set(S.items.map((x) => x.pic).filter(Boolean))].sort(),
f: { judul: '', desk: '', target: '', tgl: '', kat: '', pic: '', persen: 0, ...F, err: (F && F.err) || '', c: fc, t: ft, angka: F ? Situs.angkaKpi({ ...F, n: +F.n || 0, jumlah: +F.jumlah || 1, daftar: typeof this.progresForm(F) === 'string' ? [] : this.progresForm(F).daftar || F.daftar }) : '', old: !!(F && F.id), tab: (F && F.judul) || T('Judul KPI'), head: T(F && F.id ? 'Ubah KPI {0}' : 'KPI baru untuk {0}', this.DIVS[d][0]), delText: S.sure ? T('Ya, hapus KPI ini') : T('Hapus KPI') }, set,
add: () => go({ form: { judul: '', desk: '', target: '', persen: 0, kat: '', pic: '', bagian: this.BAGIAN.includes(bag) ? bag : '', tgl: this.pre(m) + '-' + this.last(m) }, sure: false }),
cancel: () => go({ form: null, sure: false }),
copy: () => this.put([...S.items, ...this.salin(this.of(d, m - 1), d, m)], { saved: T('KPI {0} disalin', this.name(m - 1)) }),
save: () => {
const err = !F.judul.trim() ? T('Judul KPI belum diisi.') : !F.pic.trim() ? T('PIC belum diisi.') : !/^\d{4}-\d\d-\d\d$/.test(F.tgl) ? T('Tenggat belum diisi.') : F.tgl < '2026-12-01' ? T('Tenggat paling awal 1 Desember 2026.') : typeof this.progresForm(F) === 'string' ? this.progresForm(F) : '';
if (err) { this.setState({ form: { ...F, err } }); return; }
const id = F.id || Date.now(), lama = S.items.find((x) => x.id === F.id), v = Situs.nilaiKpi({ ...this.progresForm(F), id, d, judul: Bahasa.judulAsli(F.judul), desk: Bahasa.deskAsli(F.desk), target: F.target.trim(), persen: F.persen, kat: Bahasa.asli(F.kat.trim()), pic: F.pic.trim(), bagian: F.bagian || '', tgl: F.tgl });
// Angka awal omzet disimpan supaya order tidak terhitung dua kali
if (lama && lama.base !== undefined && lama.desk === v.desk && lama.judul === v.judul) v.base = lama.base;
const [y, b] = F.tgl.split('-').map(Number);
this.put(F.id ? S.items.map((x) => (x.id === id ? v : x)) : [...S.items, v], { form: null, open: id, who: 'Semua', bag: bag && bag !== v.bagian ? '' : bag, m: (y - 2026) * 12 + b - 12, saved: T('KPI disimpan') });
},
del: () => (S.sure ? this.put(S.items.filter((x) => x.id !== F.id), { form: null, sure: false, saved: T('KPI dihapus') }) : this.setState({ sure: true })) };
}
}
const TEMPLATE = String.raw`<div class="{{theme}}" style="min-height: 100vh; box-sizing: border-box; background: var(--bg); color: var(--ink); font-family: 'Noto Sans', system-ui, sans-serif; font-size: 16px; line-height: 1.5">
<sc-if value="{{kunci}}"><div class="tile" style="min-height: 100vh; box-sizing: border-box; display: flex; align-items: center; justify-content: center; padding: 40px 20px"><div style="width: min(100%, 480px)"><div class="step" style="width: 210px; box-sizing: border-box; background: var(--accbg); color: #ffffff; padding: 13px 38px 11px; font-weight: 800; font-size: 18px">TERKUNCI</div><div style="background: var(--accbg); padding: 14px"><div style="background: var(--card); padding: clamp(20px, 4vw, 34px)"><h1 style="margin: 0; font-weight: 900; font-size: 34px; line-height: 1.15">Masuk dulu</h1><p style="margin: 10px 0 20px; font-size: 18px">Ruang ini hanya untuk tim Zamera Studio.</p><a href="index.html" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: var(--accbg); color: #ffffff; display: inline-flex; align-items: center; text-decoration: none">Ke halaman masuk</a></div></div></div></div></sc-if>
<sc-if value="{{terbuka}}">
<header style="max-width: 1120px; margin: 0 auto; box-sizing: border-box; padding: 16px 24px 0">
<div style="display: flex; flex-wrap: wrap; gap: 4px 24px; justify-content: space-between; align-items: center">
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px"><a href="portal.html" style="display: inline-flex; align-items: center; gap: 10px; min-height: 44px; text-decoration: none; font-weight: 800; font-size: 18px"><svg aria-hidden="true" viewBox="0 0 12 12" width="24" height="24"><path fill="var(--acc)" d="M5 0h2v1h2v2h2v2h1v2h-1v5H7V8H5v4H1V7H0V5h1V3h2V1h2z"></path></svg>Kembali ke portal</a><button onClick="{{flipNight}}" aria-label="{{nightText}}" style="display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-width: 44px; min-height: 44px; padding: 0 0; border: 3px solid var(--acc); background: transparent; font-weight: 800; font-size: 16px"><sc-if value="{{sunOff}}"><svg aria-hidden="true" viewBox="0 0 10 10" width="24" height="24"><path fill="var(--acc)" d="M4 0h2v1H5v1H4v3h1v1h1v1h3V6h1v2H9v1H8v1H3V9H2V8H1V7H0V3h1V2h1V1h2z"></path></svg></sc-if><sc-if value="{{nightOn}}"><svg aria-hidden="true" viewBox="0 0 10 10" width="24" height="24"><path fill="#F2A66E" d="M3 3h4v4H3zM4 0h2v2H4zM4 8h2v2H4zM0 4h2v2H0zM8 4h2v2H8zM1 1h1v1H1zM8 1h1v1H8zM1 8h1v1H1zM8 8h1v1H8z"></path></svg></sc-if></button><div role="group" aria-label="Bahasa" style="display: inline-flex; border: 3px solid var(--acc)"><button onClick="{{bhs.keEn}}" aria-pressed="{{bhs.e.0}}" aria-label="English" lang="en" style="min-width: 42px; min-height: 38px; border: 0; padding: 0; background: {{bhs.e.1}}; color: {{bhs.e.2}}; font-weight: 800; font-size: 15px">EN</button><button onClick="{{bhs.keId}}" aria-pressed="{{bhs.i.0}}" aria-label="Bahasa Indonesia" lang="id" style="min-width: 42px; min-height: 38px; border: 0; padding: 0; background: {{bhs.i.1}}; color: {{bhs.i.2}}; font-weight: 800; font-size: 15px">ID</button></div></div>
<nav aria-label="Ruang" style="display: flex; flex-wrap: wrap; gap: 4px; margin-left: -12px"><a href="kpi.html" aria-current="page" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; font-weight: 800; color: var(--acc); border-bottom: 3px solid var(--acc)">KPI</a><a href="order.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Order</a><a href="timeline.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Timeline harian</a><a href="target.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Target</a><a href="brief.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Brief pekerjaan</a><a href="tahunan.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Target 1 tahun</a><a href="progres.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Progresku</a><sc-if value="{{kelola}}"><a href="akun.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Pengaturan</a></sc-if></nav>
</div>
<div style="margin-top: 28px; display: flex; flex-wrap: wrap; gap: 0 24px; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid var(--ink)">
<div style="flex: 1 1 460px; min-width: 0; display: flex; gap: 16px; align-items: flex-start; padding-bottom: 28px"><h1 style="margin: 0; color: var(--acc); font-weight: 900; font-size: clamp(50px, 7.6vw, 98px); line-height: 0.98; letter-spacing: -0.03em; word-spacing: 0.08em">KPI</h1><div style="writing-mode: vertical-rl; font-size: 20px; font-weight: 800; letter-spacing: 0.04em; margin-top: 14px">Zamera Studio</div></div>
<div style="position: relative; flex: 0 1 460px; min-width: min(100%, 300px); height: 310px"><div class="tile" style="position: absolute; left: 22%; right: 0; top: 70px; bottom: 0"></div>
<button onClick="{{next}}" aria-label="Bowie, lihat progres berikutnya" style="position: absolute; right: 3%; bottom: 0; width: calc(80% - 128px); border: 0; padding: 0; background: none"><svg aria-hidden="true" viewBox="0 0 44 34" style="width: 100%; height: auto"><path fill="#111014" d="M23 0h1v1h-1zM26 0h1v1h-1zM22 1h1v1h-1zM26 1h1v1h-1zM21 2h1v1h-1zM26 2h1v1h-1zM20 3h1v1h-1zM26 3h1v1h-1zM19 4h1v1h-1zM27 4h1v1h-1zM18 5h1v1h-1zM27 5h1v1h-1zM17 6h1v1h-1zM27 6h1v1h-1zM14 7h3v1h-3zM27 7h3v1h-3zM12 8h2v1h-2zM30 8h2v1h-2zM11 9h1v1h-1zM32 9h1v1h-1zM10 10h1v1h-1zM33 10h1v1h-1zM9 11h1v1h-1zM34 11h1v1h-1zM8 12h1v1h-1zM35 12h1v1h-1zM7 13h1v1h-1zM10 13h4v1h-4zM30 13h4v1h-4zM36 13h1v1h-1zM6 14h1v1h-1zM9 14h2v1h-2zM13 14h2v1h-2zM29 14h2v1h-2zM33 14h2v1h-2zM37 14h1v1h-1zM6 15h1v1h-1zM9 15h2v1h-2zM12 15h3v1h-3zM29 15h2v1h-2zM32 15h3v1h-3zM37 15h1v1h-1zM6 16h1v1h-1zM9 16h6v1h-6zM29 16h6v1h-6zM37 16h1v1h-1zM5 17h1v1h-1zM10 17h4v1h-4zM30 17h4v1h-4zM38 17h1v1h-1zM5 18h1v1h-1zM18 18h1v1h-1zM25 18h1v1h-1zM38 18h1v1h-1zM5 19h1v1h-1zM38 19h1v1h-1zM5 20h1v1h-1zM12 20h1v1h-1zM31 20h1v1h-1zM38 20h1v1h-1zM5 21h1v1h-1zM13 21h1v1h-1zM30 21h1v1h-1zM38 21h1v1h-1zM6 22h1v1h-1zM14 22h16v1h-16zM37 22h1v1h-1zM6 23h1v1h-1zM37 23h1v1h-1zM6 24h1v1h-1zM37 24h1v1h-1zM6 25h2v1h-2zM12 25h1v1h-1zM31 25h1v1h-1zM36 25h2v1h-2zM5 26h1v1h-1zM13 26h1v1h-1zM30 26h1v1h-1zM38 26h1v1h-1zM4 27h1v1h-1zM14 27h1v1h-1zM29 27h1v1h-1zM39 27h1v1h-1zM3 28h1v1h-1zM15 28h1v1h-1zM28 28h1v1h-1zM40 28h1v1h-1zM3 29h1v1h-1zM16 29h2v1h-2zM26 29h2v1h-2zM40 29h1v1h-1zM2 30h1v1h-1zM18 30h8v1h-8zM41 30h1v1h-1zM1 31h1v1h-1zM9 31h1v1h-1zM34 31h1v1h-1zM42 31h1v1h-1zM0 32h1v1h-1zM9 32h1v1h-1zM34 32h1v1h-1zM43 32h1v1h-1zM9 33h2v1h-2zM33 33h2v1h-2z"></path><path fill="#74839A" d="M17 7h10v1h-10zM14 8h16v1h-16zM12 9h5v1h-5zM27 9h5v1h-5zM11 10h22v1h-22zM10 11h24v1h-24zM9 12h26v1h-26zM8 13h2v1h-2zM14 13h16v1h-16zM34 13h2v1h-2zM7 14h2v1h-2zM15 14h14v1h-14zM35 14h2v1h-2zM7 15h2v1h-2zM15 15h14v1h-14zM35 15h2v1h-2zM7 16h2v1h-2zM15 16h14v1h-14zM35 16h2v1h-2zM6 17h4v1h-4zM14 17h16v1h-16zM34 17h4v1h-4zM6 18h12v1h-12zM26 18h12v1h-12zM6 19h10v1h-10zM28 19h10v1h-10zM6 20h1v1h-1zM8 20h1v1h-1zM35 20h1v1h-1zM37 20h1v1h-1zM6 21h1v1h-1zM8 21h1v1h-1zM35 21h1v1h-1zM37 21h1v1h-1zM8 22h1v1h-1zM35 22h1v1h-1zM8 23h1v1h-1zM35 23h1v1h-1zM8 24h1v1h-1zM35 24h1v1h-1zM8 25h1v1h-1zM35 25h1v1h-1zM8 26h1v1h-1zM35 26h1v1h-1zM8 27h2v1h-2zM34 27h2v1h-2zM9 28h1v1h-1zM34 28h1v1h-1zM9 29h1v1h-1zM34 29h1v1h-1zM9 30h1v1h-1zM34 30h1v1h-1z"></path><path fill="#93A2B8" d="M17 9h10v1h-10z"></path><path fill="#55627A" d="M24 0h2v1h-2zM23 1h3v1h-3zM22 2h4v1h-4zM21 3h5v1h-5zM20 4h7v1h-7zM19 5h8v1h-8zM18 6h9v1h-9zM7 20h1v1h-1zM36 20h1v1h-1zM7 21h1v1h-1zM36 21h1v1h-1zM7 22h1v1h-1zM36 22h1v1h-1zM7 23h1v1h-1zM36 23h1v1h-1zM7 24h1v1h-1zM36 24h1v1h-1zM6 26h2v1h-2zM36 26h2v1h-2zM5 27h3v1h-3zM36 27h3v1h-3zM4 28h5v1h-5zM35 28h5v1h-5zM4 29h5v1h-5zM35 29h5v1h-5zM3 30h6v1h-6zM35 30h6v1h-6zM2 31h7v1h-7zM35 31h7v1h-7zM1 32h8v1h-8zM35 32h8v1h-8zM0 33h9v1h-9zM35 33h9v1h-9z"></path><path fill="#F4F4F7" d="M19 18h6v1h-6zM16 19h12v1h-12zM9 20h3v1h-3zM13 20h18v1h-18zM32 20h3v1h-3zM9 21h1v1h-1zM14 21h16v1h-16zM34 21h1v1h-1zM9 22h3v1h-3zM32 22h3v1h-3zM9 23h3v1h-3zM32 23h3v1h-3zM9 24h3v1h-3zM32 24h3v1h-3zM9 25h3v1h-3zM32 25h3v1h-3zM9 26h4v1h-4zM31 26h4v1h-4zM10 27h4v1h-4zM30 27h4v1h-4zM10 28h5v1h-5zM29 28h5v1h-5zM10 29h6v1h-6zM28 29h6v1h-6zM10 30h8v1h-8zM26 30h8v1h-8zM10 31h24v1h-24zM10 32h24v1h-24zM11 33h22v1h-22z"></path><path fill="#F2A66E" d="M10 21h2v1h-2zM32 21h2v1h-2z"></path><path fill="#fff" d="M11 14h2v1h-2zM31 14h2v1h-2zM11 15h1v1h-1zM31 15h1v1h-1zM12 21h1v1h-1zM31 21h1v1h-1zM13 22h1v1h-1zM30 22h1v1h-1zM13 23h18v1h-18zM14 24h1v1h-1zM17 24h2v1h-2zM21 24h2v1h-2zM25 24h2v1h-2zM29 24h1v1h-1zM16 28h1v1h-1zM27 28h1v1h-1zM19 29h2v1h-2zM23 29h2v1h-2z"></path><path fill="#8E2F45" d="M12 22h1v1h-1zM31 22h1v1h-1zM12 23h1v1h-1zM31 23h1v1h-1zM12 24h2v1h-2zM15 24h2v1h-2zM19 24h2v1h-2zM23 24h2v1h-2zM27 24h2v1h-2zM30 24h2v1h-2zM13 25h18v1h-18zM14 26h16v1h-16zM15 27h14v1h-14zM17 28h10v1h-10zM18 29h1v1h-1zM21 29h2v1h-2zM25 29h1v1h-1z"></path></svg></button>
<div aria-live="polite" style="position: absolute; left: 0; top: 0; width: 226px; height: 226px; box-sizing: border-box; border: 5px solid #F2A66E; border-radius: 50%; background: var(--bg); display: flex; align-items: center; justify-content: center; text-align: center; padding: 26px; font-size: 18px; font-weight: 800; line-height: 1.35">{{bubble}}</div>
<div style="position: absolute; left: 23%; bottom: 14px; background: var(--accbg); color: #ffffff; padding: 3px 12px; font-size: 16px; font-weight: 800">Bowie</div>
<svg aria-hidden="true" viewBox="0 0 34 30" width="34" height="30" style="position: absolute; left: 187px; top: 170px; shape-rendering: auto"><path fill="var(--bg)" d="M17 0 32 27 2 17z"></path><path fill="none" stroke="#F2A66E" stroke-width="5" stroke-linejoin="round" d="M20 3 31 27 5 19"></path></svg>
</div>
</div>
</header>
<main style="max-width: 1120px; margin: 0 auto; box-sizing: border-box; padding: 36px 24px 64px">
<datalist id="dl-kat"><sc-for list="{{cats}}" as="c"><option value="{{c}}"></option></sc-for></datalist>
<datalist id="dl-pic"><sc-for list="{{pics}}" as="c"><option value="{{c}}"></option></sc-for></datalist>
<sc-if value="{{home}}">
<div style="display: flex; flex-wrap: wrap; gap: 14px 24px; justify-content: space-between; align-items: center"><div style="display: flex; align-items: center; gap: 12px"><button onClick="{{prev}}" disabled="{{noPrev}}" aria-label="Bulan sebelumnya" style="width: 48px; height: 48px; border: 4px solid var(--acc); background: transparent; padding: 0; opacity: {{prevDim}}"><svg aria-hidden="true" viewBox="0 0 8 8" width="24" height="24" style="margin: 0 auto"><path fill="var(--acc)" d="M5 0h2v2H6v1H5v2h1v1h1v2H5V7H4V6H3V5H2V3h1V2h1V1h1z"></path></svg></button>
<h2 style="margin: 0; font-weight: 800; font-size: clamp(22px, 2.6vw, 28px); line-height: 1.2">{{monthName}}</h2>
<button onClick="{{nextMonth}}" aria-label="Bulan berikutnya" style="width: 48px; height: 48px; border: 4px solid var(--acc); background: transparent; padding: 0"><svg aria-hidden="true" viewBox="0 0 8 8" width="24" height="24" style="margin: 0 auto"><path fill="var(--acc)" d="M3 0H1v2h1v1h1v2H2v1H1v2h2V7h1V6h1V5h1V3H5V2H4V1H3z"></path></svg></button></div><div style="font-size: 17px">{{note}}</div></div>
<div class="hub" style="margin-top: 32px">
<div class="step" style="width: min(100%, 300px); box-sizing: border-box; background: #35197F; color: #fff; padding: 13px 38px 11px; font-weight: 800; font-size: 18px">ZAMERA KPI</div>
<div style="background: #35197F; padding: 60px clamp(14px, 3vw, 32px) 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 130px), 1fr)); gap: 46px 18px">
<sc-for list="{{folders}}" as="d">
<button class="fold" onClick="{{d.open}}">
<span class="ear step" style="background: {{d.dark}}"></span>
<span class="back" style="background: {{d.dark}}"></span>
<span class="paper p1" style="opacity: {{d.has}}">{{d.p1}}</span>
<span class="paper p2" style="opacity: {{d.has}}; top: 66px">{{d.p2}}</span>
<span class="front" style="background: {{d.c}}; color: {{d.t}}"><span style="font-weight: 900; font-size: 20px; line-height: 1.2">{{d.name}}</span><span style="font-weight: 900; font-size: 26px; line-height: 1.25">{{d.avg}}</span><span style="font-size: 15px; font-weight: 600">{{d.short}}</span></span>
</button>
</sc-for>
</div>
<button class="pocket" onClick="{{hub.open}}">
<span style="display: flex; justify-content: space-between; align-items: baseline; gap: 16px; font-weight: 900; line-height: 1.1"><span style="font-size: clamp(30px, 4vw, 46px); letter-spacing: -0.02em">Zamera Studio</span><span style="font-size: clamp(30px, 4vw, 46px)">{{hub.avg}}</span></span>
<span style="display: block; margin-top: 6px; font-size: 18px; font-weight: 600">{{hub.info}}</span>
<span aria-hidden="true" style="margin-top: 18px; display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 4px"><sc-for list="{{hub.blocks}}" as="b"><span style="display: block; height: 22px; background: #fff; opacity: {{b.o}}"></span></sc-for></span>
<span style="display: block; margin-top: 16px; font-size: 17px">{{hub.todo}}</span>
</button>
</div>
</sc-if>
<sc-if value="{{inside}}">
<div style="display: flex; flex-wrap: wrap; gap: 14px 24px; justify-content: space-between; align-items: center"><button onClick="{{back}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: transparent; color: var(--ink)">Semua folder</button><div style="display: flex; align-items: center; gap: 12px"><button onClick="{{prev}}" disabled="{{noPrev}}" aria-label="Bulan sebelumnya" style="width: 48px; height: 48px; border: 4px solid var(--acc); background: transparent; padding: 0; opacity: {{prevDim}}"><svg aria-hidden="true" viewBox="0 0 8 8" width="24" height="24" style="margin: 0 auto"><path fill="var(--acc)" d="M5 0h2v2H6v1H5v2h1v1h1v2H5V7H4V6H3V5H2V3h1V2h1V1h1z"></path></svg></button>
<h2 style="margin: 0; font-weight: 800; font-size: clamp(22px, 2.6vw, 28px); line-height: 1.2">{{monthName}}</h2>
<button onClick="{{nextMonth}}" aria-label="Bulan berikutnya" style="width: 48px; height: 48px; border: 4px solid var(--acc); background: transparent; padding: 0"><svg aria-hidden="true" viewBox="0 0 8 8" width="24" height="24" style="margin: 0 auto"><path fill="var(--acc)" d="M3 0H1v2h1v1h1v2H2v1H1v2h2V7h1V6h1V5h1V3H5V2H4V1H3z"></path></svg></button></div></div>
<div class="masuk" style="margin-top: 28px; display: flex; flex-wrap: wrap; gap: 14px 24px; justify-content: space-between; align-items: flex-end">
<div><h2 style="margin: 0; font-weight: 900; font-size: 44px; line-height: 1.1; letter-spacing: -0.02em">{{div.name}}</h2><div aria-live="polite" style="margin-top: 6px; font-size: 18px">{{div.info}}{{saved}}</div></div>
<div style="display: flex; flex-wrap: wrap; gap: 12px"><sc-if value="{{adaIsi}}"><button onClick="{{bukaSalin}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: transparent; color: var(--ink)">Duplikat folder</button></sc-if><button onClick="{{add}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: var(--accbg); color: #fff">Tambah KPI</button></div>
</div>
<sc-if value="{{salinOn}}">
<section class="masuk" style="margin-top: 28px; border: 5px solid var(--acc); background: var(--card); padding: clamp(18px, 3vw, 32px); display: flex; flex-direction: column; gap: 20px">
<div><h3 style="margin: 0; font-weight: 800; font-size: 24px; line-height: 1.3">{{s.judul}}</h3><p style="margin: 6px 0 0; font-size: 17px">Salinannya mulai dari 0%. Folder asli tidak berubah.</p></div>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 20px">
<div><label for="s-div" style="display: block; font-weight: 600; margin-bottom: 6px">Ke folder</label><select id="s-div" class="fld" value="{{s.d}}" onChange="{{s.setD}}"><sc-for list="{{divisi}}" as="v"><option value="{{v.v}}">{{v.t}}</option></sc-for></select></div>
<div><label for="s-bulan" style="display: block; font-weight: 600; margin-bottom: 6px">Bulan</label><select id="s-bulan" class="fld" value="{{s.m}}" onChange="{{s.setM}}"><sc-for list="{{bulan}}" as="v"><option value="{{v.v}}">{{v.t}}</option></sc-for></select></div>
</div>
<div aria-live="polite">{{s.info}}</div>
<div role="alert" style="font-weight: 800; color: var(--err)">{{s.err}}</div>
<div style="display: flex; flex-wrap: wrap; gap: 12px; justify-content: flex-end"><button onClick="{{tutupSalin}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: transparent; color: var(--ink)">Batal</button><button onClick="{{simpanSalin}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: var(--accbg); color: #fff">{{s.tombol}}</button></div>
</section>
</sc-if>
<sc-if value="{{listOn}}">
<sc-if value="{{adaIsi}}"><div class="pilah" role="group" aria-label="Marketing atau produksi"><sc-for list="{{pilahan}}" as="p"><button aria-pressed="{{p.on}}" onClick="{{p.pilih}}" style="border: 4px solid {{p.line}}; background: {{p.bg}}; color: {{p.fg}}"><span style="font-weight: 900; font-size: 20px; line-height: 1.25">{{p.nama}}</span><span style="font-size: 15px">{{p.ket}}</span></button></sc-for></div></sc-if>
<div style="margin-top: 22px; display: flex; flex-wrap: wrap; gap: 12px 28px">
<div role="group" aria-label="Tampilan" style="display: flex"><sc-for list="{{modes}}" as="m"><button aria-pressed="{{m.on}}" onClick="{{m.pick}}" style="border: 0; border-bottom: 4px solid {{m.line}}; background: none; min-height: 44px; padding: 0 14px; font-weight: 800; font-size: 17px; color: {{m.fg}}">{{m.name}}</button></sc-for></div>
<div role="group" aria-label="Saring menurut PIC" style="display: flex; flex-wrap: wrap"><sc-for list="{{who}}" as="m"><button aria-pressed="{{m.on}}" onClick="{{m.pick}}" style="border: 0; border-bottom: 4px solid {{m.line}}; background: none; min-height: 44px; padding: 0 14px; font-weight: 600; font-size: 17px; color: {{m.fg}}">{{m.name}}</button></sc-for></div>
</div>
<sc-for list="{{groups}}" as="g">
<sc-if value="{{g.adaNama}}"><h3 style="margin: 28px 0 0; font-weight: 800; font-size: 20px; line-height: 1.3">{{g.name}}</h3></sc-if>
<div style="padding-top: 0">
<sc-for list="{{g.rows}}" as="r">
<div class="row {{r.cls}}" style="color: {{r.t}}; animation-delay: {{r.delay}}"><div class="lift">
<button class="head" aria-expanded="{{r.on}}" onClick="{{r.toggle}}">
<span class="step" style="background: {{r.c}}; font-weight: 800; font-size: 18px; line-height: 1.35">{{r.judul}}</span>
<sc-if value="{{r.adaKlip}}"><span class="klip" style="color: {{r.klipWarna}}"><svg class="kawat" aria-hidden="true" viewBox="0 0 8 14" width="16" height="28"><path fill="{{r.klipLogam}}" d="M2 0h4v1H2zM1 1h1v12H1zM6 1h1v10H6zM2 13h2v1H2zM4 4h1v9H4zM3 3h1v1H3z"></path></svg><svg aria-hidden="true" viewBox="0 0 10 10" width="20" height="20"><path fill="currentColor" style="opacity: {{r.klipMark}}" d="M7 0h1v8H7zM5 1h2v6H5zM3 2h2v4H3zM0 3h3v2H0zM1 5h2v4H1zM9 3h1v2H9z"></path><path fill="currentColor" style="opacity: {{r.klipProd}}" d="M7 0h2v1h1v2H9v1H8V3H7V2H6V1h1zM5 2h1v1h1v1h1v1H7v1H6v1H5v1H4v1H3v1H0V7h1V6h1V5h1V4h1V3h1z"></path></svg>{{r.klip}}</span></sc-if>
<span class="step kanan" style="flex: none; background: {{r.c}}; display: flex; gap: 16px; align-items: baseline"><span class="meta" style="font-weight: 600">{{r.meta}}</span><span style="font-weight: 900; font-size: 18px; font-variant-numeric: tabular-nums">{{r.angka}}<sc-if value="{{r.adaKlip}}"><span class="klipkecil"><svg aria-hidden="true" viewBox="0 0 8 14" width="8" height="14"><path fill="currentColor" d="M2 0h4v1H2zM1 1h1v12H1zM6 1h1v10H6zM2 13h2v1H2zM4 4h1v9H4zM3 3h1v1H3z"></path></svg>{{r.klip}}</span></sc-if></span></span>
</button>
<sc-if value="{{r.cepat}}"><button class="cepat" aria-label="{{r.lCepat}}" onClick="{{r.tambah}}">{{r.tCepat}}</button></sc-if>
<div class="det" style="background: {{r.c}}"><div><div style="padding: 14px 34px 8px; display: flex; flex-wrap: wrap; gap: 20px 48px">
<div style="flex: 2 1 300px"><p style="margin: 0; font-size: 18px; max-width: 60ch">{{r.desk}}</p>
<sc-if value="{{r.pSlider}}"><label style="display: block; margin-top: 18px; font-weight: 800">Progres {{r.persen}}%<input type="range" min="0" max="100" value="{{r.persen}}" onChange="{{r.slide}}" style="accent-color: {{r.t}}"></label></sc-if>
<sc-if value="{{r.pHitung}}"><div style="margin-top: 18px"><div style="font-weight: 800">Progres {{r.persen}}%</div><div class="ht"><button aria-label="{{r.lKurang}}" onClick="{{r.kurang}}" style="min-height: 56px; min-width: 76px; padding: 0 16px; border: 4px solid {{r.t}}; font-weight: 900; font-size: 20px; background: transparent; color: {{r.t}}">-1</button><input id="{{r.idn}}" type="number" min="0" inputmode="numeric" aria-label="Jumlah yang sudah selesai" value="{{r.n}}" onChange="{{r.isiN}}"><span style="font-weight: 800; font-size: 20px">{{r.dari}}</span><button aria-label="{{r.lTambah}}" onClick="{{r.tambah}}" style="min-height: 56px; min-width: 76px; padding: 0 16px; border: 4px solid {{r.t}}; font-weight: 900; font-size: 20px; background: #fff; color: #111014">+1</button></div></div></sc-if>
<sc-if value="{{r.pTombol}}"><div style="margin-top: 18px"><div style="font-weight: 800">Progres {{r.persen}}%</div><div class="ht"><button aria-label="{{r.lKurang}}" onClick="{{r.kurang}}" style="min-height: 56px; min-width: 76px; padding: 0 16px; border: 4px solid {{r.t}}; font-weight: 900; font-size: 20px; background: transparent; color: {{r.t}}">{{r.tKurang}}</button><button aria-label="{{r.lTambah}}" onClick="{{r.tambah}}" style="min-height: 56px; min-width: 76px; padding: 0 16px; border: 4px solid {{r.t}}; font-weight: 900; font-size: 20px; background: #fff; color: #111014">{{r.tTambah}}</button></div></div></sc-if>
<sc-if value="{{r.pCeklis}}"><div style="margin-top: 18px"><div style="font-weight: 800; margin-bottom: 4px">Progres {{r.persen}}%</div><sc-for list="{{r.butir}}" as="k"><button class="butir" aria-pressed="{{k.on}}" onClick="{{k.klik}}"><span style="flex: none; width: 28px; height: 28px; box-sizing: border-box; border: 4px solid {{r.t}}; background: {{k.bg}}; display: flex; align-items: center; justify-content: center"><svg aria-hidden="true" viewBox="0 0 8 8" width="16" height="16" style="opacity: {{k.centang}}"><path fill="{{k.warna}}" d="M6 1h2v2H7v1H6v1H5v1H4v1H3V6H2V5H1V4H0V3h2v1h1v1h1V4h1V3h1z"></path></svg></span><span style="text-decoration: {{k.deco}}">{{k.t}}</span></button></sc-for></div></sc-if>
<div role="group" aria-label="Bagian" style="margin-top: 14px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px"><span style="font-weight: 800; margin-right: 6px">Bagian</span><sc-for list="{{r.bagian}}" as="k"><button aria-pressed="{{k.on}}" onClick="{{k.pilih}}" style="min-height: 44px; padding: 0 14px; border: 3px solid {{r.t}}; background: {{k.bg}}; color: {{k.fg}}; font-weight: 700; font-size: 16px">{{k.nama}}</button></sc-for></div></div>
<dl style="flex: 1 1 240px; margin: 0; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 6px 18px; align-content: start"><dt style="font-weight: 800">Target</dt><dd style="margin: 0">{{r.target}}</dd><dt style="font-weight: 800">Kategori</dt><dd style="margin: 0">{{r.kat}}</dd><dt style="font-weight: 800">PIC</dt><dd style="margin: 0">{{r.pic}}</dd><dt style="font-weight: 800">Tenggat</dt><dd style="margin: 0">{{r.tgl}}</dd></dl>
<div style="flex: none; align-self: flex-end; display: flex; flex-wrap: wrap; gap: 12px"><button onClick="{{r.gandakan}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 16px; border: 4px solid {{r.t}}; background: transparent; color: {{r.t}}">Duplikat KPI</button><button onClick="{{r.edit}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 0; background: #fff; color: #111014">Ubah KPI</button></div>
</div></div></div>
<div class="lip" style="background: {{r.c}}"></div>
</div></div>
</sc-for>
</div>
</sc-for>
<sc-if value="{{kosongPilah}}"><p style="margin: 28px 0 0; font-size: 18px; max-width: 58ch">{{pesanPilah}}</p></sc-if>
<sc-if value="{{empty}}">
<div style="margin-top: 28px; border: 4px dashed #8F909B; padding: 36px clamp(20px, 4vw, 40px)"><h3 style="margin: 0; font-weight: 800; font-size: 24px; line-height: 1.3">Folder {{monthName}} masih kosong</h3><p style="margin: 8px 0 20px; font-size: 18px; max-width: 58ch">Buat KPI baru, atau salin dari {{prevName}} lalu sesuaikan. KPI yang disalin mulai dari 0%.</p><div style="display: flex; flex-wrap: wrap; gap: 12px"><button onClick="{{add}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: var(--accbg); color: #fff">Tambah KPI</button><button onClick="{{copy}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: transparent; color: var(--ink)">Salin dari {{prevName}}</button></div></div>
</sc-if>
</sc-if>
<sc-if value="{{formOn}}">
<div style="margin-top: 40px"><div class="head" style="color: {{f.t}}"><span class="step" style="background: {{f.c}}; font-weight: 800; font-size: 18px; line-height: 1.35">{{f.tab}}</span><span class="step" style="flex: none; background: {{f.c}}; font-weight: 900; font-size: 18px">{{f.angka}}</span></div>
<div style="background: {{f.c}}; padding: 14px"><div style="background: var(--card); padding: clamp(18px, 3vw, 32px); display: flex; flex-direction: column; gap: 20px">
<h3 style="margin: 0; font-weight: 800; font-size: 24px; line-height: 1.3">{{f.head}}</h3>
<div><label for="f-judul" style="display: block; font-weight: 600; margin-bottom: 6px">Judul KPI</label><input id="f-judul" class="fld" value="{{f.judul}}" onChange="{{set.judul}}" placeholder="Contoh: Posting 8 konten animasi"></div>
<div><label for="f-desk" style="display: block; font-weight: 600; margin-bottom: 6px">Deskripsi</label><textarea id="f-desk" class="fld" rows="3" value="{{f.desk}}" onChange="{{set.desk}}" placeholder="Apa yang harus dikerjakan"></textarea></div>
<div role="group" aria-label="Bagian"><div style="font-weight: 600; margin-bottom: 6px">Bagian</div><div style="display: flex; flex-wrap: wrap; gap: 8px"><sc-for list="{{bagForm}}" as="k"><button aria-pressed="{{k.on}}" onClick="{{k.pilih}}" style="min-height: 48px; padding: 0 18px; border: 3px solid var(--ink); background: {{k.bg}}; color: {{k.fg}}; font-weight: 700; font-size: 17px">{{k.nama}}</button></sc-for></div></div>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 20px">
<div><label for="f-target" style="display: block; font-weight: 600; margin-bottom: 6px">Target</label><input id="f-target" class="fld" value="{{f.target}}" onChange="{{set.target}}" placeholder="Contoh: 8 konten"></div>
<div><label for="f-tgl" style="display: block; font-weight: 600; margin-bottom: 6px">Tenggat</label><input id="f-tgl" class="fld" value="{{f.tgl}}" onChange="{{set.tgl}}" placeholder="" type="date"></div>
<div><label for="f-kat" style="display: block; font-weight: 600; margin-bottom: 6px">Kategori</label><input id="f-kat" class="fld" value="{{f.kat}}" onChange="{{set.kat}}" placeholder="Pilih atau tulis baru" list="dl-kat"></div>
<div><label for="f-pic" style="display: block; font-weight: 600; margin-bottom: 6px">PIC</label><input id="f-pic" class="fld" value="{{f.pic}}" onChange="{{set.pic}}" placeholder="Pilih atau tulis nama" list="dl-pic"></div>
</div>
<div role="group" aria-label="Cara menghitung progres"><div style="font-weight: 600; margin-bottom: 6px">Cara menghitung progres</div><div class="cara"><sc-for list="{{cara}}" as="k"><button aria-pressed="{{k.on}}" onClick="{{k.pilih}}" style="border: 4px solid {{k.line}}; background: {{k.bg}}; color: {{k.fg}}"><span style="font-weight: 800; font-size: 17px">{{k.nama}}</span><span style="font-size: 14px; line-height: 1.35">{{k.ket}}</span></button></sc-for></div></div>
<sc-if value="{{cSlider}}"><div><label for="f-persen" style="display: block; font-weight: 600; margin-bottom: 6px">Progres {{f.persen}}%</label><input id="f-persen" type="range" min="0" max="100" value="{{f.persen}}" onChange="{{set.persen}}" style="accent-color: var(--acc)"></div></sc-if>
<sc-if value="{{cHitung}}"><div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 260px)); gap: 20px"><div><label for="f-jumlah" style="display: block; font-weight: 600; margin-bottom: 6px">Targetnya berapa kali</label><input id="f-jumlah" class="fld" type="number" min="1" inputmode="numeric" value="{{c.jumlah}}" onChange="{{setC.jumlah}}" placeholder="12"></div><div><label for="f-n" style="display: block; font-weight: 600; margin-bottom: 6px">Sudah selesai</label><input id="f-n" class="fld" type="number" min="0" inputmode="numeric" value="{{c.n}}" onChange="{{setC.n}}"></div></div></sc-if>
<sc-if value="{{cCeklis}}"><div><label for="f-teks" style="display: block; font-weight: 600; margin-bottom: 6px">Isi checklist, satu baris satu hal</label><textarea id="f-teks" class="fld" rows="5" value="{{c.teks}}" onChange="{{setC.teks}}"></textarea></div></sc-if>
<sc-if value="{{cTombol}}"><div><label for="f-langkah" style="display: block; font-weight: 600; margin-bottom: 6px">Sekali tekan naik berapa persen</label><div style="display: flex; flex-wrap: wrap; gap: 8px"><input id="f-langkah" class="fld" style="width: 110px" type="number" min="1" max="100" inputmode="numeric" value="{{c.langkah}}" onChange="{{setC.langkah}}"><sc-for list="{{langkahCepat}}" as="k"><button onClick="{{k.pilih}}" style="min-height: 48px; padding: 0 14px; border: 3px solid var(--line); background: transparent; font-weight: 700">{{k.t}}</button></sc-for></div></div></sc-if>
<div role="alert" style="font-weight: 800; color: var(--err)">{{f.err}}</div>
<div style="display: flex; flex-wrap: wrap; gap: 12px"><sc-if value="{{f.old}}"><button onClick="{{del}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--err); background: transparent; color: var(--err)">{{f.delText}}</button></sc-if><div style="margin-left: auto; display: flex; flex-wrap: wrap; gap: 12px"><button onClick="{{cancel}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: transparent; color: var(--ink)">Batal</button><button onClick="{{save}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: var(--accbg); color: #fff">Simpan KPI</button></div></div>
</div></div></div>
</sc-if>
</sc-if>
</main>
</sc-if>
</div>`;
Situs.mulai(Halaman, TEMPLATE);
