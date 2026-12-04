import { EKİM_BEDELİ, EKİM_SÜRESİ, TARLA_HIZI, type Bina } from "../binalar/bina";
import type { Gelişim } from "../çağlar/geliştirme";
import { BİRİM_YARIÇAPI, type Birim, type DünyaNoktası, type Takım } from "../birimler/birim";
import type { Harita, KaroKonumu } from "../dünya/harita";
import { HAYVAN_YARIÇAPI, type Hayvan } from "../doğa/hayvan";
import { yolBul, yolBulEnYakına, yolBütçesiVarMı } from "../yolBulma/aYıldız";
import { KAYNAĞIN_CİNSİ, type Hazine, type KaynakCinsi } from "./kaynak";

/** Geliştirmesiz bir köylünün tek seferde taşıyabileceği en fazla kaynak. */
export const TAŞIMA_KAPASİTESİ = 10;
/** Tarla tükenince ya da doluysa boş tarla bu yarıçapta aranır (karo). */
export const TARLA_ARAMA_YARIÇAPI = 8;

/** Köylünün av hayvanına mızrak fırlattığı uzaklık (gövdeler arası, karo). */
export const AV_MENZİLİ = 3;
/** Mızrağın hasarı ve iki atış arasındaki süre (saniye). */
export const AV_HASARI = 3;
export const AV_ARALIĞI = 1.5;
/** Leşten saniyede toplanan yiyecek. */
export const LEŞ_HIZI = 0.9;
/** Leş tükenince başka leş ya da aynı sürüden geyik bu yarıçapta aranır (karo). */
const AV_ARAMA_YARIÇAPI = 9;
/** Leşin çevresinde köylülerin durduğu halkanın yarıçapı. */
const LEŞ_HALKASI = 0.75;
/** Kaçan hayvana yol en sık bu aralıkla yeniden aranır (saniye). */
const AV_YOL_YENİLEME = 0.6;

/** Saniyede toplanan kaynak miktarı. */
export const TOPLAMA_HIZI: Record<KaynakCinsi, number> = {
  yiyecek: 0.65,
  odun: 0.55,
  taş: 0.4,
  altın: 0.35,
};

/**
 * Duruş yeri, komşu karonun merkezinden kaynağa doğru bu kadar kaydırılır;
 * köylü kaynağın tam dibinde durur, karonun ortasında değil.
 */
const YER_KAYMASI = 0.24;
const YER_KAYMASI_KÖŞEGEN = 0.36;
/** Köylü duruş yerine bu kadar yaklaşınca varmış sayılır. */
export const VARIŞ_PAYI = 0.12;
/** Çalışan köylü yerinden bu kadar uzaklaşırsa işi bırakıp geri yürür. */
export const YERDEN_KOPMA = 0.3;
/** Köylü, binanın kenarına bu kadar yaklaşınca yükünü bırakır. */
const BIRAKMA_ERİŞİMİ = 0.85;
/** Tarladaki köylünün tarla merkezinden kayması (karo); merkezdeki ekine bakar. */
const TARLA_İÇİ_KAYMASI = 0.45;
/** Kaynak tükenince yenisi bu yarıçap içinde aranır. */
const YENİ_KAYNAK_YARIÇAPI = 9;
/** Yol bulunamazsa yeniden denemeden önce beklenecek süre (saniye). */
export const YENİDEN_DENEME_SÜRESİ = 1;
/** Ulaşılamayan kaynaktan yandakine en fazla kaç kez geçilir; sonra köylü boşa çıkar. */
const EN_FAZLA_GEÇİŞ = 2;
/** Ulaşılamayan bir kaynak için kaç kez denendikten sonra başka kaynağa geçileceği. */
const EN_FAZLA_DENEME = 3;

export type ToplamaAşaması = "kaynağaGidiyor" | "topluyor" | "bırakmayaGidiyor";

/** Kaynağın yanında bir köylüye ayrılmış duruş yeri. */
export interface DuruşYeri {
  /** Köylünün durduğu komşu karo; aynı karoyu iki köylü paylaşmaz. */
  karo: KaroKonumu;
  /** Köylünün tam olarak durduğu nokta. */
  nokta: DünyaNoktası;
}

export interface ToplamaGörevi {
  tür: "toplama";
  /** Kaynak karosu; tarlada çalışılıyorsa tarlanın merkez karosu. */
  kaynak: KaroKonumu;
  /** Çalışılan tarla; harita kaynağı toplanıyorsa boş. */
  tarla: Bina | null;
  /** Avlanan hayvan ya da toplanan leşi; harita kaynağı toplanıyorsa boş. */
  hayvan: Hayvan | null;
  cins: KaynakCinsi;
  aşama: ToplamaAşaması;
  /** Kaynağın yanında bu köylüye ayrılmış yer; henüz seçilmediyse boş. */
  yer: DuruşYeri | null;
  /** Bir birimin altında kalan toplama ilerlemesi. */
  birikim: number;
  /** Yol bulunamadıktan sonra kalan bekleme süresi. */
  bekleme: number;
  denemeler: number;
  /** Yakında aynı türden kaynak kalmadı; yük bırakılınca köylü boşa çıkar. */
  kaynakKalmadı: boolean;
  /**
   * Ulaşılamadığı için art arda kaç kez yandaki kaynağa geçildi. Kapalı bir
   * öbekteki kaynakların hepsi ulaşılamaz olur; köylü sonsuza kadar dolaşmasın
   * (ve her seferinde boşa yol aramasın) diye birkaç geçişten sonra boşa çıkar.
   */
  ulaşılamayan: number;
}

