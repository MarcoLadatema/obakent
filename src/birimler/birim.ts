import type { BeyÖzelliği } from "./bey";
import type { Harita, KaroKonumu } from "../dünya/harita";
import type { KaynakCinsi } from "../ekonomi/kaynak";
import type { KurmaGörevi } from "../binalar/kurma";
import type { KöprüGörevi } from "../binalar/köprüKurma";
import type { ToplamaGörevi } from "../ekonomi/toplama";
import type { BeklemeGörevi } from "../oyun/toplanmaAlanı";
import type { ElçiGörevi } from "../köyler/elçi";
import type { KervanGörevi } from "../köyler/kervan";
import type { SaldırıGörevi } from "../savaş/savaş";
import type { Bina } from "../binalar/bina";
import type { SığınmaGörevi } from "../oyun/sığınma";
import type { KaynakYıkmaGörevi } from "../savaş/kaynakYıkma";
import { BİRİM_BİLGİSİ, type BirimBilgisi } from "./birimBilgisi";

export type BirimTürü =
  "köylü" | "kervan" | "mızraklı" | "okçu" | "atlı" | "kılıçlı" | "şövalye" | "mancınık" | "bey";

/** 0: oyuncu, 1: rakip. */
export type Takım = 0 | 1;

export interface DünyaNoktası {
  x: number;
  z: number;
}

/**
 * Askerin yarıda kalan yürüyüşü. Saldırarak yürüyen asker yolda gördüğü
 * düşmanla savaşır; yürürken vurulan asker karşılık verir. Savaş bitince
 * ikisi de buraya yürümeye devam eder.
 */
export interface Yürüyüş {
  x: number;
  z: number;
  /** Saldırarak yürü komutu: yolda gördüğü düşmana da saldırır. */
  saldırarak: boolean;
}

/** Bir birimin süren işi. */
export type Görev =
  | ToplamaGörevi
  | KurmaGörevi
  | KöprüGörevi
  | BeklemeGörevi
  | SaldırıGörevi
  | ElçiGörevi
  | KervanGörevi
  | SığınmaGörevi
  | KaynakYıkmaGörevi;

/** Askerden darbe alan köylünün kaçışı; süre dolunca eski işine döner. */
export interface Kaçış {
  kalan: number;
  önceki: Görev | null;
}

/** Bir köylünün sırtındaki kaynak. */
export interface Yük {
  cins: KaynakCinsi;
  miktar: number;
}

/** Birimin dünyadaki gövde yarıçapı; çarpışma ve itişme için kullanılır. */
export const BİRİM_YARIÇAPI = 0.28;

/**
 * Bir birimin oyun mantığındaki hâli. Çizimden habersizdir; görünüm
 * katmanı her karede bu veriyi okuyup modeli yerleştirir.
 */
export class Birim {
  /** Dünya koordinatında konum. */
  x: number;
  z: number;
  /** Bakış yönü (radyan, y ekseni etrafında). */
  yön = 0;
  can: number;
  /** Sonraki darbeye kalan süre; saldırmıyorken de geri sayar. */
  saldırıSayacı = 0;
  /** Boştaki askerin düşman taraması için sayaç. */
  taramaSayacı = 0;
  /** En son hasar aldığı oyun zamanı (saniye); can çubuğu buna bakar. */
  sonHasar = -Infinity;
  kaçış: Kaçış | null = null;
  /** Sıradaki ara noktalar; boşsa birim duruyordur. */
  private yol: DünyaNoktası[] = [];
  /** Köylünün süren işi (toplama ya da kurma); boşsa köylü boştadır ya da yalnızca yürüyordur. */
  görev: Görev | null = null;
  taşınan: Yük | null = null;
  /**
   * Oyuncu bu birimi bilerek bir yere yürüttü: varınca orada bekler,
   * toplanma alanına dönmez. Birime iş verilince kalkar.
   */
  yerindeBekle = false;
  /** İşsiz ve hareketsiz geçen süre; toplanma alanına gitmeden önce beklenir. */
  boştaSüre = 0;
  /** Oyundan çıkarılınca (ölünce) `false` olur; eski başvurular bunu denetler. */
  canlı = true;
  /** Bu birime saldıran yakın dövüşçü sayısı; her karenin başında yeniden sayılır. */
  yakınSaldırgan = 0;
  /** Savaş bitince sürdürülecek yürüyüş; yoksa `null`. */
  yürüyüş: Yürüyüş | null = null;
  /** Yakındaki dostları yardıma çağırmadan önce beklenecek süre (saniye). */
  yardımSayacı = 0;
  /**
   * İçine sığındığı oba ya da kale. Sığınaktaki birim görünmez, seçilemez,
   * vurulamaz ve yürümez; nüfusta sayılır.
   */
  sığınak: Bina | null = null;
  /**
   * Türün tablosundaki değerler yerine geçen bilgi: beyin çağa ve
   * özelliklere göre değişen değerleri. Yoksa tablo kullanılır.
   */
  özelBilgi: BirimBilgisi | null = null;
  /** Beyin tarafının seçtiği özellikler; bey değilse `null`. */
  beyÖzellikleri: ReadonlySet<BeyÖzelliği> | null = null;

