import type { Birim } from "../birimler/birim";
import { savaşçıMı } from "../birimler/birimBilgisi";
import type { Harita, KaroKonumu } from "../dünya/harita";
import { yolBulEnYakına, yolBütçesiVarMı } from "../yolBulma/aYıldız";

/** Yol bulunamayınca ya da yürüyüş bitince yeniden deneme aralığı (saniye). */
const YENİDEN_DENEME = 0.5;
/** Bu kadar denemede kaynağın yanına varamayan asker vazgeçer. */
const EN_FAZLA_DENEME = 6;
/** Köşegen komşu karonun ortası kaynak karosuna 0,71 karo uzaktadır. */
const KOMŞU_PAYI = 0.75;

/**
 * Askerin bir kaynağı toplamadan yıkma işi: vuruş kaynağın miktarını
 * düşürür, kimseye kaynak gelmez; miktar bitince kaynak haritadan kalkar.
 */
export interface KaynakYıkmaGörevi {
  tür: "kaynakYıkma";
  kaynak: KaroKonumu;
  aşama: "gidiyor" | "vuruyor";
  yenileme: number;
  denemeler: number;
  /** Toplama ve kurmadaki duruş yeriyle aynı alan; burada kullanılmaz. */
  yer: null;
}

export interface KaynakYıkmaOrtamı {
  readonly harita: Harita;
  atışEkle(x1: number, z1: number, x2: number, z2: number, taş: boolean): void;
}

/** Asker bu kaynağı yıkmaya başlar; asker değilse ya da kaynak yoksa false. */
export function kaynakYıkmayaBaşlat(birim: Birim, harita: Harita, karo: KaroKonumu): boolean {
  if (!savaşçıMı(birim.tür) || harita.kaynak(karo.x, karo.z) === null) return false;
  birim.dur();
  birim.yürüyüş = null;
  birim.görev = {
    tür: "kaynakYıkma",
    kaynak: { x: karo.x, z: karo.z },
    aşama: "gidiyor",
    yenileme: 0,
    denemeler: 0,
    yer: null,
  };
  return true;
}

/** Birimin merkezinden kaynak karosunun kenarına uzaklık. */
function karoyaUzaklık(birim: Birim, karo: KaroKonumu): number {
  const dx = Math.max(karo.x - birim.x, 0, birim.x - (karo.x + 1));
  const dz = Math.max(karo.z - birim.z, 0, birim.z - (karo.z + 1));
  return Math.hypot(dx, dz);
}

/** Kaynak yıkan askeri bir kare ilerletir. */
export function kaynakYıkmaGüncelle(ortam: KaynakYıkmaOrtamı, birim: Birim, dt: number): void {
  const görev = birim.görev;
  if (görev?.tür !== "kaynakYıkma") return;
  const { harita } = ortam;
  const { x, z } = görev.kaynak;
  if (harita.kaynak(x, z) === null) {
    bitir(birim);
    return;
  }
  if (görev.yenileme > 0) görev.yenileme -= dt;
  const bilgi = birim.bilgi;
  // Okçu menzilinden atar; yakın dövüşçü komşu karodan (köşegen dahil) vurur.
  if (karoyaUzaklık(birim, görev.kaynak) <= bilgi.menzil + KOMŞU_PAYI) {
    if (görev.aşama !== "vuruyor") {
      birim.dur();
      görev.aşama = "vuruyor";
    }
    birim.yön = Math.atan2(x + 0.5 - birim.x, z + 0.5 - birim.z);
    // Sayaç her kare saldırı güncellemesinde düşer.
    if (birim.saldırıSayacı > 0) return;
    birim.saldırıSayacı = bilgi.aralık;
    if (bilgi.saldırıTürü === "ok") {
      ortam.atışEkle(birim.x, birim.z, x + 0.5, z + 0.5, birim.tür === "mancınık");
    }
    harita.kaynaktanAl(x, z, Math.max(1, bilgi.saldırı));
    if (harita.kaynak(x, z) === null) bitir(birim);
    return;
  }
  görev.aşama = "gidiyor";
  if (birim.hareketEdiyorMu || görev.yenileme > 0 || !yolBütçesiVarMı()) return;
  görev.yenileme = YENİDEN_DENEME;
  if (++görev.denemeler > EN_FAZLA_DENEME) {
    bitir(birim);
    return;
  }
  // Okçu menzilindeki her geçilebilir karo aday olur; yakın dövüşçü için
  // bu, kaynağın komşu karolarıdır.
  const erim = bilgi.menzil + KOMŞU_PAYI;
  const yarıçap = Math.ceil(erim);
  const adaylar: { karo: KaroKonumu }[] = [];
  for (let dz = -yarıçap; dz <= yarıçap; dz++) {
    for (let dx = -yarıçap; dx <= yarıçap; dx++) {
      if (dx === 0 && dz === 0) continue;
      const ax = Math.max(Math.abs(dx) - 0.5, 0);
      const az = Math.max(Math.abs(dz) - 0.5, 0);
      if (Math.hypot(ax, az) > erim) continue;
      if (harita.geçilebilirMi(x + dx, z + dz, birim.takım)) {
        adaylar.push({ karo: { x: x + dx, z: z + dz } });
      }
    }
  }
  const bulunan =
    adaylar.length > 0 ? yolBulEnYakına(harita, birim.karo, adaylar, birim.takım) : null;
  if (!bulunan) {
    bitir(birim);
    return;
  }
  if (bulunan.yol.length > 0) birim.yolAta(harita, bulunan.yol);
}

function bitir(birim: Birim): void {
  birim.dur();
  birim.görev = null;
}
