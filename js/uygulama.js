/* Sahneler, kamera/video, çizim görünümü, ses ve düğmeler */
"use strict";

const $ = id => document.getElementById(id);
const KARE_SAYISI = 24;
const sakin = matchMedia("(prefers-reduced-motion: reduce)").matches;

const CEKIM_SURELERI = [12, 8, 4], VIDEO_SURELERI = [Infinity, 12, 8, 4];     // saniye; Infinity: videonun tamamı
const HIZLAR = [
  { ad: "Yavaş", hiz: 4 },
  { ad: "Defter hızı", hiz: 10 },
  { ad: "Vınn", hiz: 18 },
];
let sure = 8, hiz = HIZLAR[1], gorunum = "foto";

/* Ağır malzeme (ses, kedi, hazır videolar) sonradan yüklenir. Script olarak durur ki çift tıklayıp açınca da çalışsın */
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
  const odak = { giris: ".alt-giris .kurdele", ayna: "#masa", klip: "#masa", cekim: "#masa [data-is=vazgec]", dikis: ".dikis h2", dert: "#dertBaslik", kitap: "#oynat" }[ad];
  if (sahneNo > 1) document.querySelector(odak)?.focus({ preventScroll: true });
  return sahneNo;
}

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
  $("ses").textContent = ses.acik ? "Ses açık" : "Ses kapalı";
  $("ses").setAttribute("aria-pressed", ses.acik);
};

/* ------------------------------ kitap ------------------------------ */
/* defter: { kareler: [ham kareyi veren işlev], foto, tarih, tur, on, arka, yan } */
let masal = null, ornek = null;

