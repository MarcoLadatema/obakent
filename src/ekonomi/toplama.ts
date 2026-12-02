import type { Bina } from "../binalar/bina";
import type { Birim, DünyaNoktası, Takım } from "../birimler/birim";
import type { Harita, KaroKonumu } from "../dünya/harita";
import { yolBul, yolBulEnYakına, yolBütçesiVarMı } from "../yolBulma/aYıldız";
import { KAYNAĞIN_CİNSİ, type Hazine, type KaynakCinsi } from "./kaynak";

/** Bir köylünün tek seferde taşıyabileceği en fazla kaynak. */
export const TAŞIMA_KAPASİTESİ = 10;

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
/** Kaynak tükenince yenisi bu yarıçap içinde aranır. */
const YENİ_KAYNAK_YARIÇAPI = 9;
/** Yol bulunamazsa yeniden denemeden önce beklenecek süre (saniye). */
export const YENİDEN_DENEME_SÜRESİ = 1;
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
  kaynak: KaroKonumu;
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
}

/** Birimin işi toplamaysa o görev, değilse `null`. */
export function toplamaGörevi(birim: Birim): ToplamaGörevi | null {
  return birim.görev?.tür === "toplama" ? birim.görev : null;
}

/** Toplama mantığının oyundan ihtiyaç duyduğu her şey. */
export interface ToplamaOrtamı {
  readonly harita: Harita;
  readonly birimler: readonly Birim[];
  hazine(takım: Takım): Hazine;
  takımınBinaları(takım: Takım): readonly Bina[];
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
    cins,
    aşama: başkaYük ? "bırakmayaGidiyor" : "kaynağaGidiyor",
    yer: null,
    birikim: 0,
    bekleme: 0,
    denemeler: 0,
    kaynakKalmadı: false,
  };
  return true;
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
      cins: birim.taşınan.cins,
      aşama: "bırakmayaGidiyor",
      yer: null,
      birikim: 0,
      bekleme: 0,
      denemeler: 0,
      kaynakKalmadı: true,
    };
  }
  birim.görev.aşama = "bırakmayaGidiyor";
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
      if (harita.kaynak(görev.kaynak.x, görev.kaynak.z) === null) {
        kaynakTükendi(ortam, birim, görev);
        return;
      }
      // Duruş yeri artık yürünemiyorsa (ör. oraya bina kuruldu) yenisi seçilir.
      if (görev.yer && !harita.geçilebilirMi(görev.yer.karo.x, görev.yer.karo.z)) görev.yer = null;
      if (görev.yer && uzaklık(birim, görev.yer.nokta) <= VARIŞ_PAYI) {
        birim.dur();
        görev.aşama = "topluyor";
        return;
      }
      // Bu karenin yol bütçesi bittiyse yol sonraki karede aranır.
      if (birim.hareketEdiyorMu || görev.bekleme > 0 || !yolBütçesiVarMı()) return;
      if (yereYürü(ortam, birim, görev)) return;
      // Kaynağın yanında boş ya da ulaşılabilir yer yok: bir süre sonra yeniden dene,
      // birkaç denemeden sonra yakındaki başka bir kaynağa geç.
      görev.bekleme = YENİDEN_DENEME_SÜRESİ;
      if (++görev.denemeler >= EN_FAZLA_DENEME) kaynakTükendi(ortam, birim, görev, görev.kaynak);
      return;
    }

    case "topluyor": {
      if (harita.kaynak(görev.kaynak.x, görev.kaynak.z) === null) {
        kaynakTükendi(ortam, birim, görev);
        return;
      }
      if (!görev.yer || uzaklık(birim, görev.yer.nokta) > YERDEN_KOPMA) {
        görev.aşama = "kaynağaGidiyor";
        return;
      }
      birim.yön = Math.atan2(görev.kaynak.x + 0.5 - birim.x, görev.kaynak.z + 0.5 - birim.z);
      görev.birikim += TOPLAMA_HIZI[görev.cins] * dt;
      while (görev.birikim >= 1) {
        görev.birikim -= 1;
        const alınan = harita.kaynaktanAl(görev.kaynak.x, görev.kaynak.z, 1);
        if (alınan === 0) break;
        birim.taşınan ??= { cins: görev.cins, miktar: 0 };
        birim.taşınan.miktar += alınan;
        if (birim.taşınan.miktar >= TAŞIMA_KAPASİTESİ) {
          görev.birikim = 0;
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
      const bina = enYakınBina(ortam, birim);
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
      if (bina.uzaklık(birim) <= BIRAKMA_ERİŞİMİ) {
        birim.dur();
        ortam.hazine(birim.takım).ekle(birim.taşınan.cins, birim.taşınan.miktar);
        birim.taşınan = null;
        görevSonrası(birim, görev);
        return;
      }
      if (birim.hareketEdiyorMu || görev.bekleme > 0 || !yolBütçesiVarMı()) return;
      if (!binayaYolAta(harita, birim, bina)) görev.bekleme = YENİDEN_DENEME_SÜRESİ;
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
  const yeni = yakındakiKaynak(ortam.harita, görev.kaynak, görev.cins, hariç);
  if (yeni) {
    görev.kaynak = yeni;
    görev.yer = null;
    görev.aşama = "kaynağaGidiyor";
    görev.denemeler = 0;
    görev.birikim = 0;
    return;
  }
  görev.yer = null;
  if (birim.taşınan && birim.taşınan.miktar > 0) {
    görev.kaynakKalmadı = true;
    görev.aşama = "bırakmayaGidiyor";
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
    const yol = yolBul(harita, birim.karo, görev.yer.karo);
    if (yol !== null) {
      birim.yolAta(harita, yol, görev.yer.nokta);
      return true;
    }
    görev.yer = null;
  }

  // Kuş uçuşu en yakın adaylar arasından, yürüme yolu artı cezası en kısa
  // olan tek bir aramayla bulunur.
  const adaylar = yerAdayları(ortam, birim, görev)
    .sort((a, b) => a.tahmin - b.tahmin)
    .slice(0, İNCELENEN_ADAY);
  const bulunan = yolBulEnYakına(harita, birim.karo, adaylar);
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
function binayaYolAta(harita: Harita, birim: Birim, bina: Bina): boolean {
  const hedefler = bina.çevreKaroları(harita, birim).map((karo) => ({ karo }));
  const bulunan = yolBulEnYakına(harita, birim.karo, hedefler);
  if (!bulunan) return false;
  birim.yolAta(harita, bulunan.yol);
  return true;
}

/** Köylünün yükünü bırakabileceği en yakın bitmiş oba ya da ambar. */
function enYakınBina(ortam: ToplamaOrtamı, birim: Birim): Bina | null {
  let enYakın: Bina | null = null;
  let enYakınUzaklık = Infinity;
  for (const bina of ortam.takımınBinaları(birim.takım)) {
    if (!bina.bırakmaYeriMi) continue;
    const mesafe = bina.uzaklık(birim);
    if (mesafe < enYakınUzaklık) {
      enYakın = bina;
      enYakınUzaklık = mesafe;
    }
  }
  return enYakın;
}
