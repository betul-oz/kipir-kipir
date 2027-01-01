/* Sahneler, kamera/video, ses ve düğmeler */
"use strict";

const $ = id => document.getElementById(id);
const dugmeYaz = (b, metin) => { b.querySelector("span").textContent = metin; };
const KARE_SAYISI = 24;
const sakin = matchMedia("(prefers-reduced-motion: reduce)").matches;

const CEKIM_SURELERI = [{ sn: 12, ad: "yavaaaş · 12 sn", not: "ağır ağır kıpırda" }, { sn: 8, ad: "kare kare · 8 sn", not: "her flaşta kıpırda" }, { sn: 4, ad: "hızlı · 4 sn", not: "hiç durma" }];
const VIDEO_SURELERI = [Infinity, 12, 8, 4];     // saniye; Infinity: videonun tamamı
const HIZLAR = [{ ad: "ağır çekim · 4/sn", hiz: 4 }, { ad: "defter · 10/sn", hiz: 10 }, { ad: "vınnn · 18/sn", hiz: 18 }];
let cekimSuresi = CEKIM_SURELERI[1], klipSuresi = Infinity, hiz = HIZLAR[1];

/* Ağır malzeme (ses, hazır videolar) sonradan yüklenir. Script olarak durur ki çift tıklayıp açınca da çalışsın */
const yuklenen = {};
const yukle = ad => yuklenen[ad] ||= new Promise((tamam, red) => {
  const e = document.createElement("script");
  e.src = `js/veri/${ad}.js`; e.onload = tamam;
  e.onerror = () => { delete yuklenen[ad]; e.remove(); red(new Error(ad)); };
  document.head.append(e);
});

let sahneNo = 0;    // her sahne değişiminde artar; yarım kalan işler bunu görüp durur
function sahne(ad) {
  sahneNo++;
  document.body.dataset.sahne = ad;
  scrollTo(0, 0);
  // klavye ve ekran okuyucu yeni sahneden devam etsin
  const odak = { giris: ".s-giris .btn", ayna: "#cek", klip: "#klip", cekim: ".s-cekim .btn", dikis: ".dikis h2", dert: "#dertBaslik", kitap: "#oynat" }[ad];
  if (sahneNo > 1) document.querySelector(odak)?.focus({ preventScroll: true });
  return sahneNo;
}

const odakVer = id => { if (document.activeElement === document.body) $(id).focus({ preventScroll: true }); };

/* ------------------------------ ses ------------------------------ */
/* Gerçek kitaptan kaydedilmiş 10 sayfa çevirme; her biri kendi saniyesinde, TEPE hışırtının en güçlü anı */
const TEPE = [.41, .37, .32, .26, .35, .43, .36, .31, .35, .30];
const ses = {
  acik: true, ctx: null, kayit: null, son: 0, sonuncu: -1,
  hazirla() {
    if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      this.ctx = new A();
      yukle("ses").then(() => new Promise((t, r) => this.ctx.decodeAudioData(cozucu(VERI.ses).buffer, t, r))).then(k => { this.kayit = k; }).catch(() => {});
    }
    if (this.ctx.state !== "running") this.ctx.resume?.();
  },
  sayfa() {
    const c = this.ctx;
    if (!this.acik || !this.kayit || c.state !== "running") return;
    let i; do i = Math.random() * 10 | 0; while (i === this.sonuncu);
    this.sonuncu = i;
    const t = c.currentTime, seri = t - this.son < .3; this.son = t;
    // tek çevirme bütün çalar; hızlı geçişte her sayfadan yalnızca kısa bir "fırt" kalır
    const once = seri ? .07 : .2, uzun = seri ? .2 : .72, guc = seri ? .5 : .85;
    const k = c.createBufferSource(), g = c.createGain();
    k.buffer = this.kayit; k.playbackRate.value = (seri ? 1.12 : .96) + Math.random() * .1;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(guc, t + .015);
    g.gain.setValueAtTime(guc, t + uzun * .5); g.gain.linearRampToValueAtTime(0, t + uzun);
    k.connect(g).connect(c.destination); k.start(t, i + TEPE[i] - once, uzun + .05);
  },
  can(frekans) {    // müzik kutusu tınısı
    const c = this.ctx;
    if (!this.acik || !c || c.state !== "running") return;
    for (const [kat, guc] of [[1, .16], [3.01, .05]]) {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = frekans * kat;
      g.gain.setValueAtTime(guc, c.currentTime);
      g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + .9 / kat);
      o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 1);
    }
  },
};
for (const o of ["pointerdown", "pointerup", "click", "keydown"]) document.addEventListener(o, () => ses.hazirla());   // iOS pointerdown'ı yeterli saymaz
$("ses").onclick = () => {
  ses.acik = !ses.acik;
  $("ses").textContent = ses.acik ? "🔊" : "🔇";
  $("ses").setAttribute("aria-pressed", ses.acik);
};