/** Birimin işi toplamaysa o görev, değilse `null`. */
export function toplamaGörevi(birim: Birim): ToplamaGörevi | null {
  return birim.görev?.tür === "toplama" ? birim.görev : null;
}

/** Toplama mantığının oyundan ihtiyaç duyduğu her şey. */
export interface ToplamaOrtamı {
  readonly harita: Harita;
  readonly birimler: readonly Birim[];
  readonly binalar: readonly Bina[];
  hazine(takım: Takım): Hazine;
  /** Tarafın çağı ve geliştirmeleri: taşıma kapasitesi ve toplama hızı buna bağlıdır. */
  gelişim(takım: Takım): Gelişim;
  /** Av hayvanları ve leşler. */
  readonly hayvanlar: readonly Hayvan[];
  hayvanıVur(hayvan: Hayvan, avcı: Birim, miktar: number): void;
  leştenAl(hayvan: Hayvan, istenen: number): number;
  /** Görünüm için uçan bir mızrak. */
  atışEkle(x1: number, z1: number, x2: number, z2: number, taş: boolean): void;
}

/**
 * Köylüyü bir kaynak karosundan toplamaya gönderir. Karoda kaynak yoksa
 * `false` döner ve köylüye dokunmaz. Köylü başka cins bir yük taşıyorsa
 * yük kaybolmaz: köylü önce en yakın oba ya da ambara gidip yükü bırakır,
 * sonra yeni kaynağa döner. İki cins aynı sırtta taşınmaz.
 */
export function toplamayaBaşlat(birim: Birim, harita: Harita, karo: KaroKonumu): boolean {
  if (birim.tür !== "köylü") return false;
  const tür = harita.kaynak(karo.x, karo.z);
  if (tür === null) return false;
  const cins = KAYNAĞIN_CİNSİ[tür];
  const başkaYük =
    birim.taşınan !== null && birim.taşınan.miktar > 0 && birim.taşınan.cins !== cins;
  birim.dur();
  birim.görev = {
    tür: "toplama",
    kaynak: { ...karo },
    tarla: null,
    hayvan: null,
    cins,
    aşama: başkaYük ? "bırakmayaGidiyor" : "kaynağaGidiyor",
    yer: null,
    birikim: 0,
    bekleme: 0,
    denemeler: 0,
    kaynakKalmadı: false,
    ulaşılamayan: 0,
  };
  return true;
}

/**
 * Köylüyü bitmiş bir tarlada çalışmaya gönderir. Tarlada başka köylü
 * çalışıyorsa, birim köylü değilse ya da tarla bitmemişse `false` döner.
 */
export function tarlayaBaşlat(ortam: ToplamaOrtamı, birim: Birim, tarla: Bina): boolean {
  if (birim.tür !== "köylü" || tarla.tür !== "tarla" || !tarla.tamamlandı) return false;
  if (tarla.takım !== birim.takım || !tarlaÇalışılabilirMi(ortam, tarla)) return false;
  if (tarladakiKöylü(ortam, tarla, birim)) return false;
  const başkaYük =
    birim.taşınan !== null && birim.taşınan.miktar > 0 && birim.taşınan.cins !== "yiyecek";
  birim.dur();
  birim.görev = {
    tür: "toplama",
    kaynak: ortam.harita.karoBul(tarla.merkez.x, tarla.merkez.z),
    tarla,
    hayvan: null,
    cins: "yiyecek",
    aşama: başkaYük ? "bırakmayaGidiyor" : "kaynağaGidiyor",
    yer: null,
    birikim: 0,
    bekleme: 0,
    denemeler: 0,
    kaynakKalmadı: false,
    ulaşılamayan: 0,
  };
  return true;
}

/**
 * Köylüyü bir hayvanı avlamaya ya da bir leşten toplamaya gönderir. Hayvan
 * kalkmışsa ya da birim köylü değilse `false` döner.
 */
export function avaBaşlat(birim: Birim, hayvan: Hayvan): boolean {
  if (birim.tür !== "köylü" || hayvan.kaldırıldı) return false;
  if (!hayvan.canlı && hayvan.kalanYiyecek <= 0) return false;
  const başkaYük =
    birim.taşınan !== null && birim.taşınan.miktar > 0 && birim.taşınan.cins !== "yiyecek";
  birim.dur();
  birim.görev = {
    tür: "toplama",
    kaynak: hayvan.karo,
    tarla: null,
    hayvan,
    cins: "yiyecek",
    aşama: başkaYük ? "bırakmayaGidiyor" : "kaynağaGidiyor",
    yer: null,
    birikim: 0,
    bekleme: 0,
    denemeler: 0,
    kaynakKalmadı: false,
    ulaşılamayan: 0,
  };
  return true;
}