  constructor(
    readonly kimlik: number,
    readonly tür: BirimTürü,
    readonly takım: Takım,
    konum: DünyaNoktası,
  ) {
    this.x = konum.x;
    this.z = konum.z;
    this.can = BİRİM_BİLGİSİ[tür].can;
  }

  get bilgi(): BirimBilgisi {
    return this.özelBilgi ?? BİRİM_BİLGİSİ[this.tür];
  }

  /** Saniyede yürüdüğü karo. */
  get hız(): number {
    return this.bilgi.hız;
  }

  /** Dünyada mı (sığınakta değil)? Görülür, seçilir ve vurulur. */
  get dışarıda(): boolean {
    return this.sığınak === null;
  }

  /**
   * Yürü komutu verilmiş ama yolu henüz aranmamış birimin varış karosu.
   * Karenin yol bütçesi bitince yol sonraki karelerde aranır; bu arada birim
   * yürüyor sayılır ki boşta görünmesin.
   */
  bekleyenVarış: KaroKonumu | null = null;

  get hareketEdiyorMu(): boolean {
    return this.yol.length > 0 || this.bekleyenVarış !== null;
  }

  get karo(): KaroKonumu {
    return { x: Math.floor(this.x), z: Math.floor(this.z) };
  }

  /**
   * Bulunmuş bir karo yolunu düzleştirip birime verir. `varış` verilirse son
   * karonun merkezi yerine o noktada durulur (ör. kaynağın hemen dibinde).
   */
  yolAta(harita: Harita, karoYolu: KaroKonumu[], varış?: DünyaNoktası): void {
    const noktalar = karoYolu.map((k) => ({ x: k.x + 0.5, z: k.z + 0.5 }));
    if (varış) {
      if (noktalar.length > 0) noktalar[noktalar.length - 1] = { ...varış };
      else noktalar.push({ ...varış });
    }
    this.yol = yoluDüzleştir(harita, { x: this.x, z: this.z }, noktalar, this.takım);
    this.bekleyenVarış = null;
  }

  /** Yürüyorsa sıradaki ara nokta (yeni nesne oluşturmaz); duruyorsa `null`. */
  get sıradakiNokta(): Readonly<DünyaNoktası> | null {
    return this.yol[0] ?? null;
  }

  /** Yürüyorsa sıradaki ara noktaya doğru birim vektör; duruyorsa `null`. */
  get gidişYönü(): DünyaNoktası | null {
    const hedef = this.yol[0];
    if (!hedef) return null;
    const dx = hedef.x - this.x;
    const dz = hedef.z - this.z;
    const uzunluk = Math.hypot(dx, dz);
    return uzunluk > 1e-4 ? { x: dx / uzunluk, z: dz / uzunluk } : null;
  }

  /** Sıradaki ara noktaya kalan düz mesafe; duruyorsa 0. */
  get sıradakiNoktayaUzaklık(): number {
    const hedef = this.yol[0];
    return hedef ? Math.hypot(hedef.x - this.x, hedef.z - this.z) : 0;
  }

  dur(): void {
    this.yol = [];
    this.bekleyenVarış = null;
  }

  /**
   * Birimi yolu boyunca ilerletir. `harita` verilirse ara noktalar esnek
   * geçilir: birim bir ara noktanın yakınına geldiğinde ya da sonraki
   * noktayı engelsiz görebildiğinde o ara noktayı atlar. Böylece aynı köşe
   * noktasından geçen bir grubun itilen üyeleri, noktaya tam basmak için
   * onun etrafında dönmez. Son nokta (varış) her zaman tam olarak yürünür.
   */
  güncelle(dt: number, harita?: Harita): void {
    if (harita) this.araNoktalarıAtla(harita);
    let kalanMesafe = this.hız * dt;
    // Sığ geçitte su bacaklara gelir; birim yavaşlar.
    if (harita && harita.arazi(Math.floor(this.x), Math.floor(this.z)) === "sığ") {
      kalanMesafe *= SIĞ_HIZI;
    }
    while (kalanMesafe > 0 && this.yol.length > 0) {
      const hedef = this.yol[0]!;
      const dx = hedef.x - this.x;
      const dz = hedef.z - this.z;
      const mesafe = Math.hypot(dx, dz);
      if (mesafe > 1e-4) this.yön = Math.atan2(dx, dz);

      if (mesafe <= kalanMesafe) {
        this.x = hedef.x;
        this.z = hedef.z;
        kalanMesafe -= mesafe;
        this.yol.shift();
      } else {
        this.x += (dx / mesafe) * kalanMesafe;
        this.z += (dz / mesafe) * kalanMesafe;
        kalanMesafe = 0;
      }
    }
  }

