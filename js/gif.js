/* Küçük GIF89a kodlayıcı: ortak palet (median cut), sıralı titreklik, LZW. Bağımlılık yok. */
"use strict";

function paletCikar(kareler) {
  const sayim = new Map();
  for (const d of kareler) for (let i = 0; i < d.length; i += 4 * 7) {
    const k = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3;
    sayim.set(k, (sayim.get(k) || 0) + 1);
  }
  const renkler = [...sayim].map(([k, n]) => [(k >> 10) * 8 + 4, (k >> 5 & 31) * 8 + 4, (k & 31) * 8 + 4, n]);
  const olc = l => {
    let en = 0, eksen = 0, n = 0;
    for (const r of l) n += r[3];
    for (let e = 0; e < 3; e++) {
      let a = 255, b = 0;
      for (const r of l) { if (r[e] < a) a = r[e]; if (r[e] > b) b = r[e]; }
      if (b - a > en) { en = b - a; eksen = e; }
    }
    return { l, eksen, puan: en * Math.sqrt(n), n };
  };
  const kutular = [olc(renkler)];
  while (kutular.length < 256) {
    let m = -1, p = 0;
    kutular.forEach((k, i) => { if (k.l.length > 1 && k.puan > p) { p = k.puan; m = i; } });
    if (m < 0) break;
    const k = kutular[m];
    k.l.sort((a, b) => a[k.eksen] - b[k.eksen]);
    let t = 0, j = 0;
    while (j < k.l.length - 1 && t + k.l[j][3] / 2 < k.n / 2) t += k.l[j++][3];
    j = Math.max(1, j);
    kutular.splice(m, 1, olc(k.l.slice(0, j)), olc(k.l.slice(j)));
  }
  const palet = kutular.map(k => [0, 1, 2].map(e => Math.round(k.l.reduce((s, r) => s + r[e] * r[3], 0) / k.n)));
  while (palet.length < 256) palet.push([0, 0, 0]);
  return palet;
}

function lzw(piksel, yaz) {
  const SIL = 256, BITIS = 257;
  let genis = 9, sonraki = 258, sozluk = new Map(), tampon = 0, bit = 0, blok = [];
  const kod = k => {
    tampon |= k << bit; bit += genis;
    while (bit >= 8) { blok.push(tampon & 255); tampon >>>= 8; bit -= 8; if (blok.length === 255) { yaz(255, ...blok); blok = []; } }
  };
  yaz(8); kod(SIL);
  let on = piksel[0];
  for (let i = 1; i < piksel.length; i++) {
    const p = piksel[i], anahtar = on << 8 | p, v = sozluk.get(anahtar);
    if (v !== undefined) { on = v; continue; }
    kod(on);
    if (sonraki < 4096) {
      sozluk.set(anahtar, sonraki);
      if (sonraki++ === 1 << genis && genis < 12) genis++;
    } else { kod(SIL); sozluk = new Map(); sonraki = 258; genis = 9; }
    on = p;
  }
  kod(on); kod(BITIS);
  if (bit) blok.push(tampon & 255);
  if (blok.length) yaz(blok.length, ...blok);
  yaz(0);
}

/* sayfalar: [{resim: canvas, ms}] */
async function gifYap(sayfalar, en, boy, ilerle) {
  const c = tuval(en, boy), g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high";
  const kareler = sayfalar.map(s => { g.drawImage(s.resim, 0, 0, en, boy); return g.getImageData(0, 0, en, boy).data; });
  const palet = paletCikar(kareler);
  const tablo = new Int16Array(32768).fill(-1);
  const enYakin = k => {
    if (tablo[k] >= 0) return tablo[k];
    const r = (k >> 10) * 8 + 4, y = (k >> 5 & 31) * 8 + 4, b = (k & 31) * 8 + 4;
    let m = 0, u = 1e9;
    for (let i = 0; i < 256; i++) {
      const p = palet[i], d = 2 * (p[0] - r) ** 2 + 4 * (p[1] - y) ** 2 + (p[2] - b) ** 2;
      if (d < u) { u = d; m = i; }
    }
    return tablo[k] = m;
  };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const kirp = v => v < 0 ? 0 : v > 255 ? 31 : v >> 3;

  const cikti = [];
  const yaz = (...b) => { for (const x of b) cikti.push(x); };
  const iki = n => yaz(n & 255, n >> 8);
  const metin = s => yaz(...[...s].map(h => h.charCodeAt(0)));
  metin("GIF89a"); iki(en); iki(boy); yaz(0xF7, 0, 0);
  for (const p of palet) yaz(...p);
  yaz(0x21, 0xFF, 11); metin("NETSCAPE2.0"); yaz(3, 1, 0, 0, 0);

  for (let n = 0; n < kareler.length; n++) {
    const d = kareler[n], pik = new Uint8Array(en * boy);
    for (let i = 0, j = 0; j < pik.length; i += 4, j++) {
      const t = (BAYER[((j / en | 0) & 3) * 4 + (j % en & 3)] - 7.5) * .45;
      pik[j] = enYakin(kirp(d[i] + t) << 10 | kirp(d[i + 1] + t) << 5 | kirp(d[i + 2] + t));
    }
    yaz(0x21, 0xF9, 4, 4); iki(Math.round(sayfalar[n].ms / 10)); yaz(0, 0);
    yaz(0x2C, 0, 0, 0, 0); iki(en); iki(boy); yaz(0);
    lzw(pik, yaz);
    ilerle?.((n + 1) / kareler.length);
    await new Promise(r => setTimeout(r));   // arayüz donmasın
  }
  yaz(0x3B);
  return new Blob([new Uint8Array(cikti)], { type: "image/gif" });
}
