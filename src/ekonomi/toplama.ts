import type { Bina } from "../binalar/bina";
import type { Birim, Takım } from "../birimler/birim";
import type { Harita, KaroKonumu } from "../dünya/harita";
import { yolBul } from "../yolBulma/aYıldız";
import { KAYNAĞIN_CİNSİ, type Hazine, type KaynakCinsi } from "./kaynak";

/** Bir köylünün tek seferde taşıyabileceği en fazla kaynak. */
export const TAŞIMA_KAPASİTESİ = 10;

/** Saniyede toplanan kaynak miktarı. */
export const TOPLAMA_HIZI: Record<KaynakCinsi, number> = {
  yiyecek: 0.65,
  odun: 0.55,
  taş: 0.4,
};

/** Köylü merkezinin kaynak karosunun merkezine en fazla bu kadar uzakta toplayabilir (köşegen komşu dahil). */
const TOPLAMA_ERİŞİMİ = 1.5;
/** Köylü, binanın kenarına bu kadar yaklaşınca yükünü bırakır. */
const BIRAKMA_ERİŞİMİ = 0.85;
/** Kaynak tükenince yenisi bu yarıçap içinde aranır. */
const YENİ_KAYNAK_YARIÇAPI = 9;
/** Yol bulunamazsa yeniden denemeden önce beklenecek süre (saniye). */
const YENİDEN_DENEME_SÜRESİ = 1;
/** Ulaşılamayan bir kaynak için kaç kez denendikten sonra başka kaynağa geçileceği. */
const EN_FAZLA_DENEME = 3;

export type ToplamaAşaması = "kaynağaGidiyor" | "topluyor" | "bırakmayaGidiyor";

export interface ToplamaGörevi {
  kaynak: KaroKonumu;
  cins: KaynakCinsi;
  aşama: ToplamaAşaması;
  /** Bir birimin altında kalan toplama ilerlemesi. */
  birikim: number;
  /** Yol bulunamadıktan sonra kalan bekleme süresi. */
  bekleme: number;
  denemeler: number;
  /** Yakında aynı türden kaynak kalmadı; yük bırakılınca köylü boşa çıkar. */
  kaynakKalmadı: boolean;
}

/** Toplama mantığının oyundan ihtiyaç duyduğu her şey. */
export interface ToplamaOrtamı {
  readonly harita: Harita;
  hazine(takım: Takım): Hazine;
  takımınBinaları(takım: Takım): readonly Bina[];
}

/**
 * Köylüyü bir kaynak karosundan toplamaya gönderir. Karoda kaynak yoksa
 * `false` döner ve köylüye dokunmaz. Köylü başka cins bir yük taşıyorsa
 * o yük bırakılır (kaybolur); iki cins aynı sırtta taşınmaz.
 */
