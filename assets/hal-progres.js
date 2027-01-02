// Halaman Progresku: pekerjaan, KPI, dan riwayat satu orang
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
get HINT() { return T("Aku Bowie. Ini progres kamu, terus jalan, ya."); }
slot = Math.floor(Date.now() / 300000);
first = this.slot;
taps = 0;
night = this.readNight();
readNight() { try { return Gudang.getItem('zamera-malam') === '1'; } catch (e) { return false; } }
componentDidMount() {
this.muatRiwayat(); this.lihatVersi = Gudang.versi; this.catatan = setInterval(() => { if (Gudang.versi !== this.lihatVersi && (this.state.isi || []).length <= 30) { this.lihatVersi = Gudang.versi; this.muatRiwayat(); } }, 3000);
this.clock = setInterval(() => {
const now = Math.floor(Date.now() / 300000);
if (now !== this.slot) { this.slot = now; this.forceUpdate(); }
const raw = this.peek(), ses = this.ambil('zamera-akun-1') + '|' + this.ambil('zamera-sesi');
if (this.ses !== undefined && ses !== this.ses) this.forceUpdate();
this.ses = ses;
if (raw !== this.raw) { this.raw = raw; if (this.onStore) this.onStore(); this.forceUpdate(); }
}, 1000);
}
componentWillUnmount() { clearInterval(this.clock); clearInterval(this.catatan);  }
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
state = { siapa: null, isi: null, habis: true, galat: '', untuk: null };
sama(a, b) { return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase(); }
baca(k) { try { return JSON.parse(this.ambil(k)); } catch (e) { return null; } }
tambah(iso, n) { const [y, m, d] = iso.split('-').map(Number); return Situs.hariIni(new Date(y, m - 1, d + n)); }
senin(iso) { const [y, m, d] = iso.split('-').map(Number); return this.tambah(iso, -((new Date(y, m - 1, d).getDay() + 6) % 7)); }
tgl(iso) { return +iso.slice(8, 10) + ' ' + Situs.BLN[+iso.slice(5, 7) - 1].slice(0, 3); }
// Owner bisa memilih siapa saja, orang lain hanya melihat dirinya sendiri
daftar() {
const s = this.saya(), v = this.akunData().users; if (!s) return [];
if (s.role !== 'Owner') return [{ nama: s.nama, id: s.id }];
const l = v.filter((u) => u.aktif).map((u) => ({ nama: u.nama, id: u.id })); Situs.orang().forEach((n) => { if (!l.some((x) => this.sama(x.nama, n))) l.push({ nama: n, id: null }); });
return l;
}
orang() { const l = this.daftar(), s = this.saya(); return l.find((x) => x.nama === this.state.siapa) || l.find((x) => s && x.id === s.id) || { nama: '', id: null }; }
async muatRiwayat(lagi) {
const o = this.orang(), lama = lagi ? this.state.isi || [] : []; if (!o.id) { this.setState({ isi: [], habis: true, untuk: o.nama }); return; }
try { const r = await Gudang.panggil('lihat_riwayat', { p_oleh: o.id, p_sebelum: lagi && lama.length ? lama[lama.length - 1].waktu : null }); if (this.orang().id !== o.id) return; this.setState({ isi: [...lama, ...r], habis: r.length < 30, galat: '', untuk: o.nama }); }
catch (e) { this.setState({ galat: T('Riwayat belum bisa dimuat. Coba lagi.') }); }
}
centang(id) { const l = (this.baca('zamera-timeline-2') || []).map((x) => (x.id === id ? { ...x, done: !x.done } : x)); Gudang.setItem('zamera-timeline-2', JSON.stringify(l)); this.forceUpdate(); }
kalimat(r) {
const h = r.jenis === 'kpi' ? Bahasa.judul(r.hal) : r.hal, k = r.ket || {}, jenis = { kpi: 'KPI', timeline: T('jadwal'), order: 'order', biaya: T('pengeluaran'), inventaris: T('barang inventaris'), keuangan: T('catatan keuangan') }[r.jenis];
if (r.aksi === 'selesai') return T('Menyelesaikan {0}', h); if (r.aksi === 'batal') return T('Membatalkan tanda selesai {0}', h);
if (r.aksi === 'progres') return T('Progres {0} dari {1}% ke {2}%', h, k.dari ?? 0, k.ke ?? 0); if (r.aksi === 'pindah') return T('Memindahkan {0} ke {1}', h, Bahasa.label(k.ke)); if (r.aksi === 'tahap') return T('Memperbarui tahap {0}', h);
return T({ tambah: 'Menambah {1}: {0}', hapus: 'Menghapus {1}: {0}', ubah: 'Mengubah {1}: {0}' }[r.aksi] || '{0}', h, jenis);
}
page() {
const S = this.state, o = this.orang(), hari = Situs.hariIni(), bln = Situs.kunci(), sen = this.senin(hari), l = (this.baca('zamera-timeline-2') || []).filter((x) => this.sama(x.pic, o.nama)), kpi = (this.baca('zamera-kpi-1') || []).filter((x) => this.sama(x.pic, o.nama) && x.tgl.startsWith(bln)).sort((a, b) => a.persen - b.persen);
const tahap = ((this.baca('zamera-order-1') || {}).orders || []).filter((x) => x.status !== 'Done').flatMap((x) => (x.tahap || []).filter((t) => !t[2] && this.sama(t[1], o.nama)).map((t) => ({ nama: Bahasa.label(t[0]), order: x.brief, tenggat: this.tgl(x.deadline) })));
const hit = (a) => ({ n: a.filter((x) => x.done).length, dari: a.length }), hr = hit(l.filter((x) => x.day === hari)), mg = hit(l.filter((x) => x.day >= sen && x.day <= this.tambah(sen, 6))), jam = Math.round(l.filter((x) => x.done && x.day.startsWith(bln)).reduce((a, x) => a + x.b - x.a, 0) * 10) / 10;
const kart = (nama, nilai, ket) => ({ nama, nilai, ket }), rasio = (x) => (x.dari ? T('{0} dari {1}', x.n, x.dari) : '-');
const minggu = Array.from({ length: 8 }, (_, i) => { const a = this.tambah(sen, (i - 7) * 7), b = this.tambah(a, 6), x = hit(l.filter((y) => y.day >= a && y.day <= b)); return { a, ...x }; }), max = Math.max(1, ...minggu.map((x) => x.dari));
const tj = (n) => { const m = Math.round(n * 60); return Math.floor(m / 60) + (Bahasa.kini === 'id' ? '.' : ':') + String(m % 60).padStart(2, '0'); };
let akhir = ''; const isi = S.untuk === o.nama ? S.isi || [] : [], ri = isi.map((r) => { const w = new Date(r.waktu), d = Situs.hariIni(w), baru = d !== akhir; akhir = d; return { kepala: baru, hari: d === hari ? T('Hari ini') : this.tgl(d) + ' ' + d.slice(0, 4), jam: tj(w.getHours() + w.getMinutes() / 60), teks: this.kalimat(r) }; });
const dft = this.daftar();
return { pilihan: dft.length > 1 ? dft.map((x) => { const on = x.nama === o.nama; return { nama: x.nama, on: on ? 'true' : 'false', bg: on ? 'var(--accbg)' : 'transparent', fg: on ? '#ffffff' : 'var(--ink)', line: on ? 'var(--acc)' : 'var(--line)', pilih: () => { this.setState({ siapa: x.nama, isi: null, untuk: null }); this.muatRiwayat(); } }; }) : [], adaPilihan: dft.length > 1, nama: o.nama,
kartu: [kart(T('Hari ini'), rasio(hr), hr.dari ? T('pekerjaan selesai') : T('Belum ada jadwal')), kart(T('Minggu ini'), rasio(mg), mg.dari ? T('{0}% selesai', Math.round(mg.n / mg.dari * 100)) : T('Belum ada jadwal')), kart(T('Jam selesai bulan ini'), jam, T('dari pekerjaan yang sudah dicentang')), kart(T('Rata-rata KPI'), kpi.length ? Math.round(kpi.reduce((a, x) => a + x.persen, 0) / kpi.length) + '%' : '-', kpi.length ? T('{0} dari {1} KPI selesai', kpi.filter((x) => x.persen >= 100).length, kpi.length) : T('Belum ada KPI bulan ini'))],
takCocok: !l.length && !kpi.length && !tahap.length, pesanKosong: T('Belum ada pekerjaan atas nama {0}. Nama akun harus sama dengan nama di timeline dan PIC di KPI.', o.nama),
batang: minggu.map((x) => ({ t: this.tgl(x.a), teks: x.dari ? x.n + '/' + x.dari : '-', h: x.dari / max * 100 + '%', isi: x.dari ? x.n / x.dari * 100 + '%' : '0%', tip: T('Minggu {0}: {1} dari {2} selesai', this.tgl(x.a), x.n, x.dari) })), grafik: T('Pekerjaan selesai tiap minggu. {0}', minggu.map((x) => this.tgl(x.a) + ' ' + x.n + '/' + x.dari).join(', ')),
tugas: l.filter((x) => x.day === hari).sort((a, b) => a.a - b.a).map((x) => ({ judul: String(x.judul).trim(), jam: tj(x.a) + '-' + tj(x.b), on: x.done ? 'true' : 'false', bg: x.done ? 'var(--accbg)' : 'transparent', mark: x.done ? 1 : 0, deco: x.done ? 'line-through' : 'none', klik: () => this.centang(x.id) })), takTugas: !l.some((x) => x.day === hari),
kpi: kpi.map((x) => ({ judul: Bahasa.judul(x.judul), persen: x.persen + '%', tenggat: T('tenggat {0}', this.tgl(x.tgl)) })), takKpi: !kpi.length, tahap, adaTahap: !!tahap.length,
riwayat: ri, takRiwayat: S.untuk === o.nama && !isi.length && !S.galat, pesanRiwayat: o.id ? T('Belum ada catatan. Riwayat mulai terisi saat akun ini mengubah sesuatu.') : T('{0} belum punya akun, jadi riwayatnya belum tercatat.', o.nama), galat: S.galat, adaLagi: S.untuk === o.nama && !S.habis, lagi: () => this.muatRiwayat(true) };
}
}
const TEMPLATE = String.raw`<div class="{{theme}}" style="min-height: 100vh; box-sizing: border-box; background: var(--bg); color: var(--ink); font-family: 'Noto Sans', system-ui, sans-serif; font-size: 16px; line-height: 1.5">
<sc-if value="{{kunci}}"><div class="tile" style="min-height: 100vh; box-sizing: border-box; display: flex; align-items: center; justify-content: center; padding: 40px 20px"><div style="width: min(100%, 480px)"><div class="step" style="width: 210px; box-sizing: border-box; background: var(--accbg); color: #ffffff; padding: 13px 38px 11px; font-weight: 800; font-size: 18px">TERKUNCI</div><div style="background: var(--accbg); padding: 14px"><div style="background: var(--card); padding: clamp(20px, 4vw, 34px)"><h1 style="margin: 0; font-weight: 900; font-size: 34px; line-height: 1.15">Masuk dulu</h1><p style="margin: 10px 0 20px; font-size: 18px">Ruang ini hanya untuk tim Zamera Studio.</p><a href="index.html" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: var(--accbg); color: #ffffff; display: inline-flex; align-items: center; text-decoration: none">Ke halaman masuk</a></div></div></div></div></sc-if>
<sc-if value="{{terbuka}}">
<header style="max-width: 1120px; margin: 0 auto; box-sizing: border-box; padding: 16px 24px 0">
<div style="display: flex; flex-wrap: wrap; gap: 4px 24px; justify-content: space-between; align-items: center">
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px"><a href="portal.html" style="display: inline-flex; align-items: center; gap: 10px; min-height: 44px; text-decoration: none; font-weight: 800; font-size: 18px"><svg aria-hidden="true" viewBox="0 0 12 12" width="24" height="24"><path fill="var(--acc)" d="M5 0h2v1h2v2h2v2h1v2h-1v5H7V8H5v4H1V7H0V5h1V3h2V1h2z"></path></svg>Kembali ke portal</a><button onClick="{{flipNight}}" aria-label="{{nightText}}" style="display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-width: 44px; min-height: 44px; padding: 0 0; border: 3px solid var(--acc); background: transparent; font-weight: 800; font-size: 16px"><sc-if value="{{sunOff}}"><svg aria-hidden="true" viewBox="0 0 10 10" width="24" height="24"><path fill="var(--acc)" d="M4 0h2v1H5v1H4v3h1v1h1v1h3V6h1v2H9v1H8v1H3V9H2V8H1V7H0V3h1V2h1V1h2z"></path></svg></sc-if><sc-if value="{{nightOn}}"><svg aria-hidden="true" viewBox="0 0 10 10" width="24" height="24"><path fill="#F2A66E" d="M3 3h4v4H3zM4 0h2v2H4zM4 8h2v2H4zM0 4h2v2H0zM8 4h2v2H8zM1 1h1v1H1zM8 1h1v1H8zM1 8h1v1H1zM8 8h1v1H8z"></path></svg></sc-if></button><div role="group" aria-label="Bahasa" style="display: inline-flex; border: 3px solid var(--acc)"><button onClick="{{bhs.keEn}}" aria-pressed="{{bhs.e.0}}" aria-label="English" lang="en" style="min-width: 42px; min-height: 38px; border: 0; padding: 0; background: {{bhs.e.1}}; color: {{bhs.e.2}}; font-weight: 800; font-size: 15px">EN</button><button onClick="{{bhs.keId}}" aria-pressed="{{bhs.i.0}}" aria-label="Bahasa Indonesia" lang="id" style="min-width: 42px; min-height: 38px; border: 0; padding: 0; background: {{bhs.i.1}}; color: {{bhs.i.2}}; font-weight: 800; font-size: 15px">ID</button></div></div>
<nav aria-label="Ruang" style="display: flex; flex-wrap: wrap; gap: 4px; margin-left: -12px"><a href="kpi.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">KPI</a><a href="order.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Order</a><a href="timeline.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Timeline harian</a><a href="target.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Target</a><a href="brief.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Brief pekerjaan</a><a href="tahunan.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Target 1 tahun</a><a href="inventaris.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Inventaris</a><sc-if value="{{bolehKeuangan}}"><a href="keuangan.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Keuangan</a></sc-if><a href="progres.html" aria-current="page" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; font-weight: 800; color: var(--acc); border-bottom: 3px solid var(--acc)">Progresku</a><sc-if value="{{kelola}}"><a href="akun.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Pengaturan</a></sc-if></nav>
</div>
<div style="margin-top: 28px; display: flex; flex-wrap: wrap; gap: 0 24px; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid var(--ink)">
<div style="flex: 1 1 460px; min-width: 0; display: flex; gap: 16px; align-items: flex-start; padding-bottom: 28px"><h1 style="margin: 0; color: var(--acc); font-weight: 900; font-size: clamp(50px, 7.6vw, 98px); line-height: 0.98; letter-spacing: -0.03em; word-spacing: 0.08em">Progresku</h1><div style="writing-mode: vertical-rl; font-size: 20px; font-weight: 800; letter-spacing: 0.04em; margin-top: 14px">Zamera Studio</div></div>
<div style="position: relative; flex: 0 1 460px; min-width: min(100%, 300px); height: 310px"><div class="tile" style="position: absolute; left: 22%; right: 0; top: 70px; bottom: 0"></div>
<button onClick="{{next}}" aria-label="Bowie, lihat progres berikutnya" style="position: absolute; right: 3%; bottom: 0; width: calc(80% - 128px); border: 0; padding: 0; background: none"><svg aria-hidden="true" viewBox="0 0 44 34" style="width: 100%; height: auto"><path fill="#111014" d="M23 0h1v1h-1zM26 0h1v1h-1zM22 1h1v1h-1zM26 1h1v1h-1zM21 2h1v1h-1zM26 2h1v1h-1zM20 3h1v1h-1zM26 3h1v1h-1zM19 4h1v1h-1zM27 4h1v1h-1zM18 5h1v1h-1zM27 5h1v1h-1zM17 6h1v1h-1zM27 6h1v1h-1zM14 7h3v1h-3zM27 7h3v1h-3zM12 8h2v1h-2zM30 8h2v1h-2zM11 9h1v1h-1zM32 9h1v1h-1zM10 10h1v1h-1zM33 10h1v1h-1zM9 11h1v1h-1zM34 11h1v1h-1zM8 12h1v1h-1zM35 12h1v1h-1zM7 13h1v1h-1zM10 13h4v1h-4zM30 13h4v1h-4zM36 13h1v1h-1zM6 14h1v1h-1zM9 14h2v1h-2zM13 14h2v1h-2zM29 14h2v1h-2zM33 14h2v1h-2zM37 14h1v1h-1zM6 15h1v1h-1zM9 15h2v1h-2zM12 15h3v1h-3zM29 15h2v1h-2zM32 15h3v1h-3zM37 15h1v1h-1zM6 16h1v1h-1zM9 16h6v1h-6zM29 16h6v1h-6zM37 16h1v1h-1zM5 17h1v1h-1zM10 17h4v1h-4zM30 17h4v1h-4zM38 17h1v1h-1zM5 18h1v1h-1zM18 18h1v1h-1zM25 18h1v1h-1zM38 18h1v1h-1zM5 19h1v1h-1zM38 19h1v1h-1zM5 20h1v1h-1zM12 20h1v1h-1zM31 20h1v1h-1zM38 20h1v1h-1zM5 21h1v1h-1zM13 21h1v1h-1zM30 21h1v1h-1zM38 21h1v1h-1zM6 22h1v1h-1zM14 22h16v1h-16zM37 22h1v1h-1zM6 23h1v1h-1zM37 23h1v1h-1zM6 24h1v1h-1zM37 24h1v1h-1zM6 25h2v1h-2zM12 25h1v1h-1zM31 25h1v1h-1zM36 25h2v1h-2zM5 26h1v1h-1zM13 26h1v1h-1zM30 26h1v1h-1zM38 26h1v1h-1zM4 27h1v1h-1zM14 27h1v1h-1zM29 27h1v1h-1zM39 27h1v1h-1zM3 28h1v1h-1zM15 28h1v1h-1zM28 28h1v1h-1zM40 28h1v1h-1zM3 29h1v1h-1zM16 29h2v1h-2zM26 29h2v1h-2zM40 29h1v1h-1zM2 30h1v1h-1zM18 30h8v1h-8zM41 30h1v1h-1zM1 31h1v1h-1zM9 31h1v1h-1zM34 31h1v1h-1zM42 31h1v1h-1zM0 32h1v1h-1zM9 32h1v1h-1zM34 32h1v1h-1zM43 32h1v1h-1zM9 33h2v1h-2zM33 33h2v1h-2z"></path><path fill="#74839A" d="M17 7h10v1h-10zM14 8h16v1h-16zM12 9h5v1h-5zM27 9h5v1h-5zM11 10h22v1h-22zM10 11h24v1h-24zM9 12h26v1h-26zM8 13h2v1h-2zM14 13h16v1h-16zM34 13h2v1h-2zM7 14h2v1h-2zM15 14h14v1h-14zM35 14h2v1h-2zM7 15h2v1h-2zM15 15h14v1h-14zM35 15h2v1h-2zM7 16h2v1h-2zM15 16h14v1h-14zM35 16h2v1h-2zM6 17h4v1h-4zM14 17h16v1h-16zM34 17h4v1h-4zM6 18h12v1h-12zM26 18h12v1h-12zM6 19h10v1h-10zM28 19h10v1h-10zM6 20h1v1h-1zM8 20h1v1h-1zM35 20h1v1h-1zM37 20h1v1h-1zM6 21h1v1h-1zM8 21h1v1h-1zM35 21h1v1h-1zM37 21h1v1h-1zM8 22h1v1h-1zM35 22h1v1h-1zM8 23h1v1h-1zM35 23h1v1h-1zM8 24h1v1h-1zM35 24h1v1h-1zM8 25h1v1h-1zM35 25h1v1h-1zM8 26h1v1h-1zM35 26h1v1h-1zM8 27h2v1h-2zM34 27h2v1h-2zM9 28h1v1h-1zM34 28h1v1h-1zM9 29h1v1h-1zM34 29h1v1h-1zM9 30h1v1h-1zM34 30h1v1h-1z"></path><path fill="#93A2B8" d="M17 9h10v1h-10z"></path><path fill="#55627A" d="M24 0h2v1h-2zM23 1h3v1h-3zM22 2h4v1h-4zM21 3h5v1h-5zM20 4h7v1h-7zM19 5h8v1h-8zM18 6h9v1h-9zM7 20h1v1h-1zM36 20h1v1h-1zM7 21h1v1h-1zM36 21h1v1h-1zM7 22h1v1h-1zM36 22h1v1h-1zM7 23h1v1h-1zM36 23h1v1h-1zM7 24h1v1h-1zM36 24h1v1h-1zM6 26h2v1h-2zM36 26h2v1h-2zM5 27h3v1h-3zM36 27h3v1h-3zM4 28h5v1h-5zM35 28h5v1h-5zM4 29h5v1h-5zM35 29h5v1h-5zM3 30h6v1h-6zM35 30h6v1h-6zM2 31h7v1h-7zM35 31h7v1h-7zM1 32h8v1h-8zM35 32h8v1h-8zM0 33h9v1h-9zM35 33h9v1h-9z"></path><path fill="#F4F4F7" d="M19 18h6v1h-6zM16 19h12v1h-12zM9 20h3v1h-3zM13 20h18v1h-18zM32 20h3v1h-3zM9 21h1v1h-1zM14 21h16v1h-16zM34 21h1v1h-1zM9 22h3v1h-3zM32 22h3v1h-3zM9 23h3v1h-3zM32 23h3v1h-3zM9 24h3v1h-3zM32 24h3v1h-3zM9 25h3v1h-3zM32 25h3v1h-3zM9 26h4v1h-4zM31 26h4v1h-4zM10 27h4v1h-4zM30 27h4v1h-4zM10 28h5v1h-5zM29 28h5v1h-5zM10 29h6v1h-6zM28 29h6v1h-6zM10 30h8v1h-8zM26 30h8v1h-8zM10 31h24v1h-24zM10 32h24v1h-24zM11 33h22v1h-22z"></path><path fill="#F2A66E" d="M10 21h2v1h-2zM32 21h2v1h-2z"></path><path fill="#fff" d="M11 14h2v1h-2zM31 14h2v1h-2zM11 15h1v1h-1zM31 15h1v1h-1zM12 21h1v1h-1zM31 21h1v1h-1zM13 22h1v1h-1zM30 22h1v1h-1zM13 23h18v1h-18zM14 24h1v1h-1zM17 24h2v1h-2zM21 24h2v1h-2zM25 24h2v1h-2zM29 24h1v1h-1zM16 28h1v1h-1zM27 28h1v1h-1zM19 29h2v1h-2zM23 29h2v1h-2z"></path><path fill="#8E2F45" d="M12 22h1v1h-1zM31 22h1v1h-1zM12 23h1v1h-1zM31 23h1v1h-1zM12 24h2v1h-2zM15 24h2v1h-2zM19 24h2v1h-2zM23 24h2v1h-2zM27 24h2v1h-2zM30 24h2v1h-2zM13 25h18v1h-18zM14 26h16v1h-16zM15 27h14v1h-14zM17 28h10v1h-10zM18 29h1v1h-1zM21 29h2v1h-2zM25 29h1v1h-1z"></path></svg></button>
<div aria-live="polite" style="position: absolute; left: 0; top: 0; width: 226px; height: 226px; box-sizing: border-box; border: 5px solid #F2A66E; border-radius: 50%; background: var(--bg); display: flex; align-items: center; justify-content: center; text-align: center; padding: 26px; font-size: 18px; font-weight: 800; line-height: 1.35">{{bubble}}</div>
<div style="position: absolute; left: 23%; bottom: 14px; background: var(--accbg); color: #ffffff; padding: 3px 12px; font-size: 16px; font-weight: 800">Bowie</div>
<svg aria-hidden="true" viewBox="0 0 34 30" width="34" height="30" style="position: absolute; left: 187px; top: 170px; shape-rendering: auto"><path fill="var(--bg)" d="M17 0 32 27 2 17z"></path><path fill="none" stroke="#F2A66E" stroke-width="5" stroke-linejoin="round" d="M20 3 31 27 5 19"></path></svg>
</div>
</div>
</header>
<main style="max-width: 1120px; margin: 0 auto; box-sizing: border-box; padding: 36px 24px 64px">
<sc-if value="{{adaPilihan}}"><div class="siapa" role="group" aria-label="Pilih orang"><sc-for list="{{pilihan}}" as="p"><button aria-pressed="{{p.on}}" onClick="{{p.pilih}}" style="border: 3px solid {{p.line}}; background: {{p.bg}}; color: {{p.fg}}">{{p.nama}}</button></sc-for></div></sc-if>
<h2 class="nm">{{nama}}</h2>
<sc-if value="{{takCocok}}"><p style="margin: 6px 0 0; font-size: 17px; max-width: 64ch">{{pesanKosong}}</p></sc-if>
<div class="kartu4"><sc-for list="{{kartu}}" as="k"><div><div style="font-weight: 600">{{k.nama}}</div><div class="besar">{{k.nilai}}</div><div style="font-size: 15px">{{k.ket}}</div></div></sc-for></div>
<div class="dua"><div>
<h3>Pekerjaan hari ini</h3><sc-for list="{{tugas}}" as="t"><button class="tugas" aria-pressed="{{t.on}}" onClick="{{t.klik}}"><span class="ktk" style="background: {{t.bg}}"><svg aria-hidden="true" viewBox="0 0 8 8" width="18" height="18" style="opacity: {{t.mark}}"><path fill="#ffffff" d="M6 1h2v2H7v1H6v1H5v1H4v1H3V6H2V5H1V4H0V3h2v1h1v1h1V4h1V3h1z"></path></svg></span><span style="flex: 1; min-width: 0; font-weight: 700; text-decoration: {{t.deco}}">{{t.judul}}</span><span style="white-space: nowrap">{{t.jam}}</span></button></sc-for><sc-if value="{{takTugas}}"><p>Tidak ada jadwal hari ini.</p></sc-if>
<h3>Delapan minggu terakhir</h3><p style="margin: -4px 0 14px; font-size: 16px">Pekerjaan selesai dari yang dijadwalkan. Tanggalnya hari Senin.</p><div class="btg" role="img" aria-label="{{grafik}}"><sc-for list="{{batang}}" as="g"><div title="{{g.tip}}"><div class="ruang"><span style="font-size: 14px; font-weight: 700">{{g.teks}}</span><div class="wadah" style="height: {{g.h}}"><div style="height: {{g.isi}}"></div></div></div><div class="tg">{{g.t}}</div></div></sc-for></div>
<h3>KPI bulan ini</h3><sc-for list="{{kpi}}" as="k"><div class="kp"><div style="display: flex; justify-content: space-between; gap: 14px; font-weight: 700"><span style="min-width: 0">{{k.judul}}</span><span>{{k.persen}}</span></div><div class="jalur"><div style="width: {{k.persen}}"></div></div><div style="font-size: 15px">{{k.tenggat}}</div></div></sc-for><sc-if value="{{takKpi}}"><p>Belum ada KPI bulan ini.</p></sc-if>
<sc-if value="{{adaTahap}}"><h3>Tahap order yang belum beres</h3><sc-for list="{{tahap}}" as="k"><div class="kp" style="display: flex; justify-content: space-between; gap: 14px"><span><b>{{k.nama}}</b>, {{k.order}}</span><span style="white-space: nowrap">{{k.tenggat}}</span></div></sc-for></sc-if>
</div><section class="rw"><h3>Riwayat</h3><sc-for list="{{riwayat}}" as="r"><sc-if value="{{r.kepala}}"><div class="hr">{{r.hari}}</div></sc-if><div class="ct"><span>{{r.jam}}</span><span>{{r.teks}}</span></div></sc-for><sc-if value="{{takRiwayat}}"><p>{{pesanRiwayat}}</p></sc-if><p role="alert">{{galat}}</p><sc-if value="{{adaLagi}}"><button onClick="{{lagi}}" style="margin-top: 14px; font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: transparent; color: var(--ink)">Muat yang lebih lama</button></sc-if></section></div>
</main>
</sc-if>
</div>`;
Situs.mulai(Halaman, TEMPLATE);
