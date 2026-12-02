import type { Bina } from "../binalar/bina";
import type { DuruşYeri } from "../ekonomi/toplama";
import type { Harita, KaroKonumu } from "../dünya/harita";

/**
 * Sırayla denenen alan biçimleri: önce çevresi bir karo açık 4 × 3, sonra
 * çevresi açık 3 × 2, en son boşluk şartı olmadan 4 × 3.
 */
const DENEMELER: readonly { sütun: number; sıra: number; boşluk: boolean }[] = [
  { sütun: 4, sıra: 3, boşluk: true },
  { sütun: 3, sıra: 2, boşluk: true },
  { sütun: 4, sıra: 3, boşluk: false },
];
/** Alanla oba arasındaki boş karo sayısının alt ve üst sınırı. */
const EN_AZ_ARALIK = 1;
const EN_ÇOK_ARALIK = 7;
/** Bu yarıçap içindeki kaynak ve bina karoları alanın puanını düşürür. */
const KALABALIK_YARIÇAPI = 3;

export type BeklemeAşaması = "alanaGidiyor" | "bekliyor";

/** Boştaki köylünün toplanma alanında beklemesi. Köylü bu görevdeyken boşta sayılır. */
export interface BeklemeGörevi {
  tür: "bekleme";
  /** Alanı belirleyen oba. */
  oba: Bina;
  aşama: BeklemeAşaması;
  /** Alanda bu köylüye ayrılmış yer. */
  yer: DuruşYeri | null;
  bekleme: number;
  denemeler: number;
}

/**
 * Bir obanın toplanma alanındaki yerler, obaya yakın sıradan uzağa doğru.
 * Alan, obanın birkaç karo ötesinde, çevresinde bir karo boşluk kalan ve
 * kaynaklarla binalardan olabildiğince uzak bir dikdörtgendir. Böyle bir
 * yer yoksa önce daha küçük alan, sonra boşluksuz alan denenir; hiçbiri
 * yoksa boş dizi döner.
 */
export function toplanmaAlanıBul(harita: Harita, oba: Bina): KaroKonumu[] {
  const bölge = harita.bölge(Math.floor(oba.merkez.x), Math.floor(oba.merkez.z));
  for (const { sütun, sıra, boşluk: boşlukİste } of DENEMELER) {
    let enİyi: { x: number; z: number; g: number; d: number; puan: number } | null = null;
    for (const [g, d] of [
      [sütun, sıra],
      [sıra, sütun],
    ] as const) {
      const pay = EN_ÇOK_ARALIK + Math.max(g, d);
      for (let z0 = oba.z - pay; z0 <= oba.z + oba.boyut + EN_ÇOK_ARALIK; z0++) {
        for (let x0 = oba.x - pay; x0 <= oba.x + oba.boyut + EN_ÇOK_ARALIK; x0++) {
          const aralıkX = Math.max(0, oba.x - (x0 + g), x0 - (oba.x + oba.boyut));
          const aralıkZ = Math.max(0, oba.z - (z0 + d), z0 - (oba.z + oba.boyut));
          const aralık = Math.max(aralıkX, aralıkZ);
          if (aralık < EN_AZ_ARALIK || aralık > EN_ÇOK_ARALIK) continue;
          if (!alanUygunMu(harita, x0, z0, g, d, bölge, boşlukİste)) continue;
          const merkezUzaklığı = Math.hypot(x0 + g / 2 - oba.merkez.x, z0 + d / 2 - oba.merkez.z);
          const puan = merkezUzaklığı + 1.5 * kalabalık(harita, x0, z0, g, d);
          if (!enİyi || puan < enİyi.puan) enİyi = { x: x0, z: z0, g, d, puan };
        }
      }
    }
    if (!enİyi) continue;
    const yerler: KaroKonumu[] = [];
    for (let dz = 0; dz < enİyi.d; dz++) {
      for (let dx = 0; dx < enİyi.g; dx++) yerler.push({ x: enİyi.x + dx, z: enİyi.z + dz });
    }
    // Obaya en yakın sıra önce dolar; sıra içinde soldan sağa.
    const m = oba.merkez;
    const uzaklık = (k: KaroKonumu) => Math.hypot(k.x + 0.5 - m.x, k.z + 0.5 - m.z);
    return yerler.sort(
      (a, b) => Math.round(uzaklık(a)) - Math.round(uzaklık(b)) || a.x - b.x || a.z - b.z,
    );
  }
  return [];
}

/** Karo boş, kuru ve yürünebilir mi (birimlere bakılmaz)? */
function açıkMı(harita: Harita, x: number, z: number): boolean {
  return (
    harita.içindeMi(x, z) &&
    harita.arazi(x, z) !== "su" &&
    harita.kaynak(x, z) === null &&
    harita.binaKimliği(x, z) === 0
  );
}

function alanUygunMu(
  harita: Harita,
  x0: number,
  z0: number,
  g: number,
  d: number,
  bölge: number | null,
  boşlukİste: boolean,
): boolean {
  const kenar = boşlukİste ? 1 : 0;
  for (let z = z0 - kenar; z < z0 + d + kenar; z++) {
    for (let x = x0 - kenar; x < x0 + g + kenar; x++) {
      if (!açıkMı(harita, x, z)) return false;
      const içeride = x >= x0 && z >= z0 && x < x0 + g && z < z0 + d;
      if (içeride && harita.bölge(x, z) !== bölge) return false;
    }
  }
  return true;
}

/** Alanın çevresindeki kaynak ve bina karosu sayısı. */
function kalabalık(harita: Harita, x0: number, z0: number, g: number, d: number): number {
  let adet = 0;
  const r = KALABALIK_YARIÇAPI;
  for (let z = z0 - r; z < z0 + d + r; z++) {
    for (let x = x0 - r; x < x0 + g + r; x++) {
      if (harita.kaynak(x, z) !== null || harita.binaKimliği(x, z) !== 0) adet++;
    }
  }
  return adet;
}
