import type { Takım } from "../birimler/birim";
import type { DışArazi, DışKuşak } from "../dünya/dışKuşak";
import type { Arazi, KaynakTürü } from "../dünya/harita";
import { ormanMı, zeminGürültüleri } from "../dünya/haritaÜreteci";
import type { Oyun } from "../oyun/oyun";

/** Küçük haritanın kenar uzunluğu (CSS pikseli). */
const BOYUT = 190;
/** Kaç saniyede bir yeniden çizildiği; birim noktaları için saniyede 10 kare yeter. */
const ÇİZİM_ARALIĞI = 0.1;

const ARAZİ_RENKLERİ: Record<Arazi, [number, number, number]> = {
  çimen: [140, 207, 101],
  kum: [241, 220, 156],
  su: [91, 159, 194],
  sığ: [150, 205, 222],
};
/** Haritanın dışındaki kuşağın renkleri; küçük harita hiçbir açıda boş köşe göstermez. */
const DIŞ_RENKLER: Record<DışArazi, [number, number, number]> = {
  su: [91, 159, 194],
  kum: [241, 220, 156],
  çimen: [140, 207, 101],
  kaya: [150, 143, 130],
  kar: [240, 242, 244],
};
/** Harita dışına tıklanınca nokta kenardan bu kadar içeri çekilir (karo). */
const KENAR_İÇİ = 0.01;
/** Oynanabilir alanın sınır çizgisi; kalınlığı karo cinsindendir. */
const SINIR_RENGİ = "rgb(216 53 42)";
const SINIR_KALINLIĞI = 0.9;
/** Bundan yüksek yamaçlarda orman çizilmez; sahnedeki kuşakla aynı sınır. */
const AĞAÇ_SINIRI = 3;
const KÖPRÜ_RENGİ: [number, number, number] = [150, 105, 65];
const KAYNAK_RENKLERİ: Record<KaynakTürü, [number, number, number]> = {
  ağaç: [47, 122, 58],
  taş: [150, 150, 160],
  çalı: [200, 70, 80],
  altın: [240, 190, 60],
};
const TAKIM_RENKLERİ: Record<Takım, [number, number, number]> = {
  0: [61, 123, 224],
  1: [224, 80, 61],
};
/** Tarafsız ve teslim olmuş köyün rengi; sahibi olan köy takım rengiyle, kenarlı çizilir. */
const KÖY_RENGİ = "rgb(236 236 228)";
const KÖY_KENARI = "rgb(60 50 40)";
/** Çizimde kullanılan renk yazıları bir kez oluşturulur, her karede yeniden yazılmaz. */
const TAKIM_STİLLERİ: Record<Takım, { tam: string; yarım: string }> = {
  0: { tam: "rgb(61 123 224)", yarım: "rgb(61 123 224 / 0.5)" },
  1: { tam: "rgb(224 80 61)", yarım: "rgb(224 80 61 / 0.5)" },
};

/** Küçük haritanın oyundan ve kameradan istedikleri. */
export interface KüçükHaritaBağlantısı {
  /** Kameranın yatay açısı; küçük harita kamerayla birlikte döner. */
  kameraAçısı(): number;
  /** Kameranın gördüğü zemin alanının dört köşesi (dünya koordinatı). */
  görüşAlanı(): { x: number; z: number }[];
  /** Sol tık ya da sürükleme: kamerayı oraya götür. */
  kamerayıTaşı(x: number, z: number): void;
  /** Sağ tık: seçili birimlere oraya komut ver. */
  komutVer(x: number, z: number): void;
}

const HAYVAN_RENGİ = "#e8c79a";

/**
 * Sağ üst köşedeki küçük harita. Araziyi, kaynakları, sahipli bölgeleri,
 * binaları, birimleri ve kameranın gördüğü alanı gösterir. Kamera dönünce
 * küçük harita da döner: haritada "yukarı" her zaman ekrandaki "ileri"dir.
 */