/* ------------------------------ kitap ------------------------------ */
/* defter: { kareler: [ham kareyi veren işlev], tarih, sigdir, tur, on, arka } */
let masal = null, ornek = null;

const kitap = new Kitap($("kitap"), {
  degisti(n) {
    $("cetvel").value = n;
    $("isaretci").style.left = `${.4 + 99.2 * n / (KARE_SAYISI - 1)}%`;
    const ad = `sayfa ${n + 1} / ${KARE_SAYISI}`;
    $("sayfaYazi").textContent = ad;
    $("cetvel").setAttribute("aria-valuetext", ad);
  },
  cevrildi() { if (document.body.dataset.sahne === "kitap") ses.sayfa(); },
  yonDegisti(yer, oynuyordu) {
    if (masal) kitabaKoy(masal, yer).then(oldu => {
      if (!oldu || !oynuyordu) return;
      const s = document.body.dataset.sahne;
      if (s === "giris") kitap.oynat(() => 10, true); else if (s === "kitap") kitap.oynat(() => hiz.hiz);
    }).catch(console.error);
  },
});
kitap.durum = oynuyor => { dugmeYaz($("oynat"), oynuyor ? "dur!" : "oynat"); };

const kitapTuru = () => matchMedia("(max-width: 639px) and (orientation: portrait)").matches ? "dikey" : "yatay";      // defter gizliyken de doğru
const arkalar = {};     // bütün yaprakların arkası aynı, yön başına bir kez çizilir
const arkaAl = tur => ({ arka: arkalar[tur] ||= tur === "dikey" ? devrik(arkaSayfa(tur)) : arkaSayfa(tur) });
/* Ham karelerden sayfaları çizer; yarıda vazgeçilirse null döner */
async function sayfalariCiz(m, ilerle, surer = () => true) {
  const tur = kitapTuru(), on = [];
  try { for (let i = 0; i < m.kareler.length; i++) {
    const kare = await m.kareler[i]();
    if (!surer()) { on.forEach(c => { c.width = 0; }); return null; }
    const c = resimSayfasi(kare, i + 1, tur, m);
    kare.close?.(); if (kare.getContext) kare.width = 0;
    on.push(tur === "dikey" ? devrik(c) : c);
    ilerle?.((i + 1) / m.kareler.length);
    if (i % 2) await nefes();
  } } catch (h) { on.forEach(c => { c.width = 0; }); throw h; }      // yarım sayfalar belleği tutmasın
  m.on?.forEach(c => { c.width = 0; });
  return Object.assign(m, arkaAl(tur), { on, tur });
}
async function kitabaKoy(m, yer = 0) {
  masal = m;
  while (!m.on || m.tur !== kitapTuru()) {
    await (m.cizim ||= sayfalariCiz(m, null, () => masal === m).finally(() => { m.cizim = null; }));      // aynı defter iki kez çizilmesin
    if (masal !== m) return false;
  }
  if (masal !== m) return false;
  kitap.sayfalariKoy(m, yer);
  return true;
}
/* Ekran sayfalarının belleğini bırakır; gerekirse ham karelerden yeniden çizilir */
function sayfalariBirak(m) {
  if (!m?.on) return;
  if (kitap.on === m.on) { kitap.dur(); kitap.on = []; }
  m.on.forEach(c => { c.width = 0; }); m.on = null;
}
/* Çekilen kareler JPEG olarak saklanır: 24 büyük tuval telefonun belleğine sığmaz, baskı yine tam çözünürlükten yapılır */
async function defterYap(bloblar, sigdir = false) {
  const no = sahne("dikis"), t = new Date(), iki = v => String(v).padStart(2, "0");
  $("ilerleme").value = 0;
  const m = {
    sigdir, tarih: `${iki(t.getDate())} ${iki(t.getMonth() + 1)} '${iki(t.getFullYear() % 100)}`,
    kareler: bloblar.map(b => () => createImageBitmap(b)),
  };
  try {
    sayfalariBirak(masal); sayfalariBirak(ornek);      // iki defter birden telefonun belleğine ağır gelir
    if (!await sayfalariCiz(m, p => { $("ilerleme").value = p; }, () => no === sahneNo) || no !== sahneNo) return;
    if (await kitabaKoy(m) && no === sahneNo) kitabaGec();
  } catch (h) {
    console.error(h);
    if (no === sahneNo) dert("sayfalar dikilemedi", "Telefonun belleği yetmemiş olabilir. Diğer uygulamaları kapatıp tekrar dene.");
  }
}

