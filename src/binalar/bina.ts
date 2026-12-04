import type { Birim, BirimTürü, DünyaNoktası, Takım } from "../birimler/birim";
import type { Harita, KaroKonumu } from "../dünya/harita";
import type { Çağ } from "../çağlar/çağ";
import type { GeliştirmeAdı } from "../çağlar/geliştirme";
import { KAYNAK_CİNSLERİ, type KaynakCinsi, type Maliyet } from "../ekonomi/kaynak";

export type BinaTürü =
  | "oba"
  | "çadır"
  | "ambar"
  | "tarla"
  | "değirmen"
  | "demirci"
  | "kışla"
  | "atışAlanı"
  | "ahır"
  | "gözcüKulesi"
  | "kale";

/** Kurma menüsündeki sıra; menüde yalnızca açılmış olanlar görünür. */
export const KURULABİLİR_BİNALAR: readonly BinaTürü[] = [
  "çadır",
  "ambar",
  "oba",
  "tarla",
  "değirmen",
  "demirci",
  "kışla",
  "atışAlanı",
  "ahır",
  "gözcüKulesi",
  "kale",
];

/** Binanın menzildeki düşmana attığı ok. */
export interface BinaOku {
  saldırı: number;
  menzil: number;
  aralık: number;
}

export interface BinaBilgisi {
  /** Binanın kapladığı kare alanın kenar uzunluğu (karo). */
  boyut: number;
  /** Binanın sağladığı nüfus. */
  nüfus: number;
  maliyet: Maliyet;
  /** Tek köylünün binayı bitirme süresi (saniye). */
  süre: number;
  /** Köylülerin buraya bırakabildiği kaynak cinsleri; boşsa bina yük almaz. */
  bırakılan: readonly KaynakCinsi[];
  /** Birim üretir mi? Üreten binaya toplanma noktası konabilir. */
  üretim: boolean;
  /** Bitmiş binanın canı. */
  can: number;
  /** Ok atıyorsa okunun değerleri. */
  ok?: BinaOku;
  /** Binanın açıldığı çağ. */
  çağ: Çağ;
  /** Tarlaysa verdiği toplam yiyecek. */
  tarlaYiyeceği?: number;
}

export const BİNA_BİLGİSİ: Record<BinaTürü, BinaBilgisi> = {
  oba: {
    boyut: 3,
    nüfus: 20,
    maliyet: { odun: 200, taş: 100 },
    süre: 60,
    bırakılan: KAYNAK_CİNSLERİ,
    üretim: true,
    can: 600,
    çağ: 0,
    ok: { saldırı: 4, menzil: 6, aralık: 2 },
  },
  çadır: {
    boyut: 2,
    nüfus: 5,
    maliyet: { odun: 40 },
    süre: 15,
    bırakılan: [],
    üretim: false,
    can: 150,
    çağ: 0,
  },
  ambar: {
    boyut: 2,
    nüfus: 0,
    maliyet: { odun: 80 },
    süre: 25,
    bırakılan: KAYNAK_CİNSLERİ,
    üretim: false,
    can: 250,
    çağ: 0,
  },
  tarla: {
    boyut: 3,
    nüfus: 0,
    maliyet: { odun: 60 },
    süre: 15,
    bırakılan: [],
    üretim: false,
    can: 100,
    çağ: 1,
    tarlaYiyeceği: 300,
  },
  değirmen: {
    boyut: 2,
    nüfus: 0,
    maliyet: { odun: 100 },
    süre: 30,
    bırakılan: ["yiyecek"],
    üretim: false,
    can: 250,
    çağ: 1,
  },
  demirci: {
    boyut: 2,
    nüfus: 0,
    maliyet: { odun: 150, taş: 50 },
    süre: 40,
    bırakılan: [],
    üretim: false,
    can: 300,
    çağ: 2,
  },
  kışla: {
    boyut: 3,
    nüfus: 0,
    maliyet: { odun: 150 },
    süre: 40,
    bırakılan: [],
    üretim: true,
    can: 450,
    çağ: 0,
  },
  atışAlanı: {
    boyut: 3,
    nüfus: 0,
    maliyet: { odun: 150 },
    süre: 40,
    bırakılan: [],
    üretim: true,
    can: 400,
    çağ: 1,
  },
  ahır: {
    boyut: 3,
    nüfus: 0,
    maliyet: { odun: 175 },
    süre: 45,
    bırakılan: [],
    üretim: true,
    can: 450,
    çağ: 1,
  },
  gözcüKulesi: {
    boyut: 1,
    nüfus: 0,
    maliyet: { taş: 125, odun: 50 },
    süre: 50,
    bırakılan: [],
    üretim: false,
    can: 400,
    çağ: 2,
    ok: { saldırı: 6, menzil: 7, aralık: 2 },
  },
  kale: {
    boyut: 4,
    nüfus: 0,
    maliyet: { taş: 600 },
    süre: 120,
    bırakılan: [],
    üretim: true,
    can: 1500,
    çağ: 3,
    ok: { saldırı: 10, menzil: 8, aralık: 2 },
  },
};