export class KüçükHarita {
  private readonly tuval: HTMLCanvasElement;
  private readonly çizim: CanvasRenderingContext2D;
  /**
   * Arazi, kaynak ve bölge katmanı; yalnızca değişince yeniden boyanır. Haritanın
   * çevresindeki kuşağı da taşır: dönen haritanın köşeleri boş kalmaz.
   */
  private readonly zemin: HTMLCanvasElement;
  private readonly zeminResmi: ImageData;
  /** Zemin katmanında haritanın çevresine bırakılan kuşağın genişliği (karo). */
  private readonly pay: number;
  private zeminEskidi = true;
  private sonBölgeSahipleri: readonly (Takım | null)[] | null = null;
  private sonGeçitSürümü = -1;
  /** Dönüşüm matrisi; yalnızca kamera dönünce yeniden hesaplanır. */
  private matrisÖnbelleği: DOMMatrix | null = null;
  private matrisAçısı = NaN;
  private sayaç = ÇİZİM_ARALIĞI;
  private sürükleyen: number | null = null;

  constructor(
    private readonly oyun: Oyun,
    dışKuşak: DışKuşak,
    private readonly bağlantı: KüçükHaritaBağlantısı,
  ) {
    const tuval = document.getElementById("küçük-harita");
    if (!(tuval instanceof HTMLCanvasElement)) throw new Error("#küçük-harita bulunamadı.");
    this.tuval = tuval;
    const oran = Math.min(window.devicePixelRatio || 1, 2);
    tuval.width = BOYUT * oran;
    tuval.height = BOYUT * oran;
    this.çizim = tuval.getContext("2d")!;

    const { harita } = oyun;
    // Harita 45 derece dönükken tuvalin köşeleri haritanın kenarından yarı boyunun
    // (√2 − 1) katı kadar dışarı taşar; pay bunu rahatça karşılar.
    this.pay = Math.min(
      dışKuşak.pay,
      Math.ceil(Math.max(harita.genişlik, harita.derinlik) / 2) + 2,
    );
    this.zemin = document.createElement("canvas");
    this.zemin.width = harita.genişlik + this.pay * 2;
    this.zemin.height = harita.derinlik + this.pay * 2;
    this.zeminResmi = new ImageData(this.zemin.width, this.zemin.height);
    this.kuşağıBoya(dışKuşak);
    harita.kaynakDeğişince((_x, _z, kalan) => {
      if (kalan === 0) this.zeminEskidi = true;
    });

    tuval.addEventListener("pointerdown", (o) => {
      if (this.sürükleyen !== null) return;
      o.preventDefault();
      const nokta = this.dünyaNoktası(o.clientX, o.clientY);
      if (!nokta) return;
      if (o.button === 2) {
        this.bağlantı.komutVer(nokta.x, nokta.z);
        return;
      }
      if (o.button !== 0) return;
      this.sürükleyen = o.pointerId;
      tuval.setPointerCapture(o.pointerId);
      this.bağlantı.kamerayıTaşı(nokta.x, nokta.z);
    });
    tuval.addEventListener("pointermove", (o) => {
      if (this.sürükleyen !== o.pointerId) return;
      const nokta = this.dünyaNoktası(o.clientX, o.clientY);
      if (nokta) this.bağlantı.kamerayıTaşı(nokta.x, nokta.z);
    });
    const bitir = (o: PointerEvent) => {
      if (this.sürükleyen === o.pointerId) this.sürükleyen = null;
    };
    tuval.addEventListener("pointerup", bitir);
    tuval.addEventListener("pointercancel", bitir);
    tuval.addEventListener("lostpointercapture", bitir);
  }

  güncelle(dt: number): void {
    this.sayaç += dt;
    if (this.sayaç < ÇİZİM_ARALIĞI && this.sürükleyen === null) return;
    this.sayaç = 0;
    // Küçültülmüş harita çizilmez.
    if (this.tuval.classList.contains("küçültülmüş")) return;

    // Oyun, binalar değişmedikçe aynı sahipler dizisini verir.
    const sahipler = this.oyun.bölgeSahipleri();
    if (sahipler !== this.sonBölgeSahipleri) {
      this.sonBölgeSahipleri = sahipler;
      this.zeminEskidi = true;
    }
    if (this.oyun.harita.geçitSürümü !== this.sonGeçitSürümü) {
      this.sonGeçitSürümü = this.oyun.harita.geçitSürümü;
      this.zeminEskidi = true;
    }
    if (this.zeminEskidi) this.zeminiBoya();
    this.çiz();
  }