async function girise() {
  kamerayiKapat(); videoyuBirak();
  const no = sahne("giris");
  if (!ornek) return;
  if (await kitabaKoy(ornek) && no === sahneNo && !sakin) kitap.oynat(() => 10, true);
}
async function vazgec() {   // çekilmiş masal varsa ona dön, yoksa başa
  if (!masal || masal === ornek) return girise();
  kamerayiKapat(); videoyuBirak(); kitabaGec(false);
  if (!masal.on) await kitabaKoy(masal);
}
function basa() {
  if (document.body.dataset.sahne === "giris") return;
  if (masal && masal !== ornek && !confirm("Başa dönersen çektiğin defter silinir. Dönelim mi?")) return;
  kitap.dur(); const eski = masal; masal = null;
  if (eski !== ornek) sayfalariBirak(eski);
  girise();
}
function kitabaGec(oynat = true) {
  sahne("kitap");
  kitap.dur();
  if (oynat) kitap.oynat(() => hiz.hiz);
}

/* ------------------------------ görüntü ------------------------------ */
const video = Object.assign(document.createElement("video"), { playsInline: true, muted: true });
video.setAttribute("playsinline", ""); video.setAttribute("aria-hidden", "true"); video.tabIndex = -1;
const videoyuKoy = kutu => { if (video.parentNode !== kutu) kutu.prepend(video); };

/* Kareyi videonun verdiği en iyi çözünürlükte alır (en çok 1200 x 900).
   aynala: kamera, 4:3 kırpılır. Değilse videonun tamamı kendi oranında kalır. */
function kareAl(aynala, kucuk) {
  const vw = video.videoWidth, vh = video.videoHeight; let c;
  if (aynala) {
    const en = Math.round(Math.min(KARE_EN, Math.max(640, Math.min(vw, vh * 4 / 3)))); c = tuval(en, Math.round(en * .75));
    const g = c.getContext("2d"), o = Math.max(c.width / vw, c.height / vh);
    g.imageSmoothingQuality = "high"; g.translate(c.width, 0); g.scale(-1, 1);
    g.drawImage(video, (c.width - vw * o) / 2, (c.height - vh * o) / 2, vw * o, vh * o);
  } else {
    const o = Math.min(KARE_EN / vw, KARE_BOY / vh, 2); c = tuval(Math.round(vw * o), Math.round(vh * o));
    const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(video, 0, 0, c.width, c.height);
  }
  kucuk?.getContext("2d").drawImage(c, 0, 0, kucuk.width, kucuk.height);
  const b = jpegYap(c, .93); c.width = 0;
  return new Blob([b], { type: "image/jpeg" });
}

/* ------------------------------ kamera ------------------------------ */
let akis = null, sonKaynak = "kamera";      // hata kartındaki "tekrar dene" nereye dönsün
function kamerayiKapat() { akis?.getTracks().forEach(t => t.stop()); akis = null; video.srcObject = null; }
function dert(baslik, metin) { kamerayiKapat(); videoyuBirak(); $("dertBaslik").textContent = baslik; $("dertMetin").textContent = metin + (/Instagram|FBAN|FBAV/.test(navigator.userAgent) ? " Instagram'ın içindeysen menüden \"tarayıcıda aç\" seçeneğini dene." : ""); sahne("dert"); }

