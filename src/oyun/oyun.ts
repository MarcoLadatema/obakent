import { kaynakYıkmaGüncelle, kaynakYıkmayaBaşlat } from "../savaş/kaynakYıkma";
import {
  BİNA_BİLGİSİ,
  Bina,
  duvarBilgisi,
  duvarMı,
  TAŞ_DUVAR_BİLGİSİ,
  TEMEL_CAN_ORANI,
  EKİM_BEDELİ,
  SÖKÜM_ORANI,
  ÜRETİM_SIRASI_SINIRI,
  type BinaTürü,
  type İşTürü,
} from "../binalar/bina";
import {
  kuranSayısı,
  kurmaBitti,
  kurmaGüncelle,
  kurmaHızı,
  kurmayaBaşlat,
  ONARIM_BEDEL_ORANI,
  onarmayaBaşlat,
  sökenSayısı,
  sökmeyeBaşlat,
  type KurmaOrtamı,
} from "../binalar/kurma";
import { köprüGüncelle, köprüKuranSayısı, köprüyeBaşlat } from "../binalar/köprüKurma";
import type { Birim, BirimTürü, Takım } from "../birimler/birim";
import { BİRİM_BİLGİSİ, savaşçıMı } from "../birimler/birimBilgisi";
import { BirimYöneticisi } from "../birimler/birimYöneticisi";
import {
  BEY_DIŞ_İYİLEŞMESİ,
  BEY_DİNLENME,
  BEY_ÖZELLİKLERİ,
  beyBilgisi,
  EFSANE_EKSİSİ,
  EFSANE_YARIÇAPI,
  HAZİNE_ALTINI,
  HAZİNE_ARALIĞI,
  indirimliBedel,
  KALKAN_ÇARPANI,
  SON_KALE_HASAR_ÇARPANI,
  USTA_ELLER_ÇARPANI,
  YARMA_ORANI,
  YARMA_YARIÇAPI,
  type BeyÖzelliği,
} from "../birimler/bey";
import { ÇAĞ_ATLAMA, sonrakiÇağ, type Çağ } from "../çağlar/çağ";
import {
  GELİŞTİRME_BİLGİSİ,
  GELİŞTİRMELER,
  Gelişim,
  type GeliştirmeAdı,
} from "../çağlar/geliştirme";
import { KÖPRÜ_BEDELİ, KÖPRÜ_CANI, KÖPRÜ_SÜRESİ, type Geçit } from "../dünya/geçit";
import type { Harita, KaroKonumu } from "../dünya/harita";
import {
  Hazine,
  KAYNAĞIN_CİNSİ,
  KAYNAK_CİNSLERİ,
  type KaynakCinsi,
  type Maliyet,
} from "../ekonomi/kaynak";
import {
  avaBaşlat,
  bırakmayaYolla,
  tarlayaBaşlat,
  toplamaGüncelle,
  toplamayaBaşlat,
  yakındakiBoşTarla,
  yaklaşılabilirMi,
  type DuruşYeri,
} from "../ekonomi/toplama";
import {
  binaAtışı,
  birimMi,
  nöbetGüncelle,
  saldırıGüncelle,
  saldırıyaBaşlat,
  saldırganlarıSay,
  grubaSaldırt,
  MİLİS_KAÇMA_ORANI,
  yardımÇağır,
  enYakınTehdideGeç,
  type Saldıran,
  type SaldırıHedefi,
  type SavaşOrtamı,
} from "../savaş/savaş";
import { hedefleriDağıt, yolBul, yolBütçesiniYenile, yolBütçesiVarMı } from "../yolBulma/aYıldız";
import { toplanmaAlanıBul } from "./toplanmaAlanı";
import type { Hayvan } from "../doğa/hayvan";
import { elçiGönder, elçiGüncelle, type ElçiOrtamı } from "../köyler/elçi";
import { kervanGönder, kervanGüncelle, type KervanOrtamı } from "../köyler/kervan";
import { al, sat, type TakasSonucu } from "../köyler/takas";
import { Köy, KÖY_BOYUTU, KÖY_KİMLİK_TABANI, KÖY_NÜFUSU, type TakasCinsi } from "../köyler/köy";
import { hediyeVer, köyeHasar, köyGüncelle, type KöyOrtamı } from "../köyler/köyYönetimi";
import { HayvanYöneticisi, type DoğaOrtamı } from "../doğa/hayvanYöneticisi";
import {
  enYakınSığınak,
  SIĞINMA_YARIÇAPI,
  sığınakGüncelle,
  sığınaktanÇıkar,
  sığınmaGüncelle,
  sığınmayaGönder,
  yıkılanSığınağıBoşalt,
  zilÇal,
  sonKaleMi,
  zilSustur,
  type SığınmaOrtamı,
} from "./sığınma";

export const BAŞLANGIÇ_KAYNAKLARI: Maliyet = { yiyecek: 200, odun: 200, taş: 100 };
/** Bina sayısı ne olursa olsun aşılamayan nüfus tavanı. */
export const NÜFUS_TAVANI = 200;
/** Boşta kalan köylü bu kadar bekledikten sonra toplanma alanına gider (saniye). */
export const TOPLANMA_GECİKMESİ = 1.5;
/** Toplanma alanındaki yere bu kadar yaklaşan köylü varmış sayılır. */
const TOPLANMA_VARIŞ_PAYI = 0.12;
/** Sur ustası: köylüler duvar ailesini bu kat hızlı kurar. */
const SUR_USTASI_HIZI = 2;

/**
 * Tutumlulukla indirilmiş bedeller (asıl bedel nesnesinden indirimliye); her
 * sorguda yeni nesne açılmasın diye bir kez hesaplanır.
 */
const İNDİRİMLİ = new Map<Maliyet, Maliyet>();
for (const b of [...Object.values(BİNA_BİLGİSİ), ...Object.values(TAŞ_DUVAR_BİLGİSİ)]) {
  İNDİRİMLİ.set(b.maliyet, indirimliBedel(b.maliyet));
}
for (const ad of GELİŞTİRMELER) {
  İNDİRİMLİ.set(GELİŞTİRME_BİLGİSİ[ad].maliyet, indirimliBedel(GELİŞTİRME_BİLGİSİ[ad].maliyet));
}

/** Bir çizimde konabilecek en çok duvar parçası. */
export const DUVAR_ÇİZGİ_SINIRI = 40;
/** Taş parçaya gelen yakın dövüş hasarının çarpanı. */
export const TAŞ_YAKIN_HASAR_ÇARPANI = 0.5;

/**
 * İki karo arasındaki çizgi, dörtlü komşulukla: art arda iki karo hep bir
 * kenarı paylaşır, köşegende sızılacak boşluk kalmaz. En çok `sınır` karo.
 */
export function duvarÇizgisi(
  a: KaroKonumu,
  b: KaroKonumu,
  sınır = DUVAR_ÇİZGİ_SINIRI,
): KaroKonumu[] {
  const karolar: KaroKonumu[] = [{ x: a.x, z: a.z }];
  const dx = Math.abs(b.x - a.x);
  const dz = Math.abs(b.z - a.z);
  const sx = Math.sign(b.x - a.x);
  const sz = Math.sign(b.z - a.z);
  let x = a.x;
  let z = a.z;
  let ix = 0;
  let iz = 0;
  while ((ix < dx || iz < dz) && karolar.length < sınır) {
    // Hangi adım çizgiye daha yakın kalıyorsa o atılır.
    if ((0.5 + ix) / dx < (0.5 + iz) / dz) {
      x += sx;
      ix++;
    } else {
      z += sz;
      iz++;
    }
    karolar.push({ x, z });
  }
  return karolar;
}

/** Kuleye çevirmenin sonucu. */
export type KuleSonucu = "tamam" | "olmaz" | "çağKilitli" | "kaynakYetersiz";

const TAKIMLAR: readonly Takım[] = [0, 1];

/** Maçın neden bittiği: rakibin her şeyi yok edildi ya da beyi öldü. */
export type ZaferNedeni = "yıkım" | "bey";

export type ÜretimSonucu = "tamam" | "kaynakYetersiz" | "sıraDolu" | "çağKilitli";

/**
 * Köprü komutunun sonucu: `başkasının` köprüyü öbür taraf başlattı,
 * `açık` geçit zaten yürünebilir, `köylüYok` gönderilenlerde köylü yok.
 */
export type KöprüSonucu = "tamam" | "kaynakYetersiz" | "başkasının" | "açık" | "köylüYok";

/** Askerden darbe alan köylünün kaçtığı süre (saniye); darbe aldıkça yenilenir. */
export const KAÇIŞ_SÜRESİ = 5;
/** Köylünün kaçarken saldırgandan uzaklaştığı mesafe (karo). */
const KAÇIŞ_UZAKLIĞI = 6;
/** Görünümün okuyacağı atış halkasının boyu; eski atışların üstüne yazılır. */
export const ATIŞ_HALKASI = 64;

/** Ses olayı halkasının boyu; ses sistemi geride kalırsa eski olaylar atlanır. */
export const SES_HALKASI = 128;

/**
 * Sesi olan oyun olayları. Mantık katmanı yalnızca olayı yazar; hangi sesin
 * çalacağına, ne kadar yüksek duyulacağına ses sistemi karar verir.
 * - `vuruş`, `binayaVuruş`: yakın dövüş darbesi (birime, binaya ya da köye);
 * - `isabet`: ok ya da taş değdi (kendi sesi yok, saldırı uyarısı için);
 * - `ok`, `taş`: atış; `ölüm`, `yıkım`: birim öldü, bina çöktü;
 * - `temel`, `binaBitti`, `birimHazır`, `çağ`, `takas`: tarafın kendi işleri.
 */
export type SesOlayıTürü =
  | "vuruş"
  | "binayaVuruş"
  | "isabet"
  | "ok"
  | "taş"
  | "ölüm"
  | "yıkım"
  | "temel"
  | "binaBitti"
  | "birimHazır"
  | "çağ"
  | "takas";

/** Halkadaki bir ses olayı; nesneler açılışta kurulur ve üstüne yazılır. */
export interface SesOlayı {
  tür: SesOlayıTürü;
  x: number;
  z: number;
  /** Olayın sahibi ya da etkilenen taraf; kimsenin değilse -1. */
  takım: Takım | -1;
}

/** Bir ok ya da mancınık taşının uçuşu (yalnızca görünüm için). */
export interface Atış {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  taş: boolean;
}

/**
 * Bir binanın verilen yere kurulup kurulamayacağı:
 * - `engel`: alan harita dışına, suya, kaynağa ya da başka binaya değiyor;
 * - `sınırda`: alan iki bölgeye yayılıyor;
 * - `bölgeSeninDeğil`: çadır ve ambar yalnızca sahip olunan bölgeye kurulur;
 * - `obaVar`: bölgede bitmiş bir oba var;
 * - `obaTemelinVar`: bu taraf bölgeye zaten bir oba temeli koymuş.
 */
/** İki binanın kapladığı karolar arasında en az bu kadar boş karo kalır. */
export const YÜRÜME_PAYI = 1;

/** `bitişik`: başka bir binaya ya da köye bir karodan yakın; aradan yürünemez. */
export type YerleşimSonucu =
  "uygun" | "engel" | "bitişik" | "sınırda" | "bölgeSeninDeğil" | "obaVar" | "obaTemelinVar";
