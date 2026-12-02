import { Gürültü } from "../çekirdek/gürültü";
import { Rastgele } from "../çekirdek/rastgele";
import { bölgeleriÜret } from "./bölgeÜreteci";
import { Harita, type KaroKonumu, type KaynakTürü } from "./harita";

export interface HaritaAyarları {
  genişlik: number;
  derinlik: number;
}

const VARSAYILAN_AYARLAR: HaritaAyarları = { genişlik: 128, derinlik: 128 };

/** Üretilen harita oynanamaz çıkarsa denenecek en fazla tohum sayısı. */
const EN_FAZLA_DENEME = 25;

/** Başlangıç noktasının çevresinde ağaç ve taş çıkmayan, düz kalan alanın yarıçapı. */
const AÇIK_YARIÇAP = 8;

/** Su yüzeyinin yüksekliği. Su karolarının tabanı bunun altında kalır. */
export const SU_SEVİYESİ = -0.12;
const SU_TABANI = -0.4;
const KUM_YÜKSEKLİĞİ = -0.03;
/** Çimen karoları bu adımlarla yükselir; basamaklı bir diorama görünümü verir. */
const ÇİMEN_BASAMAĞI = 0.08;

/**
 * Tohumdan oynanabilir bir harita üretir.
 *
 * Aynı tohum her zaman aynı haritayı verir. Üretilen harita iki başlangıç
 * noktası arasında yürünebilir bir yol taşımıyorsa sonraki tohum denenir;
 * döndürülen haritanın `tohum` alanı fiilen kullanılan tohumdur.
 */
export function haritaÜret(tohum: number, ayarlar: HaritaAyarları = VARSAYILAN_AYARLAR): Harita {
  for (let deneme = 0; deneme < EN_FAZLA_DENEME; deneme++) {
    const harita = tekHaritaÜret(tohum + deneme, ayarlar);
    const [a, b] = harita.başlangıçNoktaları;
    if (a && b && ulaşılabilirMi(harita, a, b)) return harita;
  }
  throw new Error(`${tohum} tohumundan oynanabilir harita üretilemedi.`);
}

function tekHaritaÜret(tohum: number, { genişlik, derinlik }: HaritaAyarları): Harita {
  const harita = new Harita(genişlik, derinlik, tohum);
  const rastgele = new Rastgele(tohum);
  const suGürültüsü = new Gürültü(tohum ^ 0x51a);
  const yükseklikGürültüsü = new Gürültü(tohum ^ 0x7e1);
  const ormanGürültüsü = new Gürültü(tohum ^ 0x0a9);
  const taşGürültüsü = new Gürültü(tohum ^ 0x3c3);
  const altınGürültüsü = new Gürültü(tohum ^ 0x6d1);

  // Başlangıç noktaları karşılıklı iki köşeye yakın, biraz oynatılmış olarak seçilir.
  const pay = Math.round(genişlik * 0.15);
  const a: KaroKonumu = {
    x: pay + rastgele.tamSayı(-2, 2),
    z: pay + rastgele.tamSayı(-2, 2),
  };
  const b: KaroKonumu = { x: genişlik - 1 - a.x, z: derinlik - 1 - a.z };
  harita.başlangıçNoktaları.push(a, b);

  // 1) Zemin: su, kum, çimen ve basamaklı yükseklik.
  for (let z = 0; z < derinlik; z++) {
    for (let x = 0; x < genişlik; x++) {
      const i = harita.indeks(x, z);
      const kenaraUzaklık = Math.min(x, z, genişlik - 1 - x, derinlik - 1 - z);
      const başlangıcaUzaklık = Math.min(uzaklık({ x, z }, a), uzaklık({ x, z }, b));

      let su = suGürültüsü.katmanlı(x / 13, z / 13);
      // Kenarlara doğru su artar: harita bir ada gibi masanın üzerinde durur.
      if (kenaraUzaklık < 5) su -= (5 - kenaraUzaklık) * 0.09;
      // Başlangıç çevresi her zaman kuru ve düz kalır.
      if (başlangıcaUzaklık < AÇIK_YARIÇAP + 1) su = Math.max(su, 0.6);

      if (su < 0.33) {
        harita.araziler[i] = "su";
        harita.yükseklikler[i] = SU_TABANI;
      } else if (su < 0.38) {
        harita.araziler[i] = "kum";
        harita.yükseklikler[i] = KUM_YÜKSEKLİĞİ;
      } else {
        harita.araziler[i] = "çimen";
        const tepe =
          başlangıcaUzaklık < AÇIK_YARIÇAP - 1 ? 0 : yükseklikGürültüsü.katmanlı(x / 9, z / 9);
        const basamak = tepe > 0.62 ? 2 : tepe > 0.5 ? 1 : 0;
        harita.yükseklikler[i] = basamak * ÇİMEN_BASAMAĞI;
      }
    }
  }

  // 2) Gürültüden doğan ormanlar, taş yatakları ve seyrek altın madenleri.
  for (let z = 0; z < derinlik; z++) {
    for (let x = 0; x < genişlik; x++) {
      if (harita.arazi(x, z) !== "çimen") continue;
      const başlangıcaUzaklık = Math.min(uzaklık({ x, z }, a), uzaklık({ x, z }, b));
      if (başlangıcaUzaklık < AÇIK_YARIÇAP) continue;

      if (ormanGürültüsü.katmanlı(x / 8, z / 8) > 0.6) {
        harita.kaynakYerleştir(x, z, "ağaç");
      } else if (taşGürültüsü.katmanlı(x / 5, z / 5) > 0.74) {
        harita.kaynakYerleştir(x, z, "taş");
      } else if (başlangıcaUzaklık > 14 && altınGürültüsü.katmanlı(x / 4, z / 4) > 0.82) {
        harita.kaynakYerleştir(x, z, "altın");
      } else if (rastgele.sonraki() < 0.006) {
        harita.kaynakYerleştir(x, z, "çalı");
      }
    }
  }

  // 3) Her başlangıcın yakınına adil bir kaynak seti: orman, taş, meyve çalıları.
  //    İkinci başlangıç birincinin aynadaki görüntüsüdür; iki taraf eşit başlar.
  const yerleşimler = başlangıçKaynakları(rastgele);
  for (const { dx, dz, tür } of yerleşimler) {
    kaynakKoy(harita, a.x + dx, a.z + dz, tür);
    kaynakKoy(harita, b.x - dx, b.z - dz, tür);
  }

  // 4) Bölgeler.
  bölgeleriÜret(harita);
  return harita;
}

