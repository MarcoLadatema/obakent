import type { Geçit } from "./geçit";

/** Bir karonun zemin türü. `sığ`, nehrin yürünebilen sığ geçididir. */
export type Arazi = "çimen" | "kum" | "su" | "sığ";

/** Köprü tabliyesinin yüksekliği; köprüdeki birimler bunun üstünde yürür. */
export const KÖPRÜ_YÜKSEKLİĞİ = 0.06;

/** Bir karonun üzerinde duran kaynak. Kaynak bulunan karodan geçilemez. */
export type KaynakTürü = "ağaç" | "taş" | "çalı" | "altın";

/** Bir kaynak karosunun başlangıçtaki miktarı. */
export const KAYNAK_MİKTARI: Record<KaynakTürü, number> = {
  ağaç: 80,
  taş: 150,
  çalı: 100,
  altın: 200,
};

export interface KaroKonumu {
  x: number;
  z: number;
}

/** Harita üretilirken belirlenen bir hayvan sürüsünün yeri. */
export interface HayvanYeri {
  tür: "geyik" | "domuz";
  x: number;
  z: number;
  adet: number;
}

/** Hiçbir bölgeye ait olmayan karo (su ya da sığ geçit). */
export const BÖLGE_YOK = 255;

/** Bir karodaki kaynak miktarı değişince çağrılır; `kalan` 0 ise kaynak tükenmiştir. */
export type KaynakDinleyicisi = (x: number, z: number, kalan: number, tür: KaynakTürü) => void;

/**
 * Oyun haritası: karolardan oluşan bir ızgara.
 *
 * Dünya koordinatlarında (x, z) karosu [x, x+1) × [z, z+1) alanını kaplar;
 * merkezi (x + 0.5, z + 0.5) noktasıdır. Bu sınıf yalnızca veriyi tutar,
 * çizimden habersizdir.
 */
export class Harita {
  readonly araziler: Arazi[];
  readonly kaynaklar: (KaynakTürü | null)[];
  readonly kaynakMiktarları: Uint16Array;
  /** Karoyu kaplayan binanın kimliği; 0 ise karoda bina yoktur. */
  readonly binaKimlikleri: Int32Array;
  /**
   * Bina karosunun geçişi: 0 kapalı, 1 herkes geçer (tarla), 2 ve 3 kapı:
   * yalnızca 0. ya da 1. takımın birimleri geçer.
   */
  private readonly yürünebilirBinalar: Uint8Array;
  /**
   * Duvar ailesinden (duvar, kapı, duvar kulesi) bir parçanın sahibi: 0 yok,
   * 1 ve 2 sırasıyla 0. ve 1. takım. Duvar kırma araması buna bakar.
   */
  private readonly duvarlar: Uint8Array;
  /**
   * Binanın oturduğu düzlüğün yüksekliği: kapladığı karoların en yükseği.
   * Zemin basamaklı olduğu için bina en yüksek karoya oturur ki hiçbir yanı
   * toprağa gömülmesin; alçak kalan yanlar görünümde bir kaideyle doldurulur.
   * Tarlanın içinde yürüyen birimler de bu yüksekliğe basar.
   */
  private readonly binaZeminleri: Float32Array;
  /** Karonun üst yüzeyinin yüksekliği; yalnızca görsel çeşitlilik içindir. */
  readonly yükseklikler: Float32Array;
  /** Karonun ait olduğu bölgenin numarası; su karolarında `BÖLGE_YOK`. */
  readonly bölgeler: Uint8Array;
  /** Bölgelerin merkez noktaları (dünya koordinatı); bölge numarası dizideki sırasıdır. */
  readonly bölgeMerkezleri: { x: number; z: number }[] = [];
  readonly başlangıçNoktaları: KaroKonumu[] = [];
  /** Av hayvanlarının maç başındaki yerleri; oyun bunlardan hayvanları kurar. */
  readonly hayvanYerleri: HayvanYeri[] = [];
  /** Nehrin geçitleri: taş köprü, sığ geçitler ve köprü yerleri. */
  readonly geçitler: Geçit[] = [];
  /** Tarafsız köylerin sol alt köşeleri; oyun bunlardan köyleri kurar. */
  readonly köyYerleri: KaroKonumu[] = [];
  /** Karo açık bir köprünün altındaysa 1; su olsa da yürünebilir. */
  readonly köprülü: Uint8Array;
  /** Karonun nehrin hangi yakasında olduğu (0 ya da 1); nehirsiz haritada hep 0. */
  readonly yakalar: Uint8Array;
  /** Bir köprü açıldıkça artar; yürünebilirlikten türeyen bilgiler buna bakar. */
  geçitSürümü = 0;
  private readonly kaynakDinleyicileri: KaynakDinleyicisi[] = [];