/** Temelin canı en az bitmiş binanın bu kadarıdır. */
export const TEMEL_CAN_ORANI = 0.1;

/** Tarladaki toplama hızı (yiyecek/sn); geliştirmelerle artar. */
export const TARLA_HIZI = 0.45;
/** Yiyeceği biten tarlayı yeniden ekmenin bedeli. */
export const EKİM_BEDELİ = { odun: 40 } as const;
/** Tek köylünün tarlayı yeniden ekme süresi (saniye). */
export const EKİM_SÜRESİ = 6;

/** Taşınan binayı sökmek, kurma süresinin bu kadarını alır (tek köylüyle). */
export const SÖKÜM_ORANI = 0.5;

/** Bir binanın üretim sırasına aynı anda alınabilecek en fazla birim. */
export const ÜRETİM_SIRASI_SINIRI = 5;

/** Sıradaki işin türü: birim üretmek, çağ atlamak ya da bir geliştirme. */
export type İşTürü = BirimTürü | "çağAtla" | GeliştirmeAdı;

export interface Üretim {
  tür: İşTürü;
  kalanSüre: number;
  toplamSüre: number;
  /** Ödenen bedel; iptalde ya da bina yıkılınca bu geri verilir. */
  maliyet: Maliyet;
}

/** Bir binanın oyun mantığındaki hâli. */
export class Bina {
  readonly kuyruk: Üretim[] = [];
  /** Yeni üretilen birimlerin gideceği nokta; boşsa bina önünde beklerler. */
  toplanmaNoktası: KaroKonumu | null = null;
  /** Nüfus sınırı dolu olduğu için üretim bekliyor mu? */
  bekliyor = false;
  /** Kurulma oranı: 0 yeni konmuş temel, 1 bitmiş bina. */
  ilerleme: number;
  /** Tarlada kalan yiyecek; tarla olmayan binada 0. */
  kalanYiyecek: number;
  /** Kalan can; temelde ilerlemeyle birlikte artar. */
  can: number;
  /** Sonraki oka kalan süre (ok atan binalar). */
  atışSayacı = 0;
  /** En son hasar aldığı oyun zamanı (saniye); can çubuğu buna bakar. */
  sonHasar = -Infinity;
  /** Onarılıyor ama bedeli karşılanamadığı için duruyor mu? */
  onarımBekliyor = false;
  /** Tarla: yiyeceği bitince köylü kendiliğinden yeniden eksin mi? */
  otomatikEk = true;
  /** Tarla: yeniden ekimin bedeli ödendi mi? Ödenmişse gelen köylü eker. */
  ekimÖdendi = false;
  /** Tarla: ekimin ilerlemesi, 0 ile 1 arası. */
  ekimİlerlemesi = 0;
  /** Oyundan kaldırıldı mı (yıkıldı, iptal edildi)? Eski başvurular bunu denetler. */
  kaldırıldı = false;
  /**
   * Taşıma: bitmiş bina sökülüyorsa yeni yerindeki temel. Söküm bitince bu
   * bina kalkar ve temel kurulabilir olur.
   */
  taşımaHedefi: Bina | null = null;
  /** Sökümün ilerlemesi, 0 ile 1 arası. */
  sökümİlerlemesi = 0;
  /**
   * Taşınan binanın yeni yerindeki temel: eski bina sökülene kadar burada
   * bekler ve kurulamaz. Söküm bitince boşalır.
   */
  taşınan: Bina | null = null;
  /** Bedeli ödenmeden konmuş temel (taşıma); iptal edilince iade yapılmaz. */
  bedelsiz = false;
  /** Sığınaktaki birimler (oba, kale); sırayla girdikleri gibi. */
  readonly sığınanlar: Birim[] = [];
  /** Obanın zili çalıyor mu? Çalarken bölgedeki köylüler içeri çağrılmıştır. */
  zilÇalıyor = false;
  /** Sığınak doluyken yakında düşman askeri görüldü mü? Kendiliğinden çıkış buna bakar. */
  tehlikeGörüldü = false;
  /** Tehlike görüldükten sonra düşmansız geçen süre (saniye). */
  güvenliSüre = 0;
  /** Sığınağın sonraki tehlike taramasına kalan süre (saniye). */
  tehlikeSayacı = 0;

