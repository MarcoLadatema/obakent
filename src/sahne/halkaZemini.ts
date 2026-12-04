import type { Harita } from "../dünya/harita";

/** Çember üzerindeki örnek noktaların yönleri (birim çember, sekiz yön). */
const YÖNLER: readonly (readonly [number, number])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [0.7071, 0.7071],
  [-0.7071, 0.7071],
  [0.7071, -0.7071],
  [-0.7071, -0.7071],
];

/**
 * Zemine yatırılan bir halkanın (seçim halkası, hedef işareti) oturması
 * gereken yükseklik: merkezin ve çemberin sekiz yönündeki zemin noktalarının
 * en yükseği. Zemin basamaklı olduğu için halka yalnızca merkezin yüksekliğine
 * konursa yandaki yüksek karonun içinde kalıp yarısı görünmez olur. Yeni
 * nesne oluşturmaz; her karede çağrılabilir.
 */
export function halkaZemini(harita: Harita, x: number, z: number, yarıçap: number): number {
  let enYüksek = harita.zeminYüksekliği(x, z);
  for (const [dx, dz] of YÖNLER) {
    const nx = x + dx * yarıçap;
    const nz = z + dz * yarıçap;
    if (!harita.içindeMi(Math.floor(nx), Math.floor(nz))) continue;
    enYüksek = Math.max(enYüksek, harita.zeminYüksekliği(nx, nz));
  }
  return enYüksek;
}