  constructor(
    readonly genişlik: number,
    readonly derinlik: number,
    readonly tohum: number,
  ) {
    const adet = genişlik * derinlik;
    this.araziler = new Array<Arazi>(adet).fill("çimen");
    this.kaynaklar = new Array<KaynakTürü | null>(adet).fill(null);
    this.kaynakMiktarları = new Uint16Array(adet);
    this.binaKimlikleri = new Int32Array(adet);
    this.yürünebilirBinalar = new Uint8Array(adet);
    this.duvarlar = new Uint8Array(adet);
    this.binaZeminleri = new Float32Array(adet);
    this.yükseklikler = new Float32Array(adet);
    this.bölgeler = new Uint8Array(adet).fill(BÖLGE_YOK);
    this.köprülü = new Uint8Array(adet);
    this.yakalar = new Uint8Array(adet);
  }

  /** Karo kuru toprak mı (çimen ya da kum)? Bina ve bölge yalnızca burada olur. */
  karaMı(x: number, z: number): boolean {
    if (!this.içindeMi(x, z)) return false;
    const a = this.araziler[this.indeks(x, z)];
    return a === "çimen" || a === "kum";
  }

  köprülüMü(x: number, z: number): boolean {
    return this.içindeMi(x, z) && this.köprülü[this.indeks(x, z)] === 1;
  }

  /** Biten köprünün sudaki karolarını yürünebilir yapar. */
  köprüyüAç(geçit: Geçit): void {
    this.köprüYaz(geçit, 1);
  }

  /** Çöken köprünün sudaki karoları yeniden geçilemez olur. */
  köprüyüKapat(geçit: Geçit): void {
    this.köprüYaz(geçit, 0);
  }

  private köprüYaz(geçit: Geçit, değer: 0 | 1): void {
    for (let z = geçit.z0; z <= geçit.z1; z++) {
      for (let x = geçit.x0; x <= geçit.x1; x++) {
        if (this.arazi(x, z) === "su") this.köprülü[this.indeks(x, z)] = değer;
      }
    }
    this.geçitSürümü++;
  }

  get bölgeSayısı(): number {
    return this.bölgeMerkezleri.length;
  }

  /** Karonun bölgesi; harita dışında ya da suda `null`. */
  bölge(x: number, z: number): number | null {
    if (!this.içindeMi(x, z)) return null;
    const b = this.bölgeler[this.indeks(x, z)] ?? BÖLGE_YOK;
    return b === BÖLGE_YOK ? null : b;
  }

  indeks(x: number, z: number): number {
    return z * this.genişlik + x;
  }

  içindeMi(x: number, z: number): boolean {
    return x >= 0 && z >= 0 && x < this.genişlik && z < this.derinlik;
  }

  arazi(x: number, z: number): Arazi {
    return this.araziler[this.indeks(x, z)] ?? "su";
  }

  kaynak(x: number, z: number): KaynakTürü | null {
    if (!this.içindeMi(x, z)) return null;
    return this.kaynaklar[this.indeks(x, z)] ?? null;
  }

  kaynakMiktarı(x: number, z: number): number {
    if (!this.içindeMi(x, z)) return 0;
    return this.kaynakMiktarları[this.indeks(x, z)] ?? 0;
  }

  /** Karoya tam miktarıyla bir kaynak koyar. */
  kaynakYerleştir(x: number, z: number, tür: KaynakTürü): void {
    const i = this.indeks(x, z);
    this.kaynaklar[i] = tür;
    this.kaynakMiktarları[i] = KAYNAK_MİKTARI[tür];
  }

  /**
   * Karodaki kaynaktan en fazla `istenen` kadar alır ve alınan miktarı döndürür.
   * Kaynak biterse karo boşalır ve yürünebilir hâle gelir.
   */
  kaynaktanAl(x: number, z: number, istenen: number): number {
    const tür = this.kaynak(x, z);
    if (tür === null) return 0;
    const i = this.indeks(x, z);
    const mevcut = this.kaynakMiktarları[i] ?? 0;
    const alınan = Math.min(mevcut, istenen);
    const kalan = mevcut - alınan;
    this.kaynakMiktarları[i] = kalan;
    if (kalan === 0) this.kaynaklar[i] = null;
    for (const dinleyici of this.kaynakDinleyicileri) dinleyici(x, z, kalan, tür);
    return alınan;
  }

  kaynakDeğişince(dinleyici: KaynakDinleyicisi): void {
    this.kaynakDinleyicileri.push(dinleyici);
  }

  /**
   * Karodaki bina üstünde yürünebilen bir bina mı (tarla)? Böyle bir bina
   * yerleşimde engeldir ama birimler üstünden geçer.
   */
  yürünebilirBinaMı(x: number, z: number): boolean {
    if (!this.içindeMi(x, z)) return false;
    return this.yürünebilirBinalar[this.indeks(x, z)] === 1;
  }