  constructor(
    readonly kimlik: number,
    readonly tür: BinaTürü,
    readonly takım: Takım,
    /** Kapladığı alanın sol alt karosu. */
    readonly x: number,
    readonly z: number,
    ilerleme = 1,
  ) {
    this.ilerleme = ilerleme;
    this.kalanYiyecek = BİNA_BİLGİSİ[tür].tarlaYiyeceği ?? 0;
    this.can = BİNA_BİLGİSİ[tür].can * Math.max(TEMEL_CAN_ORANI, ilerleme);
  }

  get bilgi(): BinaBilgisi {
    return BİNA_BİLGİSİ[this.tür];
  }

  get boyut(): number {
    return this.bilgi.boyut;
  }

  /** Binanın şu anki en yüksek canı: temelde ilerlemeyle orantılı. */
  get enYüksekCan(): number {
    return this.bilgi.can * Math.max(TEMEL_CAN_ORANI, this.ilerleme);
  }

  get tamamlandı(): boolean {
    return this.ilerleme >= 1;
  }

  /** Taşınmak için sökülüyor mu? */
  get sökülüyor(): boolean {
    return this.taşımaHedefi !== null;
  }

  /** Yiyeceği bitmiş, yeniden ekilmeyi bekleyen tarla mı? */
  get ekimBekliyor(): boolean {
    return this.tür === "tarla" && this.tamamlandı && this.kalanYiyecek <= 0;
  }

  /** Bitmiş ve en az bir cins kaynak kabul eden bir bina mı? */
  get bırakmaYeriMi(): boolean {
    return this.tamamlandı && this.bilgi.bırakılan.length > 0;
  }

  /** Bitmiş ve bu cins kaynağı kabul eden bir bina mı? */
  kabulEderMi(cins: KaynakCinsi): boolean {
    return this.tamamlandı && this.bilgi.bırakılan.includes(cins);
  }

  /** Karo bu binanın kapladığı alanda mı? */
  içerirMi(x: number, z: number): boolean {
    return x >= this.x && z >= this.z && x < this.x + this.boyut && z < this.z + this.boyut;
  }

  get merkez(): DünyaNoktası {
    return { x: this.x + this.boyut / 2, z: this.z + this.boyut / 2 };
  }

  /** Bir noktanın binanın kapladığı alana uzaklığı; alanın içindeyse 0. */
  uzaklık(nokta: DünyaNoktası): number {
    const dx = Math.max(this.x - nokta.x, 0, nokta.x - (this.x + this.boyut));
    const dz = Math.max(this.z - nokta.z, 0, nokta.z - (this.z + this.boyut));
    return Math.hypot(dx, dz);
  }

  /** Binanın çevresindeki yürünebilir karolar, verilen noktaya yakından uzağa sıralı. */
  çevreKaroları(harita: Harita, yakınlık: DünyaNoktası): KaroKonumu[] {
    const karolar: KaroKonumu[] = [];
    for (let z = this.z - 1; z <= this.z + this.boyut; z++) {
      for (let x = this.x - 1; x <= this.x + this.boyut; x++) {
        const kenarda =
          x === this.x - 1 ||
          x === this.x + this.boyut ||
          z === this.z - 1 ||
          z === this.z + this.boyut;
        if (kenarda && harita.geçilebilirMi(x, z)) karolar.push({ x, z });
      }
    }
    const uzaklık = (k: KaroKonumu) => Math.hypot(k.x + 0.5 - yakınlık.x, k.z + 0.5 - yakınlık.z);
    return karolar.sort((a, b) => uzaklık(a) - uzaklık(b));
  }
}

/** Karo, binanın çevresinin köşesinde mi? Köşede durmak kenara göre daha az tercih edilir. */
export function köşeKarosuMu(bina: Bina, karo: KaroKonumu): boolean {
  const dışX = karo.x < bina.x || karo.x >= bina.x + bina.boyut;
  const dışZ = karo.z < bina.z || karo.z >= bina.z + bina.boyut;
  return dışX && dışZ;
}

/** Çevre karonun merkezinden binanın en yakın kenarına doğru biraz kaydırılmış duruş noktası. */
export function binaDuruşNoktası(bina: Bina, karo: KaroKonumu, kayma = 0.24): DünyaNoktası {
  const ox = karo.x + 0.5;
  const oz = karo.z + 0.5;
  const yx = Math.min(Math.max(ox, bina.x), bina.x + bina.boyut);
  const yz = Math.min(Math.max(oz, bina.z), bina.z + bina.boyut);
  const dx = yx - ox;
  const dz = yz - oz;
  const uzunluk = Math.hypot(dx, dz) || 1;
  return { x: ox + (dx / uzunluk) * kayma, z: oz + (dz / uzunluk) * kayma };
}