interface KaynakYerleşimi {
  dx: number;
  dz: number;
  tür: KaynakTürü;
}

/** Başlangıç noktasına göre göreli kaynak yerleşimleri. */
function başlangıçKaynakları(rastgele: Rastgele): KaynakYerleşimi[] {
  const sonuç: KaynakYerleşimi[] = [];
  const küme = (
    merkezDx: number,
    merkezDz: number,
    yarıçap: number,
    tür: KaynakTürü,
    sıklık: number,
  ) => {
    for (let dz = -yarıçap; dz <= yarıçap; dz++) {
      for (let dx = -yarıçap; dx <= yarıçap; dx++) {
        if (dx * dx + dz * dz > yarıçap * yarıçap + 0.5) continue;
        if (rastgele.sonraki() > sıklık) continue;
        sonuç.push({ dx: merkezDx + dx, dz: merkezDz + dz, tür });
      }
    }
  };

  // Ağaçlar harita ortasının tersine, taşlar yana, çalılar diğer yana düşer.
  küme(-6, 2, 2, "ağaç", 0.85);
  küme(2, -6, 2, "ağaç", 0.8);
  küme(6, -1, 1, "taş", 0.9);
  küme(-1, 6, 1, "çalı", 0.75);
  küme(7, 6, 1, "altın", 0.7);
  return sonuç;
}

function kaynakKoy(harita: Harita, x: number, z: number, tür: KaynakTürü): void {
  if (!harita.içindeMi(x, z)) return;
  if (harita.arazi(x, z) === "su") return;
  harita.araziler[harita.indeks(x, z)] = "çimen";
  harita.kaynakYerleştir(x, z, tür);
}

function uzaklık(p: KaroKonumu, q: KaroKonumu): number {
  return Math.hypot(p.x - q.x, p.z - q.z);
}

/** İki karo arasında yürünebilir bir yol var mı? (Dört yönlü taşma doldurma.) */
export function ulaşılabilirMi(harita: Harita, a: KaroKonumu, b: KaroKonumu): boolean {
  if (!harita.geçilebilirMi(a.x, a.z) || !harita.geçilebilirMi(b.x, b.z)) return false;
  const ziyaret = new Uint8Array(harita.genişlik * harita.derinlik);
  const kuyruk: number[] = [harita.indeks(a.x, a.z)];
  ziyaret[kuyruk[0]!] = 1;
  const hedef = harita.indeks(b.x, b.z);

  while (kuyruk.length > 0) {
    const i = kuyruk.pop()!;
    if (i === hedef) return true;
    const x = i % harita.genişlik;
    const z = (i - x) / harita.genişlik;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const nx = x + dx;
      const nz = z + dz;
      if (!harita.geçilebilirMi(nx, nz)) continue;
      const ni = harita.indeks(nx, nz);
      if (ziyaret[ni]) continue;
      ziyaret[ni] = 1;
      kuyruk.push(ni);
    }
  }
  return false;
}