/**
 * Tarlada iş var mı: yiyeceği duruyor ya da yeniden ekilebiliyor (bedeli
 * ödenmiş ya da otomatik ekim açık ve odun yetiyor).
 */
export function tarlaÇalışılabilirMi(ortam: ToplamaOrtamı, tarla: Bina): boolean {
  if (tarla.kaldırıldı || !tarla.tamamlandı) return false;
  if (tarla.kalanYiyecek > 0 || tarla.ekimÖdendi) return true;
  return tarla.otomatikEk && ortam.hazine(tarla.takım).karşılarMı(EKİM_BEDELİ);
}

/** Tarlada çalışan (ya da ona giden) köylü; `hariç` sayılmaz. */
export function tarladakiKöylü(
  ortam: ToplamaOrtamı,
  tarla: Bina,
  hariç: Birim | null = null,
): Birim | null {
  for (const b of ortam.birimler) {
    if (b !== hariç && b.görev?.tür === "toplama" && b.görev.tarla === tarla) return b;
  }
  return null;
}

/** Verilen noktaya en yakın, kimsenin çalışmadığı bitmiş tarla. */
export function yakındakiBoşTarla(
  ortam: ToplamaOrtamı,
  birim: Birim,
  nokta: DünyaNoktası,
  hariç: Bina | null = null,
  yarıçap = TARLA_ARAMA_YARIÇAPI,
): Bina | null {
  let enİyi: Bina | null = null;
  let enİyiUzaklık = yarıçap;
  for (const bina of ortam.binalar) {
    if (bina === hariç || bina.tür !== "tarla" || !bina.tamamlandı) continue;
    if (bina.takım !== birim.takım || !tarlaÇalışılabilirMi(ortam, bina)) continue;
    const u = bina.uzaklık(nokta);
    if (u > enİyiUzaklık || tarladakiKöylü(ortam, bina, birim)) continue;
    enİyi = bina;
    enİyiUzaklık = u;
  }
  return enİyi;
}

/** Görevin kaynağı hâlâ duruyor mu: harita karosunda kaynak ya da tarlada yiyecek. */
function kaynakDuruyor(ortam: ToplamaOrtamı, görev: ToplamaGörevi): boolean {
  const hayvan = görev.hayvan;
  if (hayvan) return !hayvan.kaldırıldı && (hayvan.canlı || hayvan.kalanYiyecek > 0);
  if (görev.tarla) return tarlaÇalışılabilirMi(ortam, görev.tarla);
  return ortam.harita.kaynak(görev.kaynak.x, görev.kaynak.z) !== null;
}

/**
 * Yük taşıyan bir köylüyü yükünü bırakmaya yollar. İşi süren köylü yükü
 * bıraktıktan sonra işine döner; işi olmayan köylü (ör. yük taşırken
 * yürütülmüş olan) yükü bırakınca boşa çıkar. Yük yoksa `false` döner.
 */
export function bırakmayaYolla(birim: Birim): boolean {
  if (!birim.taşınan || birim.taşınan.miktar === 0) return false;
  birim.dur();
  // Kurma gibi başka bir işi olan köylü yükü bırakınca boşa çıkar.
  if (birim.görev?.tür !== "toplama") {
    birim.görev = {
      tür: "toplama",
      kaynak: birim.karo,
      tarla: null,
      hayvan: null,
      cins: birim.taşınan.cins,
      aşama: "bırakmayaGidiyor",
      yer: null,
      birikim: 0,
      bekleme: 0,
      denemeler: 0,
      kaynakKalmadı: true,
      ulaşılamayan: 0,
    };
  }
  birim.görev.aşama = "bırakmayaGidiyor";
  birim.görev.denemeler = 0;
  return true;
}