async function aynayaGec() {
  sonKaynak = "kamera";
  kitap.dur(); videoyuBirak(); kamerayiKapat();
  const no = sahne("ayna");
  videoyuKoy($("vizor")); $("cekilenler").replaceChildren(); $("gerisayim").textContent = "";
  $("cek").disabled = true;
  if (!navigator.mediaDevices?.getUserMedia)
    return dert("kameraya ulaşılamıyor", "Kamera yalnızca güvenli (https) adreslerde açılır. Aşağıdan telefonunun kendi kamerasıyla çekebilir ya da bir video seçebilirsin.");
  try {
    const yeni = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
    if (no !== sahneNo) return yeni.getTracks().forEach(t => t.stop());
    akis = yeni; video.srcObject = akis;
    await video.play();
  } catch (h) {
    if (no !== sahneNo) return;
    if (h.name === "NotAllowedError") return dert("kamera izni kapalı", "Adres çubuğundaki kilit ya da kamera simgesinden izin ver, sonra tekrar dene. İzin vermeden de bir videodan defter yapabilirsin.");
    if (h.name === "NotFoundError") return dert("kamera bulunamadı", "Bir kamera bağlayıp tekrar dene ya da bir videodan defter yap.");
    if (h.name === "NotReadableError") return dert("kamera şu an meşgul", "Kamerayı kullanan diğer uygulamayı kapatıp tekrar dene.");
    return dert("kamera açılamadı", "Tekrar dene ya da bir videodan defter yap.");
  }
  if (no !== sahneNo) return;
  $("cek").disabled = false; odakVer("cek");
}
async function cekimeBasla() {
  const no = sahne("cekim"), sayac = $("gerisayim"), yazSayac = n => { $("sayac").textContent = `${String(n).padStart(2, "0")}/${KARE_SAYISI}`; };
  yazSayac(0); $("cekilenler").replaceChildren();
  for (const [s, f] of [[3, 523], [2, 659], [1, 784]]) {
    sayac.innerHTML = `<span>${s}</span>`; ses.can(f);
    await bekle(850);
    if (no !== sahneNo) { sayac.textContent = ""; return; }
  }
  sayac.textContent = ""; ses.can(1047);
  const kareler = [], bas = performance.now(), aralik = cekimSuresi.sn * 1000 / KARE_SAYISI, r = rastgele(bas | 0);
  for (let i = 0; i < KARE_SAYISI; i++) {
    await bekle(Math.max(0, bas + i * aralik - performance.now()));
    if (no !== sahneNo) return;
    const k = tuval(120, 90);
    try { kareler.push(kareAl(true, k)); } catch { return dert("çekim yarıda kaldı", "Telefonun belleği yetmemiş olabilir. Diğer uygulamaları kapatıp tekrar dene."); }
    k.style.setProperty("--r", `${(r() * 8 - 4).toFixed(1)}deg`); $("cekilenler").append(k);
    yazSayac(i + 1); ses.can(1319);
    if (!sakin) $("flas").animate([{ opacity: .85 }, { opacity: 0 }], { duration: 220, easing: "ease-out" });
  }
  await bekle(350);
  if (no !== sahneNo) return;
  kamerayiKapat();
  defterYap(kareler);
}

