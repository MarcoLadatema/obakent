import { Rastgele } from "../çekirdek/rastgele";
import { BÖLGE_YOK, type Harita } from "./harita";

/**
 * İki bölge merkezi arasında aranan uzaklık, bölge başına düşen alanın
 * kareköküne bu oranla bağlıdır. Yer bulunamazsa aralık adım adım küçültülür.
 */
const ARALIK_ORANI = 0.8;
const ARALIK_ADIMLARI = [1, 0.9, 0.8, 0.72];
/** Her aralıkta denenecek rastgele nokta sayısı. */
const DENEME_SAYISI = 400;
/** Bundan az kara karosu kalan bölge silinir; içine oba bile sığmayan bölge anlamsızdır. */
const EN_KÜÇÜK_BÖLGE = 45;
/** 64 × 64'lük haritada başlangıç bölgeleri dışında aranan ayna çifti sayısı; alanla büyür. */
const TEMEL_ÇİFT_SAYISI = 3;
/** Merkezler harita kenarına bu kadar karodan fazla yaklaşmaz. */
const KENAR_PAYI = 5;

interface Nokta {
  x: number;
  z: number;
}

/**
 * Haritayı bölgelere ayırır. İki başlangıç noktası 0 ve 1 numaralı bölgelerin
 * merkezidir. Diğer merkezler ayna simetrisiyle çift çift seçilir; haritanın
 * ortası kuruysa oraya da bir merkez konabilir. Her kara karosu en yakın
 * merkezin bölgesine girer, su karoları hiçbir bölgeye girmez.
 *
 * Harita üretiminin geri kalanını değiştirmemek için kendi rastgele üretecini kullanır.
 */
export function bölgeleriÜret(harita: Harita): void {
  const rastgele = new Rastgele(harita.tohum ^ 0xb01e);
  const { genişlik, derinlik } = harita;
  const [a, b] = harita.başlangıçNoktaları;
  if (!a || !b) throw new Error("Bölgeler başlangıç noktalarından önce üretilemez.");

  const merkezler: Nokta[] = [karoOrtası(a), karoOrtası(b)];
  const ayna = (p: Nokta): Nokta => ({ x: genişlik - p.x, z: derinlik - p.z });
  const karaMı = (p: Nokta) => {
    const x = Math.floor(p.x);
    const z = Math.floor(p.z);
    return harita.karaMı(x, z);
  };
  const boşMu = (p: Nokta, aralık: number) =>
    merkezler.every((m) => Math.hypot(m.x - p.x, m.z - p.z) >= aralık);

  // Ortadaki bölge iki tarafa eşit uzaklıktadır; yazı turasıyla, çiftlerden önce konur.
  const orta = { x: genişlik / 2, z: derinlik / 2 };
  const ortaKuru = [-0.5, 0.5].every((dx) =>
    [-0.5, 0.5].every((dz) => karaMı({ x: orta.x + dx, z: orta.z + dz })),
  );
  if (ortaKuru && rastgele.sonraki() < 0.5) merkezler.push(orta);

  // Çift sayısı alanın 3/4 kuvvetiyle büyür: 64'lükte 3, 128'likte 8 çift.
  const ölçek = (genişlik * derinlik) / (64 * 64);
  const çiftSayısı = Math.round(TEMEL_ÇİFT_SAYISI * ölçek ** 0.75);
  const istenen = merkezler.length + çiftSayısı * 2;
  const temelAralık = ARALIK_ORANI * Math.sqrt((genişlik * derinlik) / istenen);
  for (const adım of ARALIK_ADIMLARI) {
    const aralık = temelAralık * adım;
    for (let d = 0; d < DENEME_SAYISI && merkezler.length < istenen; d++) {
      const p = karoOrtası({
        x: rastgele.tamSayı(KENAR_PAYI, genişlik - 1 - KENAR_PAYI),
        z: rastgele.tamSayı(KENAR_PAYI, derinlik - 1 - KENAR_PAYI),
      });
      const q = ayna(p);
      if (!karaMı(p) || !karaMı(q)) continue;
      if (Math.hypot(p.x - q.x, p.z - q.z) < aralık) continue;
      if (!boşMu(p, aralık) || !boşMu(q, aralık)) continue;
      merkezler.push(p, q);
    }
    if (merkezler.length >= istenen) break;
  }

  // Çok küçük kalan bölgenin merkezi silinir ve dağıtım yeniden yapılır.
  // Başlangıç bölgeleri hiçbir zaman silinmez.
  for (;;) {
    const büyüklükler = dağıt(harita, merkezler);
    let küçük = -1;
    for (let i = 2; i < merkezler.length; i++) {
      if (büyüklükler[i]! < EN_KÜÇÜK_BÖLGE) {
        küçük = i;
        break;
      }
    }
    if (küçük < 0) break;
    merkezler.splice(küçük, 1);
  }

  harita.bölgeMerkezleri.length = 0;
  harita.bölgeMerkezleri.push(...merkezler);
}

/**
 * Her kara karosunu, nehrin kendi yakasındaki en yakın merkezin bölgesine
 * koyar; bölge başına karo sayısını döndürür. Yakasında merkez yoksa
 * (nehirsiz harita) en yakın merkez seçilir.
 */
function dağıt(harita: Harita, merkezler: readonly Nokta[]): number[] {
  const büyüklükler = merkezler.map(() => 0);
  const yakalar = merkezler.map(
    (m) => harita.yakalar[harita.indeks(Math.floor(m.x), Math.floor(m.z))] ?? 0,
  );
  for (let z = 0; z < harita.derinlik; z++) {
    for (let x = 0; x < harita.genişlik; x++) {
      const i = harita.indeks(x, z);
      if (!harita.karaMı(x, z)) {
        harita.bölgeler[i] = BÖLGE_YOK;
        continue;
      }
      const yaka = harita.yakalar[i];
      let enYakın = 0;
      let enYakınUzaklık = Infinity;
      merkezler.forEach((m, j) => {
        const başkaYaka = yakalar[j] !== yaka;
        const u = (m.x - x - 0.5) ** 2 + (m.z - z - 0.5) ** 2 + (başkaYaka ? 1e9 : 0);
        if (u < enYakınUzaklık) {
          enYakın = j;
          enYakınUzaklık = u;
        }
      });
      harita.bölgeler[i] = enYakın;
      büyüklükler[enYakın]!++;
    }
  }
  return büyüklükler;
}

function karoOrtası(k: Nokta): Nokta {
  return { x: k.x + 0.5, z: k.z + 0.5 };
}