export function toplamayaBaşlat(birim: Birim, harita: Harita, karo: KaroKonumu): boolean {
  if (birim.tür !== "köylü") return false;
  const tür = harita.kaynak(karo.x, karo.z);
  if (tür === null) return false;
  const cins = KAYNAĞIN_CİNSİ[tür];
  if (birim.taşınan && birim.taşınan.cins !== cins) birim.taşınan = null;
  birim.dur();
  birim.görev = {
    kaynak: { ...karo },
    cins,
    aşama: "kaynağaGidiyor",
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
  birim.görev ??= {
    kaynak: birim.karo,
    cins: birim.taşınan.cins,
    aşama: "bırakmayaGidiyor",
    birikim: 0,
    bekleme: 0,
    denemeler: 0,
    kaynakKalmadı: true,
  };
  birim.görev.aşama = "bırakmayaGidiyor";
  return true;
}

/** Bir köylünün toplama işini bir kare ilerletir. */
export function toplamaGüncelle(ortam: ToplamaOrtamı, birim: Birim, dt: number): void {
  const görev = birim.görev;
  if (!görev) return;
  if (görev.bekleme > 0) görev.bekleme -= dt;
  const { harita } = ortam;

  switch (görev.aşama) {
    case "kaynağaGidiyor": {
      if (harita.kaynak(görev.kaynak.x, görev.kaynak.z) === null) {
        kaynakTükendi(ortam, birim, görev);
        return;
      }
      if (kaynağaUzaklık(birim, görev.kaynak) <= TOPLAMA_ERİŞİMİ) {
        birim.dur();
        görev.aşama = "topluyor";
        return;
      }
      if (birim.hareketEdiyorMu || görev.bekleme > 0) return;
      if (kaynağaYolAta(harita, birim, görev.kaynak)) return;
      // Kaynak ulaşılamaz (ör. etrafı başka kaynaklarla kapalı): bir süre sonra yeniden dene,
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
      // Başka bir birim tarafından itildiyse kaynağa geri yürür.
      if (kaynağaUzaklık(birim, görev.kaynak) > TOPLAMA_ERİŞİMİ + 0.3) {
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
        birim.görev = null;
        return;
      }
      if (bina.uzaklık(birim) <= BIRAKMA_ERİŞİMİ) {
        birim.dur();
        ortam.hazine(birim.takım).ekle(birim.taşınan.cins, birim.taşınan.miktar);
        birim.taşınan = null;
        görevSonrası(birim, görev);
        return;
      }
      if (birim.hareketEdiyorMu || görev.bekleme > 0) return;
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
    görev.aşama = "kaynağaGidiyor";
    görev.denemeler = 0;
    görev.birikim = 0;
    return;
  }
  if (birim.taşınan && birim.taşınan.miktar > 0) {
    görev.kaynakKalmadı = true;
    görev.aşama = "bırakmayaGidiyor";
    return;
  }
  birim.dur();
  birim.görev = null;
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
      const uzaklık = Math.hypot(dx, dz);
      if (uzaklık > yarıçap || uzaklık >= enİyiUzaklık) continue;
      if (!yaklaşılabilirMi(harita, { x, z })) continue;
      enİyi = { x, z };
      enİyiUzaklık = uzaklık;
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
      if (harita.geçilebilirMi(karo.x + dx, karo.z + dz)) {
        komşular.push({ x: karo.x + dx, z: karo.z + dz });
      }
    }
  }
  return komşular;
}

function kaynağaUzaklık(birim: Birim, karo: KaroKonumu): number {
  return Math.hypot(birim.x - (karo.x + 0.5), birim.z - (karo.z + 0.5));
}

/** Kaynağın, köylüye en yakın yaklaşılabilir komşusuna yol bulur. */
function kaynağaYolAta(harita: Harita, birim: Birim, kaynak: KaroKonumu): boolean {
  const komşular = yaklaşılabilirKomşular(harita, kaynak).sort(
    (a, b) =>
      Math.hypot(a.x + 0.5 - birim.x, a.z + 0.5 - birim.z) -
      Math.hypot(b.x + 0.5 - birim.x, b.z + 0.5 - birim.z),
  );
  return komşularaYolAta(harita, birim, komşular);
}

function binayaYolAta(harita: Harita, birim: Birim, bina: Bina): boolean {
  return komşularaYolAta(harita, birim, bina.çevreKaroları(harita, birim));
}

/** Sıradaki karolardan ilk ulaşılabilir olana yol atar; en fazla dört karo denenir. */
function komşularaYolAta(harita: Harita, birim: Birim, karolar: KaroKonumu[]): boolean {
  for (const karo of karolar.slice(0, 4)) {
    const yol = yolBul(harita, birim.karo, karo);
    if (yol === null) continue;
    birim.yolAta(harita, yol);
    return true;
  }
  return false;
}

function enYakınBina(ortam: ToplamaOrtamı, birim: Birim): Bina | null {
  let enYakın: Bina | null = null;
  let enYakınUzaklık = Infinity;
  for (const bina of ortam.takımınBinaları(birim.takım)) {
    const uzaklık = bina.uzaklık(birim);
    if (uzaklık < enYakınUzaklık) {
      enYakın = bina;
      enYakınUzaklık = uzaklık;
    }
  }
  return enYakın;
}