/* ------------------------------ videodan ------------------------------ */
let klipAdres = null;
function videoyuBirak() {
  if (!klipAdres) return;
  video.pause(); video.removeAttribute("src"); video.load();
  URL.revokeObjectURL(klipAdres); klipAdres = null;
}
const klipUzunluk = () => Math.min(klipSuresi, video.duration || 0);
const zamanYaz = sn => { const s = Math.round(sn * 10) / 10; return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0").replace(".", ",")}`; };

function olay(hedef, ad, ms, iptal = "error") {
  return new Promise((tamam, red) => {
    const bit = f => e => { clearTimeout(z); hedef.removeEventListener(ad, ok); hedef.removeEventListener("error", hata); hedef.removeEventListener(iptal, hata); f(e); };
    const ok = bit(tamam), hata = bit(red), z = setTimeout(bit(red), ms, new Error("zaman aşımı"));
    hedef.addEventListener(ad, ok); hedef.addEventListener("error", hata); hedef.addEventListener(iptal, hata);
  });
}
async function sar(sn) {
  sn = Math.max(.01, Math.min(sn, video.duration - .03));
  if (Math.abs(video.currentTime - sn) < .001 && video.readyState >= 2) return;
  const o = olay(video, "seeked", 4000, "emptied");
  // "seeked" gelince ekranda hâlâ eski kare olabilir: yeni karenin çizilmesini de bekle
  const cizildi = video.requestVideoFrameCallback ? new Promise(t => video.requestVideoFrameCallback(t)) : null;
  video.currentTime = sn;
  await o;
  await Promise.race([cizildi || new Promise(t => requestAnimationFrame(() => requestAnimationFrame(t))), bekle(150)]);
}

async function videoAc(dosya) {
  sonKaynak = "video";
  kitap.dur(); kamerayiKapat(); videoyuBirak();
  const no = sahne("klip");
  videoyuKoy($("klipsahne")); $("seritKareler").replaceChildren(); $("klipZaman").textContent = ""; $("klipNot").textContent = "video okunuyor…";
  $("yap").disabled = $("klip").disabled = true; $("klip").value = 0;
  $("tutamac").style.left = "0"; $("tutamac").style.width = "100%";
  klipAdres = URL.createObjectURL(dosya);
  try {
    const o = olay(video, "loadedmetadata", 15000);
    video.preload = "auto"; video.src = klipAdres; video.load();
    await o;
    if (no !== sahneNo) return;
    // iOS oynatılmadan kare vermez: bir an oynatıp durdur
    await Promise.race([video.play().catch(() => {}), bekle(3000)]);
    if (no !== sahneNo) return;
    video.pause();
    if (!video.videoWidth) throw new Error("görüntü yok");
    if (!isFinite(video.duration)) {              // bazı kayıtlarda süre yazmaz; sona sarınca öğrenilir
      const d = olay(video, "durationchange", 5000); video.currentTime = 1e7; await d;
    }
  } catch {
    if (no === sahneNo) dert("bu video açılamadı", "Tarayıcın bu dosya türünü okuyamıyor olabilir. MP4 olarak kaydedip tekrar seç.");
    return;
  }
  if (no !== sahneNo) return;
  [...$("uzunluklar").children].forEach((b, i) => { b.hidden = VIDEO_SURELERI[i] !== Infinity && VIDEO_SURELERI[i] >= video.duration - .3; });
  klipSec(video.duration > 20 ? 8 : Infinity);
  try { await seritCiz(no); } catch { /* şerit boş kalsa da seçim çalışır */ }
  if (no !== sahneNo) return;
  $("yap").disabled = false; klipAyarla(); odakVer("yap");
}
/* Videonun küçük kareleri, film şeridi gibi */
async function seritCiz(no) {
  const adet = innerWidth < 640 ? 7 : 11;
  for (let i = 0; i < adet; i++) {
    await sar(video.duration * (i + .5) / adet);
    if (no !== sahneNo) return;
    const c = tuval(112, 92), o = Math.max(112 / video.videoWidth, 92 / video.videoHeight), w = video.videoWidth * o, h = video.videoHeight * o;
    c.getContext("2d").drawImage(video, (112 - w) / 2, (92 - h) / 2, w, h); $("seritKareler").append(c);
  }
}
function klipAyarla() {
  if (!klipAdres || !(video.duration > 0)) return;
  const uz = klipUzunluk(), son = Math.max(0, video.duration - uz);
  $("klip").max = son; $("klip").disabled = son < .1 || $("yap").disabled;
  const b = +$("klip").value;
  $("tutamac").style.left = `${b / video.duration * 100}%`; $("tutamac").style.width = `${uz / video.duration * 100}%`;
  $("klipZaman").textContent = `${zamanYaz(b)} ile ${zamanYaz(b + uz)} arası`; $("klip").setAttribute("aria-valuetext", $("klipZaman").textContent);
  $("klipNot").textContent = uz < 1.5 ? "çok kısa: sayfalar birbirine benzeyecek" : `${KARE_SAYISI} sayfa${son < .1 ? "" : " · başlangıcı seçmek için şeridi sürükle"}`;
  if (!$("yap").disabled) klipCiz();
}
let klipMesgul = false, klipTekrar = false;
async function klipCiz() {
  if (document.body.dataset.sahne !== "klip" || !klipAdres) return;
  if (klipMesgul) { klipTekrar = true; return; }
  klipMesgul = true;
  do {
    klipTekrar = false;
    try { await sar(+$("klip").value); } catch { continue; }
    if (document.body.dataset.sahne !== "klip") break;
  } while (klipTekrar);
  klipMesgul = false;
}
async function videodanYap() {
  const bas = +$("klip").value, uz = klipUzunluk(), no = sahne("dikis");
  $("ilerleme").value = 0;
  while (klipMesgul) await bekle(30);
  if (no !== sahneNo) return;
  const kareler = []; let kacan = 0;
  try {
    for (let i = 0; i < KARE_SAYISI; i++) {
      let oldu = true;
      try { await sar(bas + uz * i / KARE_SAYISI); } catch (h) { if (no === sahneNo && (!i || ++kacan > 3)) throw h; oldu = false; }
      if (no !== sahneNo) return;
      kareler.push(oldu ? kareAl(false) : kareler[i - 1]); await nefes();      // kaçan karenin yerine bir önceki
      $("ilerleme").value = (i + 1) / KARE_SAYISI;
    }
  } catch { if (no === sahneNo) dert("video yarıda kaldı", "Videonun bu bölümü okunamadı. Videoyu yeniden açıp başka bir başlangıç noktası seç ya da başka bir video dene."); return; }
  if (no !== sahneNo) return;
  videoyuBirak();
  defterYap(kareler, true);
}

/* ------------------------------ seçimler ------------------------------ */
function secenekler(kutu, liste, yaz, secili, sec) {
  liste.forEach((s, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.innerHTML = altCizgi(i * 5 + 1); b.prepend(yaz(s));
    b.setAttribute("aria-pressed", s === secili);
    b.onclick = () => { kutu.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); sec(s); };
    kutu.append(b);
  });
}
const klipSec = s => $("uzunluklar").children[VIDEO_SURELERI.indexOf(s)].click();
const sureYaz = s => { cekimSuresi = s; $("sureNot").textContent = `${s.sn} saniyede ${KARE_SAYISI} sayfa · ${s.not}`; };
secenekler($("hizlar"), HIZLAR, s => s.ad, hiz, s => { hiz = s; });
secenekler($("sureler"), CEKIM_SURELERI, s => s.ad, cekimSuresi, sureYaz); sureYaz(cekimSuresi);
secenekler($("uzunluklar"), VIDEO_SURELERI, s => s === Infinity ? "tamamı" : `${s} sn`, klipSuresi, s => { klipSuresi = s; klipAyarla(); });
cetvelCiz($("cetvelCizgi"), KARE_SAYISI); $("isaretci").innerHTML = yuvarlak();
$("dikisCicek").innerHTML = document.querySelector(".karalama.biro").innerHTML;
/* iPhone sürgüyü yalnızca başından tutturur: parmağı kendimiz izleriz, klavye için gerçek sürgü durur */
function surukle(kutu, sinir, yerAl) {
  const isle = e => {
    if (sinir.disabled || !kutu.hasPointerCapture(e.pointerId)) return;
    const r = kutu.getBoundingClientRect(); sinir.value = yerAl(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)));
    sinir.dispatchEvent(new Event("input"));
  };
  kutu.addEventListener("pointerdown", e => { kutu.setPointerCapture(e.pointerId); isle(e); });
  kutu.addEventListener("pointermove", isle);
}
surukle(document.querySelector(".serit"), $("klip"), o => o * video.duration - klipUzunluk() / 2);      // pencere parmağın ortasına gelir
surukle(document.querySelector(".cetvel"), $("cetvel"), o => Math.round(o * (KARE_SAYISI - 1)));
$("klip").oninput = klipAyarla;
$("cek").onclick = cekimeBasla; $("yap").onclick = videodanYap;

