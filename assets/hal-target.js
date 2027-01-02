// Halaman Target
'use strict';
class Halaman extends DCLogic {
KEY = 'zamera-kpi-1';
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
get HINT() { return T("Isi potion naik setiap ada target yang dicentang."); }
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
componentWillUnmount() { clearInterval(this.clock); clearInterval(this.timer); }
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
ROWS = ["               KKKKKKKKK              ",
"             KKhhhhhhhhhKK            ",
"            KhhhKKKKKKKhhhK           ",
"           KhhKKhhhhhhhKKhhK          ",
"           KhKhhhhhhhhhhhKhK          ",
"           KgKhhhhhhhhhhhKgK          ",
"           KgKhhhhhhhhhhhKgK          ",
"           KggKKhhhhhhhKKggK          ",
"            KgggKKKKKKKgggK           ",
"             KKgggggggggKK            ",
"             KtKKKKKKKKKtK            ",
"             KgtttttttttgK            ",
"             KgggggggggggK            ",
"             KgggggggggggK            ",
"             KgggOOOOOgggK            ",
"             KggOyyoooOggK            ",
"             KgOyooooooOgK            ",
"             KgOoooooooOgK            ",
"             KgOOoooooOOgK            ",
"             KgOOOOOOOOOgK            ",
"             KgOOooyyOOOgK            ",
"             KgOOoyooOOOgK            ",
"            KggOOoyooOOOggK           ",
"            KgOOooyoooOOOgK           ",
"           KggOOoyooooOOO..K          ",
"           KgOOooyooooOOOO.K          ",
"           KgOOooyooooOOOO.K          ",
"          KggOOooyoooooOOO..K         ",
"          KgOOoooyoooooOOOO.K         ",
"         KggOOooyyooaaoOOOO..K        ",
"         KgOOoooyooacbaoOOOO.K        ",
"         KgOOoooyooabbaoOOOO.K        ",
"        KggOOoooyoooaaooOOOO..K       ",
"        KgOOoooyoooooooooOOOO.K       ",
"       KggOOoooyoooooooooOOOO..K      ",
"       KgOOoooyoooooooooooOOOO.K      ",
"       KgOOoooyoooooeeeoooOOOO.K      ",
"      KggOOoooyooooeiifeooOOOO..K     ",
"      KgOOoooyyooooeiffeoooOOOO.K     ",
"     KggOOoooyyooooefffeoooOOOO..K    ",
"     KgOOoooyyonnoooeeeoooooOOOO.K    ",
"    KggOOBBoyynlmnooooooooooOOOO..K   ",
"    KgOOBXHyyonmmnoooooooooooOOOO.K   ",
"   KggOOBHHyyoonnoooollooooooOOOO..K  ",
"   KgOOooByyoooooooolyTloooooOOOOO.K  ",
"   KgOOoooyyoooooooolTTlooooooOOOO.K  ",
"  KggOOoooyyooooooooolloooooooOOOO..K ",
"  KgOOoooyyooooooooooooooooooooOOOO.K ",
" KggOOoooyyoorrroooooooooooccooOOOO..K",
" KgOOoooyooorwwRrooooooooocGGcooOOOO.K",
" KgOOoooyooorwRRrooooooooocGGcooOOOO.K",
" KgOOoooyooorRRRrddddddooooccoooOOOO.K",
" KgOOoooyddoorrrooooooooodddooooOOOO.K",
" KgOOoddyoooooooooooooooooooooddOOOO.K",
" KgOOOOoyoooooooooooooooooooooOOOOOO.K",
" KggOOOooyyoooooooooooooooooOOOOOOO..K",
"  KgOOOOOooyoooooooooooooOOOOOOOOOO.K ",
"  KgggOOOOOOOOooooOOOOOOOOOOOOOOO...K ",
"   KKggggOOOOOOOOOOOOOOOOOOOOO....KK  ",
"     KKKggggggOOOOOOOOOOO......KKK    ",
"        KKKKKggggggg......KKKKK       ",
"             KKKKKKKKKKKKK            "];
TOP = 14; // baris cairan paling atas saat penuh
END = 60; // sama dengan botol kosong
DIV = [
{ name: 'Zamera Studio', c: { O: '#35197F', o: '#5F3CC4', y: '#CDBDF7', s: '#8D70DE' } },
{ name: 'Enderboy', c: { O: '#1F1D26', o: '#4A4755', y: '#B5B1C2', s: '#7A7687' } },
{ name: 'Eira Stone', c: { O: '#2C5797', o: '#78A6EA', y: '#DCEAFF', s: '#A9C8F5' } },
{ name: 'Averis', c: { O: '#8664D6', o: '#BDA5F5', y: '#F0E9FF', s: '#D8C9FB' } },
{ name: 'LTK Zamera', c: { O: '#CC6C2B', o: '#F5A66B', y: '#FFE3C9', s: '#FBC69D' } },
{ name: 'Anima Ao', c: { O: '#5A4536', o: '#9C806A', y: '#E3D3C4', s: '#BDA591' } }];
SEED = [];
state = { at: null, lv: null, items: this.load() };
load() {
try { const v = JSON.parse(this.peek()); if (Array.isArray(v)) return v; } catch (e) {}
return this.SEED.map(([id, d, judul, desk, target, persen, kat, pic, tgl]) => ({ id, d, judul, desk, target, persen, kat, pic, tgl }));
}
onStore() { this.setState({ items: this.load(), lv: null }); }
list(i) { return this.state.items.filter((x) => x.d === i && x.tgl.startsWith(Situs.kunci())).sort((a, b) => (a.tgl < b.tgl ? -1 : a.tgl > b.tgl ? 1 : a.id - b.id)); }
avg(i) { const l = this.list(i); return l.length ? l.reduce((a, x) => a + x.persen, 0) / l.length : 0; }
goal(i) { return Math.round(this.END - (this.END - this.TOP) * this.avg(i) / 100); }
// Naikkan atau turunkan cairan satu baris piksel tiap langkah
pour() {
clearInterval(this.timer);
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { this.setState({ lv: null }); return; }
this.timer = setInterval(() => {
const lv = (this.state.lv || []).map((v, i) => v + Math.sign(this.goal(i) - v));
if (lv.every((v, i) => v === this.goal(i))) { clearInterval(this.timer); this.setState({ lv: null }); } else this.setState({ lv });
}, 60);
}
// Centang berarti 100%. Kalau dilepas, kembali ke persen sebelumnya
flip(id) {
const lv = this.state.lv || this.DIV.map((_, n) => this.goal(n));
const items = this.state.items.map((x) => (x.id !== id ? x : Situs.balikKpi(x)));
try { this.raw = JSON.stringify(items); Gudang.setItem(this.KEY, this.raw); } catch (e) {}
this.setState({ items, lv }, () => this.pour());
}
draw(L) {
const d = {}, liquid = 'Oo'+'ydabcefirRnmlBGwXHT';
const put = (k, x, y, n) => { d['p' + k] = (d['p' + k] || '') + 'M' + x + ' ' + (y + 12) + 'h' + n + 'v1h-' + n + 'z'; };
// Permukaan cairan berbentuk oval saat botol belum penuh
let a = 0, b = -1;
if (L > this.TOP && L < this.END) { const r = this.ROWS[Math.min(L + 2, 57)]; for (let x = 0; x < r.length; x++) if (liquid.includes(r[x])) { if (b < 0) a = x; b = x; } }
const inset = [3, 1, 0, 1, 3];
this.ROWS.forEach((r, y) => {
let last = '', from = 0;
for (let x = 0; x <= r.length; x++) {
let k = r[x] || ' ';
if (liquid.includes(k)) {
const q = y - L;
if (q < 0) k = k === 'd' ? 't' : 'h';
else if (b > 0 && q < 5) {
const m = inset[q], inside = x >= a + m && x <= b - m;
if (q === 0 || q === 4) { if (inside) k = 'O'; else if (q === 0) k = 'h'; }
else if (!inside) { if (q === 1) k = 'h'; }
else k = x < a + 3 && q !== 2 || x > b - 3 && q !== 2 || x === a || x === b ? 'O' : 's';
}
}
if (k === '.' || k === 'w') k = 'W';
if (k !== last) { if (last && last !== ' ') put(last, from, y, x - from); last = k; from = x; }
}
});
return d;
}
page() {
const { at } = this.state;
const pots = this.DIV.map((v, i) => {
const l = this.list(i), n = l.filter((x) => x.persen >= 100).length, all = l.length, L = this.state.lv ? this.state.lv[i] : this.goal(i);
return { name: v.name, c: v.c, d: this.draw(L), bub: L === this.TOP ? 1 : 0, status: !all ? T('Belum ada target') : n === all ? T('Penuh, semua beres') : T('{0} dari {1} beres', n, all), isi: Math.round(this.avg(i)) + '%', open: () => this.setState({ at: i }) };
});
const i = at === null ? 0 : at;
return { pots, shelf: at === null, detail: at !== null, cur: pots[i], back: () => this.setState({ at: null }),
main: pots[0], rest: pots.slice(1), items: this.list(i).map((x) => { const on = x.persen >= 100, hasil = (x.desk || '').match(/^Hasil sementara (.+)\.$/); return { name: Bahasa.judul(x.judul), on, info: [x.pic, T('tenggat {0}', +x.tgl.slice(8) + ' ' + Situs.BLN[+x.tgl.slice(5, 7) - 1]), hasil && x.target ? T('{0} dari {1}', hasil[1], x.target) : ''].filter(Boolean).join(', '), due: on ? T('Beres') : x.persen + '%', bg: on ? 'var(--accbg)' : 'var(--card)', tick: on ? 1 : 0, flip: () => this.flip(x.id) }; }) };
}
}
const TEMPLATE = String.raw`<div class="{{theme}}" style="min-height: 100vh; box-sizing: border-box; background: var(--bg); color: var(--ink); font-family: 'Noto Sans', system-ui, sans-serif; font-size: 16px; line-height: 1.5">
<sc-if value="{{kunci}}"><div class="tile" style="min-height: 100vh; box-sizing: border-box; display: flex; align-items: center; justify-content: center; padding: 40px 20px"><div style="width: min(100%, 480px)"><div class="step" style="width: 210px; box-sizing: border-box; background: var(--accbg); color: #ffffff; padding: 13px 38px 11px; font-weight: 800; font-size: 18px">TERKUNCI</div><div style="background: var(--accbg); padding: 14px"><div style="background: var(--card); padding: clamp(20px, 4vw, 34px)"><h1 style="margin: 0; font-weight: 900; font-size: 34px; line-height: 1.15">Masuk dulu</h1><p style="margin: 10px 0 20px; font-size: 18px">Ruang ini hanya untuk tim Zamera Studio.</p><a href="index.html" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: var(--accbg); color: #ffffff; display: inline-flex; align-items: center; text-decoration: none">Ke halaman masuk</a></div></div></div></div></sc-if>
<sc-if value="{{terbuka}}">
<header style="max-width: 1120px; margin: 0 auto; box-sizing: border-box; padding: 16px 24px 0">
<div style="display: flex; flex-wrap: wrap; gap: 4px 24px; justify-content: space-between; align-items: center">
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px"><a href="portal.html" style="display: inline-flex; align-items: center; gap: 10px; min-height: 44px; text-decoration: none; font-weight: 800; font-size: 18px"><svg aria-hidden="true" viewBox="0 0 12 12" width="24" height="24"><path fill="var(--acc)" d="M5 0h2v1h2v2h2v2h1v2h-1v5H7V8H5v4H1V7H0V5h1V3h2V1h2z"></path></svg>Kembali ke portal</a><button onClick="{{flipNight}}" aria-label="{{nightText}}" style="display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-width: 44px; min-height: 44px; padding: 0 0; border: 3px solid var(--acc); background: transparent; font-weight: 800; font-size: 16px"><sc-if value="{{sunOff}}"><svg aria-hidden="true" viewBox="0 0 10 10" width="24" height="24"><path fill="var(--acc)" d="M4 0h2v1H5v1H4v3h1v1h1v1h3V6h1v2H9v1H8v1H3V9H2V8H1V7H0V3h1V2h1V1h2z"></path></svg></sc-if><sc-if value="{{nightOn}}"><svg aria-hidden="true" viewBox="0 0 10 10" width="24" height="24"><path fill="#F2A66E" d="M3 3h4v4H3zM4 0h2v2H4zM4 8h2v2H4zM0 4h2v2H0zM8 4h2v2H8zM1 1h1v1H1zM8 1h1v1H8zM1 8h1v1H1zM8 8h1v1H8z"></path></svg></sc-if></button><div role="group" aria-label="Bahasa" style="display: inline-flex; border: 3px solid var(--acc)"><button onClick="{{bhs.keEn}}" aria-pressed="{{bhs.e.0}}" aria-label="English" lang="en" style="min-width: 42px; min-height: 38px; border: 0; padding: 0; background: {{bhs.e.1}}; color: {{bhs.e.2}}; font-weight: 800; font-size: 15px">EN</button><button onClick="{{bhs.keId}}" aria-pressed="{{bhs.i.0}}" aria-label="Bahasa Indonesia" lang="id" style="min-width: 42px; min-height: 38px; border: 0; padding: 0; background: {{bhs.i.1}}; color: {{bhs.i.2}}; font-weight: 800; font-size: 15px">ID</button></div></div>
<nav aria-label="Ruang" style="display: flex; flex-wrap: wrap; gap: 4px; margin-left: -12px"><a href="kpi.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">KPI</a><a href="order.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Order</a><a href="timeline.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Timeline harian</a><a href="target.html" aria-current="page" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; font-weight: 800; color: var(--acc); border-bottom: 3px solid var(--acc)">Target</a><a href="brief.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Brief pekerjaan</a><a href="tahunan.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Target 1 tahun</a><a href="inventaris.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Inventaris</a><sc-if value="{{bolehKeuangan}}"><a href="keuangan.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Keuangan</a></sc-if><a href="progres.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Progresku</a><sc-if value="{{kelola}}"><a href="akun.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Pengaturan</a></sc-if></nav>
</div>
<div style="margin-top: 28px; display: flex; flex-wrap: wrap; gap: 0 24px; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid var(--ink)">
<div style="flex: 1 1 460px; min-width: 0; display: flex; gap: 16px; align-items: flex-start; padding-bottom: 28px"><h1 style="margin: 0; color: var(--acc); font-weight: 900; font-size: clamp(50px, 7.6vw, 98px); line-height: 0.98; letter-spacing: -0.03em; word-spacing: 0.08em">Target</h1><div style="writing-mode: vertical-rl; font-size: 20px; font-weight: 800; letter-spacing: 0.04em; margin-top: 14px">Zamera Studio</div></div>
<div style="position: relative; flex: 0 1 460px; min-width: min(100%, 300px); height: 310px"><div class="tile" style="position: absolute; left: 22%; right: 0; top: 70px; bottom: 0"></div>
<button onClick="{{next}}" aria-label="Bowie, lihat progres berikutnya" style="position: absolute; right: 3%; bottom: 0; width: calc(80% - 128px); border: 0; padding: 0; background: none"><svg aria-hidden="true" viewBox="0 0 44 34" style="width: 100%; height: auto"><path fill="#111014" d="M23 0h1v1h-1zM26 0h1v1h-1zM22 1h1v1h-1zM26 1h1v1h-1zM21 2h1v1h-1zM26 2h1v1h-1zM20 3h1v1h-1zM26 3h1v1h-1zM19 4h1v1h-1zM27 4h1v1h-1zM18 5h1v1h-1zM27 5h1v1h-1zM17 6h1v1h-1zM27 6h1v1h-1zM14 7h3v1h-3zM27 7h3v1h-3zM12 8h2v1h-2zM30 8h2v1h-2zM11 9h1v1h-1zM32 9h1v1h-1zM10 10h1v1h-1zM33 10h1v1h-1zM9 11h1v1h-1zM34 11h1v1h-1zM8 12h1v1h-1zM35 12h1v1h-1zM7 13h1v1h-1zM10 13h4v1h-4zM30 13h4v1h-4zM36 13h1v1h-1zM6 14h1v1h-1zM9 14h2v1h-2zM13 14h2v1h-2zM29 14h2v1h-2zM33 14h2v1h-2zM37 14h1v1h-1zM6 15h1v1h-1zM9 15h2v1h-2zM12 15h3v1h-3zM29 15h2v1h-2zM32 15h3v1h-3zM37 15h1v1h-1zM6 16h1v1h-1zM9 16h6v1h-6zM29 16h6v1h-6zM37 16h1v1h-1zM5 17h1v1h-1zM10 17h4v1h-4zM30 17h4v1h-4zM38 17h1v1h-1zM5 18h1v1h-1zM18 18h1v1h-1zM25 18h1v1h-1zM38 18h1v1h-1zM5 19h1v1h-1zM38 19h1v1h-1zM5 20h1v1h-1zM12 20h1v1h-1zM31 20h1v1h-1zM38 20h1v1h-1zM5 21h1v1h-1zM13 21h1v1h-1zM30 21h1v1h-1zM38 21h1v1h-1zM6 22h1v1h-1zM14 22h16v1h-16zM37 22h1v1h-1zM6 23h1v1h-1zM37 23h1v1h-1zM6 24h1v1h-1zM37 24h1v1h-1zM6 25h2v1h-2zM12 25h1v1h-1zM31 25h1v1h-1zM36 25h2v1h-2zM5 26h1v1h-1zM13 26h1v1h-1zM30 26h1v1h-1zM38 26h1v1h-1zM4 27h1v1h-1zM14 27h1v1h-1zM29 27h1v1h-1zM39 27h1v1h-1zM3 28h1v1h-1zM15 28h1v1h-1zM28 28h1v1h-1zM40 28h1v1h-1zM3 29h1v1h-1zM16 29h2v1h-2zM26 29h2v1h-2zM40 29h1v1h-1zM2 30h1v1h-1zM18 30h8v1h-8zM41 30h1v1h-1zM1 31h1v1h-1zM9 31h1v1h-1zM34 31h1v1h-1zM42 31h1v1h-1zM0 32h1v1h-1zM9 32h1v1h-1zM34 32h1v1h-1zM43 32h1v1h-1zM9 33h2v1h-2zM33 33h2v1h-2z"></path><path fill="#74839A" d="M17 7h10v1h-10zM14 8h16v1h-16zM12 9h5v1h-5zM27 9h5v1h-5zM11 10h22v1h-22zM10 11h24v1h-24zM9 12h26v1h-26zM8 13h2v1h-2zM14 13h16v1h-16zM34 13h2v1h-2zM7 14h2v1h-2zM15 14h14v1h-14zM35 14h2v1h-2zM7 15h2v1h-2zM15 15h14v1h-14zM35 15h2v1h-2zM7 16h2v1h-2zM15 16h14v1h-14zM35 16h2v1h-2zM6 17h4v1h-4zM14 17h16v1h-16zM34 17h4v1h-4zM6 18h12v1h-12zM26 18h12v1h-12zM6 19h10v1h-10zM28 19h10v1h-10zM6 20h1v1h-1zM8 20h1v1h-1zM35 20h1v1h-1zM37 20h1v1h-1zM6 21h1v1h-1zM8 21h1v1h-1zM35 21h1v1h-1zM37 21h1v1h-1zM8 22h1v1h-1zM35 22h1v1h-1zM8 23h1v1h-1zM35 23h1v1h-1zM8 24h1v1h-1zM35 24h1v1h-1zM8 25h1v1h-1zM35 25h1v1h-1zM8 26h1v1h-1zM35 26h1v1h-1zM8 27h2v1h-2zM34 27h2v1h-2zM9 28h1v1h-1zM34 28h1v1h-1zM9 29h1v1h-1zM34 29h1v1h-1zM9 30h1v1h-1zM34 30h1v1h-1z"></path><path fill="#93A2B8" d="M17 9h10v1h-10z"></path><path fill="#55627A" d="M24 0h2v1h-2zM23 1h3v1h-3zM22 2h4v1h-4zM21 3h5v1h-5zM20 4h7v1h-7zM19 5h8v1h-8zM18 6h9v1h-9zM7 20h1v1h-1zM36 20h1v1h-1zM7 21h1v1h-1zM36 21h1v1h-1zM7 22h1v1h-1zM36 22h1v1h-1zM7 23h1v1h-1zM36 23h1v1h-1zM7 24h1v1h-1zM36 24h1v1h-1zM6 26h2v1h-2zM36 26h2v1h-2zM5 27h3v1h-3zM36 27h3v1h-3zM4 28h5v1h-5zM35 28h5v1h-5zM4 29h5v1h-5zM35 29h5v1h-5zM3 30h6v1h-6zM35 30h6v1h-6zM2 31h7v1h-7zM35 31h7v1h-7zM1 32h8v1h-8zM35 32h8v1h-8zM0 33h9v1h-9zM35 33h9v1h-9z"></path><path fill="#F4F4F7" d="M19 18h6v1h-6zM16 19h12v1h-12zM9 20h3v1h-3zM13 20h18v1h-18zM32 20h3v1h-3zM9 21h1v1h-1zM14 21h16v1h-16zM34 21h1v1h-1zM9 22h3v1h-3zM32 22h3v1h-3zM9 23h3v1h-3zM32 23h3v1h-3zM9 24h3v1h-3zM32 24h3v1h-3zM9 25h3v1h-3zM32 25h3v1h-3zM9 26h4v1h-4zM31 26h4v1h-4zM10 27h4v1h-4zM30 27h4v1h-4zM10 28h5v1h-5zM29 28h5v1h-5zM10 29h6v1h-6zM28 29h6v1h-6zM10 30h8v1h-8zM26 30h8v1h-8zM10 31h24v1h-24zM10 32h24v1h-24zM11 33h22v1h-22z"></path><path fill="#F2A66E" d="M10 21h2v1h-2zM32 21h2v1h-2z"></path><path fill="#fff" d="M11 14h2v1h-2zM31 14h2v1h-2zM11 15h1v1h-1zM31 15h1v1h-1zM12 21h1v1h-1zM31 21h1v1h-1zM13 22h1v1h-1zM30 22h1v1h-1zM13 23h18v1h-18zM14 24h1v1h-1zM17 24h2v1h-2zM21 24h2v1h-2zM25 24h2v1h-2zM29 24h1v1h-1zM16 28h1v1h-1zM27 28h1v1h-1zM19 29h2v1h-2zM23 29h2v1h-2z"></path><path fill="#8E2F45" d="M12 22h1v1h-1zM31 22h1v1h-1zM12 23h1v1h-1zM31 23h1v1h-1zM12 24h2v1h-2zM15 24h2v1h-2zM19 24h2v1h-2zM23 24h2v1h-2zM27 24h2v1h-2zM30 24h2v1h-2zM13 25h18v1h-18zM14 26h16v1h-16zM15 27h14v1h-14zM17 28h10v1h-10zM18 29h1v1h-1zM21 29h2v1h-2zM25 29h1v1h-1z"></path></svg></button>
<div aria-live="polite" style="position: absolute; left: 0; top: 0; width: 226px; height: 226px; box-sizing: border-box; border: 5px solid #F2A66E; border-radius: 50%; background: var(--bg); display: flex; align-items: center; justify-content: center; text-align: center; padding: 26px; font-size: 18px; font-weight: 800; line-height: 1.35">{{bubble}}</div>
<div style="position: absolute; left: 23%; bottom: 14px; background: var(--accbg); color: #ffffff; padding: 3px 12px; font-size: 16px; font-weight: 800">Bowie</div>
<svg aria-hidden="true" viewBox="0 0 34 30" width="34" height="30" style="position: absolute; left: 187px; top: 170px; shape-rendering: auto"><path fill="var(--bg)" d="M17 0 32 27 2 17z"></path><path fill="none" stroke="#F2A66E" stroke-width="5" stroke-linejoin="round" d="M20 3 31 27 5 19"></path></svg>
</div>
</div>
</header>
<main style="max-width: 1120px; margin: 0 auto; box-sizing: border-box; padding: 36px 24px 64px">
<sc-if value="{{shelf}}">
<h2 style="margin: 0; font-weight: 800; letter-spacing: -0.01em; font-size: 28px; line-height: 1.2">{{bulanIni}}</h2>
<p style="margin: 6px 0 0; font-size: 17px">Potion menunjukkan progres KPI bulan ini. Tekan satu botol untuk melihat targetnya.</p>
<div class="masuk" style="margin-top: 20px; display: flex; flex-wrap: wrap; gap: 28px 0; align-items: stretch">
<button class="pot" onClick="{{main.open}}" style="flex: 1 1 300px; border: 0; padding: 0; background: none; display: flex; flex-direction: column; text-align: center">
<span class="tile" style="flex: 1; display: flex; align-items: flex-end; justify-content: center; width: 100%; box-sizing: border-box; background-size: calc(100% / 7) 45px; padding: 24px 12px 0"><svg aria-hidden="true" viewBox="0 0 38 74" style="height: clamp(320px, 38vw, 470px); width: auto; max-width: 100%"><path fill="#000" d="{{main.d.pK}}"></path><path fill="#fff" d="{{main.d.pW}}"></path><path fill="#C8FDFF" d="{{main.d.pg}}"></path><path fill="#EBFAFC" d="{{main.d.ph}}"></path><path fill="#A0DDDD" d="{{main.d.pt}}"></path><path fill="{{main.c.O}}" d="{{main.d.pO}}"></path><path fill="{{main.c.o}}" d="{{main.d.po}}"></path><path fill="{{main.c.y}}" d="{{main.d.py}}"></path><path fill="#484458" d="{{main.d.pd}}"></path><path fill="#1C00E2" d="{{main.d.pa}}"></path><path fill="#00646C" d="{{main.d.pb}}"></path><path fill="#00922E" d="{{main.d.pc}}"></path><path fill="#B7267C" d="{{main.d.pe}}"></path><path fill="#FF14FA" d="{{main.d.pf}}"></path><path fill="#FFA3D6" d="{{main.d.pi}}"></path><path fill="#B92530" d="{{main.d.pr}}"></path><path fill="#FF3A14" d="{{main.d.pR}}"></path><path fill="#643410" d="{{main.d.pn}}"></path><path fill="#877D6E" d="{{main.d.pm}}"></path><path fill="#AAAC34" d="{{main.d.pl}}"></path><path fill="#0068D2" d="{{main.d.pB}}"></path><path fill="#00E600" d="{{main.d.pG}}"></path><path fill="#C8FDFF" d="{{main.d.pX}}"></path><path fill="#EBFAFC" d="{{main.d.pH}}"></path><path fill="#A0DDDD" d="{{main.d.pT}}"></path><path fill="{{main.c.s}}" d="{{main.d.ps}}"></path><g class="bub" style="opacity: {{main.bub}}"><path fill="#000000" d="M17 1h1v1h-1zM18 1h1v1h-1zM16 2h1v1h-1zM19 2h1v1h-1zM16 3h1v1h-1zM19 3h1v1h-1zM17 4h1v1h-1zM18 4h1v1h-1zM22 4h1v1h-1zM23 4h1v1h-1zM21 5h1v1h-1zM24 5h1v1h-1zM21 6h1v1h-1zM24 6h1v1h-1zM16 7h1v1h-1zM17 7h1v1h-1zM22 7h1v1h-1zM23 7h1v1h-1zM15 8h1v1h-1zM18 8h1v1h-1zM15 9h1v1h-1zM18 9h1v1h-1zM16 10h1v1h-1zM17 10h1v1h-1zM19 15h1v1h-1zM20 15h1v1h-1zM18 16h1v1h-1zM21 16h1v1h-1zM18 17h1v1h-1zM21 17h1v1h-1zM19 18h1v1h-1zM20 18h1v1h-1zM22 23h1v1h-1zM23 23h1v1h-1zM21 24h1v1h-1zM24 24h1v1h-1zM21 25h1v1h-1zM24 25h1v1h-1zM22 26h1v1h-1zM23 26h1v1h-1z"></path><path fill="#484458" d="M18 2h1v1h-1zM17 3h1v1h-1zM18 3h1v1h-1zM23 5h1v1h-1zM22 6h1v1h-1zM23 6h1v1h-1zM17 8h1v1h-1zM16 9h1v1h-1zM17 9h1v1h-1zM20 16h1v1h-1zM19 17h1v1h-1zM20 17h1v1h-1zM23 24h1v1h-1zM22 25h1v1h-1zM23 25h1v1h-1z"></path><path fill="#967DAA" d="M17 2h1v1h-1zM22 5h1v1h-1zM16 8h1v1h-1zM19 16h1v1h-1zM22 24h1v1h-1z"></path></g></svg></span>
<span aria-hidden="true" style="display: block; width: 100%; height: 14px; background: var(--card); border-bottom: 8px solid var(--ink)"></span>
<span style="display: block; width: 100%; min-height: 118px; padding-top: 14px"><span style="display: block; font-weight: 900; font-size: 34px; line-height: 1.1">{{main.name}}</span><span style="display: block; margin-top: 6px; font-weight: 800; font-size: 24px; line-height: 1.2">{{main.isi}}</span><span style="display: block; font-size: 17px">{{main.status}}</span></span>
</button>
<div style="flex: 3 1 520px; min-width: min(100%, 300px); display: grid; grid-template-columns: repeat(auto-fit, minmax(106px, 1fr)); row-gap: 28px">
<sc-for list="{{rest}}" as="p">
<button class="pot" onClick="{{p.open}}" style="border: 0; padding: 0; background: none; display: flex; flex-direction: column; text-align: center">
<span class="tile" style="flex: 1; display: flex; align-items: flex-end; justify-content: center; width: 100%; box-sizing: border-box; background-size: calc(100% / 3) 45px; padding: 24px 6px 0"><svg aria-hidden="true" viewBox="0 0 38 74" style="height: clamp(160px, 19vw, 236px); width: auto; max-width: 100%"><path fill="#000" d="{{p.d.pK}}"></path><path fill="#fff" d="{{p.d.pW}}"></path><path fill="#C8FDFF" d="{{p.d.pg}}"></path><path fill="#EBFAFC" d="{{p.d.ph}}"></path><path fill="#A0DDDD" d="{{p.d.pt}}"></path><path fill="{{p.c.O}}" d="{{p.d.pO}}"></path><path fill="{{p.c.o}}" d="{{p.d.po}}"></path><path fill="{{p.c.y}}" d="{{p.d.py}}"></path><path fill="#484458" d="{{p.d.pd}}"></path><path fill="#1C00E2" d="{{p.d.pa}}"></path><path fill="#00646C" d="{{p.d.pb}}"></path><path fill="#00922E" d="{{p.d.pc}}"></path><path fill="#B7267C" d="{{p.d.pe}}"></path><path fill="#FF14FA" d="{{p.d.pf}}"></path><path fill="#FFA3D6" d="{{p.d.pi}}"></path><path fill="#B92530" d="{{p.d.pr}}"></path><path fill="#FF3A14" d="{{p.d.pR}}"></path><path fill="#643410" d="{{p.d.pn}}"></path><path fill="#877D6E" d="{{p.d.pm}}"></path><path fill="#AAAC34" d="{{p.d.pl}}"></path><path fill="#0068D2" d="{{p.d.pB}}"></path><path fill="#00E600" d="{{p.d.pG}}"></path><path fill="#C8FDFF" d="{{p.d.pX}}"></path><path fill="#EBFAFC" d="{{p.d.pH}}"></path><path fill="#A0DDDD" d="{{p.d.pT}}"></path><path fill="{{p.c.s}}" d="{{p.d.ps}}"></path><g class="bub" style="opacity: {{p.bub}}"><path fill="#000000" d="M17 1h1v1h-1zM18 1h1v1h-1zM16 2h1v1h-1zM19 2h1v1h-1zM16 3h1v1h-1zM19 3h1v1h-1zM17 4h1v1h-1zM18 4h1v1h-1zM22 4h1v1h-1zM23 4h1v1h-1zM21 5h1v1h-1zM24 5h1v1h-1zM21 6h1v1h-1zM24 6h1v1h-1zM16 7h1v1h-1zM17 7h1v1h-1zM22 7h1v1h-1zM23 7h1v1h-1zM15 8h1v1h-1zM18 8h1v1h-1zM15 9h1v1h-1zM18 9h1v1h-1zM16 10h1v1h-1zM17 10h1v1h-1zM19 15h1v1h-1zM20 15h1v1h-1zM18 16h1v1h-1zM21 16h1v1h-1zM18 17h1v1h-1zM21 17h1v1h-1zM19 18h1v1h-1zM20 18h1v1h-1zM22 23h1v1h-1zM23 23h1v1h-1zM21 24h1v1h-1zM24 24h1v1h-1zM21 25h1v1h-1zM24 25h1v1h-1zM22 26h1v1h-1zM23 26h1v1h-1z"></path><path fill="#484458" d="M18 2h1v1h-1zM17 3h1v1h-1zM18 3h1v1h-1zM23 5h1v1h-1zM22 6h1v1h-1zM23 6h1v1h-1zM17 8h1v1h-1zM16 9h1v1h-1zM17 9h1v1h-1zM20 16h1v1h-1zM19 17h1v1h-1zM20 17h1v1h-1zM23 24h1v1h-1zM22 25h1v1h-1zM23 25h1v1h-1z"></path><path fill="#967DAA" d="M17 2h1v1h-1zM22 5h1v1h-1zM16 8h1v1h-1zM19 16h1v1h-1zM22 24h1v1h-1z"></path></g></svg></span>
<span aria-hidden="true" style="display: block; width: 100%; height: 14px; background: var(--card); border-bottom: 8px solid var(--ink)"></span>
<span style="display: block; width: 100%; min-height: 118px; padding-top: 14px"><span style="display: block; font-weight: 800; font-size: 20px; line-height: 1.2">{{p.name}}</span><span style="display: block; margin-top: 4px; font-weight: 800; font-size: 20px; line-height: 1.2">{{p.isi}}</span><span style="display: block; font-size: 15px">{{p.status}}</span></span>
</button>
</sc-for>
</div>
</div>
</sc-if>
<sc-if value="{{detail}}">
<button onClick="{{back}}" style="border: 4px solid var(--acc); background: transparent; min-height: 48px; padding: 0 18px; font-weight: 800; letter-spacing: -0.01em; font-size: 20px">Semua potion</button>
<div class="masuk" style="margin-top: 24px; display: flex; flex-wrap: wrap; gap: 24px 48px; align-items: flex-start">
<div style="flex: 1 1 280px; position: sticky; top: 0; z-index: 1; background: var(--bg)">
<div class="tile" style="background-size: calc(100% / 6) 47px; padding: 20px 12px 0"><svg aria-hidden="true" viewBox="0 0 38 74" style="height: clamp(190px, 38vw, 440px); width: auto; max-width: 100%; margin: 0 auto"><path fill="#000" d="{{cur.d.pK}}"></path><path fill="#fff" d="{{cur.d.pW}}"></path><path fill="#C8FDFF" d="{{cur.d.pg}}"></path><path fill="#EBFAFC" d="{{cur.d.ph}}"></path><path fill="#A0DDDD" d="{{cur.d.pt}}"></path><path fill="{{cur.c.O}}" d="{{cur.d.pO}}"></path><path fill="{{cur.c.o}}" d="{{cur.d.po}}"></path><path fill="{{cur.c.y}}" d="{{cur.d.py}}"></path><path fill="#484458" d="{{cur.d.pd}}"></path><path fill="#1C00E2" d="{{cur.d.pa}}"></path><path fill="#00646C" d="{{cur.d.pb}}"></path><path fill="#00922E" d="{{cur.d.pc}}"></path><path fill="#B7267C" d="{{cur.d.pe}}"></path><path fill="#FF14FA" d="{{cur.d.pf}}"></path><path fill="#FFA3D6" d="{{cur.d.pi}}"></path><path fill="#B92530" d="{{cur.d.pr}}"></path><path fill="#FF3A14" d="{{cur.d.pR}}"></path><path fill="#643410" d="{{cur.d.pn}}"></path><path fill="#877D6E" d="{{cur.d.pm}}"></path><path fill="#AAAC34" d="{{cur.d.pl}}"></path><path fill="#0068D2" d="{{cur.d.pB}}"></path><path fill="#00E600" d="{{cur.d.pG}}"></path><path fill="#C8FDFF" d="{{cur.d.pX}}"></path><path fill="#EBFAFC" d="{{cur.d.pH}}"></path><path fill="#A0DDDD" d="{{cur.d.pT}}"></path><path fill="{{cur.c.s}}" d="{{cur.d.ps}}"></path><g class="bub" style="opacity: {{cur.bub}}"><path fill="#000000" d="M17 1h1v1h-1zM18 1h1v1h-1zM16 2h1v1h-1zM19 2h1v1h-1zM16 3h1v1h-1zM19 3h1v1h-1zM17 4h1v1h-1zM18 4h1v1h-1zM22 4h1v1h-1zM23 4h1v1h-1zM21 5h1v1h-1zM24 5h1v1h-1zM21 6h1v1h-1zM24 6h1v1h-1zM16 7h1v1h-1zM17 7h1v1h-1zM22 7h1v1h-1zM23 7h1v1h-1zM15 8h1v1h-1zM18 8h1v1h-1zM15 9h1v1h-1zM18 9h1v1h-1zM16 10h1v1h-1zM17 10h1v1h-1zM19 15h1v1h-1zM20 15h1v1h-1zM18 16h1v1h-1zM21 16h1v1h-1zM18 17h1v1h-1zM21 17h1v1h-1zM19 18h1v1h-1zM20 18h1v1h-1zM22 23h1v1h-1zM23 23h1v1h-1zM21 24h1v1h-1zM24 24h1v1h-1zM21 25h1v1h-1zM24 25h1v1h-1zM22 26h1v1h-1zM23 26h1v1h-1z"></path><path fill="#484458" d="M18 2h1v1h-1zM17 3h1v1h-1zM18 3h1v1h-1zM23 5h1v1h-1zM22 6h1v1h-1zM23 6h1v1h-1zM17 8h1v1h-1zM16 9h1v1h-1zM17 9h1v1h-1zM20 16h1v1h-1zM19 17h1v1h-1zM20 17h1v1h-1zM23 24h1v1h-1zM22 25h1v1h-1zM23 25h1v1h-1z"></path><path fill="#967DAA" d="M17 2h1v1h-1zM22 5h1v1h-1zM16 8h1v1h-1zM19 16h1v1h-1zM22 24h1v1h-1z"></path></g></svg></div>
<div aria-hidden="true" style="height: 14px; background: var(--card); border-bottom: 8px solid var(--ink)"></div>
</div>
<div style="flex: 999 1 460px; min-width: 0">
<h2 style="margin: 0; font-weight: 800; letter-spacing: -0.01em; font-size: 40px; line-height: 1.1">{{cur.name}}</h2>
<div aria-live="polite" style="margin-top: 4px; font-size: 18px">{{bulanIni}}, <strong style="font-weight: 600">{{cur.status}}</strong>, isi potion {{cur.isi}}</div>
<div style="margin-top: 12px">
<sc-for list="{{items}}" as="t">
<button aria-pressed="{{t.on}}" onClick="{{t.flip}}" style="width: 100%; display: flex; align-items: center; gap: 20px; text-align: left; background: none; border: 0; border-bottom: 2px solid var(--line); padding: 16px 0">
<span aria-hidden="true" style="flex: none; width: 36px; height: 36px; box-sizing: border-box; border: 4px solid var(--ink); background: {{t.bg}}; display: flex; align-items: center; justify-content: center"><svg viewBox="0 0 8 8" width="24" height="24" style="opacity: {{t.tick}}"><path fill="#fff" d="M6 1h2v2H7v1H6v1H5v1H4v1H3V6H2V5H1V4H0V3h2v1h1v1h1V4h1V3h1z"></path></svg></span>
<span style="flex: 1; min-width: 0; display: flex; flex-wrap: wrap; gap: 2px 24px; justify-content: space-between"><span style="flex: 1 1 240px"><span style="display: block; font-size: 18px; font-weight: 500">{{t.name}}</span><span style="display: block">{{t.info}}</span></span><span style="font-size: 18px; font-weight: 600">{{t.due}}</span></span>
</button>
</sc-for>
</div>
</div>
</div>
</sc-if>
</main>
</sc-if>
</div>`;
Situs.mulai(Halaman, TEMPLATE);