/** Bir köylünün toplama işini bir kare ilerletir. */
export function toplamaGüncelle(ortam: ToplamaOrtamı, birim: Birim, dt: number): void {
  const görev = birim.görev;
  if (görev?.tür !== "toplama") return;
  if (görev.bekleme > 0) görev.bekleme -= dt;
  const { harita } = ortam;

  switch (görev.aşama) {
    case "kaynağaGidiyor": {
      if (!kaynakDuruyor(ortam, görev)) {
        kaynakTükendi(ortam, birim, görev);
        return;
      }
      if (görev.hayvan?.canlı) {
        avla(ortam, birim, görev, görev.hayvan);
        return;
      }
      // Duruş yeri artık yürünemiyorsa (ör. oraya bina kuruldu) yenisi seçilir.
      if (görev.yer && !harita.geçilebilirMi(görev.yer.karo.x, görev.yer.karo.z)) görev.yer = null;
      if (görev.yer && uzaklık(birim, görev.yer.nokta) <= VARIŞ_PAYI) {
        birim.dur();
        görev.aşama = "topluyor";
        görev.ulaşılamayan = 0;
        return;
      }
      // Bu karenin yol bütçesi bittiyse yol sonraki karede aranır.
      if (birim.hareketEdiyorMu || görev.bekleme > 0 || !yolBütçesiVarMı()) return;
      if (yereYürü(ortam, birim, görev)) return;
      // Kaynağın yanında boş ya da ulaşılabilir yer yok: bir süre sonra yeniden dene,
      // birkaç denemeden sonra yakındaki başka bir kaynağa geç.
      görev.bekleme = YENİDEN_DENEME_SÜRESİ;
      if (++görev.denemeler >= EN_FAZLA_DENEME) {
        if (görev.tarla || görev.hayvan) {
          birim.görev = null;
          return;
        }
        kaynakTükendi(ortam, birim, görev, görev.kaynak);
      }
      return;
    }

    case "topluyor": {
      if (!kaynakDuruyor(ortam, görev)) {
        kaynakTükendi(ortam, birim, görev);
        return;
      }
      if (!görev.yer || uzaklık(birim, görev.yer.nokta) > YERDEN_KOPMA) {
        görev.aşama = "kaynağaGidiyor";
        return;
      }
      const tarla = görev.tarla;
      if (tarla && tarla.kalanYiyecek <= 0) {
        tarlayıEkmeyeÇalış(ortam, birim, tarla, dt);
        return;
      }
      const hayvan = görev.hayvan;
      const hedefX = tarla ? tarla.merkez.x : hayvan ? hayvan.x : görev.kaynak.x + 0.5;
      const hedefZ = tarla ? tarla.merkez.z : hayvan ? hayvan.z : görev.kaynak.z + 0.5;
      birim.yön = Math.atan2(hedefX - birim.x, hedefZ - birim.z);
      const gelişim = ortam.gelişim(birim.takım);
      const hız = tarla ? TARLA_HIZI : hayvan ? LEŞ_HIZI : TOPLAMA_HIZI[görev.cins];
      görev.birikim += hız * gelişim.toplamaÇarpanı(görev.cins, tarla !== null) * dt;
      const kapasite = gelişim.taşımaKapasitesi;
      while (görev.birikim >= 1) {
        görev.birikim -= 1;
        let alınan: number;
        if (tarla) {
          alınan = Math.min(1, tarla.kalanYiyecek);
          tarla.kalanYiyecek -= alınan;
        } else if (hayvan) {
          alınan = ortam.leştenAl(hayvan, 1);
        } else {
          alınan = harita.kaynaktanAl(görev.kaynak.x, görev.kaynak.z, 1);
        }
        if (alınan === 0) break;
        birim.taşınan ??= { cins: görev.cins, miktar: 0 };
        birim.taşınan.miktar += alınan;
        if (birim.taşınan.miktar >= kapasite) {
          görev.birikim = 0;
          görev.denemeler = 0;
          görev.aşama = "bırakmayaGidiyor";
          break;
        }
      }
      return;
    }

    case "bırakmayaGidiyor": {
      if (!birim.taşınan || birim.taşınan.miktar === 0) {
        birim.taşınan = null;
        görevSonrası(birim, görev);
        return;
      }
      const bina = enYakınBina(ortam, birim, birim.taşınan.cins);
      if (!bina) {
        // Yük bırakılacak yer yok. Köylü başka cins bir kaynağa gidiyorsa eski yük
        // bırakılır ki yeni kaynağı toplayabilsin; yoksa köylü yüküyle boşa çıkar.
        if (görev.kaynakKalmadı || birim.taşınan.cins === görev.cins) {
          birim.görev = null;
        } else {
          birim.taşınan = null;
          görev.aşama = "kaynağaGidiyor";
        }
        return;
      }
      const cins = birim.taşınan.cins;
      if (yanındakiBırakmaYeri(ortam, birim, cins)) {
        birim.dur();
        ortam.hazine(birim.takım).ekle(cins, birim.taşınan.miktar);
        birim.taşınan = null;
        görevSonrası(birim, görev);
        return;
      }
      if (birim.hareketEdiyorMu || görev.bekleme > 0 || !yolBütçesiVarMı()) return;
      if (bırakmaYerineYolAta(ortam, birim, cins)) return;
      // Hiçbir bırakma yerine yol yok (ör. geçit kapandı): birkaç denemeden sonra
      // köylü yüküyle boşa çıkar ki her saniye boşa yol aranmasın.
      görev.bekleme = YENİDEN_DENEME_SÜRESİ;
      if (++görev.denemeler >= EN_FAZLA_DENEME) birim.görev = null;
      return;
    }
  }
}

/** Yük bırakıldıktan sonra: kaynak hâlâ varsa geri dön, yoksa boşa çık. */
function görevSonrası(birim: Birim, görev: ToplamaGörevi): void {
  if (görev.kaynakKalmadı) {
    birim.görev = null;
    return;
  }
  görev.aşama = "kaynağaGidiyor";
  görev.denemeler = 0;
}