/* ------------------------------ GIF ve A4 ------------------------------ */
let ciktiAdres = null, ciktiDosya = null;
function ciktiGoster({ blob, ad, tur, baslik, not, resim }) {
  if (ciktiAdres) URL.revokeObjectURL(ciktiAdres);
  ciktiAdres = URL.createObjectURL(blob);
  ciktiDosya = new File([blob], ad, { type: tur });
  $("ciktiBaslik").textContent = baslik; $("ciktiNot").textContent = not;
  $("ciktiResim").src = resim || ciktiAdres; $("ciktiResim").alt = baslik;
  $("ciktiIndir").href = ciktiAdres; $("ciktiIndir").download = ad;
  // Telefonda paylaş menüsü öne çıkar: fotoğraflara kaydet, WhatsApp, yazdır hepsi orada
  const paylas = matchMedia("(pointer: coarse)").matches && !!navigator.canShare?.({ files: [ciktiDosya] });
  $("ciktiPaylas").hidden = !paylas;
  
  $("ciktiKutu").showModal();
}
async function ciktiAl(dugme, calisiyor, uret) {
  const eski = dugme.dataset.ad ||= dugme.querySelector("span").textContent, m = masal, ikisi = [$("gifDugme"), $("a4Dugme")];
  let hata = false;
  clearTimeout(dugme.sayac);
  kitap.dur();
  ikisi.forEach(b => { b.disabled = true; });
  const ilerle = p => { dugmeYaz(dugme, `${calisiyor} %${Math.round(p * 100)}`); };
  ilerle(0);
  await bekle(30);
  try {
    const c = await uret(m, ilerle);
    if (document.body.dataset.sahne === "kitap" && m === masal) ciktiGoster(c);
  } catch (h) { console.error(h); hata = true; }
  ikisi.forEach(b => { b.disabled = false; });
  dugmeYaz(dugme, hata ? "olmadı, yine dene" : eski);
  if (hata) dugme.sayac = setTimeout(() => { dugmeYaz(dugme, eski); }, 4000);
}
function gifKare(c, tur) {
  const d = DUZEN[tur], k = tuval(480, Math.round(480 * d.boy / d.en)), g = k.getContext("2d");
  g.imageSmoothingQuality = "high"; g.fillStyle = "#e9dccd"; g.fillRect(0, 0, k.width, k.height);      // deliklerin dibi
  if (tur === "dikey") { g.setTransform(0, 1, 1, 0, 0, 0); g.drawImage(c, 0, 0, k.height, k.width); } else g.drawImage(c, 0, 0, k.width, k.height);
  return k;
}
const gifAl = () => ciktiAl($("gifDugme"), "yapılıyor", async (m, ilerle) => ({
  blob: await gifYap(m.on.map((c, i) => ({ resim: gifKare(c, m.tur), ms: i === 0 || i === KARE_SAYISI - 1 ? 450 : 1000 / hiz.hiz })), 480, Math.round(480 * DUZEN[m.tur].boy / DUZEN[m.tur].en), ilerle),
  ad: "kipir-kipir.gif", tur: "image/gif", baslik: "gif hazır",
  not: "Telefonda resme basılı tutup fotoğraflarına da ekleyebilirsin.",
}));
const a4Al = () => ciktiAl($("a4Dugme"), "hazırlanıyor", async (m, ilerle) => {
  const { blob, onizleme, a4 } = await a4Pdf(m.kareler, m, ilerle);
  return {
    blob, resim: onizleme, ad: "kipir-kipir-kitapcik.pdf", tur: "application/pdf", baslik: "kitapçığın baskıya hazır",
    not: `${a4} adet A4, 24 kart. Yazdırırken "gerçek boyut" (%100) seç. 160 gram ve üstü kâğıt daha güzel çevrilir.`,
  };
});
$("ciktiPaylas").onclick = () => navigator.share({ files: [ciktiDosya] }).catch(() => {});
$("ciktiKapat").onclick = () => $("ciktiKutu").close();

