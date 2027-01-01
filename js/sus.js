/* Sayfadaki kalem işleri: titreyen düğme çerçeveleri, seçim çizgileri, cetvel, kenardaki karalamalar.
   Her çizim üç kez çizilir, sırayla gösterilir: çizgi film titremesi. */
"use strict";

const ucKez = (ciz, sinif = "") => [0, 1, 2].map(k => `<g class="titrek t${k} ${sinif}">${ciz(k * 31)}</g>`).join("");
const svg = (en, boy, ic, sinif) => `<svg class="${sinif}" viewBox="0 0 ${en} ${boy}" preserveAspectRatio="none" aria-hidden="true">${ic}</svg>`;
const yol = (n, ayar) => `<path d="${elYaz(n, ayar)}"/>`;

function kutuNoktalari(w, h) {
  const n = [], k = [[3, 3], [w - 3, 3], [w - 3, h - 3], [3, h - 3]], adet = [9, 4, 9, 4];
  k.forEach((a, i) => { const b = k[(i + 1) % 4]; n.push(a); for (let j = 0; j < adet[i]; j++) { const o = (j + .12) / adet[i]; n.push([a[0] + (b[0] - a[0]) * (o + .02), a[1] + (b[1] - a[1]) * (o + .02)]); } });
  return n;
}
document.querySelectorAll(".btn:not(.btn-sade)").forEach((b, i) => b.insertAdjacentHTML("afterbegin",
  svg(160, 48, ucKez(t => yol(kutuNoktalari(160, 48), { tohum: i * 7 + t + 3, titre: .9, kapali: true })), "cerceve")));

document.querySelector(".perde").insertAdjacentHTML("afterend", svg(160, 120, ucKez(t => yol(kutuNoktalari(160, 120), { tohum: t + 2, titre: .8, kapali: true })), "vizorcizgi"));

const altCizgi = tohum => svg(100, 8, ucKez(t => yol([[2, 4], [25, 5], [50, 4.5], [75, 5], [98, 3.5]], { tohum: tohum + t, titre: .9 })), "altcizgi");

function cetvelCiz(kutu, adet) {
  kutu.innerHTML = svg(520, 34, ucKez(t => yol([[2, 20], [130, 21], [260, 20], [390, 21], [518, 20]], { tohum: t + 1, titre: .8 })
    + Array.from({ length: adet }, (_, i) => { const x = 2 + 516 * i / (adet - 1); return yol([[x, 20], [x, i % 6 && i !== adet - 1 ? 12 : 6]], { tohum: i + t, titre: .8 }); }).join("")), "cetvelcizgi");
}
const yuvarlak = () => svg(26, 26, ucKez(t => yol(cember(13, 13, 10, 10, 0, 9), { tohum: t + 4, titre: .9, kapali: true })), "");

/* Yalnızca geniş ekranda, sayfanın boş kenarlarında */
(() => {
  const P = Math.PI, kalpN = [[30, 52], [12, 34], [7, 19], [16, 9], [27, 13], [30, 21], [34, 12], [46, 9], [53, 20], [47, 35]];
  const cicek = t => Array.from({ length: 5 }, (_, i) => { const a = i * 2 * P / 5 - .3; return yol(cember(30 + Math.cos(a) * 17, 30 + Math.sin(a) * 17, 11, 6, a, 9), { tohum: i + t, titre: .8, kapali: true }); }).join("") + yol(cember(30, 30, 4, 4, 0, 6), { tohum: t, titre: .6, kapali: true });
  const dal = t => yol([[22, 2], [32, 22], [34, 46], [30, 70], [20, 98]], { tohum: t, titre: 1 }) + [[38, 12, -.6], [20, 28, .5], [46, 38, -.5], [22, 52, .5], [44, 64, -.4], [14, 82, .6]].map(([x, y, a], i) => yol(cember(x, y, 9, 5, a, 8), { tohum: i + t, titre: .8, kapali: true })).join("");
  const kiraz = t => yol(cember(16, 46, 11, 10, 0, 9), { tohum: t, titre: 1, kapali: true }) + yol(cember(44, 50, 10, 10, 0, 9), { tohum: t + 2, titre: 1, kapali: true }) + yol([[18, 36], [26, 20], [34, 6], [40, 22], [44, 40]], { tohum: t + 3, titre: .8 }) + yol([[26, 7], [34, 5], [43, 8]], { tohum: t, titre: .8 });
  const yildiz = t => yol(Array.from({ length: 10 }, (_, i) => { const a = i * P / 5 - P / 2, r = i % 2 ? 11 : 25; return [30 + Math.cos(a) * r, 30 + Math.sin(a) * r]; }), { tohum: t, titre: 1, kapali: true });
  const pirilti = t => yol([[30, 6], [35, 25], [54, 30], [35, 35], [30, 54], [25, 35], [6, 30], [25, 25]], { tohum: t, titre: .8, kapali: true });
  const kivrim = t => yol(Array.from({ length: 20 }, (_, i) => { const a = i * .68, r = 2 + i * 1.15; return [26 + Math.cos(a) * r, 32 + Math.sin(a) * r]; }), { tohum: t, titre: .6 });
  const liste = [[cicek, 13, 11, 48, "biro"], [dal, 7.5, 40, 62, "yesil", 100], [pirilti, 18, 61, 20, "yesil"], [kiraz, 8, 77, 50, "isaret"], [t => yol(kalpN, { tohum: t, titre: 1, kapali: true }), 90, 17, 34, "isaret dolu"], [kivrim, 91.5, 42, 46, "soluk"], [yildiz, 89, 69, 32, "altin"]];
  const k = document.getElementById("karalamalar");
  k.innerHTML = liste.map(([c, x, y, en, renk, boy = 60], i) => `<div class="karalama ${renk}" style="left:${x}%;top:${y}%;width:${en}px;animation-delay:${-i * .7}s">${svg(60, boy, ucKez(c), "")}</div>`).join("");
  const t = new Date(), iki = v => String(v).padStart(2, "0");
  k.insertAdjacentHTML("beforeend", `<div class="karalama tarih" style="left:22%;top:88%">${iki(t.getDate())} . ${iki(t.getMonth() + 1)} . ${iki(t.getFullYear() % 100)}</div>`);
})();

/* Başlık: her harf elden çıkmış gibi azıcık oynak */
document.querySelectorAll(".logo button").forEach(b => {
  const r = rastgele(12);
  b.innerHTML = [..."kıpır kıpır"].map(h => h === " " ? " " : `<span style="--r:${(r() * 4 - 2).toFixed(1)}deg;--y:${(r() * 3 - 1.5).toFixed(1)}px">${h}</span>`).join("") + '<span class="kalp">♡</span>';
});
