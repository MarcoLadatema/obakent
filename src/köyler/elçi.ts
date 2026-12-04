import type { Birim, DünyaNoktası, Takım } from "../birimler/birim";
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
import { HEDİYE_ARALIĞI, type Köy } from "./köy";

/** Köye ulaşılamazsa elçi bu kadar denemeden sonra vazgeçer. */
const EN_FAZLA_DENEME = 4;
/** Hazine hediyeyi karşılamazsa elçi bu aralıkla yeniden dener (saniye). */
const KAYNAK_BEKLEMESİ = 1;
/** Duruş noktası, köyün yanındaki karonun merkezinden köye doğru bu kadar kaydırılır. */
const YER_KAYMASI = 0.24;

export interface ElçiGörevi {
  tür: "elçi";
  köy: Köy;
  aşama: "yerineGidiyor" | "hediye";
  /** Köyün yanında bu köylüye ayrılmış yer. */
  yer: DuruşYeri | null;
  bekleme: number;
  denemeler: number;
  /** Sonraki hediyeye kalan süre. */
  hediyeSayacı: number;
  /** Son denemede hazine hediyeyi karşılamadı. */
  kaynakYok: boolean;
}

/** Elçinin oyundan istediği: hediyeyi öder, bağlılığı artırır, gerekirse köyü katar. */
export interface ElçiOrtamı extends ToplamaOrtamı {
  hediyeVer(köy: Köy, takım: Takım): boolean;
}

/** Köylüyü tarafsız köye elçi olarak yollar. Köy tarafsız değilse ya da teslim olmuşsa `false`. */
export function elçiGönder(birim: Birim, köy: Köy): boolean {
  if (birim.tür !== "köylü" || köy.sahip !== null || köy.teslim) return false;
  // Aynı köye yeniden verilen emir süren işi bozmaz.
  if (birim.görev?.tür === "elçi" && birim.görev.köy === köy) return true;
  birim.dur();
  birim.görev = {
    tür: "elçi",
    köy,
    aşama: "yerineGidiyor",
    yer: null,
    bekleme: 0,
    denemeler: 0,
    // İlk hediye de varıştan bir aralık sonra verilir; emri yenilemek hediyeyi hızlandırmaz.
    hediyeSayacı: HEDİYE_ARALIĞI,
    kaynakYok: false,
  };
  return true;
}

/** Köyde hediye veren elçi sayısı. */
export function elçiSayısı(birimler: readonly Birim[], köy: Köy, takım: Takım): number {
  let adet = 0;
  for (const b of birimler) {
    if (b.takım === takım && b.görev?.tür === "elçi" && b.görev.köy === köy) adet++;
  }
  return adet;
}

/** Bir elçinin işini bir kare ilerletir. */
export function elçiGüncelle(ortam: ElçiOrtamı, birim: Birim, dt: number): void {
  const görev = birim.görev;
  if (görev?.tür !== "elçi") return;
  if (görev.bekleme > 0) görev.bekleme -= dt;
  if (görev.köy.sahip !== null || görev.köy.teslim) {
    birim.dur();
    birim.görev = null;
    return;
  }

  switch (görev.aşama) {
    case "yerineGidiyor": {
      if (görev.yer && uzaklık(birim, görev.yer.nokta) <= VARIŞ_PAYI) {
        birim.dur();
        görev.aşama = "hediye";
        return;
      }
      if (birim.hareketEdiyorMu || görev.bekleme > 0 || !yolBütçesiVarMı()) return;
      if (yereYürü(ortam, birim, görev)) return;
      görev.bekleme = YENİDEN_DENEME_SÜRESİ;
      if (++görev.denemeler >= EN_FAZLA_DENEME) birim.görev = null;
      return;
    }

    case "hediye": {
      if (!görev.yer || uzaklık(birim, görev.yer.nokta) > YERDEN_KOPMA) {
        görev.aşama = "yerineGidiyor";
        return;
      }
      const m = görev.köy.merkez;
      birim.yön = Math.atan2(m.x - birim.x, m.z - birim.z);
      görev.hediyeSayacı -= dt;
      if (görev.hediyeSayacı > 0) return;
      const verildi = ortam.hediyeVer(görev.köy, birim.takım);
      görev.kaynakYok = !verildi;
      görev.hediyeSayacı = verildi ? HEDİYE_ARALIĞI : KAYNAK_BEKLEMESİ;
      return;
    }
  }
}

/** Elçiyi köyün yanındaki, başkasının tutmadığı ve yolu en kısa karoya yollar. */
function yereYürü(ortam: ElçiOrtamı, birim: Birim, görev: ElçiGörevi): boolean {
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
  const adaylar = görev.köy
    .çevreKaroları(harita, birim)
    .filter((k) => !tutulan.has(`${k.x},${k.z}`))
    .map((karo) => ({ karo }));
  const bulunan = yolBulEnYakına(harita, birim.karo, adaylar, birim.takım);
  if (!bulunan) return false;
  const karo = adaylar[bulunan.hedef]!.karo;
  görev.yer = { karo, nokta: duruşNoktası(görev.köy, karo) };
  birim.yolAta(harita, bulunan.yol, görev.yer.nokta);
  return true;
}

/** Karonun merkezinden köyün en yakın kenarına doğru kaydırılmış nokta. */
function duruşNoktası(köy: Köy, karo: KaroKonumu): DünyaNoktası {
  const ox = karo.x + 0.5;
  const oz = karo.z + 0.5;
  const yx = Math.min(Math.max(ox, köy.x), köy.x + köy.boyut);
  const yz = Math.min(Math.max(oz, köy.z), köy.z + köy.boyut);
  const dx = yx - ox;
  const dz = yz - oz;
  const u = Math.hypot(dx, dz) || 1;
  return { x: ox + (dx / u) * YER_KAYMASI, z: oz + (dz / u) * YER_KAYMASI };
}

function uzaklık(birim: Birim, nokta: DünyaNoktası): number {
  return Math.hypot(birim.x - nokta.x, birim.z - nokta.z);
}