/* ------------------------------ düğmeler ------------------------------ */
const isler = {
  kamera: aynayaGec,
  video: () => { kitap.dur(); $("videoKutu").showModal(); },
  dosya: () => $("dosya").click(),
  telefonKamera: () => $("telefonKamera").click(),
  videoKapat: () => $("videoKutu").close(),
  vazgec,
  basa,
  ornek: async () => {
    const no = sahneNo;
    while (!ornek) { await bekle(60); if (no !== sahneNo) return; }
    if (await kitabaKoy(ornek) && no === sahneNo) kitabaGec();
  },
  tekrar: () => isler[sonKaynak](),
  oynat: () => kitap.oynuyor ? kitap.dur() : kitap.oynat(() => hiz.hiz),
  geri: () => kitap.adim(-1),
  ileri: () => kitap.adim(1),
  gif: gifAl,
  a4: a4Al,
  yeni: aynayaGec,
};
document.addEventListener("click", e => { const b = e.target.closest("[data-is]"); if (b) isler[b.dataset.is](); });
for (const id of ["dosya", "telefonKamera"]) $(id).onchange = e => { const f = e.target.files[0]; e.target.value = ""; if (f) { $("videoKutu").close(); videoAc(f); } };
/* hazır videolar */
const HAZIR = [["at", "dörtnala at"], ["kosu", "koşan kedi"], ["atla", "yüksek atlama"]];
for (const [ad, yazi] of HAZIR) {
  const b = document.createElement("button"), r = new Image();
  b.type = "button"; r.src = VERI.kapak[ad]; r.alt = ""; b.append(r, yazi);
  b.onclick = async () => {
    b.disabled = true;
    try { await yukle(`video-${ad}`); if ($("videoKutu").open) { $("videoKutu").close(); videoAc(new Blob([cozucu(VERI[ad])], { type: "video/mp4" })); } }
    catch { $("videoNot").textContent = "Video yüklenemedi. Bağlantını kontrol edip tekrar dene."; }
    b.disabled = false;
  };
  $("hazirlar").append(b);
}
$("videoKutu").addEventListener("close", () => { $("videoNot").textContent = ""; if (document.body.dataset.sahne === "giris" && ornek && !sakin) kitap.oynat(() => 10, true); });
$("cetvel").oninput = () => { kitap.dur(); kitap.kay(+$("cetvel").value, 22); };
$("kitap").addEventListener("keydown", e => {
  if (e.key === "ArrowRight" || e.key === "ArrowUp" && kitap.dikey) kitap.adim(1);
  else if (e.key === "ArrowLeft" || e.key === "ArrowDown" && kitap.dikey) kitap.adim(-1);
  else if (e.key === " ") document.body.dataset.sahne === "kitap" ? isler.oynat() : isler.ornek();
  else return;
  e.preventDefault();
});
addEventListener("pagehide", kamerayiKapat);
// Telefon kilitlenir ya da başka uygulamaya geçilirse kareler donar: çekimi bırak, dönünce aynayı tazele
function aynayiTazele() {
  const s = document.body.dataset.sahne;
  if (document.hidden) { if (s === "cekim") { kamerayiKapat(); $("gerisayim").textContent = ""; sahne("ayna"); } return; }
  if (s === "ayna" && !$("cek").disabled && akis?.getVideoTracks()[0]?.readyState !== "live") aynayaGec();
  if (s === "cekim" && !akis) aynayaGec();
}
document.addEventListener("visibilitychange", aynayiTazele);
addEventListener("pageshow", e => { if (e.persisted) aynayiTazele(); });

/* ------------------------------ başlangıç ------------------------------ */
(async () => {
  // Tuvaldeki yazılar için font önce gelmeli; ğ ş ı ayrı dosyada olduğundan örnek metin veriyoruz
  const font = Promise.race([Promise.all([400, 700].map(k => document.fonts.load(`${k} 40px "Caveat"`, "Kıpır şğİçöü 123"))).catch(() => {}), bekle(2500)]);
  await font;
  const t = new Date(), iki = v => String(v).padStart(2, "0");
  ornek = { kareler: Array.from({ length: KARE_SAYISI }, (_, i) => async () => ornekKare(i)), tarih: `${iki(t.getDate())} ${iki(t.getMonth() + 1)} '${iki(t.getFullYear() % 100)}` };
  if (document.body.dataset.sahne === "giris") girise();
})();