/** `çağKilitli`: binanın çağına henüz geçilmedi. */
export type KurmaSonucu = YerleşimSonucu | "kaynakYetersiz" | "çağKilitli";
/**
 * Bina taşımanın sonucu: `taşınamaz` oba, temel ya da zaten taşınan bina;
 * `canEksik` binanın canı tam değil; `üretimVar` üretim sırası boş değil.
 */
export type TaşımaSonucu = YerleşimSonucu | "taşınamaz" | "canEksik" | "üretimVar";

/**
 * Çağ atlamanın şu an yapılıp yapılamayacağı:
 * - `sonÇağ`: zaten Orta Çağ'da;
 * - `sürüyor`: bir obada çağ atlama zaten sırada;
 * - `binaEksik`: önceki çağın binalarından yeterince bitmiş bina yok.
 */
export type ÇağAtlamaDurumu = "uygun" | "sonÇağ" | "sürüyor" | "binaEksik";
export type ÇağAtlamaSonucu =
  "tamam" | "kaynakYetersiz" | "sıraDolu" | Exclude<ÇağAtlamaDurumu, "uygun">;

/**
 * Bir geliştirmenin durumu: `yapıldı`, `sırada` (bir binanın sırasında),
 * `çağKilitli` (çağı gelmedi), `önceKilitli` (önce gereken geliştirme yapılmadı).
 */
export type GeliştirmeDurumu = "uygun" | "yapıldı" | "sırada" | "çağKilitli" | "önceKilitli";
export type GeliştirmeSonucu =
  "tamam" | "kaynakYetersiz" | "sıraDolu" | Exclude<GeliştirmeDurumu, "uygun">;

/**
 * Oyun dünyasının tamamı: harita, birimler, binalar ve hazineler.
 * Çizimden ve girdiden habersizdir; arayüz yalnızca buradaki komutları çağırır.
 */
