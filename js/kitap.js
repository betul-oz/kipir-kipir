/* Çevrilebilen kitap. Her yaprak, dikey şeritlere bölünüp bükülerek çizilir.
   yer = çevrilmiş yaprak sayısı; son sayfa yerinde kalır.
   Çizim (u, v) düzleminde yapılır: u sırttan uzaklık, v sırt boyunca. Bilgisayarda u = x.
   Telefonda (dikey) u = y olur: halkalar ortadan yatay geçer, sayfa yukarı çevrilir. */
"use strict";

class Kitap {
  constructor(tuvalEl, { degisti, cevrildi, yonDegisti }) {
    this.c = tuvalEl;
    this.g = tuvalEl.getContext("2d");
    Object.assign(this, { degisti, cevrildi, yonDegisti });
    this.on = []; this.arka = null; this.aci = [];
    this.yer = 0; this.sure = .34;
    this.tutulan = null; this.kosu = 0;
    this.dikey = false;
    this.dinle();
    new ResizeObserver(() => this.olc()).observe(tuvalEl);
  }

  sayfalariKoy({ on, arka }, yer = 0) {
    this.dur();
    this.on = on; this.arka = arka;
    this.aci = on.map((_, i) => i < yer ? 1 : 0);
    this.tutulan = null;
    this.yer = yer;
    this.degisti(yer);
    this.ciz();
  }
  get sonYer() { return Math.max(0, this.on.length - 1); }

  olc() {
    const en = this.c.clientWidth, boy = this.c.clientHeight;
    if (!en || !boy) return;
    const o = Math.min(2, devicePixelRatio || 1);
    this.c.width = en * o; this.c.height = boy * o;
    this.o = o; this.en = en; this.boy = boy;
    const dikey = matchMedia("(max-width: 639px) and (orientation: portrait)").matches;
    const pay = 31, oran = .75;      // kapak sayfadan 9 taşar, çevresinde gölgeye yer kalır
    if (dikey) { this.sw = Math.max(40, Math.min(boy / 2 - pay, (en - 2 * pay + 18) * oran)); this.sh = this.sw / oran; this.sirt = boy / 2; this.ust = (en - this.sh) / 2; }
    else { this.sw = Math.max(40, Math.min(en / 2 - pay, (boy - 2 * pay) / oran)); this.sh = this.sw * oran; this.sirt = en / 2; this.ust = (boy - this.sh) / 2; }
    if (this.bez) this.bez.width = 0;
    this.bez = kapakBezi(this.sw + 18, this.sh + 18, 28, dikey ? 7 : 0, dikey ? 0 : 7, o);
    if (dikey !== this.dikey) {
      this.dikey = dikey;
      if (this.on.length) { const oynuyordu = this.oynuyor; this.dur(); this.on = []; this.yonDegisti(this.yer, oynuyordu); }     // sayfalar yeni yöne göre yeniden dizilir
    }
    this.ciz();
  }

  /* --- gezinme --- */
  git(n) {
    n = Math.max(0, Math.min(this.sonYer, n));
    if (n === this.yer) return;
    this.yer = n;
    this.degisti(n);
    this.cevrildi();
    this.uyan();
  }
  adim(d) { this.dur(); this.git(this.yer + d); }
  /* Sayfaları teker teker ama hızla geçerek hedefe varır */
  async kay(n, aralik = 32) {
    const k = ++this.kosu;
    while (this.yer !== n && k === this.kosu) {
      this.git(this.yer + Math.sign(n - this.yer));
      await bekle(aralik);
    }
    return k === this.kosu;
  }
  dur() { this.kosu++; if (this.oynuyor) { this.oynuyor = false; this.durum?.(false); } }
  async oynat(hizAl, dongu = false) {
    this.dur();
    if (this.yer === this.sonYer) { if (!await this.kay(0)) return; const b = this.kosu; await bekle(350); if (b !== this.kosu) return; }
    const k = ++this.kosu;
    this.oynuyor = true; this.durum?.(true);
    while (k === this.kosu) {
      if (this.yer === this.sonYer) {
        if (!dongu) break;
        await bekle(2200);
        while (this.yer > 0 && k === this.kosu) { this.git(this.yer - 1); await bekle(32); }
        await bekle(900);
        continue;
      }
      if (this.yer === 0) await bekle(dongu ? 1100 : 500);
      if (k !== this.kosu) return;
      this.git(this.yer + 1);
      await bekle(1000 / hizAl());
    }
    if (k === this.kosu) { this.oynuyor = false; this.durum?.(false); }
  }

