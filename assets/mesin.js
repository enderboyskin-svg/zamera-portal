// Mesin tampilan: mengisi template dari renderVals(), lalu hanya mengubah bagian halaman yang berbeda.
// Semua nilai di-escape, jadi teks dari pengguna tidak bisa menjadi HTML atau skrip.
'use strict';
class DCLogic {
  setState(o, f) { this.state = { ...this.state, ...(typeof o === 'function' ? o(this.state) : o) }; this.forceUpdate(); if (f) f(); }
  forceUpdate() { Mesin.jadwalkan(); }
}
const Mesin = {
  mulai(Kelas, template) {
    this.template = template; this.akar = document.getElementById('akar'); this.fungsi = [];
    this.x = new Kelas(); this.gambar();
    const jalan = (atribut) => (e) => {
      const el = e.target.closest && e.target.closest('[' + atribut + ']');
      if (el && this.akar.contains(el)) { const f = this.fungsi[+el.getAttribute(atribut)]; if (f) f(e); }
    };
    document.addEventListener('click', jalan('data-klik')); document.addEventListener('input', jalan('data-ubah'));
    if (this.x.componentDidMount) this.x.componentDidMount();
  },
  jadwalkan() { if (!this.akar || this.antre) return; this.antre = true; queueMicrotask(() => { this.antre = false; this.gambar(); }); },
  aman(v) { return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); },
  ambil(p, s) { p = p.trim(); if (p === 'true') return true; if (p === 'false') return false; return p.split('.').reduce((o, k) => (o === null || o === undefined ? undefined : o[k]), s); },
  isi(t, s) {
    return t.replace(/ onClick="{{(.*?)}}"/g, (_, p) => ' data-klik="' + (this.fungsi.push(this.ambil(p, s)) - 1) + '"')
      .replace(/ onChange="{{(.*?)}}"/g, (_, p) => ' data-ubah="' + (this.fungsi.push(this.ambil(p, s)) - 1) + '"')
      .replace(/ (disabled|checked|readonly|hidden)="{{(.*?)}}"/g, (_, n, p) => (this.ambil(p, s) ? ' ' + n : ''))
      .replace(/(<(?:input|select|textarea)\b[^>]*?) value="{{(.*?)}}"/g, (_, a, p) => a + ' data-nilai="' + this.aman(this.ambil(p, s) ?? '') + '"')
      .replace(/{{(.*?)}}/g, (_, p) => { const v = this.ambil(p, s); return v === undefined || v === null ? '' : this.aman(v); });
  },
  susun(t, s) {
    const i = t.search(/<sc-(if|for)\b/); if (i < 0) return this.isi(t, s);
    const jenis = t.startsWith('<sc-if', i) ? 'if' : 'for', re = new RegExp('<(/?)sc-' + jenis + '\\b[^>]*>', 'g'); re.lastIndex = i;
    let n = 0, awal, m; while ((m = re.exec(t))) { if (!m[1]) { if (!n++) awal = m; } else if (!--n) break; }
    const dalam = t.slice(awal.index + awal[0].length, m.index); let hasil = '';
    if (jenis === 'if') { if (this.ambil(awal[0].match(/value="{{(.*?)}}"/)[1], s)) hasil = this.susun(dalam, s); }
    else { const nama = awal[0].match(/as="(.*?)"/)[1]; for (const v of this.ambil(awal[0].match(/list="{{(.*?)}}"/)[1], s) || []) hasil += this.susun(dalam, { ...s, [nama]: v }); }
    return this.isi(t.slice(0, i), s) + hasil + this.susun(t.slice(re.lastIndex), s);
  },
  gambar() {
    this.fungsi = []; const baru = document.createElement('template'); if (this.bhs !== Bahasa.kini) { this.bhs = Bahasa.kini; this.jadi = Bahasa.templat(this.template); }
    baru.innerHTML = this.susun(this.jadi, { ...this.x.renderVals(), ...Bahasa.nilai() });
    this.samakan(this.akar, baru.content);
    for (const el of this.akar.querySelectorAll('[data-nilai]')) { const v = el.getAttribute('data-nilai'); if (el.value !== v) el.value = v; }
  },
  samakan(lama, baru) {
    let a = lama.firstChild, b = baru.firstChild;
    while (b) {
      const lanjut = b.nextSibling;
      if (!a) { lama.appendChild(b); b = lanjut; continue; }
      const sesudah = a.nextSibling;
      if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || (a.nodeType === 1 && (a.id !== b.id || a.getAttribute('class') !== b.getAttribute('class') && a.classList.contains('masuk') !== b.classList.contains('masuk')))) lama.replaceChild(b, a);
      else if (a.nodeType === 1) {
        for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
        for (const x of [...b.attributes]) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
        this.samakan(a, b);
      } else if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue;
      a = sesudah; b = lanjut;
    }
    while (a) { const s = a.nextSibling; lama.removeChild(a); a = s; }
  },
};