export class Oyun
  implements
    KurmaOrtamı,
    SavaşOrtamı,
    DoğaOrtamı,
    ElçiOrtamı,
    KöyOrtamı,
    KervanOrtamı,
    SığınmaOrtamı
{
  readonly birimYöneticisi: BirimYöneticisi;
  readonly hayvanYöneticisi: HayvanYöneticisi;
  readonly binalar: Bina[] = [];
  /** Haritanın tarafsız köyleri; sayıları oyun boyunca değişmez. */
  readonly köyler: Köy[] = [];
  private readonly hazineler: Record<Takım, Hazine>;
  private readonly gelişimler: Record<Takım, Gelişim> = { 0: new Gelişim(), 1: new Gelişim() };
  private sonrakiBinaKimliği = 1;
  /** Obaların toplanma alanları; bina eklenince ya da kalkınca yeniden hesaplanır. */
  private readonly toplanmaAlanları = new Map<Bina, KaroKonumu[]>();
  /**
   * Bina eklendikçe, kalktıkça ya da bittikçe artar. Bölge sahipleri gibi
   * binalardan türeyen bilgiler bu sayı değişmedikçe yeniden hesaplanmaz;
   * görünüm de neyin değiştiğini buna bakarak anlar.
   */
  binaSürümü = 0;
  private bölgeSahipleriÖnbelleği: (Takım | null)[] = [];
  private bölgeSahipleriSürümü = -1;
  /** Güncelleme sırasında binalar listesinin kopyası; her karede yeni dizi açılmasın. */
  private readonly binaKopyası: Bina[] = [];
  /** Maçın başından beri geçen oyun süresi (saniye). */
  zaman = 0;
  /** Maç bittiyse kazanan taraf; bitince oyun durur. */
  kazanan: Takım | null = null;
  zaferNedeni: ZaferNedeni | null = null;
  /** Açıksa beyi ölen taraf maçı kaybeder. */
  beyKuralı = true;
  /** Tarafların beyi; maç beysiz başladıysa ya da bey öldüyse `null`. */
  readonly beyler: Record<Takım, Birim | null> = { 0: null, 1: null };
  /** Hazine özelliğinin bir sonraki altınına kalan süre (saniye). */
  private readonly hazineSayacı: Record<Takım, number> = { 0: HAZİNE_ARALIĞI, 1: HAZİNE_ARALIĞI };
  /** Yarmanın çevreye verdiği hasar yeniden yarma doğurmasın. */
  private yarmaSürüyor = false;
  /** Atışlar halka biçiminde tutulur; `atışSayısı` toplam atış sayısıdır. */
  readonly atışlar: Atış[] = Array.from({ length: ATIŞ_HALKASI }, () => ({
    x1: 0,
    z1: 0,
    x2: 0,
    z2: 0,
    taş: false,
  }));
  atışSayısı = 0;
  /** Ses olayları halka biçiminde tutulur; `sesOlayıSayısı` toplam olay sayısıdır. */
  readonly sesOlayları: SesOlayı[] = Array.from({ length: SES_HALKASI }, () => ({
    tür: "vuruş" as SesOlayıTürü,
    x: 0,
    z: 0,
    takım: -1 as Takım | -1,
  }));
  sesOlayıSayısı = 0;
  /** Kare içinde ölen birimler ve yıkılan binalar; döngüler bitince kaldırılır. */
  private readonly ölecekler: Birim[] = [];
  private readonly yıkılacaklar: Bina[] = [];
  /** Onarımın kare başına bedeli; her karede yeni nesne açılmasın diye yeniden yazılır. */
  private readonly onarımBedeli: Record<KaynakCinsi, number> = {
    yiyecek: 0,
    odun: 0,
    taş: 0,
    altın: 0,
  };

  constructor(readonly harita: Harita) {
    this.birimYöneticisi = new BirimYöneticisi(harita);
    this.hayvanYöneticisi = new HayvanYöneticisi(harita);
    this.hayvanYöneticisi.haritadanKur();
    this.hazineler = { 0: new Hazine(BAŞLANGIÇ_KAYNAKLARI), 1: new Hazine(BAŞLANGIÇ_KAYNAKLARI) };
    harita.köyYerleri.forEach((yer, i) => {
      const köy = new Köy(KÖY_KİMLİK_TABANI + i, yer.x, yer.z);
      harita.binaYerleştir(köy.kimlik, yer.x, yer.z, KÖY_BOYUTU);
      this.köyler.push(köy);
    });
  }

  /** Haritada bu kimliği taşıyan köy; yoksa `null`. */
  köyBul(kimlik: number): Köy | null {
    if (kimlik < KÖY_KİMLİK_TABANI) return null;
    return this.köyler[kimlik - KÖY_KİMLİK_TABANI] ?? null;
  }

  /** Tarafın kazanç sağlayan köy sayısı. */
  köySayısı(takım: Takım): number {
    let adet = 0;
    for (const k of this.köyler) if (k.sahip === takım && k.işliyor) adet++;
    return adet;
  }

  /** Köylüleri tarafsız köye elçi olarak yollar; başlayan sayısını döndürür. */
  elçiGönder(birimler: readonly Birim[], köy: Köy): number {
    this.komutVerildi(birimler);
    let başlayan = 0;
    for (const b of birimler) if (elçiGönder(b, köy)) başlayan++;
    return başlayan;
  }

  /** Kervanları köyle obaları arasında ticarete yollar; başlayan sayısını döndürür. */
  kervanGönder(birimler: readonly Birim[], köy: Köy): number {
    this.komutVerildi(birimler);
    let başlayan = 0;
    for (const b of birimler) if (kervanGönder(b, köy)) başlayan++;
    return başlayan;
  }

  /** Köye 100 kaynak satar ya da köyden 100 kaynak alır; karşılığı altındır. */
  takasYap(köy: Köy, takım: Takım, cins: TakasCinsi, yön: "sat" | "al"): TakasSonucu {
    const hazine = this.hazine(takım);
    const sonuç = yön === "sat" ? sat(köy, takım, cins, hazine) : al(köy, takım, cins, hazine);
    if (sonuç === "tamam") this.sesOlayıEkle("takas", köy.merkez.x, köy.merkez.z, takım);
    return sonuç;
  }

  hediyeVer(köy: Köy, takım: Takım): boolean {
    return hediyeVer(köy, takım, this.hazine(takım));
  }

  köyeHasar(saldıran: Birim, hedef: Köy, miktar: number): void {
    köyeHasar(hedef, miktar, this.zaman);
    if (!this.uzaktanMı(saldıran)) {
      const yarı = KÖY_BOYUTU / 2;
      this.sesOlayıEkle("binayaVuruş", hedef.x + yarı, hedef.z + yarı, hedef.takım ?? -1);
    }
  }

  /** Av hayvanları ve leşler. */
  get hayvanlar(): readonly Hayvan[] {
    return this.hayvanYöneticisi.hayvanlar;
  }

  /** Nehrin geçitleri. */
  get geçitler(): readonly Geçit[] {
    return this.harita.geçitler;
  }

  /**
   * Köylüleri bir köprü yerine yollar. Köprü yeri boşsa bedel ödenir ve
   * köprü bu tarafın olur; kendi yarım köprüsüne bedelsiz devam edilir.
   */
  köprüKur(birimler: readonly Birim[], geçit: Geçit, takım: Takım): KöprüSonucu {
    if (geçit.açık || geçit.tür !== "köprüYeri") return "açık";
    if (geçit.durum === "kuruluyor" && geçit.takım !== takım) return "başkasının";
    const köylüler = birimler.filter((b) => b.tür === "köylü" && b.takım === takım);
    if (köylüler.length === 0) return "köylüYok";
    if (geçit.durum === "boş") {
      if (!this.hazine(takım).harca({ odun: KÖPRÜ_BEDELİ })) return "kaynakYetersiz";
      geçit.durum = "kuruluyor";
      geçit.takım = takım;
    }
    this.komutVerildi(köylüler);
    for (const b of köylüler) köprüyeBaşlat(b, geçit);
    return "tamam";
  }

  /** Yarım köprüleri başında çalışanların hızıyla ilerletir; biten köprü açılır. */
  private köprüleriİlerlet(dt: number): void {
    for (const g of this.harita.geçitler) {
      if (g.durum !== "kuruluyor") continue;
      const hız = kurmaHızı(köprüKuranSayısı(this.birimler, g));
      if (hız === 0) continue;
      g.ilerleme = Math.min(1, g.ilerleme + (dt / KÖPRÜ_SÜRESİ) * hız);
      if (g.ilerleme < 1) continue;
      g.durum = "bitti";
      this.harita.köprüyüAç(g);
    }
  }

  hayvanıVur(hayvan: Hayvan, avcı: Birim, miktar: number): void {
    this.hayvanYöneticisi.vur(this, hayvan, avcı, miktar);
  }

  leştenAl(hayvan: Hayvan, istenen: number): number {
    return this.hayvanYöneticisi.leştenAl(hayvan, istenen);
  }

  /** Domuzun darbesi. Avcı kaçmaz, avlamaya devam eder. */
  hayvanDarbesi(_hayvan: Hayvan, hedef: Birim, miktar: number): void {
    if (!hedef.canlı || hedef.can <= 0) return;
    hedef.can -= miktar;
    hedef.sonHasar = this.zaman;
    if (hedef.can <= 0) this.ölecekler.push(hedef);
  }

  get birimler(): readonly Birim[] {
    return this.birimYöneticisi.birimler;
  }

  hazine(takım: Takım): Hazine {
    return this.hazineler[takım];
  }

  /** Tarafın çağı ve yaptığı geliştirmeler. */
  gelişim(takım: Takım): Gelişim {
    return this.gelişimler[takım];
  }

  çağ(takım: Takım): Çağ {
    return this.gelişimler[takım].çağ;
  }

  /** Bina tarafın şu anki çağında kurulabilir mi? */
  binaAçıkMı(tür: BinaTürü, takım: Takım): boolean {
    return BİNA_BİLGİSİ[tür].çağ <= this.çağ(takım);
  }

  takımınBinaları(takım: Takım): readonly Bina[] {
    return this.binalar.filter((b) => b.takım === takım);
  }

  binaBul(kimlik: number): Bina | null {
    return this.binalar.find((b) => b.kimlik === kimlik) ?? null;
  }

  /**
   * Merkezi verilen karoya gelecek biçimde bitmiş bir bina koyar. Bedel
   * alınmaz, kural denetlenmez; maç başındaki obalar ve testler içindir.
   */
  binaKur(tür: BinaTürü, takım: Takım, merkez: KaroKonumu): Bina {
    const yarı = Math.floor(BİNA_BİLGİSİ[tür].boyut / 2);
    return this.binaEkle(tür, takım, merkez.x - yarı, merkez.z - yarı, 1);
  }

  /**
   * Sol alt köşesi (x, z) olan alana bir temel koyar, bedeli düşer ve verilen
   * köylüleri kurmaya yollar. Kurulamıyorsa hiçbir şeye dokunmaz ve nedenini döndürür.
   */
  temelKoy(
    tür: BinaTürü,
    takım: Takım,
    x: number,
    z: number,
    köylüler: readonly Birim[] = [],
  ): KurmaSonucu {
    if (!this.binaAçıkMı(tür, takım)) return "çağKilitli";
    const yerleşim = this.yerleşimDenetle(tür, takım, x, z);
    if (yerleşim !== "uygun") return yerleşim;
    if (!this.hazine(takım).harca(this.binaBedeli(tür, takım))) return "kaynakYetersiz";
    const bina = this.binaEkle(tür, takım, x, z, 0);
    this.sesOlayıEkle("temel", bina.merkez.x, bina.merkez.z, takım);
    this.kurmayaGönder(köylüler, bina);
    return "uygun";
  }

  /** Sol alt köşesi (x, z) olan alana bu bina kurulabilir mi? Bedele bakmaz. */
  yerleşimDenetle(tür: BinaTürü, takım: Takım, x: number, z: number): YerleşimSonucu {
    const { harita } = this;
    const boyut = BİNA_BİLGİSİ[tür].boyut;
    let bölge: number | null = null;
    for (let dz = 0; dz < boyut; dz++) {
      for (let dx = 0; dx < boyut; dx++) {
        const kx = x + dx;
        const kz = z + dz;
        if (!harita.karaMı(kx, kz)) return "engel";
        if (harita.kaynak(kx, kz) !== null || harita.binaKimliği(kx, kz) !== 0) return "engel";
        const b = harita.bölge(kx, kz);
        if (bölge === null) bölge = b;
        else if (b !== bölge) return "sınırda";
      }
    }
    if (bölge === null) return "engel";
    // Duvar yürüme payı istemez; öbür binalar gibi yalnızca kendi bölgesine kurulur.
    if (duvarMı(tür)) return this.bölgeSahibi(bölge) === takım ? "uygun" : "bölgeSeninDeğil";
    // Yürüme payı: binanın çevresindeki bir karoluk halkada başka bina olamaz.
    // Böylece en sık dizilişte bile her binanın dört yanında yürünecek yol kalır.
    // Tarlanın üstünden yürünür: tarla payı gerektirmez, tarlanın yanına da
    // bina bitişik kurulabilir.
    const payGerekir = tür !== "tarla";
    for (let dz = -YÜRÜME_PAYI; payGerekir && dz < boyut + YÜRÜME_PAYI; dz++) {
      for (let dx = -YÜRÜME_PAYI; dx < boyut + YÜRÜME_PAYI; dx++) {
        if (dx >= 0 && dz >= 0 && dx < boyut && dz < boyut) continue;
        const kx = x + dx;
        const kz = z + dz;
        // Duvar parçaları da yürüme payında sayılmaz.
        if (
          harita.binaKimliği(kx, kz) !== 0 &&
          !harita.yürünebilirBinaMı(kx, kz) &&
          harita.duvarTakımı(kx, kz) < 0
        ) {
          return "bitişik";
        }
      }
    }
    const sahip = this.bölgeSahibi(bölge);
    if (tür !== "oba") return sahip === takım ? "uygun" : "bölgeSeninDeğil";
    if (sahip !== null) return "obaVar";
    const temelVar = this.binalar.some(
      (b) => b.tür === "oba" && b.takım === takım && this.binanınBölgesi(b) === bölge,
    );
    return temelVar ? "obaTemelinVar" : "uygun";
  }

  /**
   * Bitmiş binayı sol alt köşesi (x, z) olan yere taşır. Yeni yere hemen bir
   * temel konur (bedelsiz, yeri tutar); en yakın köylü eski binayı sökmeye
   * gider. Söküm bitince eski bina kalkar, sökenler yeni temeli kurmaya yürür
   * ve bina orada baştan kurulur. Taşımanın kaynak bedeli yoktur, yalnızca
   * zaman alır.
   */
  taşı(bina: Bina, x: number, z: number): TaşımaSonucu {
    if (bina.kaldırıldı || !bina.tamamlandı || bina.tür === "oba" || bina.sökülüyor) {
      return "taşınamaz";
    }
    if (bina.can < bina.bilgi.can - 0.01) return "canEksik";
    if (bina.kuyruk.length > 0) return "üretimVar";
    const yerleşim = this.yerleşimDenetle(bina.tür, bina.takım, x, z);
    if (yerleşim !== "uygun") return yerleşim;
    const hedef = this.binaEkle(bina.tür, bina.takım, x, z, 0);
    hedef.bedelsiz = true;
    hedef.taşınan = bina;
    bina.taşımaHedefi = hedef;
    bina.sökümİlerlemesi = 0;
    this.sesOlayıEkle("temel", hedef.merkez.x, hedef.merkez.z, bina.takım);
    const taşıyıcı = this.taşıyıcıSeç(bina);
    if (taşıyıcı) this.sökmeyeGönder([taşıyıcı], bina);
    return "uygun";
  }

  /** Taşımayı iptal eder: yeni yerdeki temel kalkar, eski bina olduğu gibi kalır. */
  taşımayıİptalEt(bina: Bina): void {
    const hedef = bina.taşımaHedefi ?? (bina.taşınan ? bina : null);
    if (hedef) this.temeliİptalEt(hedef);
  }

  /** Köylüleri taşınmak üzere sökülen binayı sökmeye yollar; başlayan sayısını döndürür. */
  sökmeyeGönder(birimler: readonly Birim[], bina: Bina): number {
    this.komutVerildi(birimler);
    let başlayan = 0;
    for (const b of birimler) if (sökmeyeBaşlat(b, bina)) başlayan++;
    return başlayan;
  }

  /** Taşımayı yapacak köylü: önce boştakilerin, yoksa bütün köylülerin binaya en yakını. */
  private taşıyıcıSeç(bina: Bina): Birim | null {
    let seçilen: Birim | null = null;
    let enİyi = Infinity;
    for (const b of this.birimler) {
      if (b.tür !== "köylü" || b.takım !== bina.takım || b.kaçış) continue;
      const boşta = !b.görev || b.görev.tür === "bekleme";
      // Boştaki köylü, çalışan köylüye göre çok uzakta olsa da önce gelir.
      const puan = bina.uzaklık(b) + (boşta ? 0 : 1000);
      if (puan < enİyi) {
        enİyi = puan;
        seçilen = b;
      }
    }
    return seçilen;
  }

  /** Temeli kaldırır ve yapılmamış kısmın bedelini geri verir. Bitmiş binaya dokunmaz. */
  temeliİptalEt(bina: Bina): void {
    if (bina.dönüşenden && !bina.tamamlandı && !bina.kaldırıldı) {
      this.dönüşümüİptalEt(bina);
      return;
    }
    if (bina.tamamlandı || !this.binaKaldır(bina)) return;
    // Taşıma temeli: eski bina yerinde kalır, söküm sıfırlanır.
    const eski = bina.taşınan;
    if (eski) {
      eski.taşımaHedefi = null;
      eski.sökümİlerlemesi = 0;
      bina.taşınan = null;
    }
    for (const b of this.birimler) {
      if (b.görev?.tür === "kurma" && b.görev.bina === bina) {
        b.dur();
        b.görev = null;
      }
    }
    // Taşıma temelinin bedeli ödenmemişti; iade yapılmaz.
    if (bina.bedelsiz) return;
    const kalan = 1 - bina.ilerleme;
    const iade: Partial<Record<KaynakCinsi, number>> = {};
    for (const [cins, miktar] of Object.entries(this.binaBedeli(bina.tür, bina.takım)) as [
      KaynakCinsi,
      number,
    ][]) {
      iade[cins] = Math.floor(miktar * kalan);
    }
    this.hazine(bina.takım).iadeEt(iade);
  }

  /**
   * Bitmiş bir binayı yıkar; binanın bedeli geri verilmez, üretim sırasındaki
   * birimlerin bedeli verilir. Temel verilirse iptal eder.
   */
  binayıYık(bina: Bina): void {
    if (!bina.tamamlandı) {
      this.temeliİptalEt(bina);
      return;
    }
    if (!this.binaKaldır(bina)) return;
    for (const üretim of bina.kuyruk) this.hazine(bina.takım).iadeEt(üretim.maliyet);
    bina.kuyruk.length = 0;
  }

  /** Birimi oyundan çıkarır; 5. fazda savaşta ölen birimler buradan geçer. */
  birimiKaldır(birim: Birim): void {
    this.birimYöneticisi.kaldır(birim);
    if (birim.tür === "bey" && this.beyler[birim.takım] === birim) {
      this.beyler[birim.takım] = null;
      if (this.beyKuralı && this.kazanan === null) {
        this.kazanan = birim.takım === 0 ? 1 : 0;
        this.zaferNedeni = "bey";
      }
    }
    this.yenildiMi(birim.takım);
  }

  private binalarDeğişti(): void {
    this.binaSürümü++;
    this.toplanmaAlanları.clear();
  }

  /** Binayı listeden ve haritadan siler; zaten yoksa `false` döner. Söküm yıkım sesi çıkarmaz. */
  private binaKaldır(bina: Bina, yıkımSesi = true): boolean {
    const i = this.binalar.indexOf(bina);
    if (i < 0) return false;
    this.binalar.splice(i, 1);
    bina.kaldırıldı = true;
    if (yıkımSesi) this.sesOlayıEkle("yıkım", bina.merkez.x, bina.merkez.z, bina.takım);
    this.harita.binaKaldır(bina.kimlik);
    this.binalarDeğişti();
    yıkılanSığınağıBoşalt(this, bina);
    this.yenildiMi(bina.takım);
    return true;
  }

  /** Köylüleri bir temeli kurmaya yollar; işe başlayan köylü sayısını döndürür. */
  kurmayaGönder(birimler: readonly Birim[], bina: Bina): number {
    this.komutVerildi(birimler);
    return birimler.filter((b) => kurmayaBaşlat(b, bina)).length;
  }

  /** Bölgenin sahibi: içinde bitmiş obası olan taraf. Temel bölgeyi sahiplenmez. */
  bölgeSahibi(bölge: number): Takım | null {
    return this.bölgeninObası(bölge)?.takım ?? null;
  }

  /** Bölgedeki bitmiş oba. */
  bölgeninObası(bölge: number): Bina | null {
    for (const bina of this.binalar) {
      if (bina.tür === "oba" && bina.tamamlandı && this.binanınBölgesi(bina) === bölge) {
        return bina;
      }
    }
    return null;
  }

  binanınBölgesi(bina: Bina): number | null {
    const m = bina.merkez;
    return this.harita.bölge(Math.floor(m.x), Math.floor(m.z));
  }

  /**
   * Her bölgenin sahibi; dizinin sırası bölge numarasıdır. Binalar
   * değişmedikçe aynı dizi döner, her karede yeniden hesaplanmaz.
   */
  bölgeSahipleri(): readonly (Takım | null)[] {
    if (this.bölgeSahipleriSürümü !== this.binaSürümü) {
      this.bölgeSahipleriSürümü = this.binaSürümü;
      this.bölgeSahipleriÖnbelleği = Array.from({ length: this.harita.bölgeSayısı }, (_, i) =>
        this.bölgeSahibi(i),
      );
    }
    return this.bölgeSahipleriÖnbelleği;
  }

  /** Takımın sahip olduğu bölge sayısı. */
  bölgeSayısı(takım: Takım): number {
    let adet = 0;
    for (const sahip of this.bölgeSahipleri()) if (sahip === takım) adet++;
    return adet;
  }

  nüfus(takım: Takım): number {
    let adet = 0;
    for (const b of this.birimler) if (b.takım === takım) adet++;
    return adet;
  }

  /** Boştaki köylü sayısı; `boştakiKöylüler` gibi ama liste açmadan (her karede sayılır). */
  boştakiSayısı(takım: Takım): number {
    let adet = 0;
    for (const b of this.birimler) if (b.takım === takım && boştaMı(b)) adet++;
    return adet;
  }

  /** Bitmiş binaların ve kazanç sağlayan köylerin nüfusu; temeller nüfus vermez. */
  nüfusSınırı(takım: Takım): number {
    let toplam = this.köySayısı(takım) * KÖY_NÜFUSU;
    for (const b of this.binalar) if (b.takım === takım && b.tamamlandı) toplam += b.bilgi.nüfus;
    return Math.min(NÜFUS_TAVANI, toplam);
  }

  /** Görevi olmayan ve yürümeyen ya da toplanma alanında bekleyen köylüler. */
  boştakiKöylüler(takım: Takım): Birim[] {
    return this.birimler.filter((b) => b.takım === takım && boştaMı(b));
  }

  /** Takımın bu cins yükü kabul eden bitmiş bir binası var mı? */
  bırakmaYeriVarMı(takım: Takım, cins: KaynakCinsi): boolean {
    for (const b of this.binalar) if (b.takım === takım && b.kabulEderMi(cins)) return true;
    return false;
  }

  /** Bir obanın toplanma alanındaki yerler (obaya yakından uzağa). */
  toplanmaAlanı(oba: Bina): KaroKonumu[] {
    let alan = this.toplanmaAlanları.get(oba);
    if (!alan || alan.some((k) => !this.harita.geçilebilirMi(k.x, k.z))) {
      alan = toplanmaAlanıBul(this.harita, oba);
      this.toplanmaAlanları.set(oba, alan);
    }
    return alan;
  }

  /** Birimi sıraya alır; bedel hemen düşülür. Bitmemiş ya da üretmeyen binaya `sıraDolu` döner. */
  üretimeEkle(bina: Bina, tür: BirimTürü = "köylü"): ÜretimSonucu {
    if (!bina.tamamlandı || BİRİM_BİLGİSİ[tür].bina !== bina.tür) return "sıraDolu";
    if (BİRİM_BİLGİSİ[tür].çağ > this.çağ(bina.takım)) return "çağKilitli";
    if (bina.kuyruk.length >= ÜRETİM_SIRASI_SINIRI) return "sıraDolu";
    const bilgi = BİRİM_BİLGİSİ[tür];
    return this.sırayaKoy(bina, tür, bilgi.maliyet, bilgi.süre);
  }

  /** Bedeli düşer ve işi binanın sırasına ekler. */
  private sırayaKoy(
    bina: Bina,
    tür: İşTürü,
    maliyet: Maliyet,
    süre: number,
  ): "tamam" | "kaynakYetersiz" | "sıraDolu" {
    if (bina.kuyruk.length >= ÜRETİM_SIRASI_SINIRI) return "sıraDolu";
    if (!this.hazine(bina.takım).harca(maliyet)) return "kaynakYetersiz";
    bina.kuyruk.push({ tür, kalanSüre: süre, toplamSüre: süre, maliyet: { ...maliyet } });
    return "tamam";
  }

  /** Sıradaki bir işi iptal eder ve bedelini tam olarak geri verir. */
  üretimiİptalEt(bina: Bina, sıra: number): void {
    const [üretim] = bina.kuyruk.splice(sıra, 1);
    if (üretim) this.hazine(bina.takım).iadeEt(üretim.maliyet);
  }

  /** Bu iş tarafın herhangi bir binasının sırasında mı? */
  sıradaMı(takım: Takım, tür: İşTürü): boolean {
    for (const bina of this.binalar) {
      if (bina.takım !== takım) continue;
      for (const üretim of bina.kuyruk) if (üretim.tür === tür) return true;
    }
    return false;
  }

  /** Bir sonraki çağa geçilebilir mi? Bedele bakmaz. */
  çağAtlamaDurumu(takım: Takım): ÇağAtlamaDurumu {
    const hedef = sonrakiÇağ(this.çağ(takım));
    if (hedef === null) return "sonÇağ";
    if (this.sıradaMı(takım, "çağAtla")) return "sürüyor";
    return this.çağBinaSayısı(takım, (hedef - 1) as Çağ) >= ÇAĞ_ATLAMA[hedef].gerekenBina
      ? "uygun"
      : "binaEksik";
  }

  /** Tarafın bu çağa ait bitmiş bina sayısı; tarla sayılmaz. */
  çağBinaSayısı(takım: Takım, çağ: Çağ): number {
    let adet = 0;
    for (const b of this.binalar) {
      if (b.takım === takım && b.tamamlandı && b.tür !== "tarla" && b.bilgi.çağ === çağ) adet++;
    }
    return adet;
  }

  /** Obada çağ atlamayı başlatır; bedel hemen düşer. */
  çağAtla(oba: Bina): ÇağAtlamaSonucu {
    if (oba.tür !== "oba" || !oba.tamamlandı) return "sıraDolu";
    const durum = this.çağAtlamaDurumu(oba.takım);
    if (durum !== "uygun") return durum;
    const bilgi = ÇAĞ_ATLAMA[sonrakiÇağ(this.çağ(oba.takım))!];
    return this.sırayaKoy(oba, "çağAtla", bilgi.maliyet, bilgi.süre);
  }

  geliştirmeDurumu(takım: Takım, ad: GeliştirmeAdı): GeliştirmeDurumu {
    const gelişim = this.gelişim(takım);
    const bilgi = GELİŞTİRME_BİLGİSİ[ad];
    if (gelişim.yapıldıMı(ad)) return "yapıldı";
    if (this.sıradaMı(takım, ad)) return "sırada";
    if (bilgi.çağ > gelişim.çağ) return "çağKilitli";
    if (bilgi.önce && !gelişim.yapıldıMı(bilgi.önce)) return "önceKilitli";
    return "uygun";
  }

  /** Binada bir geliştirmeyi başlatır; bedel hemen düşer. */
  geliştir(bina: Bina, ad: GeliştirmeAdı): GeliştirmeSonucu {
    const bilgi = GELİŞTİRME_BİLGİSİ[ad];
    if (bina.tür !== bilgi.bina || !bina.tamamlandı) return "sıraDolu";
    const durum = this.geliştirmeDurumu(bina.takım, ad);
    if (durum !== "uygun") return durum;
    return this.sırayaKoy(bina, ad, this.geliştirmeBedeli(ad, bina.takım), bilgi.süre);
  }

  /**
   * Köylüleri tarlaya gönderir. Tarlada bir köylü çalışır; ötekiler yakındaki
   * boş tarlalara dağılır, boş tarla yoksa işe başlamaz. İşe başlayan sayısını döndürür.
   */
  tarlayaGönder(birimler: readonly Birim[], tarla: Bina): number {
    this.komutVerildi(birimler);
    let başlayan = 0;
    const merkez = tarla.merkez;
    const sıralı = [...birimler].sort((a, b) => tarla.uzaklık(a) - tarla.uzaklık(b));
    for (const birim of sıralı) {
      const hedef = tarlayaBaşlat(this, birim, tarla)
        ? tarla
        : yakındakiBoşTarla(this, birim, merkez);
      if (hedef === tarla) başlayan++;
      else if (hedef && tarlayaBaşlat(this, birim, hedef)) başlayan++;
    }
    return başlayan;
  }

  toplanmaNoktasıKoy(bina: Bina, karo: KaroKonumu): void {
    if (!bina.tamamlandı || !bina.bilgi.üretim) return;
    bina.toplanmaNoktası = { ...karo };
  }

  /** Birimleri yürütür; süren işlerini bırakırlar ve vardıkları yerde beklerler. */
  yürüt(birimler: readonly Birim[], hedef: KaroKonumu): number {
    this.komutVerildi(birimler);
    for (const b of birimler) {
      b.görev = null;
      b.yerindeBekle = true;
    }
    return this.birimYöneticisi.yürüt(birimler, hedef);
  }

  /**
   * Köylüleri bir kaynağa gönderir. Aynı karoya ikiden fazla köylü
   * yığılmasın diye kalabalık bir grup yakındaki aynı cins kaynaklara dağıtılır.
   * İşe başlayan köylü sayısını döndürür.
   */
  toplamayaGönder(birimler: readonly Birim[], karo: KaroKonumu): number {
    const tür = this.harita.kaynak(karo.x, karo.z);
    if (tür === null) return 0;
    this.komutVerildi(birimler);
    const köylüler = birimler
      .filter((b) => b.tür === "köylü")
      .sort((a, b) => uzaklık(a, karo) - uzaklık(b, karo));

    const hedefler: KaroKonumu[] = [karo];
    const cins = KAYNAĞIN_CİNSİ[tür];
    const kullanılan = new Set([`${karo.x},${karo.z}`]);
    while (hedefler.length * 2 < köylüler.length) {
      const yeni = this.yakındakiBoşKaynak(karo, cins, kullanılan);
      if (!yeni) break;
      kullanılan.add(`${yeni.x},${yeni.z}`);
      hedefler.push(yeni);
    }

    let başlayan = 0;
    köylüler.forEach((köylü, i) => {
      const hedef = hedefler[Math.min(Math.floor(i / 2), hedefler.length - 1)]!;
      if (toplamayaBaşlat(köylü, this.harita, hedef)) başlayan++;
    });
    return başlayan;
  }

  /**
   * Askerleri bir kaynağı toplamadan yıkmaya gönderir: vuruşlar kaynağın
   * miktarını düşürür, kimseye kaynak gelmez. Başlayan asker sayısını döndürür.
   */
  kaynağıYıktır(birimler: readonly Birim[], karo: KaroKonumu): number {
    if (this.harita.kaynak(karo.x, karo.z) === null) return 0;
    let başlayan = 0;
    for (const b of birimler) {
      if (!savaşçıMı(b.tür)) continue;
      this.komutVerildi([b]);
      if (kaynakYıkmayaBaşlat(b, this.harita, karo)) başlayan++;
    }
    return başlayan;
  }

  /** Köylüleri bir hayvanı avlamaya ya da leşinden toplamaya gönderir; başlayan sayısını döndürür. */
  avlanmayaGönder(birimler: readonly Birim[], hayvan: Hayvan): number {
    this.komutVerildi(birimler);
    let başlayan = 0;
    for (const b of birimler) if (avaBaşlat(b, hayvan)) başlayan++;
    return başlayan;
  }

  /** Yük taşıyan köylüleri yüklerini en yakın obaya bırakmaya yollar. */
  bırakmayaGönder(birimler: readonly Birim[]): number {
    this.komutVerildi(birimler);
    return birimler.filter((b) => bırakmayaYolla(b)).length;
  }

  /** Birimleri bir düşman birimine ya da binasına saldırtır; başlayan sayısını döndürür. */
  saldırtGönder(birimler: readonly Birim[], hedef: SaldırıHedefi): number {
    this.komutVerildi(birimler);
    if (birimMi(hedef)) return grubaSaldırt(this, birimler, hedef);
    let başlayan = 0;
    for (const b of birimler) if (saldırıyaBaşlat(b, hedef)) başlayan++;
    return başlayan;
  }

  /**
   * Askerleri bir yere saldırarak yürütür: yolda gördükleri düşmanla
   * savaşır, sonra yola devam ederler. Köylüler seçimdeyse yalnızca yürür.
   * Yürüyen birim sayısını döndürür.
   */
  saldırarakYürüt(birimler: readonly Birim[], hedef: KaroKonumu): number {
    const sayı = this.yürüt(birimler, hedef);
    for (const b of birimler) {
      const yer = b.gidilenYer;
      if (!savaşçıMı(b.tür) || !yer) continue;
      b.yürüyüş = { x: yer.x, z: yer.z, saldırarak: true };
      b.taramaSayacı = 0;
    }
    return sayı;
  }

  /** Oyuncu komutu kaçışı ve yarıda kalan yürüyüşü bitirir: birim artık verilen işi yapar. */
  private komutVerildi(birimler: readonly Birim[]): void {
    for (const b of birimler) {
      // Sığınaktaki ya da sığınmaya giden birim önce çıkar; sonra emri yapar.
      if (b.sığınak || b.görev?.tür === "sığınma") sığınaktanÇıkar(this, b);
      b.kaçış = null;
      b.yürüyüş = null;
    }
  }

  /**
   * Köylüleri ve beyi en yakın yeri olan sığınağa (oba; bey için oba ya da
   * kale) yollar. Yola çıkan sayısını döndürür.
   */
  sığınmayaGönder(birimler: readonly Birim[]): number {
    let başlayan = 0;
    for (const b of birimler) {
      if (b.sığınak) continue;
      const bina = enYakınSığınak(this, b, Infinity);
      if (bina && sığınmayaGönder(this, b, bina)) başlayan++;
    }
    return başlayan;
  }

  /** Sığınaktaki birimi çıkarır; eski işine döner. */
  sığınaktanÇıkar(birim: Birim): void {
    sığınaktanÇıkar(this, birim);
  }

  /** Obanın zilini çalar: bölgedeki köylüler içeri koşar. Çağrılan sayısını döndürür. */
  zilÇal(oba: Bina): number {
    return zilÇal(this, oba);
  }

  /** Zili susturur: içeridekiler ve yoldakiler son işlerine döner. */
  zilSustur(oba: Bina): void {
    zilSustur(this, oba);
  }

  atışEkle(x1: number, z1: number, x2: number, z2: number, taş: boolean): void {
    const atış = this.atışlar[this.atışSayısı % ATIŞ_HALKASI]!;
    atış.x1 = x1;
    atış.z1 = z1;
    atış.x2 = x2;
    atış.z2 = z2;
    atış.taş = taş;
    this.atışSayısı++;
    this.sesOlayıEkle(taş ? "taş" : "ok", x1, z1, -1);
  }

  /** Ses sistemi için bir olay yazar; yeni nesne oluşturmaz. */
  sesOlayıEkle(tür: SesOlayıTürü, x: number, z: number, takım: Takım | -1): void {
    const olay = this.sesOlayları[this.sesOlayıSayısı % SES_HALKASI]!;
    olay.tür = tür;
    olay.x = x;
    olay.z = z;
    olay.takım = takım;
    this.sesOlayıSayısı++;
  }

  /** Saldıran uzaktan mı vuruyor (okçu, mancınık, ok atan bina)? */
  private uzaktanMı(saldıran: Saldıran): boolean {
    return !("canlı" in saldıran) || saldıran.bilgi.saldırıTürü === "ok";
  }

  birimeHasar(saldıran: Saldıran, hedef: Birim, miktar: number): void {
    if (!hedef.canlı || hedef.can <= 0) return;
    if ("canlı" in saldıran) miktar = this.efsaneyeGöre(saldıran, miktar);
    if (hedef.tür === "bey" && hedef.beyÖzellikleri?.has("kalkan")) miktar *= KALKAN_ÇARPANI;
    hedef.can -= miktar;
    if ("canlı" in saldıran) this.yar(saldıran, hedef, miktar);
    hedef.sonHasar = this.zaman;
    this.sesOlayıEkle(this.uzaktanMı(saldıran) ? "isabet" : "vuruş", hedef.x, hedef.z, hedef.takım);
    if (hedef.can <= 0) {
      this.ölecekler.push(hedef);
      return;
    }
    const saldıranBirim = "canlı" in saldıran ? saldıran : null;
    if (hedef.tür === "köylü" || hedef.bilgi.saldırmaz) {
      // Köylüden darbe alan köylü karşılık verir; asker ya da ok gelince kaçar.
      // Kervan hiç karşılık vermez, kaçar.
      if (hedef.tür === "köylü" && saldıranBirim?.tür === "köylü") {
        if (hedef.görev?.tür !== "saldırı") saldırıyaBaşlat(hedef, saldıranBirim, true);
      } else if (
        hedef.tür === "köylü" &&
        hedef.görev?.tür === "saldırı" &&
        !hedef.görev.kendiliğinden &&
        hedef.can >= hedef.bilgi.can * MİLİS_KAÇMA_ORANI
      ) {
        // Emirle saldıran köylü, canı çok düşmedikçe vurulunca kaçmaz.
      } else if (!this.korunmayaKoş(hedef)) {
        this.kaç(hedef, saldıran);
      }
      return;
    }
    if (hedef.görev === null) {
      if (hedef.hareketEdiyorMu) {
        // Yürürken kuleden ok yiyen asker emrini sürdürür.
        if (!saldıranBirim) return;
        // Yürürken vurulan asker karşılık verir; savaş bitince yoluna devam eder.
        const yer = hedef.gidilenYer;
        if (!hedef.yürüyüş && yer) hedef.yürüyüş = { x: yer.x, z: yer.z, saldırarak: false };
      }
      // Boştaki asker kendisine vurana döner.
      saldırıyaBaşlat(hedef, saldıran, true);
    } else if (saldıranBirim) {
      enYakınTehdideGeç(hedef, saldıranBirim);
    }
    if (saldıranBirim) yardımÇağır(this, hedef, saldıranBirim);
  }

  binayaHasar(saldıran: Birim, hedef: Bina, miktar: number): void {
    if (hedef.kaldırıldı || hedef.can <= 0) return;
    if (sonKaleMi(hedef)) miktar *= SON_KALE_HASAR_ÇARPANI;
    if (hedef.taşMı && !this.uzaktanMı(saldıran)) miktar *= TAŞ_YAKIN_HASAR_ÇARPANI;
    hedef.can -= miktar;
    hedef.sonHasar = this.zaman;
    const yarı = hedef.boyut / 2;
    const tür = this.uzaktanMı(saldıran) ? "isabet" : "binayaVuruş";
    this.sesOlayıEkle(tür, hedef.x + yarı, hedef.z + yarı, hedef.takım);
    if (hedef.can <= 0) this.yıkılacaklar.push(hedef);
  }

  köprüyeHasar(_saldıran: Birim, hedef: Geçit, miktar: number): void {
    if (!hedef.yıkılabilir) return;
    hedef.can -= miktar;
    hedef.sonHasar = this.zaman;
    if (hedef.can <= 0) this.köprüyüYık(hedef);
  }

  /**
   * Canı biten köprü çöker: köprü yerine döner ve kimsenin olmaz. Üstündeki
   * birimler en yakın kıyıya çıkar, yolu köprüden geçenler yeni yol arar.
   */
  köprüyüYık(geçit: Geçit): void {
    if (!geçit.yıkılabilir) return;
    geçit.durum = "boş";
    geçit.takım = null;
    geçit.ilerleme = 0;
    geçit.can = KÖPRÜ_CANI;
    this.harita.köprüyüKapat(geçit);
    this.engelDeğişti(geçit);
  }

  /**
   * Darbe alan köylü yakındaki yeri olan kendi obasına koşar; zaten
   * sığınmaya gidiyorsa yoluna devam eder. Sığınak yoksa `false` döner.
   */
  private korunmayaKoş(köylü: Birim): boolean {
    if (köylü.tür !== "köylü") return false;
    if (köylü.görev?.tür === "sığınma") {
      köylü.görev.bina.tehlikeGörüldü = true;
      return true;
    }
    const oba = enYakınSığınak(this, köylü, SIĞINMA_YARIÇAPI);
    if (!oba || !sığınmayaGönder(this, köylü, oba)) return false;
    // Darbe alıp sığınan için düşman görülmüş sayılır: tehlike geçince çıkar.
    oba.tehlikeGörüldü = true;
    oba.güvenliSüre = 0;
    return true;
  }

  /** Köylü saldırgandan uzağa koşar; kaçış sürerken darbe alırsa süre yenilenir. */
  private kaç(köylü: Birim, saldıran: Saldıran): void {
    if (köylü.kaçış) {
      köylü.kaçış.kalan = KAÇIŞ_SÜRESİ;
      if (köylü.hareketEdiyorMu) return;
    } else {
      köylü.kaçış = { kalan: KAÇIŞ_SÜRESİ, önceki: köylü.görev };
    }
    köylü.görev = null;
    köylü.yerindeBekle = true;
    const kaynakX = "canlı" in saldıran ? saldıran.x : saldıran.merkez.x;
    const kaynakZ = "canlı" in saldıran ? saldıran.z : saldıran.merkez.z;
    let dx = köylü.x - kaynakX;
    let dz = köylü.z - kaynakZ;
    const u = Math.hypot(dx, dz) || 1;
    dx /= u;
    dz /= u;
    const { harita } = this;
    const hedef = harita.karoBul(
      Math.min(Math.max(köylü.x + dx * KAÇIŞ_UZAKLIĞI, 0), harita.genişlik - 1),
      Math.min(Math.max(köylü.z + dz * KAÇIŞ_UZAKLIĞI, 0), harita.derinlik - 1),
    );
    const [varış] = hedefleriDağıt(harita, hedef, 1);
    if (!varış || !yolBütçesiVarMı()) return;
    const yol = yolBul(harita, köylü.karo, varış, köylü.takım);
    if (yol) köylü.yolAta(harita, yol);
  }

  /** Kaçış süresi dolan köylü eski işine döner. */
  private kaçışGüncelle(birim: Birim, dt: number): void {
    const kaçış = birim.kaçış;
    if (!kaçış) return;
    kaçış.kalan -= dt;
    if (kaçış.kalan > 0 || birim.hareketEdiyorMu) return;
    birim.kaçış = null;
    birim.yerindeBekle = false;
    if (birim.görev === null) birim.görev = kaçış.önceki;
  }

  /** Kare içinde ölen birimleri ve yıkılan binaları kaldırır, maçın bitip bitmediğine bakar. */
  private kayıplarıKaldır(): void {
    if (this.ölecekler.length === 0 && this.yıkılacaklar.length === 0) return;
    for (const birim of this.ölecekler) {
      this.sesOlayıEkle("ölüm", birim.x, birim.z, birim.takım);
      this.birimiKaldır(birim);
    }
    for (const bina of this.yıkılacaklar) this.binayıYık(bina);
    this.ölecekler.length = 0;
    this.yıkılacaklar.length = 0;
    this.zaferDenetle();
  }

  /**
   * Taraf son binasını ya da birimini (savaşta, iptalde ya da yıkımda) kaybettiyse
   * ve öbür tarafın ayakta bir şeyi varsa öbür taraf kazanır.
   */
  private yenildiMi(takım: Takım): void {
    if (this.kazanan !== null) return;
    let kendisi = false;
    let öbürü = false;
    for (const b of this.binalar) {
      if (b.takım === takım) kendisi = true;
      else öbürü = true;
    }
    for (const b of this.birimler) {
      if (b.takım === takım) kendisi = true;
      else öbürü = true;
    }
    if (!kendisi && öbürü) {
      this.kazanan = takım === 0 ? 1 : 0;
      this.zaferNedeni = "yıkım";
    }
  }

  /** Bir tarafın hiç binası ve birimi kalmadıysa öbür taraf kazanır. */
  private zaferDenetle(): void {
    const ayakta = [false, false];
    for (const b of this.binalar) ayakta[b.takım] = true;
    for (const b of this.birimler) ayakta[b.takım] = true;
    if (this.kazanan !== null) return;
    if (!ayakta[0]) this.kazanan = 1;
    else if (!ayakta[1]) this.kazanan = 0;
    if (this.kazanan !== null) this.zaferNedeni = "yıkım";
  }

  güncelle(dt: number): void {
    if (this.kazanan !== null) return;
    this.zaman += dt;
    yolBütçesiniYenile();
    // Kopya üzerinde dönülür: biten oba başka temelleri iptal ettirebilir.
    const kopya = this.binaKopyası;
    kopya.length = 0;
    for (const bina of this.binalar) kopya.push(bina);
    for (const bina of kopya) {
      if (!this.binalar.includes(bina)) continue;
      if (bina.tamamlandı) {
        this.üretimGüncelle(bina, dt);
        this.onarımİlerlet(bina, dt);
        binaAtışı(this, bina, dt);
        sığınakGüncelle(this, bina, dt);
        if (bina.sökülüyor) this.sökümİlerlet(bina, dt);
      } else if (bina.taşınan?.kaldırıldı) {
        // Taşınan bina sökülmeden yıkıldı: yeni yerdeki temelin de anlamı kalmadı.
        this.temeliİptalEt(bina);
      } else this.kurmaİlerlet(bina, dt);
    }
    this.köprüleriİlerlet(dt);
    for (const köy of this.köyler) köyGüncelle(this, köy, dt);
    saldırganlarıSay(this.birimler);
    for (const birim of this.birimler) {
      // İş verilen birim artık oyuncunun bıraktığı yerde beklemez.
      if (birim.görev && birim.görev.tür !== "bekleme") birim.yerindeBekle = false;
      toplamaGüncelle(this, birim, dt);
      kurmaGüncelle(this, birim, dt);
      köprüGüncelle(this, birim, dt);
      elçiGüncelle(this, birim, dt);
      kervanGüncelle(this, birim, dt);
      sığınmaGüncelle(this, birim, dt);
      saldırıGüncelle(this, birim, dt);
      kaynakYıkmaGüncelle(this, birim, dt);
      nöbetGüncelle(this, birim, dt);
      this.kaçışGüncelle(birim, dt);
      this.beklemeGüncelle(birim, dt);
    }
    this.beyleriGüncelle(dt);
    this.hayvanYöneticisi.güncelle(this, dt);
    this.kayıplarıKaldır();
    this.birimYöneticisi.güncelle(dt);
  }

  /**
   * Tarafın beyini verilen binanın yanına koyar. Maç başında bir kez çağrılır;
   * beyi olan tarafa ikinci bey gelmez.
   */
  beyDoğur(takım: Takım, oba: Bina): Birim | null {
    if (this.beyler[takım]) return this.beyler[takım];
    const merkez = { x: this.harita.genişlik / 2, z: this.harita.derinlik / 2 };
    const yer = oba.çevreKaroları(this.harita, merkez)[0];
    if (!yer) return null;
    const bey = this.birimYöneticisi.ekle("bey", takım, { x: yer.x + 0.5, z: yer.z + 0.5 });
    bey.beyÖzellikleri = this.gelişim(takım).beyÖzellikleri;
    this.beyler[takım] = bey;
    this.beyiGüncelle(takım);
    return bey;
  }

  /** Tarafın seçtiği bey özelliği; bey ölse de tarafın özelliği olarak kalır. */
  özellikVarMı(takım: Takım, özellik: BeyÖzelliği): boolean {
    return this.gelişim(takım).beyÖzellikleri.has(özellik);
  }

  /**
   * Özelliği seçilmemiş en eski çağ; hepsi seçildiyse `null`. Çağ atlayınca
   * o çağın kartları açılır, seçilmeden kapatılırsa seçim burada bekler.
   */
  seçilecekÇağ(takım: Takım): Çağ | null {
    const gelişim = this.gelişim(takım);
    for (let çağ = 1; çağ <= gelişim.çağ; çağ++) {
      let seçildi = false;
      for (const ö of gelişim.beyÖzellikleri) if (BEY_ÖZELLİKLERİ[ö].çağ === çağ) seçildi = true;
      if (!seçildi) return çağ as Çağ;
    }
    return null;
  }

  /** Özelliği seçer; çağı gelmediyse ya da o çağdan biri seçildiyse `false` döner. */
  beyÖzelliğiSeç(takım: Takım, özellik: BeyÖzelliği): boolean {
    const bilgi = BEY_ÖZELLİKLERİ[özellik];
    const gelişim = this.gelişim(takım);
    if (bilgi.çağ > gelişim.çağ) return false;
    for (const ö of gelişim.beyÖzellikleri) if (BEY_ÖZELLİKLERİ[ö].çağ === bilgi.çağ) return false;
    gelişim.beyÖzellikleri.add(özellik);
    this.beyiGüncelle(takım);
    if (özellik === "surUstası") this.duvarlarıGüncelle(takım);
    return true;
  }

  /** Binanın tarafa göre bedeli: taş duvar sonrası duvar taştandır, tutumluluk indirir. */
  binaBedeli(tür: BinaTürü, takım: Takım): Maliyet {
    const asıl =
      duvarMı(tür) && this.taşDuvarMı(takım)
        ? TAŞ_DUVAR_BİLGİSİ[tür].maliyet
        : BİNA_BİLGİSİ[tür].maliyet;
    return this.özellikVarMı(takım, "tutumluluk") ? (İNDİRİMLİ.get(asıl) ?? asıl) : asıl;
  }

  geliştirmeBedeli(ad: GeliştirmeAdı, takım: Takım): Maliyet {
    const asıl = GELİŞTİRME_BİLGİSİ[ad].maliyet;
    return this.özellikVarMı(takım, "tutumluluk") ? (İNDİRİMLİ.get(asıl) ?? asıl) : asıl;
  }

  /** Taraf "Taş duvar" geliştirmesini yaptı mı? */
  taşDuvarMı(takım: Takım): boolean {
    return this.gelişim(takım).yapıldıMı("taşDuvar");
  }

  /**
   * İki karo arasındaki çizgiye duvar temelleri koyar ve köylüleri en yakın
   * parçaya yollar. Kurulamayan karolar atlanır; hazine yettiği kadar parça
   * konur. Konan parça sayısını döndürür.
   */
  duvarÇiz(
    takım: Takım,
    başlangıç: KaroKonumu,
    bitiş: KaroKonumu,
    köylüler: readonly Birim[] = [],
  ): number {
    const konanlar: Bina[] = [];
    for (const k of duvarÇizgisi(başlangıç, bitiş)) {
      if (this.yerleşimDenetle("duvar", takım, k.x, k.z) !== "uygun") continue;
      if (!this.hazine(takım).harca(this.binaBedeli("duvar", takım))) break;
      konanlar.push(this.binaEkle("duvar", takım, k.x, k.z, 0));
    }
    const ilk = konanlar[0];
    if (!ilk) return 0;
    this.sesOlayıEkle("temel", ilk.merkez.x, ilk.merkez.z, takım);
    if (köylüler.length === 0) return konanlar.length;
    // Her köylü kendine en yakın parçadan başlar; biten parçadan sonrakine geçer.
    this.komutVerildi(köylüler);
    for (const köylü of köylüler) {
      let enYakın = ilk;
      for (const b of konanlar) if (b.uzaklık(köylü) < enYakın.uzaklık(köylü)) enYakın = b;
      kurmayaBaşlat(köylü, enYakın);
    }
    return konanlar.length;
  }

  /** Bitmiş duvarı kapıya çevirir: bedeli yoktur, hemen olur. */
  kapıYap(bina: Bina): boolean {
    if (bina.tür !== "duvar" || !bina.tamamlandı || bina.kaldırıldı) return false;
    const oran = bina.can / bina.bilgi.can;
    bina.tür = "kapı";
    bina.can = bina.bilgi.can * oran;
    this.harita.duvarİşaretle(bina.x, bina.z, bina.takım, true);
    this.binalarDeğişti();
    return true;
  }

  /**
   * Bitmiş duvarı kule temeline çevirir: bedel düşer, köylüler gidip kurar.
   * Temelin canı duvarınkinden aşağı düşmez; iptal edilirse parça duvara döner.
   */
  kuleyeÇevir(bina: Bina, köylüler: readonly Birim[] = []): KuleSonucu {
    if (bina.tür !== "duvar" || !bina.tamamlandı || bina.kaldırıldı) return "olmaz";
    if (!this.binaAçıkMı("kule", bina.takım)) return "çağKilitli";
    if (!this.hazine(bina.takım).harca(this.binaBedeli("kule", bina.takım))) {
      return "kaynakYetersiz";
    }
    bina.dönüşenden = { tür: "duvar", can: bina.bilgi.can };
    bina.tür = "kule";
    bina.ilerleme = 0;
    this.binalarDeğişti();
    this.sesOlayıEkle("temel", bina.merkez.x, bina.merkez.z, bina.takım);
    this.kurmayaGönder(köylüler, bina);
    return "tamam";
  }

  /** Kuleye çevirme iptal: parça duvara döner, bedelin kalan kısmı geri verilir. */
  private dönüşümüİptalEt(bina: Bina): void {
    const önceki = bina.dönüşenden!;
    const kalan = 1 - bina.ilerleme;
    const bedel = this.binaBedeli(bina.tür, bina.takım);
    bina.tür = önceki.tür;
    bina.dönüşenden = null;
    bina.ilerleme = 1;
    bina.can = Math.min(bina.can, bina.bilgi.can);
    for (const b of this.birimler) {
      if (b.görev?.tür === "kurma" && b.görev.bina === bina) {
        b.dur();
        b.görev = null;
      }
    }
    const iade: Partial<Record<KaynakCinsi, number>> = {};
    for (const [cins, miktar] of Object.entries(bedel) as [KaynakCinsi, number][]) {
      iade[cins] = Math.floor(miktar * kalan);
    }
    this.hazine(bina.takım).iadeEt(iade);
    this.binalarDeğişti();
  }

  /**
   * Tarafın duvar parçalarını taş duvara ve sur ustasına göre yeniler; can
   * oranları korunur.
   */
  private duvarlarıGüncelle(takım: Takım): void {
    const taş = this.taşDuvarMı(takım);
    const güçlü = this.özellikVarMı(takım, "surUstası");
    for (const b of this.binalar) {
      if (b.takım !== takım || !duvarMı(b.tür)) continue;
      if (b.taşMı === taş && b.güçlü === güçlü) continue;
      const oran = b.can / b.bilgi.can;
      b.taşMı = taş;
      b.güçlü = güçlü;
      b.can = b.bilgi.can * oran;
      if (b.dönüşenden) b.dönüşenden.can = duvarBilgisi("duvar", taş, güçlü).can;
    }
    this.binalarDeğişti();
  }

  /** Beyin değerlerini çağa ve özelliklere göre yeniler; canın oranı korunur. */
  private beyiGüncelle(takım: Takım): void {
    const bey = this.beyler[takım];
    if (!bey) return;
    const oran = bey.can / bey.bilgi.can;
    bey.özelBilgi = beyBilgisi(this.çağ(takım), this.gelişim(takım).beyÖzellikleri);
    bey.can = bey.bilgi.can * oran;
  }

  /** Dışarıdaki bey dinlenince iyileşir; hazine özelliği altın getirir. */
  private beyleriGüncelle(dt: number): void {
    for (const takım of TAKIMLAR) {
      const bey = this.beyler[takım];
      if (bey && bey.dışarıda && this.zaman - bey.sonHasar >= BEY_DİNLENME) {
        bey.can = Math.min(bey.bilgi.can, bey.can + BEY_DIŞ_İYİLEŞMESİ * dt);
      }
      if (!this.özellikVarMı(takım, "hazine")) continue;
      this.hazineSayacı[takım] -= dt;
      if (this.hazineSayacı[takım] > 0) continue;
      this.hazineSayacı[takım] += HAZİNE_ARALIĞI;
      this.hazine(takım).ekle("altın", HAZİNE_ALTINI);
    }
  }

  /** Efsane: düşman beyinin yakınındaki birimin darbesi zayıflar. */
  private efsaneyeGöre(saldıran: Birim, miktar: number): number {
    const bey = this.beyler[saldıran.takım === 0 ? 1 : 0];
    if (!bey || !bey.dışarıda || !bey.beyÖzellikleri?.has("efsane")) return miktar;
    const u = Math.hypot(bey.x - saldıran.x, bey.z - saldıran.z);
    return u <= EFSANE_YARIÇAPI ? Math.max(1, miktar - EFSANE_EKSİSİ) : miktar;
  }

  /** Yarma: beyin yakın darbesi hedefin çevresindeki düşmanlara yarı hasar verir. */
  private yar(saldıran: Birim, hedef: Birim, miktar: number): void {
    if (this.yarmaSürüyor || saldıran.tür !== "bey") return;
    if (!saldıran.beyÖzellikleri?.has("yarma") || this.uzaktanMı(saldıran)) return;
    this.yarmaSürüyor = true;
    const yarma = Math.max(1, miktar * YARMA_ORANI);
    const sınır = YARMA_YARIÇAPI * YARMA_YARIÇAPI;
    for (const b of this.birimler) {
      if (b === hedef || b.takım === saldıran.takım || !b.dışarıda || !b.canlı) continue;
      const dx = b.x - hedef.x;
      const dz = b.z - hedef.z;
      if (dx * dx + dz * dz <= sınır) this.birimeHasar(saldıran, b, yarma);
    }
    this.yarmaSürüyor = false;
  }

  /**
   * Boşta kalan köylüyü bir süre sonra toplanma alanına yollar ve orada
   * kendine ayrılmış yerde tutar.
   */
  private beklemeGüncelle(birim: Birim, dt: number): void {
    if (birim.tür !== "köylü") return;
    if (birim.görev === null) {
      if (birim.yerindeBekle || birim.hareketEdiyorMu) {
        birim.boştaSüre = 0;
        return;
      }
      birim.boştaSüre += dt;
      if (birim.boştaSüre < TOPLANMA_GECİKMESİ) return;
      birim.boştaSüre = 0;
      // Sırtında yük olan köylü önce yükünü bırakır; bırakınca yeniden boşa çıkar.
      if (
        birim.taşınan &&
        birim.taşınan.miktar > 0 &&
        this.bırakmaYeriVarMı(birim.takım, birim.taşınan.cins)
      ) {
        bırakmayaYolla(birim);
        return;
      }
      const oba = this.toplanmaObası(birim);
      if (!oba) return;
      birim.görev = {
        tür: "bekleme",
        oba,
        aşama: "alanaGidiyor",
        yer: null,
        bekleme: 0,
        denemeler: 0,
      };
    }
    const görev = birim.görev;
    if (görev.tür !== "bekleme") return;
    if (görev.bekleme > 0) görev.bekleme -= dt;
    if (!this.binalar.includes(görev.oba)) {
      birim.dur();
      birim.görev = null;
      return;
    }
    const { harita } = this;
    if (görev.yer && !harita.geçilebilirMi(görev.yer.karo.x, görev.yer.karo.z)) görev.yer = null;
    if (görev.yer) {
      const { nokta } = görev.yer;
      if (Math.hypot(birim.x - nokta.x, birim.z - nokta.z) <= TOPLANMA_VARIŞ_PAYI) {
        birim.dur();
        görev.aşama = "bekliyor";
        // Sıradakiler hep aynı yöne, obaya bakar.
        const m = görev.oba.merkez;
        birim.yön = Math.atan2(m.x - nokta.x, m.z - nokta.z);
        return;
      }
    }
    if (birim.hareketEdiyorMu || görev.bekleme > 0 || !yolBütçesiVarMı()) return;
    görev.aşama = "alanaGidiyor";
    görev.yer ??= this.toplanmaYeriSeç(birim, görev.oba);
    const yol = görev.yer ? yolBul(harita, birim.karo, görev.yer.karo, birim.takım) : null;
    if (görev.yer && yol !== null) {
      birim.yolAta(harita, yol, görev.yer.nokta);
      return;
    }
    // Alana ulaşılamıyor: birkaç denemeden sonra köylü yerinde kalır.
    görev.yer = null;
    görev.bekleme = 1;
    if (++görev.denemeler >= 3) {
      birim.görev = null;
      birim.yerindeBekle = true;
    }
  }

  /** Alanda başkasının tutmadığı ilk yer; alan doluysa ona yakın boş bir karo. */
  private toplanmaYeriSeç(birim: Birim, oba: Bina): DuruşYeri | null {
    const tutulan = new Set<string>();
    for (const b of this.birimler) {
      if (b !== birim && b.görev?.yer) tutulan.add(`${b.görev.yer.karo.x},${b.görev.yer.karo.z}`);
    }
    const alan = this.toplanmaAlanı(oba);
    let karo = alan.find((k) => !tutulan.has(`${k.x},${k.z}`)) ?? null;
    if (!karo) {
      const başlangıç = alan[0] ?? this.harita.karoBul(oba.merkez.x, oba.merkez.z);
      karo = hedefleriDağıt(this.harita, başlangıç, 1, tutulan)[0] ?? null;
    }
    return karo ? { karo, nokta: { x: karo.x + 0.5, z: karo.z + 0.5 } } : null;
  }

  /**
   * Köylünün gideceği toplanma alanının obası: bulunduğu bölge kendi
   * tarafınınsa oradaki oba, değilse en yakın kendi obası.
   */
  private toplanmaObası(birim: Birim): Bina | null {
    const bölge = this.harita.bölge(birim.karo.x, birim.karo.z);
    const buradaki = bölge === null ? null : this.bölgeninObası(bölge);
    if (buradaki?.takım === birim.takım) return buradaki;
    let enYakın: Bina | null = null;
    let enYakınUzaklık = Infinity;
    for (const bina of this.binalar) {
      if (bina.tür !== "oba" || !bina.tamamlandı || bina.takım !== birim.takım) continue;
      const u = bina.uzaklık(birim);
      if (u < enYakınUzaklık) {
        enYakın = bina;
        enYakınUzaklık = u;
      }
    }
    return enYakın;
  }

  /**
   * Yiyeceği bitmiş tarlanın ekim bedelini öder; tarlaya gelen ya da orada
   * bekleyen köylü eker. Tarla ekim beklemiyorsa ya da bedel zaten ödendiyse
   * bir şey yapmaz.
   */
  tarlayıEk(bina: Bina): "tamam" | "kaynakYetmiyor" {
    if (!bina.ekimBekliyor || bina.ekimÖdendi) return "tamam";
    if (!this.hazine(bina.takım).harca(EKİM_BEDELİ)) return "kaynakYetmiyor";
    bina.ekimÖdendi = true;
    return "tamam";
  }

  /** Tarlanın otomatik ekimini açar ya da kapatır. */
  otomatikEkDeğiştir(bina: Bina): void {
    if (bina.tür === "tarla") bina.otomatikEk = !bina.otomatikEk;
  }

  /** Köylüleri kendi hasarlı binasını onarmaya yollar; başlayan sayısını döndürür. */
  onarmayaGönder(birimler: readonly Birim[], bina: Bina): number {
    this.komutVerildi(birimler);
    let başlayan = 0;
    for (const b of birimler) if (onarmayaBaşlat(b, bina)) başlayan++;
    return başlayan;
  }

  /**
   * Onaranlar binayı kurma hızıyla onarır. Onarılan can için bedelin bir
   * kısmı azar azar ödenir; hazine karşılayamazsa onarım durur.
   */
  private onarımİlerlet(bina: Bina, dt: number): void {
    const enYüksek = bina.enYüksekCan;
    if (bina.can >= enYüksek) {
      bina.onarımBekliyor = false;
      return;
    }
    const hız = kurmaHızı(kuranSayısı(this.birimler, bina));
    if (hız === 0) return;
    const artış = Math.min(enYüksek - bina.can, (enYüksek / bina.bilgi.süre) * hız * dt);
    const oran = (artış / bina.bilgi.can) * ONARIM_BEDEL_ORANI;
    const hazine = this.hazine(bina.takım);
    const bedel = this.onarımBedeli;
    const maliyet = this.binaBedeli(bina.tür, bina.takım);
    for (const cins of KAYNAK_CİNSLERİ) bedel[cins] = (maliyet[cins] ?? 0) * oran;
    bina.onarımBekliyor = !hazine.harca(bedel);
    if (!bina.onarımBekliyor) bina.can += artış;
  }

  /**
   * Sökenler binayı kurma hızıyla, kurma süresinin `SÖKÜM_ORANI` katında söker.
   * Söküm bitince bina kalkar (bedeli geri verilmez, üretim sırası iade edilir),
   * tarlanın kalan yiyeceği yeni temele geçer ve sökenler yeni temeli kurmaya gider.
   */
  private sökümİlerlet(bina: Bina, dt: number): void {
    const hedef = bina.taşımaHedefi;
    if (!hedef) return;
    const hız = kurmaHızı(sökenSayısı(this.birimler, bina));
    if (hız === 0) return;
    bina.sökümİlerlemesi = Math.min(
      1,
      bina.sökümİlerlemesi + (dt / (bina.bilgi.süre * SÖKÜM_ORANI)) * hız,
    );
    if (bina.sökümİlerlemesi < 1) return;
    bina.taşımaHedefi = null;
    hedef.taşınan = null;
    if (bina.tür === "tarla") {
      hedef.kalanYiyecek = bina.kalanYiyecek;
      hedef.otomatikEk = bina.otomatikEk;
      hedef.ekimÖdendi = bina.ekimÖdendi;
    }
    for (const üretim of bina.kuyruk) this.hazine(bina.takım).iadeEt(üretim.maliyet);
    bina.kuyruk.length = 0;
    const sökenler = this.birimler.filter(
      (b) => b.görev?.tür === "kurma" && b.görev.bina === bina && b.görev.söküm,
    );
    this.binaKaldır(bina, false);
    for (const b of sökenler) kurmayaBaşlat(b, hedef);
  }

  private kurmaİlerlet(bina: Bina, dt: number): void {
    // Taşınan bina daha sökülmedi: malzeme gelmeden temel kurulamaz.
    if (bina.taşınan) return;
    let hız = kurmaHızı(kuranSayısı(this.birimler, bina));
    if (hız === 0) return;
    if (this.özellikVarMı(bina.takım, "ustaEller")) hız *= USTA_ELLER_ÇARPANI;
    if (duvarMı(bina.tür) && this.özellikVarMı(bina.takım, "surUstası")) hız *= SUR_USTASI_HIZI;
    const önce = bina.ilerleme;
    bina.ilerleme = Math.min(1, bina.ilerleme + (dt / bina.bilgi.süre) * hız);
    // Kurulan kısım canı da artırır; temel hasar aldıysa aradaki fark korunur.
    if (bina.ilerleme > Math.max(önce, 0.1)) {
      bina.can += bina.bilgi.can * (bina.ilerleme - Math.max(önce, 0.1));
      // Kuleye çevrilen duvarın canı duvarınkinden başlar; bitmiş kuleyi aşmaz.
      if (bina.dönüşenden) bina.can = Math.min(bina.can, bina.enYüksekCan);
    }
    if (!bina.tamamlandı) return;
    bina.dönüşenden = null;
    this.binalarDeğişti();
    this.sesOlayıEkle("binaBitti", bina.merkez.x, bina.merkez.z, bina.takım);
    // Bölgede ilk biten oba bölgeyi alır; oradaki öbür oba temelleri iptal edilir.
    if (bina.tür === "oba") {
      const bölge = this.binanınBölgesi(bina);
      for (const diğer of [...this.binalar]) {
        if (diğer.tür === "oba" && !diğer.tamamlandı && this.binanınBölgesi(diğer) === bölge) {
          this.temeliİptalEt(diğer);
        }
      }
    }
    for (const b of this.birimler) {
      if (b.görev?.tür === "kurma" && b.görev.bina === bina) kurmaBitti(this, b, bina);
    }
  }

  private binaEkle(tür: BinaTürü, takım: Takım, x: number, z: number, ilerleme: number): Bina {
    const bina = new Bina(this.sonrakiBinaKimliği++, tür, takım, x, z, ilerleme);
    // Tarlanın üstünden yürünür; içinde kalan birimler çıkarılmaz.
    const yürünebilir = tür === "tarla";
    this.harita.binaYerleştir(bina.kimlik, x, z, bina.boyut, yürünebilir);
    if (duvarMı(tür)) {
      bina.taşMı = this.taşDuvarMı(takım);
      bina.güçlü = this.özellikVarMı(takım, "surUstası");
      bina.can = bina.bilgi.can * Math.max(TEMEL_CAN_ORANI, ilerleme);
      this.harita.duvarİşaretle(x, z, takım, tür === "kapı");
    }
    this.binalar.push(bina);
    this.binalarDeğişti();
    if (!yürünebilir) this.engelDeğişti(bina);
    return bina;
  }

  /**
   * Yeni kapanan alanın içinde kalan birimleri en yakın boş karoya çıkarır;
   * yolu oradan geçen birimlere yeni yol bulur (bütçe yettiğince; kalanlar
   * sonraki karelerde).
   */
  private engelDeğişti(alan: { içerirMi(x: number, z: number): boolean }): void {
    const { harita } = this;
    for (const birim of this.birimler) {
      if (birim.sığınak) continue;
      const karo = birim.karo;
      if (alan.içerirMi(karo.x, karo.z)) {
        const [çıkış] = hedefleriDağıt(harita, karo, 1);
        if (çıkış) {
          birim.x = çıkış.x + 0.5;
          birim.z = çıkış.z + 0.5;
        }
      }
      if (!birim.hareketEdiyorMu || !birim.yoluKesildiMi(harita)) continue;
      const varış = birim.varışNoktası!;
      const varışKarosu = harita.karoBul(varış.x, varış.z);
      // Bina bir ordunun yoluna düşerse her asker için uzun bir arama gerekir;
      // bütçe bitince kalanların yolu sonraki karelerde aranır.
      if (!yolBütçesiVarMı()) {
        birim.dur();
        if (harita.geçilebilirMi(varışKarosu.x, varışKarosu.z, birim.takım)) {
          birim.bekleyenVarış = varışKarosu;
        }
        continue;
      }
      const yol = harita.geçilebilirMi(varışKarosu.x, varışKarosu.z, birim.takım)
        ? yolBul(harita, birim.karo, varışKarosu, birim.takım)
        : null;
      // Yol bulunamazsa birim durur; işi varsa iş mantığı yeni yer arar.
      if (yol === null) birim.dur();
      else birim.yolAta(harita, yol, varış);
    }
  }

  private üretimGüncelle(bina: Bina, dt: number): void {
    const üretim = bina.kuyruk[0];
    if (!üretim) {
      bina.bekliyor = false;
      return;
    }
    const birimMi = birimTürüMü(üretim.tür);
    bina.bekliyor = birimMi && this.nüfus(bina.takım) >= this.nüfusSınırı(bina.takım);
    if (bina.bekliyor) return;
    üretim.kalanSüre -= dt;
    if (üretim.kalanSüre > 0) return;
    bina.kuyruk.shift();
    const gelişim = this.gelişim(bina.takım);
    const { x, z } = bina.merkez;
    if (birimTürüMü(üretim.tür)) {
      this.doğur(bina, üretim.tür);
      this.sesOlayıEkle("birimHazır", x, z, bina.takım);
    } else if (üretim.tür === "çağAtla") {
      gelişim.çağ = sonrakiÇağ(gelişim.çağ) ?? gelişim.çağ;
      this.beyiGüncelle(bina.takım);
      this.sesOlayıEkle("çağ", x, z, bina.takım);
    } else {
      gelişim.yapılanlar.add(üretim.tür);
      if (üretim.tür === "taşDuvar") this.duvarlarıGüncelle(bina.takım);
    }
  }

  /** Üretilen birimi binanın toplanma noktasına bakan yanına koyar ve oraya yollar. */
  private doğur(bina: Bina, tür: BirimTürü): void {
    const hedef = bina.toplanmaNoktası;
    const yön = hedef
      ? { x: hedef.x + 0.5, z: hedef.z + 0.5 }
      : { x: this.harita.genişlik / 2, z: this.harita.derinlik / 2 };
    const çıkış = bina.çevreKaroları(this.harita, yön)[0];
    if (!çıkış) return;
    const birim = this.birimYöneticisi.ekle(tür, bina.takım, {
      x: çıkış.x + 0.5,
      z: çıkış.z + 0.5,
    });
    if (!hedef) return;
    if (this.harita.kaynak(hedef.x, hedef.z) !== null) {
      this.toplamayaGönder([birim], hedef);
      return;
    }
    // Toplanma noktası bir köydeyse yeni kervan oraya ticarete gider.
    const köy = this.köyBul(this.harita.binaKimliği(hedef.x, hedef.z));
    if (köy && kervanGönder(birim, köy)) return;
    // Toplanma noktası kendi yarım temelindeyse yeni köylü kurmaya katılır,
    // kendi tarlasındaysa tarlada (doluysa yakındaki boş tarlada) çalışır.
    const hedefBina = this.binaBul(this.harita.binaKimliği(hedef.x, hedef.z));
    if (hedefBina && (kurmayaBaşlat(birim, hedefBina) || onarmayaBaşlat(birim, hedefBina))) return;
    if (
      hedefBina?.tür === "tarla" &&
      hedefBina.takım === birim.takım &&
      this.tarlayaGönder([birim], hedefBina)
    ) {
      return;
    }
    this.yürüt([birim], hedef);
  }

  /** Kullanılmamış, yaklaşılabilir ve aynı cinsten en yakın kaynak karosu (halka halka aranır). */
  private yakındakiBoşKaynak(
    merkez: KaroKonumu,
    cins: KaynakCinsi,
    kullanılan: Set<string>,
  ): KaroKonumu | null {
    for (let yarıçap = 1; yarıçap <= 6; yarıçap++) {
      for (let dz = -yarıçap; dz <= yarıçap; dz++) {
        for (let dx = -yarıçap; dx <= yarıçap; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== yarıçap) continue;
          const x = merkez.x + dx;
          const z = merkez.z + dz;
          if (kullanılan.has(`${x},${z}`)) continue;
          const tür = this.harita.kaynak(x, z);
          if (tür === null || KAYNAĞIN_CİNSİ[tür] !== cins) continue;
          if (yaklaşılabilirMi(this.harita, { x, z })) return { x, z };
        }
      }
    }
    return null;
  }
}

function birimTürüMü(tür: İşTürü): tür is BirimTürü {
  return tür in BİRİM_BİLGİSİ;
}

function uzaklık(birim: Birim, karo: KaroKonumu): number {
  return Math.hypot(birim.x - (karo.x + 0.5), birim.z - (karo.z + 0.5));
}

/** Görevi olmayan ve yürümeyen ya da toplanma alanında bekleyen köylü mü? */
function boştaMı(b: Birim): boolean {
  return (
    b.tür === "köylü" && (b.görev?.tür === "bekleme" || (b.görev === null && !b.hareketEdiyorMu))
  );
}