  /* --- canlandırma --- */
  uyan() {
    if (this.donuyor) return;
    this.donuyor = true;
    let once = performance.now();
    const kare = (simdi) => {
      const dt = Math.min(.2, (simdi - once) / 1000); once = simdi;
      let hareket = false;
      for (let i = 0; i < this.aci.length; i++) {
        if (this.tutulan?.i === i) { hareket = true; continue; }
        const h = i < this.yer ? 1 : 0, f = h - this.aci[i];
        if (!f) continue;
        hareket = true;
        const adim = dt / this.sure;
        this.aci[i] = Math.abs(f) <= adim ? h : this.aci[i] + Math.sign(f) * adim;
      }
      this.ciz();
      if (hareket) requestAnimationFrame(kare); else this.donuyor = false;
    };
    requestAnimationFrame(kare);
  }

  /* --- çizim --- */
  ciz() {
    const { g, sw, sh, sirt, ust } = this;
    if (!sw) return;
    const o = this.o;
    this.dikey ? g.setTransform(0, o, o, 0, 0, 0) : g.setTransform(o, 0, 0, o, 0, 0);
    g.clearRect(0, 0, Math.max(this.en, this.boy), Math.max(this.en, this.boy));
    const tahta = x => g.drawImage(this.bez, x - 9 - 28, ust - 9 - 28, sw + 18 + 56, sh + 18 + 56);
    tahta(sirt - sw);
    const N = this.on.length;
    if (!N) { tahta(sirt); return this.tel(); }
    // düz duran iki sayfa
    let sol = -1; while (sol + 1 < N && this.aci[sol + 1] >= 1) sol++;
    let sag = N - 1; while (sag > 0 && this.aci[sag - 1] <= 0) sag--;
    this.yigin(-1, sol + 1);
    if (sol >= 0) g.drawImage(this.arka, sirt - sw, ust, sw, sh);
    tahta(sirt);
    this.yigin(1, N - sag);
    g.drawImage(this.on[sag], sirt, ust, sw, sh);

    // havadaki yapraklar: önce sağdakiler (alttan üste), sonra soldakiler
    const havada = [];
    for (let i = 0; i < N; i++) if (this.aci[i] > 0 && this.aci[i] < 1) havada.push(i);
    havada.filter(i => this.aci[i] <= .5).reverse().forEach(i => this.yaprak(i));
    havada.filter(i => this.aci[i] > .5).forEach(i => this.yaprak(i));

    this.tel();
  }
  /* Üstte olmayan yaprakların kenarları: okudukça bir taraf incelir, öbürü kalınlaşır */
  yigin(yon, adet) {
    const { g, sw, sh, sirt, ust } = this, n = Math.min(adet, 16), r = rastgele(adet * 31 + yon);
    for (let j = n; j >= 1; j--) {
      const k = j * .85 + (r() - .5) * .5, y = ust + j * .42 + (r() - .5) * .4, t = j / 16;
      g.fillStyle = `rgb(${250 - t * 24},${240 - t * 28},${226 - t * 28})`;
      g.fillRect(yon < 0 ? sirt - sw - k : sirt, y, sw + k, sh);
    }
  }
  /* Deliklerden geçen tel: her halka delikten çıkıp sırtı dolanır */
  tel() {
    const { g, sw, sh, sirt, ust } = this, olcek = sw / (this.dikey ? 360 : 480), ic = DELIK / 2 * olcek;
    const rx = ic * 1.3 + 5 * olcek, ry = Math.max(4.5, rx * .74), x = sirt + ic * .25, kalin = Math.max(1.8, 2.8 * olcek);
    const halka = (x, y, renk, w, a = 0, b = 7) => { g.strokeStyle = renk; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, rx, ry, -.08, a, b); g.stroke(); };
    g.lineCap = "round";
    HALKALAR.forEach((h, i) => {
      const y = ust + sh * h;
      if (i < 4) {
        const y2 = ust + sh * HALKALAR[i + 1];
        g.strokeStyle = "rgba(178,150,106,.8)"; g.lineWidth = kalin; g.beginPath(); g.moveTo(x - rx * .55, y + ry * .6); g.quadraticCurveTo(x - rx * .9, (y + y2) / 2, x - rx * .55, y2 - ry * .6); g.stroke();
      }
      halka(x + 1.5, y + 2, "rgba(110,70,70,.24)", kalin * 1.5);
      halka(x, y, RENK.tel, kalin);
      halka(x - .7, y - .9, "rgba(255,250,238,.65)", Math.max(.8, kalin * .36), Math.PI * .8, Math.PI * 1.7);
    });
  }

  yaprak(i) {
    const { g, sw, sh, sirt, ust } = this, a = this.aci[i], S = 48;
    const kalkis = Math.sin(Math.PI * a), taban = Math.PI * a;
    const yon = this.tutulan?.i === i ? .35 : (i < this.yer ? 1 : -1);   // ucu geriden gelir
    const goz = sw * (this.dikey ? 8 : 5), ufuk = ust + sh / 2;

    // alttaki sayfaya düşen gölge
    const uc = Math.cos(taban) * sw;
    const taraf = a < .5 ? 1 : -1, erim = Math.min(sw, Math.abs(uc) + sw * .3 * kalkis), golgeR = g.createLinearGradient(sirt, 0, sirt + taraf * erim, 0);
    golgeR.addColorStop(0, `rgba(90,50,45,${.22 * kalkis})`); golgeR.addColorStop(.6, `rgba(90,50,45,${.08 * kalkis})`); golgeR.addColorStop(1, "rgba(90,50,45,0)");
    g.fillStyle = golgeR; g.fillRect(taraf < 0 ? sirt - erim : sirt, ust, erim, sh);

    let x = 0, z = 0;
    const seritler = [];
    for (let k = 0; k < S; k++) {
      const f = Math.max(0, Math.min(Math.PI, taban - yon * .95 * kalkis * ((k + .5) / S - .25)));
      const x2 = x + Math.cos(f) * sw / S, z2 = z + Math.sin(f) * sw / S;
      seritler.push({ k, f, x, x2, z: (z + z2) / 2, z1: z, z2 });
      x = x2; z = z2;
    }
    // kenarlar basamaklı görünmesin diye yaprağın dış hattına kırpılır
    const nokta = (x, z) => { const p = goz / (goz - z); return [sirt + x * p, ufuk + (ust - ufuk) * p, ufuk + (ust + sh - ufuk) * p]; };
    const hat = [nokta(0, 0), ...seritler.map(s => nokta(s.x2, s.z2))];
    g.save(); g.beginPath();
    hat.forEach(([x, y]) => g.lineTo(x, y));
    hat.reverse().forEach(([x, , y]) => g.lineTo(x, y));
    g.closePath(); g.clip();
    seritler.sort((p, q) => p.z - q.z);
    const tam = v => Math.round(v * this.o) / this.o;   // tam piksele oturt: şerit arası iz kalmasın
    for (const s of seritler) {
      const [X1, u1, v1] = nokta(s.x, s.z1), [X2, u2, v2] = nokta(s.x2, s.z2);
      const onYuz = X2 > X1, r = onYuz ? this.on[i] : this.arka, w = r.width / S;
      const sol = tam(Math.min(X1, X2)), en = tam(Math.max(X1, X2)) - sol;
      if (en <= 0) continue;
      const y = Math.min(u1, u2), h = Math.max(v1, v2) - y;
      g.drawImage(r, onYuz ? s.k * w : r.width - (s.k + 1) * w, 0, w, r.height, sol, y, en, h);
      const golge = onYuz ? .34 * (1 - Math.cos(s.f)) : .3 * (1 + Math.cos(s.f));
      g.fillStyle = `rgba(70,42,38,${golge})`;
      g.fillRect(sol, y, en, h);
    }
    g.restore();
    // kâğıdın kesik kenarı
    const [kx, k1, k2] = nokta(x, z); g.strokeStyle = "rgba(140,105,80,.55)"; g.lineWidth = 1.3; g.beginPath(); g.moveTo(kx, k1); g.lineTo(kx, k2); g.stroke();
  }

  /* --- dokunma, tekerlek, klavye --- */
  dinle() {
    const c = this.c;
    const uv = e => { const k = c.getBoundingClientRect(), x = e.clientX - k.left, y = e.clientY - k.top; return this.dikey ? [y - this.sirt, x] : [x - this.sirt, y]; };
    const xAl = e => uv(e)[0];
    c.addEventListener("pointerdown", e => {
      if (e.button || !this.on.length) return;
      const [x, y] = uv(e);
      if (y < this.ust - 20 || y > this.ust + this.sh + 20 || Math.abs(x) > this.sw + 20) return;
      const i = x > 0 ? this.yer : this.yer - 1;
      if (i < 0 || i >= this.sonYer) return;
      this.dur();
      c.setPointerCapture(e.pointerId);
      this.tutulan = { i, x0: x, a0: x > 0 ? 0 : 1, son: x, hiz: 0, oynadi: false };
      this.uyan();
    });
    c.addEventListener("pointermove", e => {
      const t = this.tutulan;
      if (!t) return;
      const x = xAl(e);
      t.hiz = t.hiz * .6 + (x - t.son) * .4; t.son = x;
      if (Math.abs(x - t.x0) > 6) t.oynadi = true;
      // tutulan nokta parmağın altında kalsın: kenar x0'dan karşı tarafa gider
      const kol = Math.max(this.sw * .55, Math.abs(t.x0));
      this.aci[t.i] = Math.min(.999, Math.max(.001, Math.acos(Math.max(-1, Math.min(1, x / kol))) / Math.PI));
    });
    const birak = e => {
      const t = this.tutulan;
      if (!t) return;
      this.tutulan = null;
      let cevir;
      if (e.type === "pointercancel") cevir = t.a0 === 1;
      else if (!t.oynadi) cevir = t.a0 === 0;               // dokunuş da çevirir
      else cevir = Math.abs(t.hiz) > 2.5 ? t.hiz < 0 : this.aci[t.i] > .5;
      const n = cevir ? t.i + 1 : t.i;
      if (n !== this.yer) { this.yer = n; this.degisti(n); this.cevrildi(); }
      this.uyan();
    };
    c.addEventListener("pointerup", birak);
    c.addEventListener("pointercancel", birak);

    let biriken = 0;
    c.addEventListener("wheel", e => {
      if (document.body.dataset.sahne !== "kitap") return;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if ((d > 0 ? this.yer === this.sonYer : this.yer === 0)) return;  // uçta sayfa normal kaysın
      e.preventDefault();
      biriken += d;
      if (Math.abs(biriken) > 45) { this.adim(Math.sign(biriken)); biriken = 0; }
    }, { passive: false });
  }
}

/* Arayüze sıra ver. setTimeout arka plan sekmesinde saniyede bire düşer, bu düşmez */
const nefes = () => new Promise(r => { const k = new MessageChannel(); k.port1.onmessage = () => { k.port1.close(); r(); }; k.port2.postMessage(0); });
const bekle = ms => new Promise(r => setTimeout(r, ms));