/**
 * Üzerinde çalışılan kaynak bitti ya da ulaşılamıyor: yakındaki aynı cins
 * kaynağa geç. Yoksa elindeki yükü bırakıp boşa çık.
 */
function kaynakTükendi(
  ortam: ToplamaOrtamı,
  birim: Birim,
  görev: ToplamaGörevi,
  hariç?: KaroKonumu,
): void {
  if (görev.hayvan) {
    const yeni = sonrakiAv(ortam, görev.hayvan);
    görev.yer = null;
    görev.birikim = 0;
    görev.denemeler = 0;
    if (yeni) {
      görev.hayvan = yeni;
      görev.kaynak = yeni.karo;
      görev.aşama = "kaynağaGidiyor";
      return;
    }
    görev.hayvan = null;
  } else if (görev.tarla) {
    const yeniTarla = yakındakiBoşTarla(ortam, birim, görev.tarla.merkez, görev.tarla);
    if (yeniTarla) {
      görev.tarla = yeniTarla;
      görev.kaynak = ortam.harita.karoBul(yeniTarla.merkez.x, yeniTarla.merkez.z);
      görev.yer = null;
      görev.aşama = "kaynağaGidiyor";
      görev.denemeler = 0;
      görev.birikim = 0;
      return;
    }
    görev.tarla = null;
  } else {
    const vazgeç = hariç !== undefined && ++görev.ulaşılamayan >= EN_FAZLA_GEÇİŞ;
    const yeni = vazgeç ? null : yakındakiKaynak(ortam.harita, görev.kaynak, görev.cins, hariç);
    if (yeni) {
      görev.kaynak = yeni;
      görev.yer = null;
      görev.aşama = "kaynağaGidiyor";
      görev.denemeler = 0;
      görev.birikim = 0;
      return;
    }
  }
  görev.yer = null;
  if (birim.taşınan && birim.taşınan.miktar > 0) {
    görev.kaynakKalmadı = true;
    görev.aşama = "bırakmayaGidiyor";
    görev.denemeler = 0;
    return;
  }
  birim.dur();
  birim.görev = null;
}

/**
 * Köylüyü kaynağın yanındaki duruş yerine yürütür. Önceden ayrılmış bir yer
 * varsa ona döner. Yoksa hedef kaynağın ve hemen yanındaki aynı cins
 * kaynakların boş komşu karolarından, **yürüme yolu** en kısa olanı seçer:
 * kuş uçuşu yakın ama ağaç sırasının arkasında kalan bir yer seçilmez.
 * Seçilen yer yandaki bir kaynağa aitse köylü o kaynağa geçer.
 * Yer bulunamazsa `false` döner.
 */
function yereYürü(ortam: ToplamaOrtamı, birim: Birim, görev: ToplamaGörevi): boolean {
  const { harita } = ortam;
  if (görev.yer) {
    const yol = yolBul(harita, birim.karo, görev.yer.karo, birim.takım);
    if (yol !== null) {
      birim.yolAta(harita, yol, görev.yer.nokta);
      return true;
    }
    görev.yer = null;
  }
  if (görev.tarla) return tarlaYerineYürü(ortam, birim, görev, görev.tarla);
  if (görev.hayvan) return leşYerineYürü(ortam, birim, görev, görev.hayvan);

  // Kuş uçuşu en yakın adaylar arasından, yürüme yolu artı cezası en kısa
  // olan tek bir aramayla bulunur.
  const adaylar = yerAdayları(ortam, birim, görev)
    .sort((a, b) => a.tahmin - b.tahmin)
    .slice(0, İNCELENEN_ADAY);
  const bulunan = yolBulEnYakına(harita, birim.karo, adaylar, birim.takım);
  if (!bulunan) return false;

  const aday = adaylar[bulunan.hedef]!;
  const yol = bulunan.yol;
  if (aday.kaynak.x !== görev.kaynak.x || aday.kaynak.z !== görev.kaynak.z) {
    görev.kaynak = aday.kaynak;
    görev.birikim = 0;
  }
  görev.yer = { karo: aday.karo, nokta: duruşNoktası(aday.karo, aday.kaynak) };
  birim.yolAta(harita, yol, görev.yer.nokta);
  return true;
}

/**
 * Köylü tarlanın içinde çalışır: tarlanın orta karosuna, merkezden biraz
 * kaymış bir noktaya yürür. Tarlada tek köylü çalıştığı için yer paylaşılmaz.
 */
function tarlaYerineYürü(
  ortam: ToplamaOrtamı,
  birim: Birim,
  görev: ToplamaGörevi,
  tarla: Bina,
): boolean {
  const { harita } = ortam;
  const merkez = tarla.merkez;
  const karo = harita.karoBul(merkez.x, merkez.z);
  const yol = yolBul(harita, birim.karo, karo, birim.takım);
  if (yol === null) return false;
  // Köylü merkezin hemen gerisinde durup ekine bakar.
  const nokta = { x: merkez.x - TARLA_İÇİ_KAYMASI, z: merkez.z };
  görev.yer = { karo, nokta };
  birim.yolAta(harita, yol, nokta);
  return true;
}

