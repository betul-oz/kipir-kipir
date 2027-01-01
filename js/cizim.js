/* Bütün çizimler elle çizilmiş gibi: titrek mürekkep çizgisi, defter sayfaları, örnek kedi. */
"use strict";

const RENK = { kagit: "#fffaf0", murekkep: "#4a3d45", kalem: "#b8527a", isaret: "#cc3f74", soluk: "#8b7669", kumas: "#efb7c9", tel: "#c2a878" };
const kalemR = a => `rgba(184,82,122,${a})`;
const YAZI = '"Caveat", "Segoe Print", cursive';
const KARE_EN = 1200, KARE_BOY = 900;        // saklanan ham kare: baskıda 400 dpi üstü

/* Sayfa düzeni. yatay: halkalar solda (bilgisayar), dikey: halkalar üstte (telefon), baski: halkasız, A4 kartı için */
const DUZEN = {
  yatay: { en: 960, boy: 720, x: 104, y: 34, w: 822, h: 602 },
  dikey: { en: 960, boy: 720, x: 34, y: 104, w: 892, h: 532 },
  baski: { en: 960, boy: 720, x: 12, y: 12, w: 936, h: 624 },
};
const DELIK = 25;      // deliğin sırta uzaklığı, sayfa pikseli

function tuval(en, boy) {
  const c = document.createElement("canvas");
  c.width = en; c.height = boy;
  return c;
}
function rastgele(t) {   // tohumlu: aynı çizim hep aynı titrer
  return () => { t = t + 0x6D2B79F5 | 0; let r = Math.imul(t ^ t >>> 15, 1 | t); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; };
}
/* Noktalardan geçen, eli hafif titreyen yumuşak yol */
function elYaz(noktalar, { titre = 1.6, tohum = 1, kapali = false } = {}) {
  const r = rastgele(tohum), n = noktalar.map(([x, y]) => [x + (r() - .5) * 2 * titre, y + (r() - .5) * 2 * titre]);
  const N = n.length, f = v => v.toFixed(1), al = i => kapali ? n[(i + N) % N] : n[Math.max(0, Math.min(N - 1, i))];
  let p = `M${f(n[0][0])} ${f(n[0][1])}`;
  for (let i = 0; i < (kapali ? N : N - 1); i++) {
    const [a, b, c, d] = [al(i - 1), al(i), al(i + 1), al(i + 2)];
    p += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (d[0] - b[0]) / 6)} ${f(c[1] - (d[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return kapali ? p + "Z" : p;
}
const elYolu = (noktalar, ayar) => new Path2D(elYaz(noktalar, ayar));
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
function kagit(g, d, tohum, kenar) {
  const r = rastgele(tohum);
  g.fillStyle = RENK.kagit; g.fillRect(0, 0, d.en, d.boy);
  for (let i = 0; i < 700; i++) {        // kâğıdın lifleri
    const a = r() * .05;
    g.fillStyle = r() > .45 ? `rgba(140,105,90,${a})` : `rgba(255,255,255,${a * 1.4})`;
    g.fillRect(r() * d.en, r() * d.boy, 1 + r() * 2, 1 + r() * 1.6);
  }
  const isik = g.createLinearGradient(0, 0, d.en, d.boy);
  isik.addColorStop(0, "rgba(255,255,255,.5)"); isik.addColorStop(.55, "rgba(255,255,255,0)"); isik.addColorStop(1, "rgba(200,160,150,.12)");
  g.fillStyle = isik; g.fillRect(0, 0, d.en, d.boy);
}
/* En son çağrılır: delikler gerçekten delik, alttaki sayfa görünür */
function del(g, d, tohum, kenar) {
  const r = rastgele(tohum + 17), R = 12.8;
  for (const h of HALKALAR) {
    const [x, y, ix, iy] = { sol: [DELIK, h * d.boy, 1, 0], sag: [d.en - DELIK, h * d.boy, -1, 0], ust: [h * d.en, DELIK, 0, 1], alt: [h * d.en, d.boy - DELIK, 0, -1] }[kenar];
    g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.restore();
    g.strokeStyle = "rgba(139,118,105,.35)"; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, R + 1.6, 0, 7); g.stroke();
    if (r() > .45) { const u = 20 + r() * 32, e = (r() - .5) * 24; kalem(g, elYolu([[x + ix * R, y + iy * R], [x + ix * (R + u) + iy * e, y + iy * (R + u) + ix * e]], { tohum: tohum + h * 10 }), "rgba(139,118,105,.2)", 2); }
  }
}
/* Eski dijital makinelerin turuncu tarih damgası */
const PARCA = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
function damga(g, metin, sag, alt, b) {
  const e = b * .5, ara = b * .26, u = b / 2;
  const cizgi = { a: [0, 0, e, 0], b: [e, 0, e, u], c: [e, u, e, b], d: [0, b, e, b], e: [0, u, 0, b], f: [0, 0, 0, u], g: [0, u, e, u] };
  let x = sag - [...metin].reduce((t, h) => t + (h === " " ? e * .7 : h === "'" ? e * .5 : e + ara), -ara);
  g.save(); g.lineCap = "round"; g.lineWidth = b * .13; g.strokeStyle = "#ff9a3c"; g.shadowColor = "rgba(255,90,20,.8)"; g.shadowBlur = b * .3;
  g.beginPath();
  for (const h of metin) {
    if (h === " ") { x += e * .7; continue; }
    if (h === "'") { g.moveTo(x, alt - b); g.lineTo(x, alt - b * .74); x += e * .5; continue; }
    for (const p of PARCA[h]) { const [x1, y1, x2, y2] = cizgi[p], kx = Math.sign(x2 - x1) * b * .07, ky = Math.sign(y2 - y1) * b * .07; g.moveTo(x + x1 + kx, alt - b + y1 + ky); g.lineTo(x + x2 - kx, alt - b + y2 - ky); }
    x += e + ara;
  }
  g.stroke(); g.restore();
}
let grenKare = null;
function gren() {
  if (grenKare) return grenKare;
  const c = tuval(160, 160), g = c.getContext("2d"), v = g.createImageData(160, 160), r = rastgele(41);
  for (let i = 0; i < v.data.length; i += 4) { v.data[i] = v.data[i + 1] = v.data[i + 2] = 118 + (r() + r() + r() - 1.5) * 62; v.data[i + 3] = 255; }
  g.putImageData(v, 0, 0);
  return grenKare = c;
}
/* Resmin ince kalem çerçevesi: düz kenar, yumuşamış köşe */
function cerceveYolu(x, y, w, h, tohum, titre = 2.4) {
  const n = [], kose = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  kose.forEach((a, i) => { const b = kose[(i + 1) % 4]; for (let k = 0; k < 6; k++) n.push([a[0] + (b[0] - a[0]) * k / 6, a[1] + (b[1] - a[1]) * k / 6]); });
  return elYolu(n.map((p, i) => i % 6 ? p : [p[0] + (p[0] === x ? 7 : -7), p[1] + (p[1] === y ? 5 : -5)]), { tohum, titre, kapali: true });
}
/* kaynak: ham kare. tur: DUZEN anahtarı. ayar: { tarih, toplam, sigdir } sigdir: dik videoyu kırpma, kâğıdın ortasına koy */
function resimSayfasi(kaynak, no, tur, { tarih, toplam = 24, sigdir }, olcek = 1) {
  const d = DUZEN[tur], c = tuval(d.en * olcek, d.boy * olcek), g = c.getContext("2d");
  g.scale(olcek, olcek); g.imageSmoothingQuality = "high";
  kagit(g, d, no * 131 + 7);
  const oranlar = [d.w / kaynak.width, d.h / kaynak.height], o = sigdir ? Math.min(...oranlar) : Math.max(...oranlar);
  const w = kaynak.width * o, h = kaynak.height * o, sol = d.x + (d.w - w) / 2, ust = d.y + (d.h - h) / 2;
  const [X, Y, W, H] = sigdir ? [sol, ust, w, h] : [d.x, d.y, d.w, d.h];
  g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip();
  g.drawImage(kaynak, sol, ust, w, h);
  // 2000'lerin dijital makinesi: sıcak, hafif soluk, kenarı kararan, grenli
  g.globalCompositeOperation = "soft-light";
  const sicak = g.createLinearGradient(X, Y, X + W, Y + H);
  sicak.addColorStop(0, "rgba(255,206,170,.34)"); sicak.addColorStop(1, "rgba(205,150,160,.18)");
  g.fillStyle = sicak; g.fillRect(X, Y, W, H);
  g.globalCompositeOperation = "overlay"; g.globalAlpha = .14;
  g.fillStyle = g.createPattern(gren(), "repeat"); g.fillRect(X, Y, W, H);
  g.globalAlpha = 1; g.globalCompositeOperation = "multiply";
  const v = g.createRadialGradient(X + W / 2, Y + H / 2, Math.min(W, H) * .34, X + W / 2, Y + H / 2, Math.max(W, H) * .78);
  v.addColorStop(0, "#fff"); v.addColorStop(1, "#e4d6cf"); g.fillStyle = v; g.fillRect(X, Y, W, H);
  g.globalCompositeOperation = "source-over";
  if (tarih) damga(g, tarih, X + W - 24, Y + H - 20, 26);
  g.restore();
  kalem(g, cerceveYolu(X, Y, W, H, no), kalemR(.6), 3.2);
  // alttaki çentikler: kaçıncı karedeyiz
  const son = d.x + d.w, taban = d.boy - 44;
  for (let i = 0; i < toplam; i++) {
    const x = d.x + i * (d.w - 84) / (toplam - 1), dolu = i < no;
    kalem(g, elYolu([[x, taban], [x, taban + (dolu ? 20 : 12)]], { tohum: no + i, titre: 1.2 }), kalemR(dolu ? .7 : .28), dolu ? 4 : 2.4);
  }
  kalem(g, elYolu(cember(son - 26, d.boy - 42, 30, 26), { tohum: no + 21, titre: 2.6, kapali: true }), "rgba(204,63,116,.55)", 3.2);
  g.fillStyle = RENK.murekkep; g.textAlign = "center"; g.font = `500 38px ${YAZI}`; g.fillText(no, son - 26, d.boy - 30);
  if (tur !== "baski") del(g, d, no * 7, tur === "yatay" ? "sol" : "ust");
  return c;
}
/* Yaprağın arkası: resim kâğıttan hafifçe geçmiş, üstüne kalemle bir iki şey karalanmış */
function arkaSayfa(tur) {
  const d = DUZEN[tur], c = tuval(d.en, d.boy), g = c.getContext("2d"), K = kalemR(.5), X = d.en - d.x - d.w, Y = tur === "dikey" ? d.boy - d.y - d.h : d.y;
  const bx = tur === "dikey" ? d.x : X;
  kagit(g, d, 9);
  g.fillStyle = "rgba(150,115,100,.06)"; g.fillRect(0, 0, d.en, d.boy);
  const iz = g.createLinearGradient(bx, 0, bx + d.w, 0);
  iz.addColorStop(0, "rgba(140,105,85,.07)"); iz.addColorStop(.5, "rgba(140,105,85,.03)"); iz.addColorStop(1, "rgba(140,105,85,.08)");
  g.fillStyle = iz; g.fillRect(bx, Y, d.w, d.h);
  kalem(g, cerceveYolu(bx, Y, d.w, d.h, 20), kalemR(.2), 2.8);
  const yaz = (m, x, y, b, aci) => { g.save(); g.translate(x * d.en, y * d.boy); g.rotate(aci); g.textAlign = "center"; g.font = `400 ${b}px ${YAZI}`; g.fillText(m, 0, 0); g.restore(); };
  g.fillStyle = K; yaz("devam et", .32, .35, 38, -.055);
  kalem(g, elYolu([[330, 322], [380, 316], [440, 318], [514, 305]], { tohum: 5, titre: 2 }), K, 4.2);
  kalem(g, elYolu([[480, 284], [514, 305], [482, 326]], { tohum: 6, titre: 1.5 }), K, 4.2);
  const x = 290, y = 490, soluk = kalemR(.34);      // sıkılmış bir ayıcık
  kalem(g, elYolu(cember(x, y, 34, 31), { tohum: 3, titre: 3, kapali: true }), soluk, 3.6);
  for (const s of [-1, 1]) { kalem(g, elYolu(cember(x + s * 31, y - 25, 9, 9, 0, 7), { tohum: 8 + s, titre: 1.4, kapali: true }), soluk, 3.4); kalem(g, elYolu([[x + s * 11, y - 6], [x + s * 11, y - 1]], { titre: .5 }), soluk, 4); }
  kalem(g, elYolu([[x - 9, y + 11], [x, y + 15], [x + 9, y + 11]], { titre: .8 }), soluk, 3.2);
  g.fillStyle = "rgba(74,61,69,.34)"; yaz("özel, no. 1", .58, .78, 29, .09);
  del(g, d, 9, tur === "dikey" ? "alt" : "sag");
  return c;
}
/* Kapağın bezi: ince dokuma. golge: altındaki yumuşak gölge dahil çizilir */
function kapakBezi(w, h, pay, gx, gy, o) {
  const b = tuval(Math.round(w * o), Math.round(h * o)), g = b.getContext("2d"), r = rastgele(3);
  g.fillStyle = RENK.kumas; g.fillRect(0, 0, b.width, b.height);
  const a = Math.max(2, Math.round(b.width / 250));
  for (let x = 0; x < b.width; x += a) { g.fillStyle = `rgba(150,60,95,${.015 + r() * .03})`; g.fillRect(x, 0, 1, b.height); }
  for (let y = 0; y < b.height; y += a) { g.fillStyle = `rgba(255,250,245,${.02 + r() * .035})`; g.fillRect(0, y, b.width, 1); }
  const l = g.createLinearGradient(0, 0, b.width * .4, b.height);
  l.addColorStop(0, "rgba(255,250,245,.3)"); l.addColorStop(.55, "rgba(220,130,160,.06)"); l.addColorStop(1, "rgba(150,55,90,.2)");
  g.fillStyle = l; g.fillRect(0, 0, b.width, b.height);
  const c = tuval(Math.round((w + 2 * pay) * o), Math.round((h + 2 * pay) * o)), k = c.getContext("2d");
  k.shadowColor = "rgba(120,70,80,.3)"; k.shadowBlur = 16 * o; k.shadowOffsetX = gx * o; k.shadowOffsetY = gy * o;
  k.drawImage(b, Math.round(pay * o), Math.round(pay * o)); b.width = 0;
  return c;
}
/* x ile y yer değiştirir: üstten ciltli defter, yandan ciltli defterin aynadaki hali gibi çizilir */
function devrik(c) {
  const t = tuval(c.height, c.width), g = t.getContext("2d");
  g.setTransform(0, 1, 1, 0, 0, 0); g.drawImage(c, 0, 0);
  c.width = 0;
  return t;
}

/* ------------------------------ örnek: mumlu kek ------------------------------
   Tek kalem, renk yok. 1-5 mum yanar, 6-7 üflenir, 8-10 duman, 11-12 mum çekilir, 13-23 ısırık ısırık yenir, 24 boş kâğıt. */
const ALEV = [[1, 0], [1.12, .08], [.94, -.1], [1.15, .05], [1, -.06], [.75, .75], [.35, 1.1]];
const ISIRIK = [[752, 430, 84], [705, 318, 84], [452, 345, 84], [590, 268, 82], [775, 540, 92], [395, 520, 92], [655, 372, 84], [510, 400, 92], [700, 500, 96], [470, 560, 92], [598, 478, 96]];
function ornekKare(i) {
  const c = tuval(KARE_EN, KARE_BOY), g = c.getContext("2d"), M = RENK.murekkep, K = RENK.kagit, t = i + 1;
  const ciz = (h, n, kalin = 5, renk = M, ayar = {}, dolgu) => kalem(h, elYolu(n, { tohum: t + n.length, titre: 2, ...ayar }), renk, kalin, dolgu);
  g.fillStyle = K; g.fillRect(0, 0, KARE_EN, KARE_BOY);
  const isirik = Math.max(0, Math.min(ISIRIK.length, i - 11)), bitti = i === 23;
  // kâğıdın arka ağzı
  ciz(g, cember(600, 566, 196, 26, 0, 16), 4, M, { kapali: true }, K);
  // mum: kremanın arkasında başlar
  if (i < 12) {
    const y = i === 10 ? -34 : i === 11 ? -92 : 0;
    ciz(g, [[578, 330 + y], [579, 260 + y], [579, 198 + y], [600, 193 + y], [621, 198 + y], [621, 260 + y], [622, 330 + y]], 5, M, { titre: 1 }, K);
    for (let k = 0; k < 6; k++) ciz(g, [[580, 222 + k * 20 + y], [620, 206 + k * 20 + y]], 2.6, M, { titre: 1 });
    ciz(g, [[600, 193 + y], [601, 178 + y]], 4, M, { titre: .6 });
    if (ALEV[i]) {
      const [b, e] = ALEV[i], u = (x, y) => [600 + x * Math.cos(e) - y * b * Math.sin(-e), 182 + x * Math.sin(e) + y * b * Math.cos(e)];
      ciz(g, [u(0, 0), u(-17, -14), u(-15, -34), u(0, -66), u(14, -36), u(17, -15)], 4.5, M, { kapali: true, titre: 1.2 }, K);
      if (b > .5) ciz(g, [u(0, -4), u(-7, -14), u(0, -32), u(7, -14)], 2.6, M, { kapali: true, titre: .8 });
      if (i < 5) for (let k = 0; k < 5; k++) { const a = Math.PI * (1.1 + k * .2), p = 74 + (i + k) % 2 * 8; ciz(g, [[600 + Math.cos(a) * p, 160 + Math.sin(a) * p * .75], [600 + Math.cos(a) * (p + 24), 160 + Math.sin(a) * (p + 24) * .75]], 3, RENK.soluk, { titre: 1 }); }
      else for (let k = 0; k < 3; k++) ciz(g, [[330 + k * 14, 140 + k * 26], [400, 136 + k * 27], [480 + k * 8, 142 + k * 22]], 3, RENK.soluk);      // üfleme
    } else if (i < 10) { const u = i - 6; ciz(g, Array.from({ length: 7 }, (_, k) => [600 + Math.sin(k * 1.3 + i) * (5 + k * 3.4), 172 - u * 10 - k * (9 + u * 1.5)]), 4.4 - u, u > 2 ? "#b9a99f" : RENK.soluk); }
  }
  // krema kendi katmanında; ısırık gerçekten koparılır, kopan kenar yeniden çizilir
  if (!bitti) {
    const l = tuval(KARE_EN, KARE_BOY), h = l.getContext("2d");
    ciz(h, [[412, 574], [392, 540], [404, 500], [440, 478], [434, 440], [452, 404], [486, 388], [486, 352], [512, 322], [556, 312], [600, 318], [648, 310], [690, 324], [712, 354], [712, 388], [748, 406], [764, 440], [758, 478], [794, 500], [808, 540], [788, 574], [600, 590]], 5.5, M, { kapali: true }, K);
    ciz(h, [[440, 478], [500, 506], [580, 496], [660, 512], [730, 492], [758, 478]], 3, RENK.soluk);
    ciz(h, [[486, 388], [540, 412], [600, 400], [664, 414], [712, 388]], 3, RENK.soluk);
    for (const [x, y, a] of [[470, 538, .5], [536, 544, -.7], [620, 536, .2], [700, 546, .9], [752, 530, -.3], [500, 450, -.4], [566, 452, .8], [640, 460, -.6], [706, 444, .3], [540, 362, .6], [660, 360, -.5], [606, 352, 1.2]])
      ciz(h, [[x - 13 * Math.cos(a), y - 13 * Math.sin(a)], [x + 13 * Math.cos(a), y + 13 * Math.sin(a)]], 5, M, { titre: 1, tohum: x });
    ISIRIK.slice(0, isirik).forEach(([x, y, r], k) => {
      const yol = elYolu(Array.from({ length: 18 }, (_, n) => { const a = n * Math.PI / 9, q = r + (n % 3 === 0 ? -9 : 3); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), { tohum: k + 5, titre: 2, kapali: true });
      h.globalCompositeOperation = "destination-out"; h.fill(yol);
      h.globalCompositeOperation = "source-atop"; kalem(h, yol, M, 9);
    });
    g.drawImage(l, 0, 0); l.width = 0;
  }
  // kek kâğıdı
  ciz(g, [[404, 566], [470, 584], [535, 590], [600, 592], [665, 590], [730, 584], [796, 566], [780, 650], [764, 730], [750, 792], [680, 800], [600, 802], [520, 800], [450, 792], [436, 730], [420, 650]], 5.5, M, { kapali: true }, K);
  for (let k = 1; k < 9; k++) { const o = k / 9, u = 404 + 392 * o, a = 450 + 300 * o; ciz(g, [[u, 568 + 24 * Math.sin(Math.PI * o)], [(u + a) / 2, 690], [a, 794 + 7 * Math.sin(Math.PI * o)]], 2.8, k % 2 ? RENK.soluk : M, { titre: 1.4 }); }
  for (let k = 0; k < isirik; k++) { const s = k % 2 ? 1 : -1; ciz(g, cember(600 + s * (196 + k * 47 % 130), 796 - k * 13 % 22, 5, 4, 0, 6), 3, M, { kapali: true, titre: 1, tohum: k }); }      // kırıntılar
  return c;
}
