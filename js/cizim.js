/* Bütün çizimler elle çizilmiş gibi: titrek mürekkep çizgisi, defter sayfaları, örnek kedi. */
"use strict";

const RENK = { kagit: "#fffdf6", arka: "#fdf8ea", murekkep: "#3b3040", soluk: "#a99c98", pembe: "#c73a6e", acik: "#f4bfd0" };
const YAZI = '"Caveat", "Segoe Print", cursive';
const KARE_EN = 1200, KARE_BOY = 900;        // saklanan ham kare: baskıda 400 dpi üstü

/* Sayfa düzeni. yatay: halkalar solda (bilgisayar), dikey: halkalar üstte (telefon), baski: halkasız, A4 kartı için */
const DUZEN = {
  yatay: { en: 960, boy: 720, x: 96, y: 30, w: 834, h: 616 },
  dikey: { en: 960, boy: 800, x: 30, y: 92, w: 900, h: 638 },
  baski: { en: 960, boy: 720, x: 12, y: 12, w: 936, h: 636 },
};

function tuval(en, boy) {
  const c = document.createElement("canvas");
  c.width = en; c.height = boy;
  return c;
}
function rastgele(t) {   // tohumlu: aynı çizim hep aynı titrer
  return () => { t = t + 0x6D2B79F5 | 0; let r = Math.imul(t ^ t >>> 15, 1 | t); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; };
}
/* Noktalardan geçen, eli hafif titreyen yumuşak yol */
function elYolu(noktalar, { titre = 1.6, tohum = 1, kapali = false } = {}) {
  const r = rastgele(tohum), n = noktalar.map(([x, y]) => [x + (r() - .5) * 2 * titre, y + (r() - .5) * 2 * titre]);
  const p = new Path2D(), N = n.length, al = i => kapali ? n[(i + N) % N] : n[Math.max(0, Math.min(N - 1, i))];
  p.moveTo(...n[0]);
  for (let i = 0; i < (kapali ? N : N - 1); i++) {
    const [a, b, c, d] = [al(i - 1), al(i), al(i + 1), al(i + 2)];
    p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (kapali) p.closePath();
  return p;
}
function kalem(g, yol, renk = RENK.murekkep, kalin = 4, dolgu) {
  if (dolgu) { g.fillStyle = dolgu; g.fill(yol); }
  g.strokeStyle = renk; g.lineWidth = kalin; g.lineCap = g.lineJoin = "round"; g.stroke(yol);
}
const cember = (x, y, rx, ry, aci = 0, n = 12) => Array.from({ length: n }, (_, i) => {
  const a = i * 2 * Math.PI / n, u = Math.cos(a) * rx, v = Math.sin(a) * ry;
  return [x + u * Math.cos(aci) - v * Math.sin(aci), y + u * Math.sin(aci) + v * Math.cos(aci)];
});
/* Köşeleri yuvarlak, cetvelsiz çizilmiş kutu */
function elKutu(x, y, w, h, tohum = 3, titre = 2) {
  const k = 20, n = [], adim = (a, b, s) => Array.from({ length: s }, (_, i) => a + (b - a) * i / (s - 1));
  for (const u of adim(x + k, x + w - k, 5)) n.push([u, y]);
  n.push([x + w - 5, y + 5]);
  for (const v of adim(y + k, y + h - k, 6)) n.push([x + w, v]);
  n.push([x + w - 5, y + h - 5]);
  for (const u of adim(x + w - k, x + k, 5)) n.push([u, y + h]);
  n.push([x + 5, y + h - 5]);
  for (const v of adim(y + h - k, y + k, 6)) n.push([x, v]);
  n.push([x + 5, y + 5]);
  return elYolu(n, { tohum, titre, kapali: true });
}

const cozucu = b64 => Uint8Array.from(atob(b64), h => h.charCodeAt(0));
/* toBlob arka plandaki sekmede kare başına saniyeler bekletir; toDataURL beklemez */
function jpegYap(c, kalite) {
  const [bas, veri] = c.toDataURL("image/jpeg", kalite).split(",");
  if (!bas.includes("image/jpeg") || !veri) throw new Error("resim yazılamadı");
  return cozucu(veri);
}

/* ------------------------------ sayfalar ------------------------------ */
const HALKALAR = [.1, .3, .5, .7, .9];
/* kenar: halka deliklerinin olduğu taraf */
function kagit(g, d, renk, kenar) {
  g.fillStyle = renk; g.fillRect(0, 0, d.en, d.boy);
  if (!kenar) return;
  for (const h of HALKALAR) {
    const [x, y] = { sol: [32, h * d.boy], sag: [d.en - 32, h * d.boy], ust: [h * d.en, 32], alt: [h * d.en, d.boy - 32] }[kenar];
    g.fillStyle = "#e6dcc8"; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill();
    g.strokeStyle = RENK.soluk; g.lineWidth = 2; g.stroke();
  }
}
/* Eski dijital makinelerin turuncu tarih damgası */
const PARCA = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
function damga(g, metin, sag, alt, b) {
  const e = b * .5, ara = b * .26, u = b / 2;
  const cizgi = { a: [0, 0, e, 0], b: [e, 0, e, u], c: [e, u, e, b], d: [0, b, e, b], e: [0, u, 0, b], f: [0, 0, 0, u], g: [0, u, e, u] };
  let x = sag - [...metin].reduce((t, h) => t + (h === " " ? e * .7 : e + ara), -ara);
  g.save(); g.lineCap = "round"; g.lineWidth = b * .13; g.strokeStyle = "#ff9a3c"; g.shadowColor = "rgba(255,90,20,.8)"; g.shadowBlur = b * .3;
  g.beginPath();
  for (const h of metin) {
    if (h === " ") { x += e * .7; continue; }
    for (const p of PARCA[h]) { const [x1, y1, x2, y2] = cizgi[p], kx = Math.sign(x2 - x1) * b * .07, ky = Math.sign(y2 - y1) * b * .07; g.moveTo(x + x1 + kx, alt - b + y1 + ky); g.lineTo(x + x2 - kx, alt - b + y2 - ky); }
    x += e + ara;
  }
  g.stroke(); g.restore();
}
/* kaynak: ham kare. tur: DUZEN anahtarı. ayar: { foto, tarih, toplam } */
function resimSayfasi(kaynak, no, tur, { foto, tarih, toplam = 24 }, olcek = 1) {
  const d = DUZEN[tur], c = tuval(d.en * olcek, d.boy * olcek), g = c.getContext("2d");
  g.scale(olcek, olcek); g.imageSmoothingQuality = "high";
  kagit(g, d, RENK.kagit, { yatay: "sol", dikey: "ust" }[tur]);
  const k = elKutu(d.x, d.y, d.w, d.h, no);
  const o = Math.max(d.w / kaynak.width, d.h / kaynak.height), w = kaynak.width * o, h = kaynak.height * o;
  g.save(); g.clip(k);
  g.drawImage(kaynak, d.x + (d.w - w) / 2, d.y + (d.h - h) / 2, w, h);
  if (foto) {      // hafif sıcak, kenarları azıcık kararan baskı
    g.globalCompositeOperation = "soft-light"; g.fillStyle = "rgba(255,196,140,.22)"; g.fillRect(d.x, d.y, d.w, d.h);
    g.globalCompositeOperation = "multiply";
    const v = g.createRadialGradient(d.x + d.w / 2, d.y + d.h / 2, d.h * .5, d.x + d.w / 2, d.y + d.h / 2, d.w * .66);
    v.addColorStop(0, "#fff"); v.addColorStop(1, "#d9c6bb"); g.fillStyle = v; g.fillRect(d.x, d.y, d.w, d.h);
    g.globalCompositeOperation = "source-over";
    if (tarih) damga(g, tarih, d.x + d.w - 26, d.y + d.h - 24, 27);
  }
  g.restore();
  kalem(g, k, RENK.murekkep, 4.5);
  // alttaki çentikler: kaçıncı karedeyiz
  const ty = d.y + d.h + 24, son = d.x + d.w;
  for (let i = 0; i < toplam; i++) {
    const x = d.x + 8 + i * (d.w - 100) / (toplam - 1);
    kalem(g, elYolu([[x, ty], [x + 1, ty + (i % 6 ? 17 : 25)]], { tohum: i + 9, titre: 1 }), i < no ? RENK.pembe : "#d8cdbb", 4.5);
  }
  kalem(g, elYolu(cember(son - 30, ty + 10, 29, 25), { tohum: no, kapali: true }), RENK.pembe, 3.2);
  g.fillStyle = RENK.murekkep; g.textAlign = "center"; g.font = `700 40px ${YAZI}`; g.fillText(no, son - 30, ty + 22);
  return c;
}
function kalp(x, y, r) { return [[x, y + r], [x - r * .95, y], [x - r * .8, y - r * .75], [x - r * .25, y - r * .75], [x, y - r * .25], [x + r * .25, y - r * .75], [x + r * .8, y - r * .75], [x + r * .95, y]]; }

/* Arka yüzler de kendi flipbook'u: kenarda zıplayan top (p: 0..1) */
function arkaSayfa(p, tur) {
  const d = DUZEN[tur], c = tuval(d.en / 2, d.boy / 2), g = c.getContext("2d");
  g.scale(.5, .5);
  kagit(g, d, RENK.arka, tur === "dikey" ? "alt" : "sag");
  const f = p * 4 % 1, zemin = d.boy - 130, y = zemin - 44 - 300 * 4 * f * (1 - f), yer = 1 - Math.min(1, 4 * f * (1 - f) * 5), x = d.en - 190;
  kalem(g, elYolu([[x - 120, zemin], [x - 40, zemin + 2], [x + 40, zemin - 1], [x + 110, zemin + 2]], { tohum: 2 }), RENK.soluk, 4);
  kalem(g, elYolu(cember(x, y + 10 * yer, 36 + 9 * yer, 36 - 9 * yer), { tohum: p * 99 | 0, kapali: true }), RENK.murekkep, 5, RENK.acik);
  kalem(g, elYolu([[x - 14, y - 14], [x - 20, y - 2]], { titre: 1 }), RENK.kagit, 5);
  if (yer > .3) for (const s of [-1, 1]) kalem(g, elYolu([[x + s * 58, zemin - 12], [x + s * 76, zemin - 24]], { titre: 1 }), RENK.murekkep, 4);
  return c;
}
/* Kapağın iç yüzü */
function kapakIci(tur) {
  const d = DUZEN[tur], c = tuval(d.en / 2, d.boy / 2), g = c.getContext("2d");
  g.scale(.5, .5);
  kagit(g, d, RENK.acik, tur === "dikey" ? "alt" : "sag");
  g.globalAlpha = .55;
  for (let s = 0; s < 5; s++) for (let i = 0; i < 6; i++) kalem(g, elYolu(kalp(90 + i * 140 + (s % 2 ? 60 : 0), 80 + s * 140, 20), { tohum: s * 9 + i, kapali: true }), RENK.kagit, 5);
  return c;
}
/* x ile y yer değiştirir: üstten ciltli defter, yandan ciltli defterin aynadaki hali gibi çizilir */
function devrik(c) {
  const t = tuval(c.height, c.width), g = t.getContext("2d");
  g.setTransform(0, 1, 1, 0, 0, 0); g.drawImage(c, 0, 0);
  c.width = 0;
  return t;
}

/* ------------------------------ örnek: kelebeğin peşindeki kedi ------------------------------
   Hareket uydurma değil: Muybridge'in 1887'de art arda çektiği 20 kedi fotoğrafının üstünden çizildi.
   Tırıs, dörtnala geçiş, sıçrayış. Son dört sayfa ikinci sıçrayıştır. */
const KEDI_SIRA = [...Array(20).keys(), 12, 13, 14, 15];
let kediResmi = null;
async function kediYukle() {
  const r = new Image(); r.src = VERI.kedi.resim; await r.decode(); kediResmi = r;
}
function ornekKare(i) {
  const c = tuval(KARE_EN, KARE_BOY), g = c.getContext("2d"), M = RENK.murekkep, K = VERI.kedi, n = KEDI_SIRA[i];
  const en = 1100, boy = en * K.boy / K.en, sol = 44, ust = 250, zemin = ust + boy * .925;
  const yol = i < 8 ? i * 62 : 496 + (i - 8) * 128;      // koşu hızlanır, çimenler geriye akar
  g.fillStyle = RENK.kagit; g.fillRect(0, 0, KARE_EN, KARE_BOY);
  g.imageSmoothingQuality = "high";
  // uzakta tepeler, ağır ağır kayar
  for (let t = 0; t < 5; t++) { const x = ((t * 420 - yol * .22) % 2100 + 2100) % 2100 - 420; kalem(g, elYolu([[x, zemin - 40], [x + 130, zemin - 128 - t % 2 * 40], [x + 270, zemin - 140 - t % 2 * 40], [x + 420, zemin - 40]], { tohum: t + 3 }), "#e3d8c4", 5); }
  kalem(g, elYolu(Array.from({ length: 9 }, (_, k) => [k * 150, zemin + (k % 2 ? 4 : 0)]), { tohum: i + 1, titre: 2 }), M, 5);
  for (let t = 0; t < 14; t++) {
    const x = ((t * 230 + t % 3 * 60 - yol) % 3220 + 3220) % 3220 - 200, r = 24 + t % 3 * 9;
    if (x > KARE_EN + 60) continue;
    if (t % 4 === 1) {      // çiçek
      kalem(g, elYolu([[x, zemin + 66], [x + 3, zemin + 36], [x, zemin + 18]], { tohum: t }), M, 4);
      kalem(g, elYolu(cember(x, zemin + 12, 15, 14, 0, 7), { tohum: t, titre: 3, kapali: true }), RENK.pembe, 4, RENK.acik);
    } else for (const u of [-1, 0, 1]) kalem(g, elYolu([[x + u * 8, zemin + 40], [x + u * 11, zemin + 40 - r * .6], [x + u * 20 - 6, zemin + 40 - r]], { tohum: t + u }), RENK.soluk, 4.5);
  }
  if ([8, 9, 14, 15].includes(n)) for (const [u, r] of [[70, 17], [34, 12], [104, 10]]) kalem(g, elYolu(cember(u, zemin - r - 2, r, r * .8, 0, 8), { tohum: i + u, titre: 2, kapali: true }), RENK.soluk, 3.5, RENK.kagit);   // toz
  g.drawImage(kediResmi, n % K.kolon * K.en, Math.floor(n / K.kolon) * K.boy, K.en, K.boy, sol, ust, en, boy);
  // kelebek hep bir burun önde
  const kx = 1118 + Math.sin(i * .9) * 26, ky = 205 + Math.cos(i * 1.3) * 34 + (n > 15 ? 60 : 0), cirp = [1, .62, .28, .62][i % 4];
  for (const k of [-1, 1]) {
    kalem(g, elYolu(cember(kx + k * 34 * cirp, ky - 18, 32 * cirp, 27, k * -.5, 9), { tohum: i + 60 + k, titre: 1.4, kapali: true }), RENK.pembe, 5, RENK.acik);
    kalem(g, elYolu(cember(kx + k * 25 * cirp, ky + 20, 22 * cirp, 18, k * .5, 8), { tohum: i + 63 + k, titre: 1.4, kapali: true }), RENK.pembe, 5, RENK.acik);
    kalem(g, elYolu([[kx, ky - 26], [kx + k * 9, ky - 44], [kx + k * 17, ky - 50]], { titre: .6 }), M, 3.5);
  }
  kalem(g, elYolu([[kx, ky - 26], [kx + 1, ky], [kx, ky + 28]], { titre: .8 }), M, 8);
  return c;
}

/* ------------------------------ fotoğrafı kalem çizimine çevirir ------------------------------
   Kenarlar mürekkep çizgisi, gölgeler üst üste binen taramadır. Ölçüler kare genişliğine bağlı:
   ekranda da baskıda da aynı görünür. */
const cizimTuval = {};
function yumusat(c, bolen) {     // küçült, geri büyüt: bulanık kopya (Safari'de filter yok)
  const W = c.width, H = c.height, t = cizimTuval[bolen] ||= { k: tuval(1, 1), b: tuval(1, 1) };
  t.kg ||= t.k.getContext("2d"); t.bg ||= t.b.getContext("2d", { willReadFrequently: true });
  const w = Math.max(2, Math.round(W / bolen)), h = Math.max(2, Math.round(H / bolen));
  if (t.k.width !== w || t.k.height !== h) { t.k.width = w; t.k.height = h; }
  if (t.b.width !== W || t.b.height !== H) { t.b.width = W; t.b.height = H; }
  t.kg.imageSmoothingQuality = t.bg.imageSmoothingQuality = "high";
  t.kg.drawImage(c, 0, 0, w, h); t.bg.drawImage(t.k, 0, 0, W, H);
  return t.bg.getImageData(0, 0, W, H).data;
}
function cizimeCevir(c) {
  const W = c.width, H = c.height, g = c.getContext("2d"), b = W / 640;
  const ince = yumusat(c, 1.5 * b), orta = yumusat(c, 11 * b), genis = yumusat(c, 5 * b);
  const isik = (a, i) => a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11;
  const ornek = []; for (let i = 0; i < genis.length; i += 4 * 397) ornek.push(isik(genis, i));
  ornek.sort((x, y) => x - y);
  const az = ornek[ornek.length * .04 | 0], cok = Math.max(az + 60, ornek[ornek.length * .985 | 0]);
  const P = 6.2 * b, tarama = Float32Array.from({ length: W + H }, (_, i) => Math.abs(i / P % 1 - .5) * 2);   // 0: çizginin ortası
  const r = g.createImageData(W, H), a = r.data, sin = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  for (let i = 0, y = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
    const ton = (isik(genis, i) - az) / (cok - az);
    let k = sin(((isik(ince, i) + 7) / (isik(orta, i) + 7) - .8) / .15);
    if (ton < .66) k *= 1 - .8 * sin(((.66 - ton) * 1.35 - tarama[x + y]) * 2.6 + .3);
    if (ton < .34) k *= 1 - .8 * sin(((.34 - ton) * 2 - tarama[x - y + H]) * 2.6 + .3);
    a[i] = 59 + 196 * k; a[i + 1] = 48 + 205 * k; a[i + 2] = 64 + 182 * k; a[i + 3] = 255;
  }
  g.putImageData(r, 0, 0);
}