const kitap = new Kitap($("kitap"), {
  degisti(n) {
    $("cetvel").value = n;
    const ad = `Sayfa ${n + 1} / ${KARE_SAYISI}`;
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
kitap.durum = oynuyor => { $("oynat").textContent = oynuyor ? "Durdur" : "Oynat"; };

const kitapTuru = () => kitap.dikey ? "dikey" : "yatay";
const arkalar = {};     // arka yüzler her defterde aynı, yön başına bir kez çizilir
function arkaAl(tur) {
  const son = c => tur === "dikey" ? devrik(c) : c;
  return arkalar[tur] ||= { arka: Array.from({ length: KARE_SAYISI }, (_, i) => son(arkaSayfa(i / KARE_SAYISI, tur))), yan: son(kapakIci(tur)) };
}
/* Ham karelerden sayfaları çizer; yarıda vazgeçilirse null döner */
async function sayfalariCiz(m, ilerle, surer = () => true) {
  const tur = kitapTuru(), on = [];
  for (let i = 0; i < m.kareler.length; i++) {
    const kare = await m.kareler[i]();
    if (!surer()) { on.forEach(c => { c.width = 0; }); return null; }
    const c = resimSayfasi(kare, i + 1, tur, m);
    kare.close?.(); if (kare.getContext) kare.width = 0;
    on.push(tur === "dikey" ? devrik(c) : c);
    ilerle?.((i + 1) / m.kareler.length);
    if (i % 2) await nefes();
  }
  m.on?.forEach(c => { c.width = 0; });
  return Object.assign(m, arkaAl(tur), { on, tur });
}
async function kitabaKoy(m, yer = 0) {
  masal = m;
  while (!m.on || m.tur !== kitapTuru()) if (!await sayfalariCiz(m, null, () => masal === m)) return false;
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
async function defterYap(bloblar) {
  const no = sahne("dikis"), foto = gorunum === "foto", t = new Date(), iki = v => String(v).padStart(2, "0");
  $("ilerleme").value = 0;
  const m = {
    foto, tarih: `${iki(t.getDate())} ${iki(t.getMonth() + 1)} ${iki(t.getFullYear() % 100)}`,
    kareler: bloblar.map(b => async () => {
      const r = await createImageBitmap(b);
      if (foto) return r;
      const c = tuval(r.width, r.height); c.getContext("2d").drawImage(r, 0, 0); r.close();
      cizimeCevir(c);
      return c;
    }),
  };
  try {
    sayfalariBirak(masal); sayfalariBirak(ornek);      // iki defter birden telefonun belleğine ağır gelir
    if (!await sayfalariCiz(m, p => { $("ilerleme").value = p; }, () => no === sahneNo) || no !== sahneNo) return;
    if (await kitabaKoy(m) && no === sahneNo) kitabaGec();
  } catch (h) {
    console.error(h);
    if (no === sahneNo) dert("Sayfalar dikilemedi", "Telefonun belleği yetmemiş olabilir. Diğer uygulamaları kapatıp tekrar dene.");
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

/* ------------------------------ ayna ------------------------------ */
const PAY = 10, ALT = 42, ON_EN = 640, ON_BOY = 480;      // önizleme küçük tutulur, çekim tam çözünürlükte
const ayna = $("ayna"), ag = ayna.getContext("2d");
ayna.width = ON_EN + PAY * 2; ayna.height = ON_BOY + PAY + ALT;
const ham = tuval(ON_EN, ON_BOY);
const video = Object.assign(document.createElement("video"), { playsInline: true, muted: true });
video.setAttribute("playsinline", "");
video.className = "gizli-video"; video.setAttribute("aria-hidden", "true"); video.tabIndex = -1;
document.body.append(video);   // iOS sayfada olmayan videoyu durdurabiliyor

let yanan = 0;

function kirp(kaynak, c, aynala) {    // ortadan 4:3 kırpıp tuvale sığdır
  const vw = kaynak.videoWidth, vh = kaynak.videoHeight, g = c.getContext("2d");
  const o = Math.max(c.width / vw, c.height / vh);
  g.save(); g.imageSmoothingQuality = "high";
  if (aynala) { g.translate(c.width, 0); g.scale(-1, 1); }
  g.drawImage(kaynak, (c.width - vw * o) / 2, (c.height - vh * o) / 2, vw * o, vh * o);
  g.restore();
}
function hamaCiz(kaynak, aynala) {
  if (!kaynak.videoWidth) return false;
  kirp(kaynak, ham, aynala);
  if (gorunum === "cizim") cizimeCevir(ham);
  return true;
}
/* Kareyi videonun verdiği en iyi çözünürlükte alır (en çok 1200 x 900) */
async function kareAl(aynala) {
  const en = Math.round(Math.min(KARE_EN, Math.max(640, Math.min(video.videoWidth, video.videoHeight * 4 / 3)))), c = tuval(en, Math.round(en * .75));
  kirp(video, c, aynala);
  const b = jpegYap(c, .93); c.width = 0;
  return new Blob([b], { type: "image/jpeg" });
}
const cerceve = elKutu(PAY, PAY, ON_EN, ON_BOY, 5, 3);
function aynayiCiz(dolu) {
  ag.clearRect(0, 0, ayna.width, ayna.height);
  ag.fillStyle = RENK.kagit; ag.fill(cerceve);
  if (dolu) { ag.save(); ag.clip(cerceve); ag.drawImage(ham, PAY, PAY); ag.restore(); }
  kalem(ag, cerceve, RENK.murekkep, 5);
  // her çekilen kare bir çentik boyar
  for (let i = 0; i < KARE_SAYISI; i++) {
    const x = PAY + 10 + i * (ON_EN - 20) / (KARE_SAYISI - 1);
    kalem(ag, elYolu([[x, ON_BOY + PAY + 13], [x + 1, ON_BOY + PAY + (i % 6 ? 28 : 36)]], { tohum: i + 9, titre: 1 }), i < yanan ? RENK.pembe : "#cfc3ae", i < yanan ? 6 : 4);
  }
}

/* ------------------------------ kamera ------------------------------ */
let akis = null;
function kamerayiKapat() { akis?.getTracks().forEach(t => t.stop()); akis = null; video.srcObject = null; }
function dert(baslik, metin) { kamerayiKapat(); videoyuBirak(); $("dertBaslik").textContent = baslik; $("dertMetin").textContent = metin + (/Instagram|FBAN|FBAV/.test(navigator.userAgent) ? " Instagram'ın içindeysen menüden \"tarayıcıda aç\" seçeneğini dene." : ""); sahne("dert"); }

async function aynayaGec() {
  kitap.dur(); videoyuBirak(); kamerayiKapat();
  const no = sahne("ayna");
  masaAyarla(false);
  yanan = 0; aynayiCiz(false);
  $("cek").disabled = true;
  if (!navigator.mediaDevices?.getUserMedia)
    return dert("Kameraya ulaşılamıyor", "Kamera yalnızca güvenli (https) adreslerde açılır. Aşağıdan telefonunun kendi kamerasıyla çekebilir ya da bir video seçebilirsin.");
  try {
    const yeni = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
    if (no !== sahneNo) return yeni.getTracks().forEach(t => t.stop());
    akis = yeni; video.srcObject = akis;
    await video.play();
  } catch (h) {
    if (no !== sahneNo) return;
    if (h.name === "NotAllowedError") return dert("Kamera izni kapalı", "Adres çubuğundaki kilit ya da kamera simgesinden izin ver, sonra tekrar dene. İzin vermeden de bir videodan defter yapabilirsin.");
    if (h.name === "NotFoundError") return dert("Kamera bulunamadı", "Bir kamera bağlayıp tekrar dene ya da bir videodan defter yap.");
    if (h.name === "NotReadableError") return dert("Kamera şu an meşgul", "Kamerayı kullanan diğer uygulamayı kapatıp tekrar dene.");
    return dert("Kamera açılamadı", "Tekrar dene ya da bir videodan defter yap.");
  }
  if (no !== sahneNo) return;
  $("cek").disabled = false;
  requestAnimationFrame(canli);
}
let sonCanli = 0, yuk = 0;
function canli() {
  if (!akis) return;
  const bas = performance.now();
  // yavaş telefonda filtre arayüzü tıkamasın: işlem süresi kadar da nefes payı bırak
  if (bas - sonCanli >= yuk * 2 && hamaCiz(video, true)) {
    sonCanli = bas; yuk = performance.now() - bas;
    aynayiCiz(true);
  }
  requestAnimationFrame(canli);
}

async function cekimeBasla() {
  const no = sahne("cekim"), sayac = $("gerisayim");
  $("masaBaslik").textContent = "Hazır mısın?";
  for (const [s, f] of [[3, 523], [2, 659], [1, 784]]) {
    sayac.textContent = s; ses.can(f);
    await bekle(850);
    if (no !== sahneNo) { sayac.textContent = ""; return; }
  }
  sayac.textContent = ""; ses.can(1047);
  $("masaBaslik").textContent = "Kıpırda!";
  const kareler = [], bas = performance.now(), aralik = sure * 1000 / KARE_SAYISI;
  for (let i = 0; i < KARE_SAYISI; i++) {
    await bekle(Math.max(0, bas + i * aralik - performance.now()));
    if (no !== sahneNo) return;
    kareler.push(kareAl(true));
    yanan = i + 1;
  }
  let bloblar;
  try { bloblar = await Promise.all(kareler); } catch { if (no === sahneNo) dert("Çekim yarıda kaldı", "Telefonun belleği yetmemiş olabilir. Diğer uygulamaları kapatıp tekrar dene."); return; }
  if (no !== sahneNo) return;
  kamerayiKapat();
  defterYap(bloblar);
}

/* ------------------------------ videodan ------------------------------ */
let klipAdres = null;
function videoyuBirak() {
  if (!klipAdres) return;
  video.pause(); video.removeAttribute("src"); video.load();
  URL.revokeObjectURL(klipAdres); klipAdres = null;
}
const klipUzunluk = () => Math.min(sure, video.duration || 0);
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
  const o = olay(video, "seeked", 6000, "emptied");
  video.currentTime = sn;
  await o;
}

async function videoAc(dosya) {
  kitap.dur(); kamerayiKapat(); videoyuBirak();
  const no = sahne("klip");
  masaAyarla(true);
  yanan = 0; aynayiCiz(false);
  $("cek").disabled = true;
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
    if (no === sahneNo) dert("Bu video açılamadı", "Tarayıcın bu dosya türünü okuyamıyor olabilir. MP4 olarak kaydedip tekrar seç.");
    return;
  }
  if (no !== sahneNo) return;
  [...$("sureler").children].forEach((b, i) => { b.hidden = VIDEO_SURELERI[i] !== Infinity && VIDEO_SURELERI[i] >= video.duration - .3; });
  sureSec(video.duration > 20 ? 8 : Infinity);
  $("klip").value = 0; klipAyarla();
  $("cek").disabled = false;
}
function klipAyarla() {
  if (!klipAdres) return;
  const son = Math.max(0, video.duration - klipUzunluk());
  $("klip").max = son; $("klip").disabled = son < .1;
  const b = +$("klip").value;
  $("klipZaman").textContent = `${zamanYaz(b)} ile ${zamanYaz(b + klipUzunluk())} arası`;
  klipCiz();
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
    if (hamaCiz(video, false)) {
      aynayiCiz(true);
    }
  } while (klipTekrar);
  klipMesgul = false;
}
async function videodanYap() {
  const bas = +$("klip").value, uz = klipUzunluk(), no = sahne("dikis");
  $("ilerleme").value = 0;
  while (klipMesgul) await bekle(30);
  if (no !== sahneNo) return;
  const kareler = [];
  try {
    for (let i = 0; i < KARE_SAYISI; i++) {
      await sar(bas + uz * i / KARE_SAYISI);
      if (no !== sahneNo) return;
      kareler.push(await kareAl(false));
      $("ilerleme").value = (i + 1) / KARE_SAYISI;
    }
  } catch { if (no === sahneNo) dert("Video yarıda kaldı", "Videonun bu bölümü okunamadı. Başka bir başlangıç noktası ya da başka bir video dene."); return; }
  if (no !== sahneNo) return;
  videoyuBirak();
  defterYap(kareler);
}

/* ------------------------------ masadaki seçimler ------------------------------ */
function masaAyarla(videodan) {
  $("masaBaslik").textContent = videodan ? "Videodan defter" : "Poz ver";
  $("sureBaslik").textContent = videodan ? "Videonun ne kadarı kullanılsın?" : "Çekim ne kadar sürsün?";
  $("sureler").replaceChildren();
  secenekler($("sureler"), videodan ? VIDEO_SURELERI : CEKIM_SURELERI, s => s === Infinity ? "Tamamı" : `${s} saniye`, sure = videodan ? Infinity : 8, s => { sure = s; klipAyarla(); });
  $("cek").textContent = videodan ? "Defteri yap" : "Çekime başla";
}
function sureSec(s) { sure = s; [...$("sureler").children].forEach((b, i) => b.setAttribute("aria-pressed", VIDEO_SURELERI[i] === s)); }
function secenekler(kutu, liste, yaz, secili, sec) {
  liste.forEach(s => {
    const b = document.createElement("button");
    b.type = "button"; b.append(yaz(s));
    b.setAttribute("aria-pressed", s === secili);
    b.onclick = () => { kutu.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); sec(s); };
    kutu.append(b);
  });
}
secenekler($("hizlar"), HIZLAR, s => s.ad, hiz, s => { hiz = s; });
secenekler($("gorunumler"), ["foto", "cizim"], g => ({ cizim: "Çizim", foto: "Fotoğraf" })[g], gorunum, g => { gorunum = g; klipCiz(); });
$("klip").oninput = klipAyarla;
$("cek").onclick = () => document.body.dataset.sahne === "klip" ? videodanYap() : cekimeBasla();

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
  $("ciktiIndir").className = paylas ? "sade" : "kurdele";
  $("ciktiKutu").showModal();
}
async function ciktiAl(dugme, calisiyor, uret) {
  const eski = dugme.dataset.ad ||= dugme.textContent, m = masal, ikisi = [$("gifDugme"), $("a4Dugme")];
  let hata = false;
  clearTimeout(dugme.sayac);
  kitap.dur();
  ikisi.forEach(b => { b.disabled = true; });
  const ilerle = p => { dugme.textContent = `${calisiyor}, %${Math.round(p * 100)}`; };
  ilerle(0);
  await bekle(30);
  try {
    const c = await uret(m, ilerle);
    if (document.body.dataset.sahne === "kitap" && m === masal) ciktiGoster(c);
  } catch (h) { console.error(h); hata = true; }
  ikisi.forEach(b => { b.disabled = false; });
  dugme.textContent = hata ? "Olmadı, tekrar dene" : eski;
  if (hata) dugme.sayac = setTimeout(() => { dugme.textContent = eski; }, 4000);
}
function gifKare(c, tur) {
  const d = DUZEN[tur], k = tuval(480, Math.round(480 * d.boy / d.en)), g = k.getContext("2d");
  g.imageSmoothingQuality = "high";
  if (tur === "dikey") { g.setTransform(0, 1, 1, 0, 0, 0); g.drawImage(c, 0, 0, k.height, k.width); } else g.drawImage(c, 0, 0, k.width, k.height);
  return k;
}
const gifAl = () => ciktiAl($("gifDugme"), "GIF yapılıyor", async (m, ilerle) => ({
  blob: await gifYap(m.on.map((c, i) => ({ resim: gifKare(c, m.tur), ms: i === 0 || i === KARE_SAYISI - 1 ? 450 : 1000 / hiz.hiz })), 480, Math.round(480 * DUZEN[m.tur].boy / DUZEN[m.tur].en), ilerle),
  ad: "kipir-kipir.gif", tur: "image/gif", baslik: "GIF hazır",
  not: "Telefonda resme basılı tutup fotoğraflarına da ekleyebilirsin.",
}));
const a4Al = () => ciktiAl($("a4Dugme"), "A4 hazırlanıyor", async (m, ilerle) => {
  const { blob, onizleme, a4 } = await a4Pdf(m.kareler, m, ilerle);
  return {
    blob, resim: onizleme, ad: "kipir-kipir-kitapcik.pdf", tur: "application/pdf", baslik: "Kitapçığın baskıya hazır",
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
  ornek: async () => { if (ornek && await kitabaKoy(ornek)) kitabaGec(); },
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
const HAZIR = [["at", "Dörtnala at"], ["kosu", "Koşan kedi"], ["atla", "Yüksek atlama"]];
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
  try { await Promise.all([font, yukle("kedi").then(kediYukle)]); } catch { return; }      // örnek gelmezse de çekim çalışır
  ornek = { kareler: Array.from({ length: KARE_SAYISI }, (_, i) => async () => ornekKare(i)), foto: false };
  if (document.body.dataset.sahne === "giris") girise();
})();
