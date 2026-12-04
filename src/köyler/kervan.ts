import type { Bina } from "../binalar/bina";
import type { Birim, Takım } from "../birimler/birim";
import type { Harita, KaroKonumu } from "../dünya/harita";
import type { Hazine } from "../ekonomi/kaynak";
import { yolUzunluğu } from "../ekonomi/toplama";
import { yolBulEnYakına, yolBütçesiVarMı } from "../yolBulma/aYıldız";
import type { Köy } from "./köy";
import { takasYaparMı } from "./takas";

/** Kervan köye ya da obaya bu kadar yaklaşınca varmış sayılır (karo). */
const VARIŞ = 0.8;
/** Yol bulunamazsa yeniden deneme aralığı (saniye) ve vazgeçmeden önceki deneme sayısı. */
const YENİDEN_DENEME = 2;
const EN_FAZLA_DENEME = 4;
/** Getirilen altın: yolun uzunluğunun bu payı; kendi köyünde bu çarpanla. */
const YOL_BAŞINA_ALTIN = 0.5;
export const KENDİ_KÖYÜ_ÇARPANI = 1.2;

export interface KervanGörevi {
  tür: "kervan";
  köy: Köy;
  aşama: "köyeGidiyor" | "obayaDönüyor";
  /** Dönüşte gidilen oba. */
  oba: Bina | null;
  /** Taşınan altın; obaya varınca hazineye girer. */
  yük: number;
  bekleme: number;
  denemeler: number;
  /** Toplama ve kurmadaki duruş yeriyle aynı alan; kervanda kullanılmaz. */
  yer: null;
}

export interface KervanOrtamı {
  readonly harita: Harita;
  readonly binalar: readonly Bina[];
  hazine(takım: Takım): Hazine;
}

/** Kervanı köyle obası arasında ticarete yollar. Köy takas yapmıyorsa `false`. */
export function kervanGönder(birim: Birim, köy: Köy): boolean {
  if (birim.tür !== "kervan" || !takasYaparMı(köy, birim.takım)) return false;
  const önceki = birim.görev?.tür === "kervan" ? birim.görev : null;
  if (önceki?.köy === köy) return true;
  birim.dur();
  birim.görev = {
    tür: "kervan",
    köy,
    aşama: "köyeGidiyor",
    oba: null,
    // Başka köye yönlenen kervan taşıdığı altını kaybetmez.
    yük: önceki?.yük ?? 0,
    bekleme: 0,
    denemeler: 0,
    yer: null,
  };
  return true;
}

/** Bir kervanın işini bir kare ilerletir. */
export function kervanGüncelle(ortam: KervanOrtamı, birim: Birim, dt: number): void {
  const görev = birim.görev;
  if (görev?.tür !== "kervan") return;
  if (görev.bekleme > 0) görev.bekleme -= dt;
  const { harita } = ortam;

  if (görev.aşama === "köyeGidiyor") {
    if (!takasYaparMı(görev.köy, birim.takım)) {
      // Köy rakibe geçti ya da teslim oldu: taşınan altın varsa obaya götürülür.
      if (görev.yük > 0) görev.aşama = "obayaDönüyor";
      else {
        birim.dur();
        birim.görev = null;
      }
      return;
    }
    if (görev.köy.uzaklık(birim) <= VARIŞ) {
      birim.dur();
      if (görev.bekleme > 0 || !yolBütçesiVarMı()) return;
      const bulunan = obayaYol(ortam, birim);
      if (!bulunan) {
        görev.bekleme = YENİDEN_DENEME;
        return;
      }
      const çarpan = görev.köy.sahip === birim.takım ? KENDİ_KÖYÜ_ÇARPANI : 1;
      görev.yük += Math.round(yolUzunluğu(birim, bulunan.yol) * YOL_BAŞINA_ALTIN * çarpan);
      görev.oba = bulunan.oba;
      görev.aşama = "obayaDönüyor";
      birim.yolAta(harita, bulunan.yol);
      return;
    }
    if (birim.hareketEdiyorMu || görev.bekleme > 0 || !yolBütçesiVarMı()) return;
    const bulunan = yolBulEnYakına(
      harita,
      birim.karo,
      görev.köy.çevreKaroları(harita, birim).map((karo) => ({ karo })),
      birim.takım,
    );
    if (bulunan) {
      görev.denemeler = 0;
      birim.yolAta(harita, bulunan.yol);
      return;
    }
    görev.bekleme = YENİDEN_DENEME;
    if (++görev.denemeler >= EN_FAZLA_DENEME) birim.görev = null;
    return;
  }

  // Obaya dönüş: oba yıkıldıysa ya da yolu kesildiyse varılabilen en yakın öbürüne.
  const oba = görev.oba && !görev.oba.kaldırıldı ? görev.oba : null;
  if (oba && oba.uzaklık(birim) <= VARIŞ) {
    birim.dur();
    ortam.hazine(birim.takım).ekle("altın", görev.yük);
    görev.yük = 0;
    görev.oba = null;
    if (takasYaparMı(görev.köy, birim.takım)) görev.aşama = "köyeGidiyor";
    else birim.görev = null;
    return;
  }
  if (birim.hareketEdiyorMu || görev.bekleme > 0 || !yolBütçesiVarMı()) return;
  const doğrudan = oba
    ? yolBulEnYakına(
        harita,
        birim.karo,
        oba.çevreKaroları(harita, birim).map((karo) => ({ karo })),
        birim.takım,
      )
    : null;
  if (doğrudan) {
    birim.yolAta(harita, doğrudan.yol);
    return;
  }
  const bulunan = obayaYol(ortam, birim);
  görev.oba = bulunan?.oba ?? null;
  if (bulunan) birim.yolAta(harita, bulunan.yol);
  else görev.bekleme = YENİDEN_DENEME;
}

/**
 * Kervanın tarafının bitmiş obalarından yürüyerek varılabilen en yakını ve
 * oraya giden yol. Bütün obaların çevresi tek aramada hedeflenir: kuş uçuşu
 * en yakın oba nehrin öbür yakasında kalsa da öbürlerine yol bulunur.
 */
function obayaYol(ortam: KervanOrtamı, birim: Birim): { oba: Bina; yol: KaroKonumu[] } | null {
  const { harita } = ortam;
  const hedefler: { karo: KaroKonumu }[] = [];
  const sahipleri: Bina[] = [];
  for (const b of ortam.binalar) {
    if (b.tür !== "oba" || b.takım !== birim.takım || !b.tamamlandı) continue;
    for (const karo of b.çevreKaroları(harita, birim)) {
      hedefler.push({ karo });
      sahipleri.push(b);
    }
  }
  if (hedefler.length === 0) return null;
  const bulunan = yolBulEnYakına(harita, birim.karo, hedefler, birim.takım);
  return bulunan ? { oba: sahipleri[bulunan.hedef]!, yol: bulunan.yol } : null;
}