  /** Haritanın çevresindeki kuşak bir kez boyanır; harita içi `zeminiBoya` ile yenilenir. */
  private kuşağıBoya(kuşak: DışKuşak): void {
    const { harita } = this.oyun;
    const resim = this.zeminResmi;
    const p = this.pay;
    const orman = zeminGürültüleri(harita.tohum).orman;
    for (let z = -p; z < harita.derinlik + p; z++) {
      for (let x = -p; x < harita.genişlik + p; x++) {
        if (harita.içindeMi(x, z)) continue;
        const arazi = kuşak.arazi(x, z);
        // Ormanlar haritadaki ağaç rengiyle çizilir; sınırın iki yanı aynı görünür.
        const ağaçlı =
          arazi === "çimen" && kuşak.yükseklik(x, z) <= AĞAÇ_SINIRI && ormanMı(orman, x, z);
        const [r, g, b] = ağaçlı ? KAYNAK_RENKLERİ.ağaç : DIŞ_RENKLER[arazi];
        // Yükseldikçe çimen koyulaşır; dağlar küçük haritada da okunur.
        const koyu =
          arazi === "çimen" && !ağaçlı ? Math.max(0.7, 1 - kuşak.yükseklik(x, z) * 0.05) : 1;
        const i = ((z + p) * resim.width + (x + p)) * 4;
        resim.data[i] = r * koyu;
        resim.data[i + 1] = g * koyu;
        resim.data[i + 2] = b * koyu;
        resim.data[i + 3] = 255;
      }
    }
  }

  /** Arazi, kaynaklar, köprüler ve sahipli bölgelerin hafif renk tonu. */
  private zeminiBoya(): void {
    this.zeminEskidi = false;
    const { harita } = this.oyun;
    const sahipler = this.oyun.bölgeSahipleri();
    const resim = this.zeminResmi;
    const p = this.pay;
    for (let z = 0; z < harita.derinlik; z++) {
      for (let x = 0; x < harita.genişlik; x++) {
        const kaynak = harita.kaynak(x, z);
        let [r, g, b] = kaynak
          ? KAYNAK_RENKLERİ[kaynak]
          : harita.köprülüMü(x, z)
            ? KÖPRÜ_RENGİ
            : ARAZİ_RENKLERİ[harita.arazi(x, z)];
        const bölge = harita.bölge(x, z);
        const sahip = bölge === null ? null : (sahipler[bölge] ?? null);
        if (sahip !== null && !kaynak) {
          const [tr, tg, tb] = TAKIM_RENKLERİ[sahip];
          r = r * 0.72 + tr * 0.28;
          g = g * 0.72 + tg * 0.28;
          b = b * 0.72 + tb * 0.28;
        }
        const i = ((z + p) * resim.width + (x + p)) * 4;
        resim.data[i] = r;
        resim.data[i + 1] = g;
        resim.data[i + 2] = b;
        resim.data[i + 3] = 255;
      }
    }
    this.zemin.getContext("2d")!.putImageData(resim, 0, 0);
  }

  private çiz(): void {
    const ç = this.çizim;
    const { harita } = this.oyun;
    ç.setTransform(1, 0, 0, 1, 0, 0);
    ç.clearRect(0, 0, this.tuval.width, this.tuval.height);
    this.dönüşümüKur();

    ç.imageSmoothingEnabled = false;
    ç.drawImage(this.zemin, -this.pay, -this.pay);
    // Oynanabilir alanın sınırı: ince kırmızı bir çizgi.
    ç.lineWidth = SINIR_KALINLIĞI;
    ç.strokeStyle = SINIR_RENGİ;
    ç.strokeRect(0, 0, harita.genişlik, harita.derinlik);

    for (const bina of this.oyun.binalar) {
      const stil = TAKIM_STİLLERİ[bina.takım];
      ç.fillStyle = bina.tamamlandı ? stil.tam : stil.yarım;
      ç.fillRect(bina.x - 0.5, bina.z - 0.5, bina.boyut + 1, bina.boyut + 1);
    }
    // Köyler binalardan ayrılsın diye koyu bir kenarla çizilir.
    for (const köy of this.oyun.köyler) {
      ç.fillStyle = KÖY_KENARI;
      ç.fillRect(köy.x - 1, köy.z - 1, köy.boyut + 2, köy.boyut + 2);
      ç.fillStyle = köy.sahip === null || köy.teslim ? KÖY_RENGİ : TAKIM_STİLLERİ[köy.sahip].tam;
      ç.fillRect(köy.x, köy.z, köy.boyut, köy.boyut);
    }
    // Av hayvanları birimlerin altında kalır; yaşayanlar ve leşler aynı renktedir.
    ç.fillStyle = HAYVAN_RENGİ;
    for (const h of this.oyun.hayvanlar) ç.fillRect(h.x - 0.75, h.z - 0.75, 1.5, 1.5);
    for (const birim of this.oyun.birimler) {
      if (birim.sığınak) continue;
      ç.fillStyle = TAKIM_STİLLERİ[birim.takım].tam;
      ç.fillRect(birim.x - 1, birim.z - 1, 2, 2);
    }

    // Kameranın gördüğü alan.
    const alan = this.bağlantı.görüşAlanı();
    if (alan.length === 4) {
      ç.beginPath();
      alan.forEach((n, i) => (i === 0 ? ç.moveTo(n.x, n.z) : ç.lineTo(n.x, n.z)));
      ç.closePath();
      ç.lineWidth = harita.genişlik / 90;
      ç.strokeStyle = "rgb(255 255 255 / 0.9)";
      ç.stroke();
    }
  }

