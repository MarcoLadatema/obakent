import type { Çağ } from "../çağlar/çağ";

export type Zorluk = "kolay" | "normal" | "zor";

export const ZORLUKLAR: readonly Zorluk[] = ["kolay", "normal", "zor"];

export interface ZorlukAyarı {
  /** Kararlar arasındaki süre (saniye). */
  kararAralığı: number;
  /** Üretilecek en fazla köylü. */
  köylüHedefi: number;
  /**
   * İki köylü siparişi arasında beklenen süre (saniye). Yapay zekâ hiç boş
   * durmadığı için insan oyuncudan hızlı büyür; kolay seviyeler bununla yavaşlar.
   */
  köylüAraSüresi: number;
  /** Ordunun büyüyebileceği en fazla asker. */
  orduSınırı: number;
  /** Ordu sınırı maç başında bu kadardır, her dakika `dakikadaAsker` kadar büyür. */
  orduBaşlangıcı: number;
  dakikadaAsker: number;
  /** Atlanabilecek en ileri çağ. */
  enİleriÇağ: Çağ;
  /** Tunç, Demir ve Orta Çağ'a en erken geçilebilecek dakika. */
  çağDakikası: readonly [number, number, number];
  /** Kışlanın kurulduğu dakika. */
  kışlaDakikası: number;
  ilkSaldırıDakikası: number;
  /** İki saldırı arasındaki süre (saniye). */
  saldırıAralığı: number;
  /** Saldırıya çıkmak için gereken en az asker. */
  enAzSaldırı: number;
  /**
   * Saldırı dalgası tümüyle ölünce yeni asker üretmeden beklenen süre
   * (saniye). Üssüne saldırı varsa beklemez, savunma için üretir.
   */
  dalgaSonrasıBekleme: number;
  /** Ordu karışımını oyuncunun ordusuna göre seçer ve kötü giden saldırıdan çekilir. */
  akıllıOrdu: boolean;
  /** Bu çağa kadarki geliştirmeleri yapar. */
  geliştirmeÇağı: Çağ;
  /** Sahipsiz bölgelere kurulacak en fazla oba. */
  yeniObaSayısı: number;
  /** Yolu kısaltan köprüyü kurar, oyuncunun üssüne açılan köprüsünü yıkar mı? */
  köprüKurar: boolean;
  /** Oyuncu ortadaki geçidi kuleyle tutuyorsa yan köprüden saldırır mı? */
  yandanSaldırır: boolean;
  /** Tarafsız köylere hediye götürür, oyuncunun köylerine saldırır mı? */
  köyleİlgilenir: boolean;
  /** Köyle ticaret yapan en fazla kervan; 0 ise takas da yapmaz. */
  kervanHedefi: number;
  /** Aynı anda en fazla temel sayısı. */
  temelSınırı: number;
  /** Saldırı altındaki obanın zilini çalar mı? */
  zilÇalar: boolean;
  /** Tehlikedeki beyi, canı yarının altına inince obaya ya da kaleye sığındırır mı? */
  beyiSığındırır: boolean;
  /** Beyin yanındaki düşman askerleri dostlardan çoksa beyi hemen sığındırır mı? */
  beyiKollar: boolean;
  /** Saldırı yolundaki beyi Demir Çağı'ndan sonra saldırı dalgasına katar mı? */
  beyiSaldırtır: boolean;
  /** Saldırı dalgası yakında gördüğü oyuncu beyine yüklenir mi? */
  beyeYüklenir: boolean;
}

export const ZORLUK_AYARLARI: Record<Zorluk, ZorlukAyarı> = {
  kolay: {
    kararAralığı: 3,
    köylüHedefi: 12,
    köylüAraSüresi: 25,
    orduSınırı: 8,
    orduBaşlangıcı: 4,
    dakikadaAsker: 0.1,
    enİleriÇağ: 2,
    çağDakikası: [6, 16, Infinity],
    kışlaDakikası: 6,
    ilkSaldırıDakikası: 18,
    saldırıAralığı: 7 * 60,
    enAzSaldırı: 4,
    dalgaSonrasıBekleme: 3 * 60,
    akıllıOrdu: false,
    geliştirmeÇağı: 1,
    yeniObaSayısı: 0,
    köprüKurar: false,
    yandanSaldırır: false,
    köyleİlgilenir: false,
    kervanHedefi: 0,
    temelSınırı: 1,
    zilÇalar: false,
    beyiSığındırır: false,
    beyiKollar: false,
    beyiSaldırtır: false,
    beyeYüklenir: false,
  },
  normal: {
    kararAralığı: 1.5,
    köylüHedefi: 22,
    köylüAraSüresi: 10,
    orduSınırı: 18,
    orduBaşlangıcı: 4,
    dakikadaAsker: 0.3,
    enİleriÇağ: 3,
    çağDakikası: [0, 0, 0],
    kışlaDakikası: 4,
    ilkSaldırıDakikası: 12,
    saldırıAralığı: 5 * 60,
    enAzSaldırı: 6,
    dalgaSonrasıBekleme: 90,
    akıllıOrdu: true,
    geliştirmeÇağı: 3,
    yeniObaSayısı: 1,
    köprüKurar: true,
    yandanSaldırır: false,
    köyleİlgilenir: true,
    kervanHedefi: 2,
    temelSınırı: 2,
    zilÇalar: true,
    beyiSığındırır: true,
    beyiKollar: false,
    beyiSaldırtır: false,
    beyeYüklenir: true,
  },
  zor: {
    kararAralığı: 1,
    köylüHedefi: 30,
    köylüAraSüresi: 0,
    orduSınırı: 30,
    orduBaşlangıcı: 4,
    dakikadaAsker: 0.5,
    enİleriÇağ: 3,
    çağDakikası: [0, 0, 0],
    kışlaDakikası: 2.5,
    ilkSaldırıDakikası: 9,
    saldırıAralığı: 3 * 60,
    enAzSaldırı: 8,
    dalgaSonrasıBekleme: 45,
    akıllıOrdu: true,
    geliştirmeÇağı: 3,
    yeniObaSayısı: 2,
    köprüKurar: true,
    yandanSaldırır: true,
    köyleİlgilenir: true,
    kervanHedefi: 3,
    temelSınırı: 2,
    zilÇalar: true,
    beyiSığındırır: true,
    beyiKollar: true,
    beyiSaldırtır: true,
    beyeYüklenir: true,
  },
};

/** Metin bir zorluk adıysa onu, değilse `null` döndürür. */
export function zorlukAdı(metin: string | null): Zorluk | null {
  return ZORLUKLAR.find((z) => z === metin) ?? null;
}