  private araNoktalarıAtla(harita: Harita): void {
    while (this.yol.length >= 2) {
      const ara = this.yol[0]!;
      const sonraki = this.yol[1]!;
      const yakın = Math.hypot(ara.x - this.x, ara.z - this.z) < ARA_NOKTA_PAYI;
      if (!yakın && !doğruAçıkMı(harita, this, sonraki, this.takım)) return;
      this.yol.shift();
    }
  }

  /** Kalan yol, bulunduğu yerden itibaren yeni kapanan bir karodan geçiyor mu? */
  yoluKesildiMi(harita: Harita): boolean {
    let önceki: DünyaNoktası = { x: this.x, z: this.z };
    for (const nokta of this.yol) {
      if (!doğruAçıkMı(harita, önceki, nokta, this.takım)) return true;
      önceki = nokta;
    }
    return false;
  }

  /** Yolun son noktası (varış); duruyorsa `null`. */
  get varışNoktası(): DünyaNoktası | null {
    return this.yol[this.yol.length - 1] ?? null;
  }

  /** Gittiği yer: yolun sonu ya da yolu henüz aranmamış varış karosunun ortası. */
  get gidilenYer(): DünyaNoktası | null {
    const v = this.bekleyenVarış;
    return this.varışNoktası ?? (v ? { x: v.x + 0.5, z: v.z + 0.5 } : null);
  }
}

/** Sığ geçitte yürüme hızının oranı. */
export const SIĞ_HIZI = 0.6;

/** Birim bir ara noktaya bu kadar yaklaşınca onu geçmiş sayılır. */
const ARA_NOKTA_PAYI = 0.45;

/**
 * Karo yolundaki gereksiz ara noktaları atar (ip çekme / string pulling).
 * A*'ın ızgaraya bağlı zikzakları yerine birimler düz çizgilerle yürür.
 */
export function yoluDüzleştir(
  harita: Harita,
  başlangıç: DünyaNoktası,
  noktalar: DünyaNoktası[],
  takım = -1,
): DünyaNoktası[] {
  if (noktalar.length <= 1) return noktalar;
  const sonuç: DünyaNoktası[] = [];
  let çıpa = başlangıç;
  let i = 0;
  while (i < noktalar.length) {
    // Çıpadan görülebilen en uzak noktayı bul.
    let enUzak = i;
    for (let j = noktalar.length - 1; j > i; j--) {
      if (doğruAçıkMı(harita, çıpa, noktalar[j]!, takım)) {
        enUzak = j;
        break;
      }
    }
    const nokta = noktalar[enUzak]!;
    sonuç.push(nokta);
    çıpa = nokta;
    i = enUzak + 1;
  }
  return sonuç;
}

/**
 * İki nokta arasındaki doğru, birimin gövde genişliği hesaba katılarak
 * yalnızca geçilebilir karolardan mı geçiyor?
 */
export function doğruAçıkMı(harita: Harita, a: DünyaNoktası, b: DünyaNoktası, takım = -1): boolean {
  const uzunluk = Math.hypot(b.x - a.x, b.z - a.z);
  const adım = 0.2;
  const adımSayısı = Math.max(1, Math.ceil(uzunluk / adım));
  // Doğruya dik yönde, gövde yarıçapı kadar iki yana da bakılır.
  const nx = uzunluk > 0 ? -(b.z - a.z) / uzunluk : 0;
  const nz = uzunluk > 0 ? (b.x - a.x) / uzunluk : 0;
  for (let s = 0; s <= adımSayısı; s++) {
    const t = s / adımSayısı;
    const px = a.x + (b.x - a.x) * t;
    const pz = a.z + (b.z - a.z) * t;
    for (const yan of [-BİRİM_YARIÇAPI, 0, BİRİM_YARIÇAPI]) {
      const qx = px + nx * yan;
      const qz = pz + nz * yan;
      if (!harita.geçilebilirMi(Math.floor(qx), Math.floor(qz), takım)) return false;
    }
  }
  return true;
}