  /**
   * Dünya koordinatından tuval pikseline dönüşüm: harita ortası tuvalin
   * ortasına gelir, kameranın ileri yönü yukarı bakar. Ölçek sabittir: kamera
   * kenarlara dik bakarken harita tuvali tam doldurur; döndükçe haritanın
   * köşeleri tuvalin dışına taşar, tuvalin köşelerinde çevresindeki kuşak görünür.
   */
  private dönüşümüKur(): void {
    const { a, b, c, d, e, f } = this.matris();
    this.çizim.setTransform(a, b, c, d, e, f);
  }

  private matris(): DOMMatrix {
    const açı = this.bağlantı.kameraAçısı();
    if (this.matrisÖnbelleği && açı === this.matrisAçısı) return this.matrisÖnbelleği;
    this.matrisAçısı = açı;
    this.matrisÖnbelleği = this.matrisKur(açı);
    return this.matrisÖnbelleği;
  }

  private matrisKur(açı: number): DOMMatrix {
    const { harita } = this.oyun;
    const kenar = this.tuval.width;
    // Ölçek kameranın açısına bağlı değildir: harita yalnızca döner, büyüyüp küçülmez.
    const ölçek = kenar / Math.max(harita.genişlik, harita.derinlik);
    // Ekranın sağı (cos a, -sin a), ileri (-sin a, -cos a) yönündedir.
    const sağX = Math.cos(açı);
    const sağZ = -Math.sin(açı);
    const ileriX = -Math.sin(açı);
    const ileriZ = -Math.cos(açı);
    // Tuval x'i sağ bileşen, tuval y'si ileri bileşenin tersi.
    const m = new DOMMatrix([sağX * ölçek, -ileriX * ölçek, sağZ * ölçek, -ileriZ * ölçek, 0, 0]);
    const merkez = m.transformPoint({ x: harita.genişlik / 2, y: harita.derinlik / 2 });
    m.e = kenar / 2 - merkez.x;
    m.f = kenar / 2 - merkez.y;
    return m;
  }

  /** Ekrandaki bir noktanın dünya karşılığı; harita dışındaysa en yakın harita noktası. */
  private dünyaNoktası(ekranX: number, ekranY: number): { x: number; z: number } | null {
    const kutu = this.tuval.getBoundingClientRect();
    const px = ((ekranX - kutu.left) / kutu.width) * this.tuval.width;
    const py = ((ekranY - kutu.top) / kutu.height) * this.tuval.height;
    const nokta = this.matris().inverse().transformPoint({ x: px, y: py });
    const { harita } = this.oyun;
    // Üst sınır son karonun içinde kalır: tam kenardaki nokta karoya yuvarlanınca
    // haritanın dışına düşer ve komut sessizce reddedilirdi.
    return {
      x: Math.min(Math.max(nokta.x, 0), harita.genişlik - KENAR_İÇİ),
      z: Math.min(Math.max(nokta.y, 0), harita.derinlik - KENAR_İÇİ),
    };
  }
}