/**
 * Yiyeceği bitmiş tarlada: bedel ödenmediyse ve otomatik ekim açıksa öder,
 * sonra eker. Ekim bitince tarla yeniden dolar ve köylü toplamaya devam eder.
 * Ödenemiyorsa bir şey yapmaz; kaynak durmadığı için köylü sonraki karede
 * başka tarlaya geçer ya da boşa çıkar.
 */
function tarlayıEkmeyeÇalış(ortam: ToplamaOrtamı, birim: Birim, tarla: Bina, dt: number): void {
  if (!tarla.ekimÖdendi) {
    if (!tarla.otomatikEk || !ortam.hazine(tarla.takım).harca(EKİM_BEDELİ)) return;
    tarla.ekimÖdendi = true;
  }
  birim.yön = Math.atan2(tarla.merkez.x - birim.x, tarla.merkez.z - birim.z);
  tarla.ekimİlerlemesi += dt / EKİM_SÜRESİ;
  if (tarla.ekimİlerlemesi < 1) return;
  tarla.ekimİlerlemesi = 0;
  tarla.ekimÖdendi = false;
  tarla.kalanYiyecek = tarla.bilgi.tarlaYiyeceği ?? 0;
}

/**
 * Yaşayan hayvanı avlar: mızrak menzilindeyse durup fırlatır, değilse
 * hayvana yürür. Kaçan hayvanın arkasından yol aralıklarla yenilenir.
 */
function avla(ortam: ToplamaOrtamı, birim: Birim, görev: ToplamaGörevi, hayvan: Hayvan): void {
  const dx = hayvan.x - birim.x;
  const dz = hayvan.z - birim.z;
  const boşluk = Math.hypot(dx, dz) - BİRİM_YARIÇAPI - HAYVAN_YARIÇAPI;
  if (boşluk <= AV_MENZİLİ) {
    birim.dur();
    birim.yön = Math.atan2(dx, dz);
    if (birim.saldırıSayacı > 0) return;
    birim.saldırıSayacı = AV_ARALIĞI;
    ortam.atışEkle(birim.x, birim.z, hayvan.x, hayvan.z, false);
    ortam.hayvanıVur(hayvan, birim, AV_HASARI);
    return;
  }
  if (birim.hareketEdiyorMu && görev.bekleme > 0) return;
  if (!yolBütçesiVarMı()) return;
  görev.bekleme = AV_YOL_YENİLEME;
  const yol = yolBul(ortam.harita, birim.karo, hayvan.karo, birim.takım);
  if (yol !== null) {
    görev.denemeler = 0;
    birim.yolAta(ortam.harita, yol, { x: hayvan.x, z: hayvan.z });
    return;
  }
  if (++görev.denemeler >= EN_FAZLA_DENEME) kaynakTükendi(ortam, birim, görev);
}

/** Leşin çevresindeki halkada, başka köylünün tutmadığı ve yürüme yolu en kısa yere gider. */
function leşYerineYürü(
  ortam: ToplamaOrtamı,
  birim: Birim,
  görev: ToplamaGörevi,
  leş: Hayvan,
): boolean {
  const { harita } = ortam;
  const tutulan: DünyaNoktası[] = [];
  for (const b of ortam.birimler) {
    if (b !== birim && b.görev?.tür === "toplama" && b.görev.hayvan === leş && b.görev.yer) {
      tutulan.push(b.görev.yer.nokta);
    }
  }
  const adaylar: { karo: KaroKonumu; nokta: DünyaNoktası; ceza: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const açı = (i / 8) * Math.PI * 2;
    const nokta = {
      x: leş.x + Math.cos(açı) * LEŞ_HALKASI,
      z: leş.z + Math.sin(açı) * LEŞ_HALKASI,
    };
    const karo = harita.karoBul(nokta.x, nokta.z);
    if (!harita.geçilebilirMi(karo.x, karo.z)) continue;
    if (tutulan.some((t) => Math.hypot(t.x - nokta.x, t.z - nokta.z) < 0.3)) continue;
    adaylar.push({ karo, nokta, ceza: 0 });
  }
  const bulunan = yolBulEnYakına(harita, birim.karo, adaylar, birim.takım);
  if (!bulunan) return false;
  const aday = adaylar[bulunan.hedef]!;
  görev.yer = { karo: aday.karo, nokta: aday.nokta };
  birim.yolAta(harita, bulunan.yol, aday.nokta);
  return true;
}

/**
 * Leş tükenince sıradaki av: yakındaki bir leş, yoksa aynı sürüden yaşayan bir
 * geyik. Domuza kendiliğinden geçilmez; tehlikelidir.
 */
