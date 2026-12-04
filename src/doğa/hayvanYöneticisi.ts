import { BİRİM_YARIÇAPI, doğruAçıkMı, yoluDüzleştir, type Birim } from "../birimler/birim";
import { YAKIN_MENZİL } from "../birimler/birimBilgisi";
import { Rastgele } from "../çekirdek/rastgele";
import type { Harita, KaroKonumu } from "../dünya/harita";
import { hedefleriDağıt, yolBul, yolBütçesiVarMı } from "../yolBulma/aYıldız";
import { Hayvan, HAYVAN_YARIÇAPI, type HayvanTürü } from "./hayvan";

/** Otlayan hayvanın yuvasından en fazla uzaklaşacağı mesafe (karo). */
const OTLAMA_YARIÇAPI = 3;
/** Otlarken iki yürüyüş arasındaki bekleme (saniye). */
const OTLAMA_BEKLEMESİ = [4, 9] as const;
/** Vurulan geyik ve sürüsü bu kadar uzağa kaçar (karo). */
const KAÇIŞ_UZAKLIĞI = [3, 5] as const;
/** Vurulan geyikle birlikte kaçan sürü üyelerinin en fazla uzaklığı (karo). */
const SÜRÜ_YARIÇAPI = 8;
/** Domuz yuvasından bu kadar uzaklaşınca kovalamayı bırakır (karo). */
export const DOMUZ_KOVALAMA = 8;
/** Saldıran domuzun yolu en sık bu aralıkla yenilenir (saniye). */
const YOL_YENİLEME = 0.6;
/** Kaçış yönü kapalıysa denenen sapmalar (radyan). */
const KAÇIŞ_SAPMALARI = [0, 0.5, -0.5, 1, -1, 1.6, -1.6];

/** Hayvanların oyundan ihtiyaç duyduğu her şey. Darbenin sonucunu oyun uygular. */
export interface DoğaOrtamı {
  readonly harita: Harita;
  readonly zaman: number;
  hayvanDarbesi(hayvan: Hayvan, hedef: Birim, miktar: number): void;
}

/** Haritadaki av hayvanlarını ve leşlerini tutar ve günceller. */
export class HayvanYöneticisi {
  readonly hayvanlar: Hayvan[] = [];
  /** Hayvan eklenip çıkarıldıkça artar; görünüm listeyi buna bakarak eşler. */
  sürüm = 0;
  private sonrakiKimlik = 1;
  private sonrakiSürü = 1;
  private readonly rastgele: Rastgele;

  constructor(private readonly harita: Harita) {
    this.rastgele = new Rastgele((harita.tohum ^ 0x4a7f) >>> 0);
  }

  /** Bir karonun çevresine aynı sürüden `adet` hayvan koyar. */
  sürüEkle(tür: HayvanTürü, merkez: KaroKonumu, adet: number): Hayvan[] {
    const sürü = this.sonrakiSürü++;
    const eklenen = hedefleriDağıt(this.harita, merkez, adet).map(
      (k) =>
        new Hayvan(
          this.sonrakiKimlik++,
          tür,
          sürü,
          { x: k.x + 0.5, z: k.z + 0.5 },
          this.rastgele.aralık(0, OTLAMA_BEKLEMESİ[1]),
        ),
    );
    for (const h of eklenen) h.yön = this.rastgele.aralık(0, Math.PI * 2);
    this.hayvanlar.push(...eklenen);
    this.sürüm++;
    return eklenen;
  }

  /** Haritanın üretim sırasında belirlediği yerlere hayvanları koyar. */
  haritadanKur(): void {
    for (const yer of this.harita.hayvanYerleri) this.sürüEkle(yer.tür, yer, yer.adet);
  }

  /** Bir köylünün darbesi. Geyik sürüsüyle kaçar, domuz vurana saldırır. */
  vur(ortam: DoğaOrtamı, hayvan: Hayvan, saldıran: Birim, miktar: number): void {
    if (!hayvan.canlı || hayvan.kaldırıldı) return;
    hayvan.can -= miktar;
    hayvan.sonHasar = ortam.zaman;
    if (hayvan.tür === "geyik") this.sürüyüKaçır(hayvan, saldıran);
    if (hayvan.can <= 0) {
      this.öldür(ortam, hayvan);
      return;
    }
    if (hayvan.tür === "domuz" && hayvan.durum !== "saldırıyor") {
      hayvan.durum = "saldırıyor";
      hayvan.hedef = saldıran;
      hayvan.bekleme = 0;
      hayvan.dur();
    }
  }

  /** Leşten en fazla `istenen` kadar yiyecek alır; alınan miktarı döndürür. */
  leştenAl(hayvan: Hayvan, istenen: number): number {
    if (hayvan.canlı || hayvan.kaldırıldı) return 0;
    const alınan = Math.min(istenen, hayvan.kalanYiyecek);
    hayvan.kalanYiyecek -= alınan;
    return alınan;
  }

  güncelle(ortam: DoğaOrtamı, dt: number): void {
    for (let i = this.hayvanlar.length - 1; i >= 0; i--) {
      const h = this.hayvanlar[i]!;
      if (h.saldırıSayacı > 0) h.saldırıSayacı -= dt;
      switch (h.durum) {
        case "leş":
          if (h.kalanYiyecek <= 0) {
            h.kaldırıldı = true;
            this.hayvanlar.splice(i, 1);
            this.sürüm++;
          }
          break;
        case "kaçıyor":
          h.ilerle(dt);
          if (!h.hareketEdiyorMu) {
            h.durum = "otluyor";
            h.bekleme = this.rastgele.aralık(2, 5);
          }
          break;
        case "otluyor":
          this.otla(h, dt);
          break;
        case "saldırıyor":
          this.saldır(ortam, h, dt);
          break;
      }
    }
  }