  /** Karodaki duvar parçasının takımı; duvar yoksa -1. */
  duvarTakımı(x: number, z: number): number {
    if (!this.içindeMi(x, z)) return -1;
    return (this.duvarlar[this.indeks(x, z)] ?? 0) - 1;
  }

  /**
   * Karoyu bir duvar parçası olarak işaretler (`takım` -1 ise kaldırır) ve
   * kapıysa yalnızca o takıma açar.
   */
  duvarİşaretle(x: number, z: number, takım: number, kapı: boolean): void {
    const i = this.indeks(x, z);
    this.duvarlar[i] = takım + 1;
    this.yürünebilirBinalar[i] = kapı && takım >= 0 ? 2 + takım : 0;
  }

  binaKimliği(x: number, z: number): number {
    if (!this.içindeMi(x, z)) return 0;
    return this.binaKimlikleri[this.indeks(x, z)] ?? 0;
  }

  /**
   * Sol alt köşesi (x, z) olan kare alanı bir binaya ayırır. `yürünebilir`
   * binanın (tarla) üstünden birimler geçer.
   */
  binaYerleştir(kimlik: number, x: number, z: number, boyut: number, yürünebilir = false): void {
    const düzlük = this.alanınEnYükseği(x, z, boyut);
    for (let dz = 0; dz < boyut; dz++) {
      for (let dx = 0; dx < boyut; dx++) {
        const i = this.indeks(x + dx, z + dz);
        this.binaKimlikleri[i] = kimlik;
        this.yürünebilirBinalar[i] = yürünebilir ? 1 : 0;
        this.duvarlar[i] = 0;
        this.binaZeminleri[i] = düzlük;
      }
    }
  }

  /** Sol alt köşesi (x, z) olan kare alanın en yüksek karosu; bina buna oturur. */
  alanınEnYükseği(x: number, z: number, boyut: number): number {
    let enYüksek = -Infinity;
    for (let dz = 0; dz < boyut; dz++) {
      for (let dx = 0; dx < boyut; dx++) {
        if (this.içindeMi(x + dx, z + dz))
          enYüksek = Math.max(enYüksek, this.yükseklik(x + dx, z + dz));
      }
    }
    return Number.isFinite(enYüksek) ? enYüksek : 0;
  }

  /** Sol alt köşesi (x, z) olan kare alanın en alçak karosu; kaidenin dibi. */
  alanınEnAlçağı(x: number, z: number, boyut: number): number {
    let enAlçak = Infinity;
    for (let dz = 0; dz < boyut; dz++) {
      for (let dx = 0; dx < boyut; dx++) {
        if (this.içindeMi(x + dx, z + dz))
          enAlçak = Math.min(enAlçak, this.yükseklik(x + dx, z + dz));
      }
    }
    return Number.isFinite(enAlçak) ? enAlçak : 0;
  }

  /** Bir binanın kapladığı alanı boşaltır. */
  binaKaldır(kimlik: number): void {
    for (let i = 0; i < this.binaKimlikleri.length; i++) {
      if (this.binaKimlikleri[i] === kimlik) {
        this.binaKimlikleri[i] = 0;
        this.yürünebilirBinalar[i] = 0;
        this.duvarlar[i] = 0;
      }
    }
  }

  yükseklik(x: number, z: number): number {
    return this.yükseklikler[this.indeks(x, z)] ?? 0;
  }

  /**
   * Bir birim bu karoya basabilir mi? `takım` verilirse o takımın kapıları
   * da açık sayılır; verilmezse kapılar kapalıdır.
   */
  geçilebilirMi(x: number, z: number, takım = -1): boolean {
    if (!this.içindeMi(x, z)) return false;
    const i = this.indeks(x, z);
    if ((this.araziler[i] === "su" && this.köprülü[i] !== 1) || this.kaynaklar[i] !== null) {
      return false;
    }
    if (this.binaKimlikleri[i] === 0) return true;
    const geçiş = this.yürünebilirBinalar[i]!;
    return geçiş === 1 || (geçiş >= 2 && geçiş - 2 === takım);
  }

  /** Dünya koordinatındaki bir noktanın bulunduğu karo. */
  karoBul(dünyaX: number, dünyaZ: number): KaroKonumu {
    return { x: Math.floor(dünyaX), z: Math.floor(dünyaZ) };
  }

  /** Dünya koordinatındaki noktanın zemin yüksekliği (birimlerin basacağı yer). */
  zeminYüksekliği(dünyaX: number, dünyaZ: number): number {
    const { x, z } = this.karoBul(dünyaX, dünyaZ);
    if (!this.içindeMi(x, z)) return 0;
    const i = this.indeks(x, z);
    if (this.köprülü[i] === 1) return KÖPRÜ_YÜKSEKLİĞİ;
    // Bina karosunda (tarlanın içinde) birimler binanın düzlüğüne basar.
    if (this.binaKimlikleri[i] !== 0) return this.binaZeminleri[i]!;
    return this.yükseklik(x, z);
  }
}
