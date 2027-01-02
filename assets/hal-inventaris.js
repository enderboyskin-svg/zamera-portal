// Halaman Inventaris: perangkat dan barang milik studio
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
get HINT() { return T("Tekan satu barang untuk melihat detailnya."); }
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
state = { kat: '', cari: '', kondisi: '', buka: null, form: null, sure: false, pesan: '' };
// [nama, warna, warna tulisan]
KAT = [['Elektronik', '#668DCB', '#111014'], ['Non-elektronik', '#B59A84', '#111014'], ['Software dan lisensi', '#BDA5F5', '#111014'], ['Perlengkapan kantor', '#F2A66E', '#111014'], ['Lainnya', '#A9AAB5', '#111014']];
KONDISI = [['Bagus', '#3E8E5A'], ['Perlu servis', '#D08A1E'], ['Rusak', '#C23B4E'], ['Hilang', '#6B6878']];
warnaKat(k) { return this.KAT.find((x) => x[0] === k) || [k, '#4A4755', '#ffffff']; }
barang() { const u = Gudang.sini['inventaris-uang'] || {}; return (Gudang.sini.inventaris || []).map((x) => ({ ...x, harga: u[x.id] || 0 })); }
// Harga disimpan terpisah, supaya yang tidak boleh melihat uang tidak menerimanya dari server
simpanDaftar(l, o) {
Gudang.tulis('inventaris', l.map(({ harga, ...x }) => x));
if (this.boleh('uang')) Gudang.tulis('inventaris-uang', Object.fromEntries(l.filter((x) => x.harga > 0).map((x) => [x.id, x.harga])));
this.setState(o);
}
rp(n) { return 'Rp' + String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.'); }
tgl(iso) { return iso ? +iso.slice(8, 10) + ' ' + Situs.BLN[+iso.slice(5, 7) - 1] + ' ' + iso.slice(0, 4) : ''; }
// Hari tersisa sampai garansi habis
sisa(iso) { const h = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return iso ? Math.round((h(iso) - h(Situs.hariIni())) / 864e5) : null; }
gerak() { return Setelan.v.gerak && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 420 : 0; }
bingkai(dari, ke) { const a = dari.getBoundingClientRect(), b = ke.getBoundingClientRect(), s = Math.max(0.12, Math.min(1, a.width / b.width, a.height / b.height * 1.5)); return { transform: 'translate(' + (a.left + Math.min(a.width, 320) / 2 - b.left - b.width / 2) + 'px,' + (a.top + a.height / 2 - b.top - b.height / 2) + 'px) scale(' + s + ')', opacity: 0.3 }; }
bukaDetail(id, baris) {
this.setState({ buka: id, form: null, sure: false });
requestAnimationFrame(() => {
const l = document.querySelector('.lembar'), t = document.querySelector('.tirai'), ms = this.gerak(); if (!l) return;
if (ms && baris) { l.animate([this.bingkai(baris, l), { transform: 'none', opacity: 1 }], { duration: ms, easing: 'cubic-bezier(.2,.85,.25,1)' }); t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' }); }
const x = l.querySelector('.tutup'); if (x) x.focus({ preventScroll: true });
});
}
tutupDetail() {
if (this.menutup || this.state.buka === null) return;
const id = this.state.buka, l = document.querySelector('.lembar'), t = document.querySelector('.tirai'), cari = () => document.querySelector('.barang[data-id="' + id + '"]'), k = cari(), ms = this.gerak() * 0.7;
const beres = () => { this.menutup = false; this.setState({ buka: null, form: null, sure: false }); requestAnimationFrame(() => { const n = cari(); if (n) n.focus({ preventScroll: true }); }); };
if (!ms || !l || !k) { beres(); return; }
this.menutup = true; t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in', fill: 'forwards' });
l.animate([{ transform: 'none', opacity: 1 }, this.bingkai(k, l)], { duration: ms, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }).onfinish = beres;
}
tombolLayar(e) {
if (this.state.buka === null) return;
if (e.key === 'Escape') { e.preventDefault(); if (this.state.form) this.setState({ form: null, sure: false }); else this.tutupDetail(); return; }
if (e.key !== 'Tab') return;
const f = [...document.querySelectorAll('.lembar button, .lembar input, .lembar select, .lembar textarea')], a = document.activeElement; if (!f.length) return;
if (!f.includes(a) || (e.shiftKey ? a === f[0] : a === f[f.length - 1])) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); }
}
isiForm(x) { return { ...x, kat: Bahasa.label(x.kat), harga: x.harga || '' }; }
simpan(semua) {
const F = this.state.form, teks = (k) => String(F[k] || '').trim(), n = Math.round(+F.jumlah), harga = F.harga === '' ? 0 : Math.round(+F.harga);
const err = !teks('judul') ? T('Nama barang belum diisi.') : !teks('kat') ? T('Kategori belum diisi.') : !(n >= 1 && n <= 99999) ? T('Jumlah minimal 1.') : !(harga >= 0) ? T('Harga harus berupa angka.') : '';
if (err) { this.setState({ form: { ...F, err } }); return; }
const id = F.id || Date.now(), v = { id, judul: teks('judul'), kat: Bahasa.asli(teks('kat')), merek: teks('merek'), seri: teks('seri'), jumlah: n, kondisi: F.kondisi || 'Bagus', pemegang: teks('pemegang'), lokasi: teks('lokasi'), tgl: F.tgl || '', garansi: F.garansi || '', catatan: teks('catatan'), harga };
this.simpanDaftar(F.id ? semua.map((x) => (x.id === id ? v : x)) : [...semua, v], { form: null, sure: false, kat: this.state.kat && this.state.kat !== v.kat ? '' : this.state.kat, pesan: T('{0} disimpan.', v.judul) });
}
page() {
const S = this.state, F = S.form, semua = this.barang(), bisa = this.boleh('inventaris'), uang = this.boleh('uang'), jml = (l) => l.reduce((a, x) => a + (x.jumlah || 1), 0), nilai = (l) => l.reduce((a, x) => a + (x.kondisi === 'Hilang' ? 0 : x.harga * (x.jumlah || 1)), 0);
const kats = [...this.KAT.map((x) => x[0]), ...new Set(semua.map((x) => x.kat).filter((k) => !this.KAT.some((y) => y[0] === k)))], cari = S.cari.trim().toLowerCase();
const cocok = semua.filter((x) => (!S.kondisi || x.kondisi === S.kondisi) && (!cari || [x.judul, x.merek, x.seri, x.pemegang, x.lokasi, x.catatan, Bahasa.label(x.kat)].join(' ').toLowerCase().includes(cari)));
const kond = (k) => { const x = this.KONDISI.find((y) => y[0] === k) || this.KONDISI[0]; return { teks: Bahasa.label(x[0]), warna: x[1] }; };
const perhatian = semua.filter((x) => x.kondisi !== 'Bagus'), garansi = semua.filter((x) => { const n = this.sisa(x.garansi); return n !== null && n >= 0 && n <= 60; });
const tab = (k, nama) => { const on = S.kat === k, l = k ? semua.filter((x) => x.kat === k) : semua; return { nama, jumlah: jml(l), on: on ? 'true' : 'false', bg: on ? 'var(--accbg)' : 'var(--card)', fg: on ? '#ffffff' : 'var(--ink)', line: on ? 'var(--acc)' : 'var(--line)', pilih: () => this.setState({ kat: k, pesan: '' }) }; };
const folder = kats.filter((k) => !S.kat || S.kat === k).map((k) => { const l = cocok.filter((x) => x.kat === k).sort((a, b) => a.judul.localeCompare(b.judul)), [, c, fg] = this.warnaKat(k); return { nama: Bahasa.label(k), c, fg, info: T('{0} barang', jml(l)) + (uang && nilai(l) ? ', ' + this.rp(nilai(l)) : ''), isi: l.map((x) => ({ id: x.id, judul: x.judul, merek: x.merek || '', jumlah: x.jumlah || 1, k: kond(x.kondisi), pemegang: x.pemegang || '-', lokasi: x.lokasi || '-', buka: (e) => this.bukaDetail(x.id, e.target.closest('.barang')) })) }; }).filter((x) => x.isi.length);
const set = {}; ['judul', 'kat', 'merek', 'seri', 'jumlah', 'kondisi', 'pemegang', 'lokasi', 'tgl', 'garansi', 'catatan', 'harga'].forEach((k) => { set[k] = (e) => this.setState({ form: { ...this.state.form, [k]: e.target.value, err: '' } }); });
const x = S.buka === null ? null : semua.find((y) => y.id === S.buka), [, c, fg] = this.warnaKat(x ? x.kat : ''), g = x ? this.sisa(x.garansi) : null, unik = (k) => [...new Set(semua.map((y) => y[k]).filter(Boolean))].sort();
return { kosong: !semua.length, adaBarang: !!semua.length, takCocok: !!semua.length && !folder.length, bisa, bisaTambah: bisa && !(F && !x), folder, pesan: S.pesan, tabs: [tab('', T('Semua')), ...kats.filter((k) => this.KAT.some((y) => y[0] === k) || semua.some((y) => y.kat === k)).map((k) => tab(k, Bahasa.label(k)))],
kartu: [[T('Total barang'), jml(semua), T('{0} jenis', semua.length)], [T('Perlu perhatian'), jml(perhatian), perhatian.length ? T('Perlu servis, rusak, atau hilang') : T('Semuanya dalam kondisi bagus')], [T('Garansi segera habis'), garansi.length, T('Dalam 60 hari ke depan')], ...(uang ? [[T('Nilai barang'), this.rp(nilai(semua)), T('Dari harga beli yang sudah diisi')]] : [])].map(([nama, n, ket]) => ({ nama, n, ket })),
cari: S.cari, setCari: (e) => this.setState({ cari: e.target.value }), kondisi: S.kondisi, setKondisi: (e) => this.setState({ kondisi: e.target.value }), pilihKondisi: this.KONDISI.map(([k]) => ({ v: k, t: Bahasa.label(k) })),
tambah: () => this.setState({ buka: null, sure: false, pesan: '', form: { judul: '', kat: S.kat ? Bahasa.label(S.kat) : '', merek: '', seri: '', jumlah: 1, kondisi: 'Bagus', pemegang: '', lokasi: '', tgl: '', garansi: '', catatan: '', harga: '' } }),
formBaru: !!F && !x, f: { judul: '', kat: '', merek: '', seri: '', jumlah: 1, kondisi: 'Bagus', pemegang: '', lokasi: '', tgl: '', garansi: '', catatan: '', harga: '', ...F, err: (F && F.err) || '', head: F && F.id ? T('Ubah barang') : T('Barang baru') }, set, uang, listKat: kats.map((k) => Bahasa.label(k)), listOrang: [...new Set([...Situs.orang(), ...unik('pemegang')])], listLokasi: unik('lokasi'),
simpan: () => this.simpan(semua), batal: () => this.setState({ form: null, sure: false }), lama: !!(F && F.id), teksHapus: S.sure ? T('Ya, hapus barang ini') : T('Hapus barang'), hapus: () => { if (!S.sure) { this.setState({ sure: true }); return; } this.simpanDaftar(semua.filter((y) => y.id !== F.id), { buka: null, form: null, sure: false, pesan: T('{0} dihapus.', F.judul) }); },
adaBuka: !!x, bisaUbah: bisa && !F, ubahOn: !!F && !!x, tutup: () => this.tutupDetail(), luar: (e) => { if (e.target.classList.contains('layar') && !this.state.form) this.tutupDetail(); },
ubah: () => { this.setState({ form: this.isiForm(x), sure: false }); setTimeout(() => { const s = document.querySelector('.ubah'); if (s) s.scrollIntoView({ block: 'nearest', behavior: this.gerak() ? 'smooth' : 'auto' }); }, 30); },
gandakan: () => this.setState({ buka: null, pesan: '', form: { ...this.isiForm(x), id: undefined, seri: '' } }),
z: x ? { judul: x.judul, kat: Bahasa.label(x.kat), c, fg, rinci: [[T('Merek atau tipe'), x.merek], [T('Nomor seri'), x.seri], [T('Jumlah'), x.jumlah || 1], [T('Kondisi'), kond(x.kondisi).teks], [T('Dipakai oleh'), x.pemegang], [T('Lokasi'), x.lokasi], [T('Tanggal beli'), this.tgl(x.tgl)], ...(uang && x.harga ? [[T('Harga satuan'), this.rp(x.harga) + ((x.jumlah || 1) > 1 ? ' (' + T('total {0}', this.rp(x.harga * x.jumlah)) + ')' : '')]] : []), [T('Garansi sampai'), x.garansi ? this.tgl(x.garansi) + ' (' + (g < 0 ? T('sudah habis') : T('{0} hari lagi', g)) + ')' : ''], [T('Catatan'), x.catatan]].filter(([, v]) => v !== '' && v !== undefined).map(([k, v]) => ({ k, v })) } : {} };
}
}
// Formulir ini dipakai untuk barang baru dan untuk mengubah barang di dalam detail
const FORMULIR = `<h3 style="margin: 0; font-weight: 800; font-size: 24px; line-height: 1.25">{{f.head}}</h3>
<div><label for="i-judul" style="display: block; font-weight: 600; margin-bottom: 6px">Nama barang</label><input id="i-judul" class="fld" value="{{f.judul}}" onChange="{{set.judul}}" placeholder="Contoh: Laptop editing" autocomplete="off"></div>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr)); gap: 18px"><div><label for="i-kat" style="display: block; font-weight: 600; margin-bottom: 6px">Kategori</label><input id="i-kat" class="fld" value="{{f.kat}}" onChange="{{set.kat}}" list="dl-kat" placeholder="Pilih atau tulis baru" autocomplete="off"></div><div><label for="i-merek" style="display: block; font-weight: 600; margin-bottom: 6px">Merek atau tipe</label><input id="i-merek" class="fld" value="{{f.merek}}" onChange="{{set.merek}}" autocomplete="off"></div><div><label for="i-seri" style="display: block; font-weight: 600; margin-bottom: 6px">Nomor seri</label><input id="i-seri" class="fld" value="{{f.seri}}" onChange="{{set.seri}}" autocomplete="off"></div><div><label for="i-jumlah" style="display: block; font-weight: 600; margin-bottom: 6px">Jumlah</label><input id="i-jumlah" class="fld" type="number" min="1" inputmode="numeric" value="{{f.jumlah}}" onChange="{{set.jumlah}}"></div></div>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr)); gap: 18px"><div><label for="i-kondisi" style="display: block; font-weight: 600; margin-bottom: 6px">Kondisi</label><select id="i-kondisi" class="fld" value="{{f.kondisi}}" onChange="{{set.kondisi}}"><sc-for list="{{pilihKondisi}}" as="k"><option value="{{k.v}}">{{k.t}}</option></sc-for></select></div><div><label for="i-pemegang" style="display: block; font-weight: 600; margin-bottom: 6px">Dipakai oleh</label><input id="i-pemegang" class="fld" value="{{f.pemegang}}" onChange="{{set.pemegang}}" list="dl-orang" autocomplete="off"></div><div><label for="i-lokasi" style="display: block; font-weight: 600; margin-bottom: 6px">Lokasi</label><input id="i-lokasi" class="fld" value="{{f.lokasi}}" onChange="{{set.lokasi}}" list="dl-lokasi" placeholder="Contoh: Ruang kerja" autocomplete="off"></div></div>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr)); gap: 18px"><div><label for="i-tgl" style="display: block; font-weight: 600; margin-bottom: 6px">Tanggal beli</label><input id="i-tgl" class="fld" type="date" value="{{f.tgl}}" onChange="{{set.tgl}}"></div><div><label for="i-garansi" style="display: block; font-weight: 600; margin-bottom: 6px">Garansi sampai</label><input id="i-garansi" class="fld" type="date" value="{{f.garansi}}" onChange="{{set.garansi}}"></div><sc-if value="{{uang}}"><div><label for="i-harga" style="display: block; font-weight: 600; margin-bottom: 6px">Harga satuan (Rp)</label><input id="i-harga" class="fld" type="number" min="0" inputmode="numeric" value="{{f.harga}}" onChange="{{set.harga}}"></div></sc-if></div>
<div><label for="i-catatan" style="display: block; font-weight: 600; margin-bottom: 6px">Catatan</label><textarea id="i-catatan" class="fld" rows="3" value="{{f.catatan}}" onChange="{{set.catatan}}"></textarea></div>
<div role="alert" style="font-weight: 700; color: var(--err)">{{f.err}}</div>
<div style="display: flex; flex-wrap: wrap; gap: 12px"><sc-if value="{{lama}}"><button onClick="{{hapus}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--err); background: transparent; color: var(--err)">{{teksHapus}}</button></sc-if><div style="margin-left: auto; display: flex; flex-wrap: wrap; gap: 12px"><button onClick="{{batal}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: transparent; color: var(--ink)">Batal</button><button onClick="{{simpan}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: var(--accbg); color: #ffffff">Simpan barang</button></div></div>`;
const TEMPLATE = `<div class="{{theme}}" style="min-height: 100vh; box-sizing: border-box; background: var(--bg); color: var(--ink); font-family: 'Noto Sans', system-ui, sans-serif; font-size: 16px; line-height: 1.5">
<sc-if value="{{kunci}}"><div class="tile" style="min-height: 100vh; box-sizing: border-box; display: flex; align-items: center; justify-content: center; padding: 40px 20px"><div style="width: min(100%, 480px)"><div class="step" style="width: 210px; box-sizing: border-box; background: var(--accbg); color: #ffffff; padding: 13px 38px 11px; font-weight: 800; font-size: 18px">TERKUNCI</div><div style="background: var(--accbg); padding: 14px"><div style="background: var(--card); padding: clamp(20px, 4vw, 34px)"><h1 style="margin: 0; font-weight: 900; font-size: 34px; line-height: 1.15">Masuk dulu</h1><p style="margin: 10px 0 20px; font-size: 18px">Ruang ini hanya untuk tim Zamera Studio.</p><a href="index.html" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: var(--accbg); color: #ffffff; display: inline-flex; align-items: center; text-decoration: none">Ke halaman masuk</a></div></div></div></div></sc-if>
<sc-if value="{{terbuka}}">
<header style="max-width: 1120px; margin: 0 auto; box-sizing: border-box; padding: 16px 24px 0">
<div style="display: flex; flex-wrap: wrap; gap: 4px 24px; justify-content: space-between; align-items: center">
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px"><a href="portal.html" style="display: inline-flex; align-items: center; gap: 10px; min-height: 44px; text-decoration: none; font-weight: 800; font-size: 18px"><svg aria-hidden="true" viewBox="0 0 12 12" width="24" height="24"><path fill="var(--acc)" d="M5 0h2v1h2v2h2v2h1v2h-1v5H7V8H5v4H1V7H0V5h1V3h2V1h2z"></path></svg>Kembali ke portal</a><button onClick="{{flipNight}}" aria-label="{{nightText}}" style="display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-width: 44px; min-height: 44px; padding: 0 0; border: 3px solid var(--acc); background: transparent; font-weight: 800; font-size: 16px"><sc-if value="{{sunOff}}"><svg aria-hidden="true" viewBox="0 0 10 10" width="24" height="24"><path fill="var(--acc)" d="M4 0h2v1H5v1H4v3h1v1h1v1h3V6h1v2H9v1H8v1H3V9H2V8H1V7H0V3h1V2h1V1h2z"></path></svg></sc-if><sc-if value="{{nightOn}}"><svg aria-hidden="true" viewBox="0 0 10 10" width="24" height="24"><path fill="#F2A66E" d="M3 3h4v4H3zM4 0h2v2H4zM4 8h2v2H4zM0 4h2v2H0zM8 4h2v2H8zM1 1h1v1H1zM8 1h1v1H8zM1 8h1v1H1zM8 8h1v1H8z"></path></svg></sc-if></button><div role="group" aria-label="Bahasa" style="display: inline-flex; border: 3px solid var(--acc)"><button onClick="{{bhs.keEn}}" aria-pressed="{{bhs.e.0}}" aria-label="English" lang="en" style="min-width: 42px; min-height: 38px; border: 0; padding: 0; background: {{bhs.e.1}}; color: {{bhs.e.2}}; font-weight: 800; font-size: 15px">EN</button><button onClick="{{bhs.keId}}" aria-pressed="{{bhs.i.0}}" aria-label="Bahasa Indonesia" lang="id" style="min-width: 42px; min-height: 38px; border: 0; padding: 0; background: {{bhs.i.1}}; color: {{bhs.i.2}}; font-weight: 800; font-size: 15px">ID</button></div></div>
<nav aria-label="Ruang" style="display: flex; flex-wrap: wrap; gap: 4px; margin-left: -12px"><a href="kpi.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">KPI</a><a href="order.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Order</a><a href="timeline.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Timeline harian</a><a href="target.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Target</a><a href="brief.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Brief pekerjaan</a><a href="tahunan.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Target 1 tahun</a><a href="inventaris.html" aria-current="page" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; font-weight: 800; color: var(--acc); border-bottom: 3px solid var(--acc)">Inventaris</a><sc-if value="{{bolehKeuangan}}"><a href="keuangan.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Keuangan</a></sc-if><a href="progres.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Progresku</a><sc-if value="{{kelola}}"><a href="akun.html" style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; text-decoration: none; font-size: 16px; color: var(--ink); border-bottom: 3px solid transparent">Pengaturan</a></sc-if></nav>
</div>
<div style="margin-top: 28px; display: flex; flex-wrap: wrap; gap: 0 24px; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid var(--ink)">
<div style="flex: 1 1 460px; min-width: 0; display: flex; gap: 16px; align-items: flex-start; padding-bottom: 28px"><h1 style="margin: 0; color: var(--acc); font-weight: 900; font-size: clamp(50px, 7.6vw, 98px); line-height: 0.98; letter-spacing: -0.03em; word-spacing: 0.08em">Inventaris</h1><div style="writing-mode: vertical-rl; font-size: 20px; font-weight: 800; letter-spacing: 0.04em; margin-top: 14px">Zamera Studio</div></div>
<div style="position: relative; flex: 0 1 460px; min-width: min(100%, 300px); height: 310px"><div class="tile" style="position: absolute; left: 22%; right: 0; top: 70px; bottom: 0"></div>
<button onClick="{{next}}" aria-label="Bowie, lihat progres berikutnya" style="position: absolute; right: 3%; bottom: 0; width: calc(80% - 128px); border: 0; padding: 0; background: none"><svg aria-hidden="true" viewBox="0 0 44 34" style="width: 100%; height: auto"><path fill="#111014" d="M23 0h1v1h-1zM26 0h1v1h-1zM22 1h1v1h-1zM26 1h1v1h-1zM21 2h1v1h-1zM26 2h1v1h-1zM20 3h1v1h-1zM26 3h1v1h-1zM19 4h1v1h-1zM27 4h1v1h-1zM18 5h1v1h-1zM27 5h1v1h-1zM17 6h1v1h-1zM27 6h1v1h-1zM14 7h3v1h-3zM27 7h3v1h-3zM12 8h2v1h-2zM30 8h2v1h-2zM11 9h1v1h-1zM32 9h1v1h-1zM10 10h1v1h-1zM33 10h1v1h-1zM9 11h1v1h-1zM34 11h1v1h-1zM8 12h1v1h-1zM35 12h1v1h-1zM7 13h1v1h-1zM10 13h4v1h-4zM30 13h4v1h-4zM36 13h1v1h-1zM6 14h1v1h-1zM9 14h2v1h-2zM13 14h2v1h-2zM29 14h2v1h-2zM33 14h2v1h-2zM37 14h1v1h-1zM6 15h1v1h-1zM9 15h2v1h-2zM12 15h3v1h-3zM29 15h2v1h-2zM32 15h3v1h-3zM37 15h1v1h-1zM6 16h1v1h-1zM9 16h6v1h-6zM29 16h6v1h-6zM37 16h1v1h-1zM5 17h1v1h-1zM10 17h4v1h-4zM30 17h4v1h-4zM38 17h1v1h-1zM5 18h1v1h-1zM18 18h1v1h-1zM25 18h1v1h-1zM38 18h1v1h-1zM5 19h1v1h-1zM38 19h1v1h-1zM5 20h1v1h-1zM12 20h1v1h-1zM31 20h1v1h-1zM38 20h1v1h-1zM5 21h1v1h-1zM13 21h1v1h-1zM30 21h1v1h-1zM38 21h1v1h-1zM6 22h1v1h-1zM14 22h16v1h-16zM37 22h1v1h-1zM6 23h1v1h-1zM37 23h1v1h-1zM6 24h1v1h-1zM37 24h1v1h-1zM6 25h2v1h-2zM12 25h1v1h-1zM31 25h1v1h-1zM36 25h2v1h-2zM5 26h1v1h-1zM13 26h1v1h-1zM30 26h1v1h-1zM38 26h1v1h-1zM4 27h1v1h-1zM14 27h1v1h-1zM29 27h1v1h-1zM39 27h1v1h-1zM3 28h1v1h-1zM15 28h1v1h-1zM28 28h1v1h-1zM40 28h1v1h-1zM3 29h1v1h-1zM16 29h2v1h-2zM26 29h2v1h-2zM40 29h1v1h-1zM2 30h1v1h-1zM18 30h8v1h-8zM41 30h1v1h-1zM1 31h1v1h-1zM9 31h1v1h-1zM34 31h1v1h-1zM42 31h1v1h-1zM0 32h1v1h-1zM9 32h1v1h-1zM34 32h1v1h-1zM43 32h1v1h-1zM9 33h2v1h-2zM33 33h2v1h-2z"></path><path fill="#74839A" d="M17 7h10v1h-10zM14 8h16v1h-16zM12 9h5v1h-5zM27 9h5v1h-5zM11 10h22v1h-22zM10 11h24v1h-24zM9 12h26v1h-26zM8 13h2v1h-2zM14 13h16v1h-16zM34 13h2v1h-2zM7 14h2v1h-2zM15 14h14v1h-14zM35 14h2v1h-2zM7 15h2v1h-2zM15 15h14v1h-14zM35 15h2v1h-2zM7 16h2v1h-2zM15 16h14v1h-14zM35 16h2v1h-2zM6 17h4v1h-4zM14 17h16v1h-16zM34 17h4v1h-4zM6 18h12v1h-12zM26 18h12v1h-12zM6 19h10v1h-10zM28 19h10v1h-10zM6 20h1v1h-1zM8 20h1v1h-1zM35 20h1v1h-1zM37 20h1v1h-1zM6 21h1v1h-1zM8 21h1v1h-1zM35 21h1v1h-1zM37 21h1v1h-1zM8 22h1v1h-1zM35 22h1v1h-1zM8 23h1v1h-1zM35 23h1v1h-1zM8 24h1v1h-1zM35 24h1v1h-1zM8 25h1v1h-1zM35 25h1v1h-1zM8 26h1v1h-1zM35 26h1v1h-1zM8 27h2v1h-2zM34 27h2v1h-2zM9 28h1v1h-1zM34 28h1v1h-1zM9 29h1v1h-1zM34 29h1v1h-1zM9 30h1v1h-1zM34 30h1v1h-1z"></path><path fill="#93A2B8" d="M17 9h10v1h-10z"></path><path fill="#55627A" d="M24 0h2v1h-2zM23 1h3v1h-3zM22 2h4v1h-4zM21 3h5v1h-5zM20 4h7v1h-7zM19 5h8v1h-8zM18 6h9v1h-9zM7 20h1v1h-1zM36 20h1v1h-1zM7 21h1v1h-1zM36 21h1v1h-1zM7 22h1v1h-1zM36 22h1v1h-1zM7 23h1v1h-1zM36 23h1v1h-1zM7 24h1v1h-1zM36 24h1v1h-1zM6 26h2v1h-2zM36 26h2v1h-2zM5 27h3v1h-3zM36 27h3v1h-3zM4 28h5v1h-5zM35 28h5v1h-5zM4 29h5v1h-5zM35 29h5v1h-5zM3 30h6v1h-6zM35 30h6v1h-6zM2 31h7v1h-7zM35 31h7v1h-7zM1 32h8v1h-8zM35 32h8v1h-8zM0 33h9v1h-9zM35 33h9v1h-9z"></path><path fill="#F4F4F7" d="M19 18h6v1h-6zM16 19h12v1h-12zM9 20h3v1h-3zM13 20h18v1h-18zM32 20h3v1h-3zM9 21h1v1h-1zM14 21h16v1h-16zM34 21h1v1h-1zM9 22h3v1h-3zM32 22h3v1h-3zM9 23h3v1h-3zM32 23h3v1h-3zM9 24h3v1h-3zM32 24h3v1h-3zM9 25h3v1h-3zM32 25h3v1h-3zM9 26h4v1h-4zM31 26h4v1h-4zM10 27h4v1h-4zM30 27h4v1h-4zM10 28h5v1h-5zM29 28h5v1h-5zM10 29h6v1h-6zM28 29h6v1h-6zM10 30h8v1h-8zM26 30h8v1h-8zM10 31h24v1h-24zM10 32h24v1h-24zM11 33h22v1h-22z"></path><path fill="#F2A66E" d="M10 21h2v1h-2zM32 21h2v1h-2z"></path><path fill="#fff" d="M11 14h2v1h-2zM31 14h2v1h-2zM11 15h1v1h-1zM31 15h1v1h-1zM12 21h1v1h-1zM31 21h1v1h-1zM13 22h1v1h-1zM30 22h1v1h-1zM13 23h18v1h-18zM14 24h1v1h-1zM17 24h2v1h-2zM21 24h2v1h-2zM25 24h2v1h-2zM29 24h1v1h-1zM16 28h1v1h-1zM27 28h1v1h-1zM19 29h2v1h-2zM23 29h2v1h-2z"></path><path fill="#8E2F45" d="M12 22h1v1h-1zM31 22h1v1h-1zM12 23h1v1h-1zM31 23h1v1h-1zM12 24h2v1h-2zM15 24h2v1h-2zM19 24h2v1h-2zM23 24h2v1h-2zM27 24h2v1h-2zM30 24h2v1h-2zM13 25h18v1h-18zM14 26h16v1h-16zM15 27h14v1h-14zM17 28h10v1h-10zM18 29h1v1h-1zM21 29h2v1h-2zM25 29h1v1h-1z"></path></svg></button>
<div aria-live="polite" style="position: absolute; left: 0; top: 0; width: 226px; height: 226px; box-sizing: border-box; border: 5px solid #F2A66E; border-radius: 50%; background: var(--bg); display: flex; align-items: center; justify-content: center; text-align: center; padding: 26px; font-size: 18px; font-weight: 800; line-height: 1.35">{{bubble}}</div>
<div style="position: absolute; left: 23%; bottom: 14px; background: var(--accbg); color: #ffffff; padding: 3px 12px; font-size: 16px; font-weight: 800">Bowie</div>
<svg aria-hidden="true" viewBox="0 0 34 30" width="34" height="30" style="position: absolute; left: 187px; top: 170px; shape-rendering: auto"><path fill="var(--bg)" d="M17 0 32 27 2 17z"></path><path fill="none" stroke="#F2A66E" stroke-width="5" stroke-linejoin="round" d="M20 3 31 27 5 19"></path></svg>
</div>
</div>
</header>
<main style="max-width: 1120px; margin: 0 auto; box-sizing: border-box; padding: 36px 24px 64px">
<datalist id="dl-kat"><sc-for list="{{listKat}}" as="c"><option value="{{c}}"></option></sc-for></datalist><datalist id="dl-orang"><sc-for list="{{listOrang}}" as="c"><option value="{{c}}"></option></sc-for></datalist><datalist id="dl-lokasi"><sc-for list="{{listLokasi}}" as="c"><option value="{{c}}"></option></sc-for></datalist>
<div style="display: flex; flex-wrap: wrap; gap: 14px 24px; justify-content: space-between; align-items: flex-end"><div><h2 style="margin: 0; font-weight: 800; font-size: 28px; line-height: 1.2">Barang milik studio</h2><div aria-live="polite" style="margin-top: 4px; font-size: 17px; min-height: 26px">{{pesan}}</div></div><sc-if value="{{bisaTambah}}"><button onClick="{{tambah}}" style="font-weight: 800; font-size: 17px; min-height: 48px; padding: 0 20px; border: 4px solid var(--acc); background: var(--accbg); color: #ffffff">Tambah barang</button></sc-if></div>
<div class="kartu4"><sc-for list="{{kartu}}" as="k"><div><div style="font-weight: 600">{{k.nama}}</div><div class="besar">{{k.n}}</div><div style="font-size: 15px">{{k.ket}}</div></div></sc-for></div>
<sc-if value="{{formBaru}}"><section class="masuk" style="margin-top: 28px; border: 5px solid var(--acc); background: var(--card); padding: clamp(18px, 3vw, 32px); display: flex; flex-direction: column; gap: 18px">
${FORMULIR}
</section></sc-if>
<div class="pilah" role="group" aria-label="Kategori"><sc-for list="{{tabs}}" as="t"><button aria-pressed="{{t.on}}" onClick="{{t.pilih}}" style="border: 3px solid {{t.line}}; background: {{t.bg}}; color: {{t.fg}}">{{t.nama}} <span>{{t.jumlah}}</span></button></sc-for></div>
<sc-if value="{{kosong}}"><div style="margin-top: 32px; border: 4px solid var(--line); background: var(--card); padding: 28px"><h3 style="margin: 0; font-weight: 800; font-size: 22px">Belum ada barang yang dicatat</h3><p style="margin: 6px 0 0; font-size: 17px; max-width: 60ch">Mulai dari perangkat yang paling sering dipakai, misalnya laptop, monitor, dan pen tablet. Meja, kursi, dan lisensi software juga bisa dicatat di sini.</p></div></sc-if>
<sc-if value="{{adaBarang}}"><div class="saring"><div><label for="c-cari" style="display: block; font-weight: 600; margin-bottom: 6px">Cari</label><input id="c-cari" class="fld" type="search" value="{{cari}}" onChange="{{setCari}}" placeholder="Nama, merek, nomor seri, atau pemakai"></div><div><label for="c-kondisi" style="display: block; font-weight: 600; margin-bottom: 6px">Kondisi</label><select id="c-kondisi" class="fld" value="{{kondisi}}" onChange="{{setKondisi}}"><option value="">Semua kondisi</option><sc-for list="{{pilihKondisi}}" as="k"><option value="{{k.v}}">{{k.t}}</option></sc-for></select></div></div></sc-if>
<sc-if value="{{takCocok}}"><p style="margin: 28px 0 0; font-size: 18px">Tidak ada barang yang cocok.</p></sc-if>
<sc-for list="{{folder}}" as="d"><section class="map"><div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 4px 20px"><h3 class="tabf" style="background: {{d.c}}; color: {{d.fg}}">{{d.nama}}</h3><div style="padding-bottom: 6px; font-weight: 600">{{d.info}}</div></div>
<div class="isimap" style="border-color: {{d.c}}"><div class="kol" aria-hidden="true"><span>Barang</span><span>Jumlah</span><span>Kondisi</span><span>Dipakai oleh</span><span>Lokasi</span></div><sc-for list="{{d.isi}}" as="b"><button class="barang" data-id="{{b.id}}" onClick="{{b.buka}}"><span class="nm"><b>{{b.judul}}</b><small>{{b.merek}}</small></span><span><i>Jumlah</i>{{b.jumlah}}</span><span class="kd"><i>Kondisi</i><em style="background: {{b.k.warna}}"></em>{{b.k.teks}}</span><span><i>Dipakai oleh</i>{{b.pemegang}}</span><span><i>Lokasi</i>{{b.lokasi}}</span></button></sc-for></div></section></sc-for>
</main>
<sc-if value="{{adaBuka}}">
<div class="tirai" aria-hidden="true"></div>
<div class="layar" onClick="{{luar}}"><div class="lembar" role="dialog" aria-modal="true" aria-label="{{z.judul}}" style="color: {{z.fg}}">
<div class="atas"><span class="tab" style="background: {{z.c}}">{{z.kat}}</span><button class="tutup" aria-label="Tutup" onClick="{{tutup}}"><svg aria-hidden="true" viewBox="0 0 9 9" width="18" height="18"><path fill="currentColor" d="M0 0h2v1h1v1h1v1h1V2h1V1h1V0h2v2H8v1H7v1H6v1h1v1h1v1h1v2H7V8H6V7H5V6H4v1H3v1H2v1H0V7h1V6h1V5h1V4H2V3H1V2H0z"></path></svg></button></div>
<div class="badan" style="background: {{z.c}}"><h2>{{z.judul}}</h2><dl><sc-for list="{{z.rinci}}" as="r"><dt>{{r.k}}</dt><dd>{{r.v}}</dd></sc-for></dl>
<sc-if value="{{bisaUbah}}"><div style="margin-top: 24px; display: flex; flex-wrap: wrap; gap: 12px"><button onClick="{{ubah}}" style="font-weight: 800; font-size: 17px; min-height: 52px; padding: 0 22px; border: 4px solid {{z.fg}}; background: #ffffff; color: #111014">Ubah</button><button onClick="{{gandakan}}" style="font-weight: 800; font-size: 17px; min-height: 52px; padding: 0 22px; border: 4px solid {{z.fg}}; background: transparent; color: {{z.fg}}">Duplikat</button></div></sc-if>
<sc-if value="{{ubahOn}}"><section class="ubah">
${FORMULIR}
</section></sc-if>
</div></div></div>
</sc-if>
</sc-if>
</div>`;
Situs.mulai(Halaman, TEMPLATE);