  private öldür(ortam: DoğaOrtamı, hayvan: Hayvan): void {
    hayvan.can = 0;
    hayvan.durum = "leş";
    hayvan.kalanYiyecek = hayvan.bilgi.yiyecek;
    hayvan.hedef = null;
    hayvan.ölümZamanı = ortam.zaman;
    hayvan.dur();
  }

  private otla(h: Hayvan, dt: number): void {
    if (h.hareketEdiyorMu) {
      h.ilerle(dt);
      return;
    }
    h.bekleme -= dt;
    if (h.bekleme > 0) return;
    h.bekleme = this.rastgele.aralık(OTLAMA_BEKLEMESİ[0], OTLAMA_BEKLEMESİ[1]);
    const açı = this.rastgele.aralık(0, Math.PI * 2);
    const r = this.rastgele.aralık(0.5, OTLAMA_YARIÇAPI);
    const hedef = { x: h.yuva.x + Math.cos(açı) * r, z: h.yuva.z + Math.sin(açı) * r };
    if (!this.harita.geçilebilirMi(Math.floor(hedef.x), Math.floor(hedef.z))) return;
    if (!doğruAçıkMı(this.harita, h, hedef)) return;
    h.yol.push(hedef);
    h.hız = h.bilgi.yürüme;
  }

  /** Vurulan geyiğin çevresindeki sürü üyeleri saldırgandan uzağa kaçar. */
  private sürüyüKaçır(vurulan: Hayvan, saldıran: Birim): void {
    for (const h of this.hayvanlar) {
      if (h.sürü !== vurulan.sürü || !h.canlı) continue;
      if (Math.hypot(h.x - vurulan.x, h.z - vurulan.z) > SÜRÜ_YARIÇAPI) continue;
      const açı = Math.atan2(h.z - saldıran.z, h.x - saldıran.x);
      const uzaklık = this.rastgele.aralık(KAÇIŞ_UZAKLIĞI[0], KAÇIŞ_UZAKLIĞI[1]);
      for (const sapma of KAÇIŞ_SAPMALARI) {
        const hedef = {
          x: h.x + Math.cos(açı + sapma) * uzaklık,
          z: h.z + Math.sin(açı + sapma) * uzaklık,
        };
        if (!this.harita.geçilebilirMi(Math.floor(hedef.x), Math.floor(hedef.z))) continue;
        if (!doğruAçıkMı(this.harita, h, hedef)) continue;
        h.dur();
        h.yol.push(hedef);
        h.hız = h.bilgi.koşma;
        h.durum = "kaçıyor";
        h.yuva = { x: hedef.x, z: hedef.z };
        break;
      }
    }
  }

  /** Domuz kendisine vurana koşar ve onu ısırır; çok uzaklaşınca ya da hedef ölünce bırakır. */
  private saldır(ortam: DoğaOrtamı, h: Hayvan, dt: number): void {
    const hedef = h.hedef;
    if (
      !hedef ||
      !hedef.canlı ||
      hedef.sığınak ||
      Math.hypot(h.x - h.yuva.x, h.z - h.yuva.z) > DOMUZ_KOVALAMA
    ) {
      this.eveDön(h);
      return;
    }
    const boşluk = Math.hypot(hedef.x - h.x, hedef.z - h.z) - HAYVAN_YARIÇAPI - BİRİM_YARIÇAPI;
    if (boşluk <= YAKIN_MENZİL) {
      h.dur();
      h.yön = Math.atan2(hedef.x - h.x, hedef.z - h.z);
      if (h.saldırıSayacı > 0) return;
      h.saldırıSayacı = h.bilgi.aralık;
      ortam.hayvanDarbesi(h, hedef, h.bilgi.saldırı);
      return;
    }
    h.bekleme -= dt;
    if (h.hareketEdiyorMu && h.bekleme > 0) {
      h.ilerle(dt);
      return;
    }
    h.bekleme = YOL_YENİLEME;
    h.hız = h.bilgi.koşma;
    h.dur();
    if (doğruAçıkMı(this.harita, h, hedef)) {
      h.yol.push({ x: hedef.x, z: hedef.z });
    } else if (yolBütçesiVarMı()) {
      const yol = yolBul(this.harita, h.karo, hedef.karo);
      if (yol) {
        const noktalar = yol.map((k) => ({ x: k.x + 0.5, z: k.z + 0.5 }));
        h.yol.push(...yoluDüzleştir(this.harita, h, noktalar));
      }
    }
    h.ilerle(dt);
  }

  /** Domuz kovalamayı bırakır ve bulunduğu yerde yeniden otlamaya başlar. */
  private eveDön(h: Hayvan): void {
    h.durum = "otluyor";
    h.hedef = null;
    h.dur();
    // Yuvaya düz yol açıksa oraya yürür; değilse olduğu yer yeni yuvası olur.
    if (doğruAçıkMı(this.harita, h, h.yuva)) {
      h.yol.push({ x: h.yuva.x, z: h.yuva.z });
      h.hız = h.bilgi.yürüme * 2;
    } else {
      h.yuva = { x: h.x, z: h.z };
    }
    h.bekleme = this.rastgele.aralık(OTLAMA_BEKLEMESİ[0], OTLAMA_BEKLEMESİ[1]);
  }
}
