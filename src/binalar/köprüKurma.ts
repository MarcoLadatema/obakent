import type { Birim, DünyaNoktası } from "../birimler/birim";
import type { Geçit } from "../dünya/geçit";
import type { KaroKonumu } from "../dünya/harita";
import {
  tutulanYerler,
  VARIŞ_PAYI,
  YENİDEN_DENEME_SÜRESİ,
  YERDEN_KOPMA,
  type DuruşYeri,
  type ToplamaOrtamı,
} from "../ekonomi/toplama";
import { yolBul, yolBulEnYakına, yolBütçesiVarMı } from "../yolBulma/aYıldız";

/** Köprü yerine ulaşılamazsa köylü bu kadar denemeden sonra vazgeçer. */
const EN_FAZLA_DENEME = 4;
/** Duruş noktası, kıyı karosunun merkezinden köprüye doğru bu kadar kaydırılır. */
const YER_KAYMASI = 0.24;

export interface KöprüGörevi {
  tür: "köprü";
  geçit: Geçit;
  aşama: "yerineGidiyor" | "kuruyor";
  /** Köprünün ucunda bu köylüye ayrılmış yer. */
  yer: DuruşYeri | null;
  bekleme: number;
  denemeler: number;
}

/**
 * Köylüyü kendi tarafının kurmaya başladığı köprüye yollar. Köprü yeri boşsa,
 * bitmişse ya da başka tarafınsa `false` döner. Bedeli oyun öder.
 */
export function köprüyeBaşlat(birim: Birim, geçit: Geçit): boolean {
  if (birim.tür !== "köylü" || geçit.durum !== "kuruluyor" || geçit.takım !== birim.takım) {
    return false;
  }
  birim.dur();
  birim.görev = {
    tür: "köprü",
    geçit,
    aşama: "yerineGidiyor",
    yer: null,
    bekleme: 0,
    denemeler: 0,
  };
  return true;
}

/** Köprünün başında o an çalışan köylü sayısı. */
export function köprüKuranSayısı(birimler: readonly Birim[], geçit: Geçit): number {
  let adet = 0;
  for (const b of birimler) {
    if (b.görev?.tür === "köprü" && b.görev.geçit === geçit && b.görev.aşama === "kuruyor") adet++;
  }
  return adet;
}

/** Bir köylünün köprü işini bir kare ilerletir. Köprünün ilerlemesini oyun hesaplar. */
export function köprüGüncelle(ortam: ToplamaOrtamı, birim: Birim, dt: number): void {
  const görev = birim.görev;
  if (görev?.tür !== "köprü") return;
  if (görev.bekleme > 0) görev.bekleme -= dt;
  const { harita } = ortam;
  if (görev.geçit.durum !== "kuruluyor") {
    birim.dur();
    birim.görev = null;
    return;
  }

  switch (görev.aşama) {
    case "yerineGidiyor": {
      if (görev.yer && !harita.geçilebilirMi(görev.yer.karo.x, görev.yer.karo.z)) görev.yer = null;
      if (görev.yer && uzaklık(birim, görev.yer.nokta) <= VARIŞ_PAYI) {
        birim.dur();
        görev.aşama = "kuruyor";
        return;
      }
      if (birim.hareketEdiyorMu || görev.bekleme > 0 || !yolBütçesiVarMı()) return;
      if (yereYürü(ortam, birim, görev)) return;
      görev.bekleme = YENİDEN_DENEME_SÜRESİ;
      if (++görev.denemeler >= EN_FAZLA_DENEME) birim.görev = null;
      return;
    }

    case "kuruyor": {
      if (!görev.yer || uzaklık(birim, görev.yer.nokta) > YERDEN_KOPMA) {
        görev.aşama = "yerineGidiyor";
        return;
      }
      const m = görev.geçit.merkez;
      birim.yön = Math.atan2(m.x - birim.x, m.z - birim.z);
      return;
    }
  }
}

/**
 * Köylüyü köprünün iki ucundaki kıyı karolarından, başkasının tutmadığı ve
 * yürüme yolu en kısa olanına yollar. Yer yoksa `false` döner.
 */
function yereYürü(ortam: ToplamaOrtamı, birim: Birim, görev: KöprüGörevi): boolean {
  const { harita } = ortam;
  if (görev.yer) {
    const yol = yolBul(harita, birim.karo, görev.yer.karo, birim.takım);
    if (yol !== null) {
      birim.yolAta(harita, yol, görev.yer.nokta);
      return true;
    }
    görev.yer = null;
  }
  const tutulan = tutulanYerler(ortam, birim);
  const adaylar = görev.geçit
    .uçKaroları()
    .filter((k) => harita.geçilebilirMi(k.x, k.z) && !tutulan.has(`${k.x},${k.z}`))
    .map((karo) => ({ karo }));
  const bulunan = yolBulEnYakına(harita, birim.karo, adaylar, birim.takım);
  if (!bulunan) return false;
  const karo = adaylar[bulunan.hedef]!.karo;
  görev.yer = { karo, nokta: duruşNoktası(görev.geçit, karo) };
  birim.yolAta(harita, bulunan.yol, görev.yer.nokta);
  return true;
}

/** Kıyı karosunun merkezinden köprünün en yakın kenarına doğru kaydırılmış nokta. */
function duruşNoktası(geçit: Geçit, karo: KaroKonumu): DünyaNoktası {
  const ox = karo.x + 0.5;
  const oz = karo.z + 0.5;
  const yx = Math.min(Math.max(ox, geçit.x0), geçit.x1 + 1);
  const yz = Math.min(Math.max(oz, geçit.z0), geçit.z1 + 1);
  const dx = yx - ox;
  const dz = yz - oz;
  const u = Math.hypot(dx, dz) || 1;
  return { x: ox + (dx / u) * YER_KAYMASI, z: oz + (dz / u) * YER_KAYMASI };
}

function uzaklık(birim: Birim, nokta: DünyaNoktası): number {
  return Math.hypot(birim.x - nokta.x, birim.z - nokta.z);
}