function sonrakiAv(ortam: ToplamaOrtamı, eski: Hayvan): Hayvan | null {
  let enİyi: Hayvan | null = null;
  let enİyiPuan = Infinity;
  for (const h of ortam.hayvanlar) {
    if (h === eski || h.kaldırıldı) continue;
    const u = Math.hypot(h.x - eski.x, h.z - eski.z);
    if (u > AV_ARAMA_YARIÇAPI + (h.sürü === eski.sürü ? 3 : 0)) continue;
    let puan: number;
    if (!h.canlı) {
      if (h.kalanYiyecek <= 0) continue;
      puan = u;
    } else if (h.tür === "geyik" && h.sürü === eski.sürü) {
      puan = u + AV_ARAMA_YARIÇAPI;
    } else {
      continue;
    }
    if (puan < enİyiPuan) {
      enİyi = h;
      enİyiPuan = puan;
    }
  }
  return enİyi;
}

/** Duruş yeri seçerken yolu aranan en fazla aday sayısı (kuş uçuşu en yakınlar). */
const İNCELENEN_ADAY = 12;
/** Hedef yerine yandaki kaynağa geçmenin bedeli (karo cinsinden yol eşdeğeri). */
const YAN_KAYNAK_CEZASI = 1.5;
/** Köşegen komşuda durmanın bedeli; düz komşu tercih edilir. */
const KÖŞEGEN_CEZASI = 0.4;

interface YerAdayı {
  karo: KaroKonumu;
  kaynak: KaroKonumu;
  ceza: number;
  /** Kuş uçuşu uzaklık + ceza; gerçek yol bundan kısa olamaz. */
  tahmin: number;
}

function yerAdayları(ortam: ToplamaOrtamı, birim: Birim, görev: ToplamaGörevi): YerAdayı[] {
  const { harita } = ortam;
  const tutulan = tutulanYerler(ortam, birim);
  const adaylar: YerAdayı[] = [];
  for (let dz = -2; dz <= 2; dz++) {
    for (let dx = -2; dx <= 2; dx++) {
      const kaynak = { x: görev.kaynak.x + dx, z: görev.kaynak.z + dz };
      const tür = harita.kaynak(kaynak.x, kaynak.z);
      if (tür === null || KAYNAĞIN_CİNSİ[tür] !== görev.cins) continue;
      const yanCezası = dx === 0 && dz === 0 ? 0 : YAN_KAYNAK_CEZASI;
      for (const karo of yaklaşılabilirKomşular(harita, kaynak)) {
        if (tutulan.has(`${karo.x},${karo.z}`)) continue;
        const köşegen = karo.x !== kaynak.x && karo.z !== kaynak.z;
        const ceza = yanCezası + (köşegen ? KÖŞEGEN_CEZASI : 0);
        const tahmin = Math.hypot(karo.x + 0.5 - birim.x, karo.z + 0.5 - birim.z) + ceza;
        adaylar.push({ karo, kaynak, ceza, tahmin });
      }
    }
  }
  return adaylar;
}

/** Başka köylülerin (toplayan ya da kuran) duruş yeri olarak tuttuğu karolar ("x,z"). */
export function tutulanYerler(ortam: ToplamaOrtamı, birim: Birim): Set<string> {
  const tutulan = new Set<string>();
  for (const b of ortam.birimler) {
    if (b === birim || !b.görev?.yer) continue;
    tutulan.add(`${b.görev.yer.karo.x},${b.görev.yer.karo.z}`);
  }
  return tutulan;
}

/** Birimin bulunduğu yerden karo yolunun sonuna kadar yürüyeceği uzunluk. */
export function yolUzunluğu(birim: Birim, yol: KaroKonumu[]): number {
  let uzunluk = 0;
  let önceki = { x: birim.x, z: birim.z };
  for (const k of yol) {
    const nokta = { x: k.x + 0.5, z: k.z + 0.5 };
    uzunluk += Math.hypot(nokta.x - önceki.x, nokta.z - önceki.z);
    önceki = nokta;
  }
  return uzunluk;
}

/**
 * Komşu karonun merkezinden kaynağa doğru kaydırılmış nokta. Köşegen
 * komşuda daha çok kaydırılır ki köylü kaynağa uzak durmasın.
 */
function duruşNoktası(karo: KaroKonumu, kaynak: KaroKonumu): DünyaNoktası {
  const dx = kaynak.x - karo.x;
  const dz = kaynak.z - karo.z;
  const köşegen = dx !== 0 && dz !== 0;
  const kayma = köşegen ? YER_KAYMASI_KÖŞEGEN : YER_KAYMASI;
  const uzunluk = Math.hypot(dx, dz);
  return {
    x: karo.x + 0.5 + (dx / uzunluk) * kayma,
    z: karo.z + 0.5 + (dz / uzunluk) * kayma,
  };
}

/**
 * Bir noktanın çevresinde, verilen cinsten ve en az bir yanından
 * yaklaşılabilen en yakın kaynak karosu.
 */
