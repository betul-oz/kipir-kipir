/* A4 baskı: 24 kart, A4 başına 8 (2 x 4), toplam 3 yaprak. Her kart 96 x 60 mm, solda 18 mm cilt payı.
   Kartlar 500 dpi resim, kesim çizgileri vektör. PDF elle yazılır, bağımlılık yok. */
"use strict";

const A4 = { en: 210, boy: 297, kart: 8 };
const KART = { en: 96, boy: 60, cilt: 18, px: 20 };         // mm; px = mm başına piksel (508 dpi)
const IZGARA = { x: (A4.en - 2 * KART.en) / 2, y: (A4.boy - 4 * KART.boy) / 2 };

/* mm cinsinden çizilen, istenen yoğunlukta bir parça */
function parca(en, boy, px, ciz) {
  const c = tuval(Math.round(en * px), Math.round(boy * px)), g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.scale(px, px); g.imageSmoothingQuality = "high";
  ciz(g);
  return c;
}
function kartCiz(kaynak, no, ayar) {
  return parca(KART.en, KART.boy, KART.px, g => {
    const art = resimSayfasi(kaynak, no, "baski", ayar, 1.6), w = 75, h = 56.25;
    g.fillStyle = RENK.kagit; g.fillRect(KART.cilt, 0, KART.en - KART.cilt, KART.boy);
    g.drawImage(art, KART.cilt + 1.5, (KART.boy - h) / 2, w, h); art.width = 0;
    g.fillStyle = "#f6e9e4"; g.fillRect(0, 0, KART.cilt, KART.boy);
    g.strokeStyle = "#b8aca4"; g.lineWidth = .18; g.setLineDash([1.2, 1.2]);
    g.beginPath(); g.moveTo(KART.cilt, 0); g.lineTo(KART.cilt, KART.boy); g.stroke();
    for (const o of [.36, .68]) { g.beginPath(); g.arc(KART.cilt / 2, KART.boy * o, 2.2, 0, 7); g.stroke(); }
    g.fillStyle = RENK.murekkep; g.textAlign = "center";
    g.font = `700 8px ${YAZI}`; g.fillText(no, KART.cilt / 2, 11);
    g.fillStyle = "#8d8088"; g.font = `3.6px ${YAZI}`;
    g.fillText("buradan", KART.cilt / 2, KART.boy - 7.5); g.fillText("birleştir", KART.cilt / 2, KART.boy - 4);
  });
}
const ustYazi = () => parca(192, 21, 16, g => {
  g.fillStyle = RENK.isaret; g.font = `700 8px ${YAZI}`; g.fillText("Kitapçığını yap", 0, 6.4);
  g.fillStyle = RENK.murekkep; g.font = `4.3px ${YAZI}`;
  ["1. Yazdırırken %100 (gerçek boyut) seç, küçültme.", "2. Gri çizgilerden kes: her sayfadan 8 kart, toplam 24 kart çıkar."].forEach((s, i) => g.fillText(s, 0, 12.6 + i * 5));
  ["3. 1 numara en üstte olacak şekilde sırayla diz.", "4. Sol kenarı zımbala ya da yapıştır, sağdan çevir."].forEach((s, i) => g.fillText(s, 103, 12.6 + i * 5));
});
const altYazi = (no, adet) => parca(192, 14, 16, g => {
  g.strokeStyle = RENK.murekkep; g.lineWidth = .25; g.beginPath(); g.moveTo(.2, 7); g.lineTo(50.2, 7);
  for (let i = 0; i <= 5; i++) { g.moveTo(.2 + i * 10, 7); g.lineTo(.2 + i * 10, i % 5 ? 5.4 : 4); }
  g.stroke();
  g.fillStyle = RENK.murekkep; g.font = `4.3px ${YAZI}`;
  g.fillText("Bu çizgi cetvelde 5 cm değilse yazıcı küçültüyordur, kesmeden önce ayarı düzelt.", 54, 7.6);
  g.textAlign = "right"; g.fillText(`${no} / ${adet}`, 192, 7.6);
});

