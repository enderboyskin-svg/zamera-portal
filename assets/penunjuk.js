// Penunjuk pixel hitam putih. Bentuknya mengikuti apa yang bisa dilakukan. Dimatikan atau diganti di Pengaturan > Tampilan
'use strict';
const Penunjuk = {
  // o garis, p isi, q bayangan
  PETA: {'arrow': ['o..........', 'oo.........', 'opo........', 'oqpo.......', 'oqppo......', 'oqpppo.....', 'oqppppo....', 'oqpppppo...', 'oqppppppo..', 'oqpppppppo.', 'oqppppooooo', 'oqpoppo....', 'opo.oppo...', 'oo..oppo...', 'o....oppo..', '.....oppo..', '......oo...'], 'hand': ['....oo........', '...oqpo.......', '...oqpo.......', '...oqpo.......', '...oqpooo.....', '...oqpoppoo...', '...oqpoppoppo.', '.ooopppppoppoo', 'oqpopppppppppo', 'oqpppppppppppo', '.oppppppppppo.', '..opppppppppo.', '..opppppppppo.', '...opppppppo..', '...opppppppo..', '...ooooooooo..'], 'grab': ['..............', '..............', '..............', '...oo.oo.oo...', '..oqpoppoppoo.', '..oqpppppppppo', '.oopppppppppo.', 'oqpppppppppppo', 'oqpppppppppppo', '.oppppppppppo.', '..opppppppppo.', '..opppppppppo.', '...opppppppo..', '...ooooooooo..'], 'type': ['ooo.ooo', 'oqpopqo', '.oopoo.', '..opo..', '..opo..', '..opo..', '..opo..', '..opo..', '..opo..', '..opo..', '..opo..', '..opo..', '.oopoo.', 'oqpopqo', 'ooo.ooo'], 'fin': ['........ooo.', '......ooppo.', '.....opppo..', '....oppppo..', '...oqppppo..', '..oqppppppo.', '.oqppppppppo', 'oooooooooooo'], 'lock': ['..oooo..', '.o....o.', '.o....o.', 'oooooooo', 'oppppppo', 'oppooppo', 'oppooppo', 'oppppppo', 'oooooooo']},
  // isi, bayangan, garis, garis luar. Garis luar membuatnya tetap terlihat di latar terang dan gelap
  WARNA: { putih: ['#ffffff', '#C9C8D0', '#111014', '#ffffff'], hitam: ['#111014', '#6B6878', '#ffffff', '#111014'] },
  UKUR: 2,
  lapis(nama, dx, dy, w) {
    const m = this.PETA[nama], ada = (x, y) => m[y] && m[y][x] && m[y][x] !== '.', d = { s: '', o: '', p: '', q: '' };
    for (let y = -1; y <= m.length; y++) for (let x = -1; x <= m[0].length; x++) { const c = ada(x, y) ? m[y][x] : ada(x + 1, y) || ada(x - 1, y) || ada(x, y + 1) || ada(x, y - 1) ? 's' : ''; if (c) d[c] += 'M' + (x + 1 + dx) + ' ' + (y + 1 + dy) + 'h1v1h-1z'; }
    return ['s', 'o', 'p', 'q'].map((k) => (d[k] ? '<path fill="' + { s: w[3], o: w[2], p: w[0], q: w[1] }[k] + '" d="' + d[k] + '"/>' : '')).join('');
  },
  // tambahan: [nama, geser x, geser y] yang menempel di panah
  kursor(nama, [hx, hy], w, tambahan) {
    const u = this.UKUR, m = this.PETA[nama]; let W = m[0].length + 2, H = m.length + 2, isi = this.lapis(nama, 0, 0, w);
    if (tambahan) { const [n, x, y] = tambahan, t = this.PETA[n]; isi += this.lapis(n, x, y, w); W = Math.max(W, x + t[0].length + 2); H = Math.max(H, y + t.length + 2); }
    return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + W * u + '" height="' + H * u + '" viewBox="0 0 ' + W + ' ' + H + '" shape-rendering="crispEdges">' + isi + '</svg>') + '") ' + (hx + 1) * u + ' ' + (hy + 1) * u;
  },
  terap() {
    const v = Setelan.v, w = this.WARNA[v.penunjuk]; this.warna = w; if (this.kini === v.penunjuk) return; this.kini = v.penunjuk;
    let el = document.getElementById('gaya-penunjuk'); if (!el) { el = document.createElement('style'); el.id = 'gaya-penunjuk'; document.head.appendChild(el); }
    if (!w) { el.textContent = ''; return; }
    const panah = this.kursor('arrow', [0, 0], w), tangan = this.kursor('hand', [5, 0], w), genggam = this.kursor('grab', [6, 6], w), ketik = this.kursor('type', [3, 7], w), kunci = this.kursor('arrow', [0, 0], w, ['lock', 11, 9]);
    this.sirip = [[11, 10], [12, 9], [13, 10], [12, 11]].map(([x, y]) => this.kursor('arrow', [0, 0], w, ['fin', x, y]) + ',progress');
    el.textContent = '@media (pointer:fine){html,body{cursor:' + panah + ',auto!important}a,button,summary,select,label[for],[role="button"],input[type="checkbox"],input[type="date"],input[type="time"]{cursor:' + tangan + ',pointer!important}'
      + 'input:not([type="checkbox"]):not([type="range"]):not([type="date"]):not([type="time"]),textarea{cursor:' + ketik + ',text!important}input[type="range"],[draggable="true"],.kartu{cursor:' + genggam + ',grab!important}'
      + 'button[disabled],input[disabled],[aria-disabled="true"]{cursor:' + kunci + ',not-allowed!important}html.sibuk,html.sibuk *{cursor:var(--sibuk)!important}}';
  },
  gerak() { return !!this.warna && Setelan.v.gerak && !matchMedia('(prefers-reduced-motion: reduce)').matches; },
  kotak(x, y, s, c, ke, ms) {
    const e = document.createElement('span'); e.setAttribute('aria-hidden', 'true'); e.className = 'serpih'; e.style.cssText = 'position:fixed;z-index:90;pointer-events:none;left:' + (x - s / 2) + 'px;top:' + (y - s / 2) + 'px;width:' + s + 'px;height:' + s + 'px;background:' + c;
    document.body.appendChild(e); e.animate([{ transform: 'none', opacity: 1 }, { transform: ke, opacity: 0 }], { duration: ms, easing: 'steps(5)', fill: 'forwards' }).onfinish = () => e.remove();
  },
  mulai() {
    this.terap(); let akhir = 0, n = 0;
    document.addEventListener('pointerdown', (e) => { if (!this.gerak()) return; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; this.kotak(e.clientX, e.clientY, 6, i % 2 ? '#ffffff' : '#111014', 'translate(' + Math.round(Math.cos(a) * 26) + 'px,' + Math.round(Math.sin(a) * 26) + 'px)', 380); } }, { passive: true });
    document.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || e.timeStamp - akhir < 45 || !Setelan.v.jejak || !this.gerak()) return; akhir = e.timeStamp; n++; const g = (v) => Math.round(v / 4) * 4; this.kotak(g(e.clientX - 5), g(e.clientY - 4), 6, n % 2 ? '#ffffff' : '#111014', 'scale(.4)', 320); }, { passive: true });
    // Selama data disimpan, sirip Bowie berenang di samping panah
    let sampai = 0, f = 0; const akar = document.documentElement;
    setInterval(() => { const t = Date.now(); if (typeof Gudang !== 'undefined' && Gudang.mengirim) sampai = t + 800; const on = !!this.warna && t < sampai; if (on) { if (!akar.classList.contains('sibuk') || this.gerak()) akar.style.setProperty('--sibuk', this.sirip[f++ % 4]); } if (on !== akar.classList.contains('sibuk')) akar.classList.toggle('sibuk', on); }, 200);
  },
};
Penunjuk.mulai();