export function yakındakiKaynak(
  harita: Harita,
  merkez: KaroKonumu,
  cins: KaynakCinsi,
  hariç?: KaroKonumu,
  yarıçap = YENİ_KAYNAK_YARIÇAPI,
): KaroKonumu | null {
  let enİyi: KaroKonumu | null = null;
  let enİyiUzaklık = Infinity;
  for (let dz = -yarıçap; dz <= yarıçap; dz++) {
    for (let dx = -yarıçap; dx <= yarıçap; dx++) {
      const x = merkez.x + dx;
      const z = merkez.z + dz;
      if (hariç && hariç.x === x && hariç.z === z) continue;
      const tür = harita.kaynak(x, z);
      if (tür === null || KAYNAĞIN_CİNSİ[tür] !== cins) continue;
      const mesafe = Math.hypot(dx, dz);
      if (mesafe > yarıçap || mesafe >= enİyiUzaklık) continue;
      if (!yaklaşılabilirMi(harita, { x, z })) continue;
      enİyi = { x, z };
      enİyiUzaklık = mesafe;
    }
  }
  return enİyi;
}

/** Karonun en az bir komşusu yürünebilir mi? Kapalı ormanın ortasındaki ağaç toplanamaz. */
export function yaklaşılabilirMi(harita: Harita, karo: KaroKonumu): boolean {
  return yaklaşılabilirKomşular(harita, karo).length > 0;
}

function yaklaşılabilirKomşular(harita: Harita, karo: KaroKonumu): KaroKonumu[] {
  const komşular: KaroKonumu[] = [];
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dz === 0) continue;
      const x = karo.x + dx;
      const z = karo.z + dz;
      if (!harita.geçilebilirMi(x, z)) continue;
      const köşegen = dx !== 0 && dz !== 0;
      if (
        köşegen &&
        !harita.geçilebilirMi(karo.x + dx, karo.z) &&
        !harita.geçilebilirMi(karo.x, karo.z + dz)
      ) {
        continue;
      }
      komşular.push({ x, z });
    }
  }
  return komşular;
}

function uzaklık(birim: Birim, nokta: DünyaNoktası): number {
  return Math.hypot(birim.x - nokta.x, birim.z - nokta.z);
}

/** Binanın çevresindeki en yakın ulaşılabilir karoya tek aramayla yol atar. */
/** Yol aranırken hedef alınan en yakın bırakma yeri sayısı. */
const BIRAKMA_ADAYI = 4;

/**
 * Bu cins yükü kabul eden en yakın birkaç binanın çevresine tek aramayla yol
 * arar; kuş uçuşu en yakın bina ulaşılamazsa (geçit kapandıysa) köylü
 * ulaşabildiği öbürüne gider.
 */
function bırakmaYerineYolAta(ortam: ToplamaOrtamı, birim: Birim, cins: KaynakCinsi): boolean {
  const { harita } = ortam;
  const binalar = ortam.binalar
    .filter((b) => b.takım === birim.takım && b.kabulEderMi(cins))
    .sort((a, b) => a.uzaklık(birim) - b.uzaklık(birim))
    .slice(0, BIRAKMA_ADAYI);
  const hedefler = binalar.flatMap((b) => b.çevreKaroları(harita, birim).map((karo) => ({ karo })));
  const bulunan = yolBulEnYakına(harita, birim.karo, hedefler, birim.takım);
  if (!bulunan) return false;
  birim.yolAta(harita, bulunan.yol);
  return true;
}

/**
 * Köylünün yükünü hemen bırakabileceği bina: kenarına yeterince yakın olduğu
 * ya da durduğu karo binanın hemen yanında olan. Çapraz köşedeki karoya yol boş
 * çıkar ve köylü kenara 0,85'ten fazla yaklaşamazdı; yanında durması yeter.
 */
function yanındakiBırakmaYeri(ortam: ToplamaOrtamı, birim: Birim, cins: KaynakCinsi): Bina | null {
  const karo = birim.karo;
  for (const bina of ortam.binalar) {
    if (bina.takım !== birim.takım || !bina.kabulEderMi(cins)) continue;
    if (bina.uzaklık(birim) <= BIRAKMA_ERİŞİMİ) return bina;
    if (!birim.hareketEdiyorMu && binanınYanındaMı(bina, karo)) return bina;
  }
  return null;
}

/** Karo binanın hemen çevresindeki (çaprazlar dahil) bir karo mu? */
function binanınYanındaMı(bina: Bina, karo: KaroKonumu): boolean {
  return (
    karo.x >= bina.x - 1 &&
    karo.x <= bina.x + bina.boyut &&
    karo.z >= bina.z - 1 &&
    karo.z <= bina.z + bina.boyut
  );
}

/** Köylünün bu cins yükü bırakabileceği en yakın bitmiş bina. */
function enYakınBina(ortam: ToplamaOrtamı, birim: Birim, cins: KaynakCinsi): Bina | null {
  let enYakın: Bina | null = null;
  let enYakınUzaklık = Infinity;
  for (const bina of ortam.binalar) {
    if (bina.takım !== birim.takım || !bina.kabulEderMi(cins)) continue;
    const mesafe = bina.uzaklık(birim);
    if (mesafe < enYakınUzaklık) {
      enYakın = bina;
      enYakınUzaklık = mesafe;
    }
  }
  return enYakın;
}