/* kareler: sırayla ham kareyi veren işlevler. Döner: { blob, onizleme, a4 } */
async function a4Pdf(kareler, ayar, ilerle) {
  const adet = Math.ceil(kareler.length / A4.kart), kod = new TextEncoder(), MM = 72 / 25.4;
  const parcalar = [], yerler = [];
  let uzunluk = 0, sonNo = 2;
  const ekle = p => { const b = typeof p === "string" ? kod.encode(p) : p; parcalar.push(b); uzunluk += b.length; };
  const nesne = (no, bas, veri) => {
    yerler[no] = uzunluk;
    ekle(`${no} 0 obj\n${bas}\n`);
    if (veri) { ekle("stream\n"); ekle(veri); ekle("\nendstream\n"); }
    ekle("endobj\n");
  };
  const s = v => v.toFixed(3);
  const on = tuval(840, 1188), og = on.getContext("2d"); og.fillStyle = "#fff"; og.fillRect(0, 0, 840, 1188); og.imageSmoothingQuality = "high";
  ekle("%PDF-1.4\n%\u00e2\u00e3\n");
  const sayfalar = [];
  for (let i = 0; i < adet; i++) {
    const resimler = [], bu = kareler.slice(i * A4.kart, (i + 1) * A4.kart);
    let icerik = "";
    const koy = async (c, x, y, w, h) => {
      if (!i) og.drawImage(c, x * 4, y * 4, w * 4, h * 4);
      const veri = jpegYap(c, .92), no = ++sonNo;
      nesne(no, `<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${veri.length} >>`, veri);
      resimler.push(no); c.width = 0;                      // telefonda belleği hemen bırak
      icerik += `q ${s(w * MM)} 0 0 ${s(h * MM)} ${s(x * MM)} ${s((A4.boy - y - h) * MM)} cm /R${no} Do Q\n`;
    };
    if (!i) await koy(ustYazi(), IZGARA.x, 5, 192, 21);
    for (let k = 0; k < bu.length; k++) {
      const no = i * A4.kart + k + 1, kare = await bu[k]();
      await koy(kartCiz(kare, no, ayar), IZGARA.x + k % 2 * KART.en, IZGARA.y + (k >> 1) * KART.boy, KART.en, KART.boy);
      kare.close?.(); if (kare.getContext) kare.width = 0;
      ilerle?.(no / kareler.length * .98);
      await nefes();
    }
    await koy(altYazi(i + 1, adet), IZGARA.x, A4.boy - 21, 192, 14);
    // kesim çizgileri boydan boya: tek kesişte bütün sıra ayrılır; uçlardaki tırnaklar çizgiyi buldurur
    const satir = Math.ceil(bu.length / 2), dolu = satir * KART.boy;
    const cizgi = (x1, y1, x2, y2, gri, kalin) => {
      icerik += `${gri} G ${kalin} w ${s(x1 * MM)} ${s((A4.boy - y1) * MM)} m ${s(x2 * MM)} ${s((A4.boy - y2) * MM)} l S\n`;
      if (!i) { og.strokeStyle = `rgb(${[0, 0, 0].fill(gri * 255 | 0)})`; og.lineWidth = 1; og.beginPath(); og.moveTo(x1 * 4, y1 * 4); og.lineTo(x2 * 4, y2 * 4); og.stroke(); }
    };
    for (let k = 0; k <= 2; k++) { const x = IZGARA.x + k * KART.en; cizgi(x, IZGARA.y, x, IZGARA.y + dolu, .68, .35); cizgi(x, IZGARA.y - 2.4, x, IZGARA.y - .6, .3, .4); cizgi(x, IZGARA.y + dolu + .6, x, IZGARA.y + dolu + 3.5, .3, .4); }
    for (let k = 0; k <= satir; k++) { const y = IZGARA.y + k * KART.boy; cizgi(IZGARA.x, y, IZGARA.x + 2 * KART.en, y, .68, .35); cizgi(IZGARA.x - 4, y, IZGARA.x - 1, y, .3, .4); cizgi(IZGARA.x + 2 * KART.en + 1, y, IZGARA.x + 2 * KART.en + 4, y, .3, .4); }
    const icNo = ++sonNo, veri = kod.encode(icerik); nesne(icNo, `<< /Length ${veri.length} >>`, veri);
    const syNo = ++sonNo; sayfalar.push(syNo);
    nesne(syNo, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.276 841.89] /Resources << /XObject << ${resimler.map(n => `/R${n} ${n} 0 R`).join(" ")} >> >> /Contents ${icNo} 0 R >>`);
  }
  nesne(1, "<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>");
  nesne(2, `<< /Type /Pages /Count ${adet} /Kids [${sayfalar.map(n => `${n} 0 R`).join(" ")}] >>`);
  const x = uzunluk;
  ekle(`xref\n0 ${sonNo + 1}\n0000000000 65535 f \n` + yerler.slice(1).map(y => String(y).padStart(10, "0") + " 00000 n \n").join(""));
  ekle(`trailer\n<< /Size ${sonNo + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`);
  const onizleme = on.toDataURL("image/jpeg", .88); on.width = 0;
  return { blob: new Blob(parcalar, { type: "application/pdf" }), onizleme, a4: adet };
}
