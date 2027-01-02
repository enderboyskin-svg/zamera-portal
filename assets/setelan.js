// Setelan studio: diatur owner di halaman Pengaturan, berlaku untuk semua akun. Salinannya disimpan di browser supaya langsung tampil
'use strict';
const Setelan = {
  AWAL: { warna: 'ungu', ubin: 'biru', malam: false, bahasa: 'en', bowie: true, gerak: true, penunjuk: 'putih', jejak: true, mulai: 9, selesai: 17, istirahat: 12 },
  // [nama, warna terang, tombol terang, warna gelap, tombol gelap]
  WARNA: { ungu: ['Ungu', '#4B2BA6', '#4B2BA6', '#B9A3F0', '#6A48D1'], biru: ['Biru', '#1F4E96', '#1F4E96', '#8DB8F5', '#2F62B5'], oranye: ['Oranye', '#8F4210', '#8F4210', '#F5A66B', '#A3521A'], cokelat: ['Cokelat', '#5E4634', '#5E4634', '#D3B9A3', '#7A5C45'], hitam: ['Hitam', '#26242D', '#26242D', '#D6D3E0', '#5A566B'] },
  // [nama, ubin terang, garis terang, ubin gelap, garis gelap]
  UBIN: { biru: ['Biru', '#668DCB', '#D3DDEF', '#2C4270', '#4C669A'], ungu: ['Ungu', '#8A70CF', '#D9CFF3', '#3B2F66', '#5B4C91'], oranye: ['Oranye', '#E39A62', '#F8DFC9', '#6B3F20', '#8E5C36'], cokelat: ['Cokelat', '#A98C74', '#E6D9CD', '#4A392C', '#6B5646'], abu: ['Abu-abu', '#9A9BA6', '#DCDDE4', '#3A3944', '#565463'] },
  dariServer: null,
  get v() {
    let s = this.dariServer; if (!s) try { s = JSON.parse(localStorage.getItem('zamera-setelan')); } catch (e) {}
    const v = { ...this.AWAL, ...(s && typeof s === 'object' ? s : {}) };
    if (!this.WARNA[v.warna]) v.warna = 'ungu'; if (!this.UBIN[v.ubin]) v.ubin = 'biru';
    for (const k of ['mulai', 'selesai', 'istirahat']) if (!Number.isInteger(v[k])) v[k] = this.AWAL[k];
    if (v.mulai < 0 || v.selesai > 24 || v.selesai <= v.mulai) { v.mulai = 9; v.selesai = 17; }
    return v;
  },
  terap(isi) {
    if (isi) { this.dariServer = isi; try { localStorage.setItem('zamera-setelan', JSON.stringify(isi)); } catch (e) {} }
    const v = this.v, w = this.WARNA[v.warna], u = this.UBIN[v.ubin]; let el = document.getElementById('gaya-setelan');
    if (!el) { el = document.createElement('style'); el.id = 'gaya-setelan'; document.head.appendChild(el); }
    el.textContent = `:root,.day{--acc:${w[1]};--accbg:${w[2]};--tile:${u[1]};--grout:${u[2]}}.night{--acc:${w[3]};--accbg:${w[4]};--tile:${u[3]};--grout:${u[4]}}` + (v.bowie ? '' : 'div:has(> button[aria-label^="Bowie"]){display:none!important}') + (v.gerak ? '' : '*,*::before,*::after{animation:none!important;transition:none!important}');
    if (typeof Penunjuk !== 'undefined') Penunjuk.terap();
    // Bahasa bawaan hanya dipakai kalau orangnya belum memilih sendiri
    let pilih = null; try { pilih = localStorage.getItem('zamera-bahasa'); } catch (e) {}
    if (!pilih && Bahasa.kini !== v.bahasa) { Bahasa.kini = v.bahasa === 'id' ? 'id' : 'en'; Bahasa.halaman(); }
  },
};
Setelan.terap();
