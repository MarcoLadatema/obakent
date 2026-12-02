import type { Harita, KaroKonumu } from "../dünya/harita";

const KÖŞEGEN = Math.SQRT2;

/** Sekiz yön: önce dört düz yön, sonra dört köşegen. */
const YÖNLER: readonly (readonly [number, number, number])[] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, KÖŞEGEN],
  [1, -1, KÖŞEGEN],
  [-1, 1, KÖŞEGEN],
  [-1, -1, KÖŞEGEN],
];

/**
 * İki karo arasında en kısa yolu A* ile bulur.
 *
 * Sekiz yönlü hareket edilir; köşegen adım, iki yanındaki düz karodan
 * biri bile kapalıysa atılmaz (birimler köşe kesip ağacın içinden geçmez).
 * Dönen yol başlangıç karosunu içermez, hedef karosunu içerir.
 * Yol yoksa `null` döner.
 */
export function yolBul(
  harita: Harita,
  başlangıç: KaroKonumu,
  hedef: KaroKonumu,
): KaroKonumu[] | null {
  if (!harita.geçilebilirMi(hedef.x, hedef.z)) return null;
  if (başlangıç.x === hedef.x && başlangıç.z === hedef.z) return [];

  const adet = harita.genişlik * harita.derinlik;
  const gMaliyeti = new Float32Array(adet).fill(Infinity);
  const nereden = new Int32Array(adet).fill(-1);
  const kapalı = new Uint8Array(adet);
  const açık = new İkiliYığın();

  const başlangıçİ = harita.indeks(başlangıç.x, başlangıç.z);
  const hedefİ = harita.indeks(hedef.x, hedef.z);
  gMaliyeti[başlangıçİ] = 0;
  açık.ekle(başlangıçİ, sezgisel(başlangıç.x, başlangıç.z, hedef));

  while (açık.boyut > 0) {
    const i = açık.çıkar();
    if (i === hedefİ) return yoluKur(harita, nereden, hedefİ);
    if (kapalı[i]) continue;
    kapalı[i] = 1;

    const x = i % harita.genişlik;
    const z = (i - x) / harita.genişlik;
    const g = gMaliyeti[i]!;

    for (const [dx, dz, maliyet] of YÖNLER) {
      const nx = x + dx;
      const nz = z + dz;
      if (!harita.geçilebilirMi(nx, nz)) continue;
      if (dx !== 0 && dz !== 0) {
        if (!harita.geçilebilirMi(x + dx, z) || !harita.geçilebilirMi(x, z + dz)) continue;
      }
      const ni = harita.indeks(nx, nz);
      if (kapalı[ni]) continue;
      const yeniG = g + maliyet;
      if (yeniG >= gMaliyeti[ni]!) continue;
      gMaliyeti[ni] = yeniG;
      nereden[ni] = i;
      açık.ekle(ni, yeniG + sezgisel(nx, nz, hedef));
    }
  }
  return null;
}

/** Sekiz yönlü ızgarada kabul edilebilir uzaklık tahmini (octile). */
function sezgisel(x: number, z: number, hedef: KaroKonumu): number {
  const dx = Math.abs(x - hedef.x);
  const dz = Math.abs(z - hedef.z);
  return dx + dz + (KÖŞEGEN - 2) * Math.min(dx, dz);
}

function yoluKur(harita: Harita, nereden: Int32Array, hedefİ: number): KaroKonumu[] {
  const yol: KaroKonumu[] = [];
  let i = hedefİ;
  while (nereden[i] !== -1) {
    const x = i % harita.genişlik;
    yol.push({ x, z: (i - x) / harita.genişlik });
    i = nereden[i]!;
  }
  return yol.reverse();
}

/**
 * Bir hedefin çevresinde, hedefe en yakından başlayarak `adet` tane boş
 * karo bulur. Bir grup birim aynı noktaya yürütüldüğünde her birine ayrı
 * bir varış karosu vermek için kullanılır. Hedef kapalıysa (ağaç, su)
 * çevresindeki en yakın açık karolardan başlanır. `dolu` içindeki
 * ("x,z" biçiminde) karolar atlanır.
 */
export function hedefleriDağıt(
  harita: Harita,
  hedef: KaroKonumu,
  adet: number,
  dolu: ReadonlySet<string> = new Set(),
  yakınlık?: { x: number; z: number },
): KaroKonumu[] {
  const adaylar: KaroKonumu[] = [];
  if (adet <= 0 || !harita.içindeMi(hedef.x, hedef.z)) return adaylar;
  // Gelenlerin yönü biliniyorsa birkaç fazla aday toplanır ki o yana yakın olanlar seçilebilsin.
  const istenen = yakınlık ? adet + 8 : adet;

  const ziyaret = new Uint8Array(harita.genişlik * harita.derinlik);
  const kuyruk: KaroKonumu[] = [hedef];
  ziyaret[harita.indeks(hedef.x, hedef.z)] = 1;
  // Kapalı karolar üzerinden de taşılır ki göl ortasına tıklayınca kıyı bulunsun;
  // ama arama alanı sınırlıdır.
  const enFazlaAdım = 4000;

  for (let baş = 0; baş < kuyruk.length && adaylar.length < istenen && baş < enFazlaAdım; baş++) {
    const k = kuyruk[baş]!;
    if (harita.geçilebilirMi(k.x, k.z) && !dolu.has(`${k.x},${k.z}`)) adaylar.push(k);
    for (const [dx, dz] of YÖNLER) {
      const nx = k.x + dx;
      const nz = k.z + dz;
      if (!harita.içindeMi(nx, nz)) continue;
      const ni = harita.indeks(nx, nz);
      if (ziyaret[ni]) continue;
      ziyaret[ni] = 1;
      kuyruk.push({ x: nx, z: nz });
    }
  }
  if (!yakınlık) return adaylar;

  // Hedefe yakınlık esastır; gelinen yöne yakınlık eşitliği bozar. Böylece birimler
  // hedefin öbür yanına geçmek için orada duranların arasından yürümez.
  const puan = (k: KaroKonumu) =>
    Math.hypot(k.x - hedef.x, k.z - hedef.z) +
    0.3 * Math.hypot(k.x + 0.5 - yakınlık.x, k.z + 0.5 - yakınlık.z);
  return adaylar.sort((a, b) => puan(a) - puan(b)).slice(0, adet);
}

/** A* için öncelik kuyruğu: en küçük öncelikli öğe en önce çıkar. */
class İkiliYığın {
  private readonly öğeler: number[] = [];
  private readonly öncelikler: number[] = [];

  get boyut(): number {
    return this.öğeler.length;
  }

  ekle(öğe: number, öncelik: number): void {
    this.öğeler.push(öğe);
    this.öncelikler.push(öncelik);
    let i = this.öğeler.length - 1;
    while (i > 0) {
      const ata = (i - 1) >> 1;
      if (this.öncelikler[ata]! <= this.öncelikler[i]!) break;
      this.takas(i, ata);
      i = ata;
    }
  }

  çıkar(): number {
    const ilk = this.öğeler[0]!;
    const sonÖğe = this.öğeler.pop()!;
    const sonÖncelik = this.öncelikler.pop()!;
    if (this.öğeler.length > 0) {
      this.öğeler[0] = sonÖğe;
      this.öncelikler[0] = sonÖncelik;
      let i = 0;
      for (;;) {
        const sol = 2 * i + 1;
        const sağ = sol + 1;
        let enKüçük = i;
        if (sol < this.öğeler.length && this.öncelikler[sol]! < this.öncelikler[enKüçük]!)
          enKüçük = sol;
        if (sağ < this.öğeler.length && this.öncelikler[sağ]! < this.öncelikler[enKüçük]!)
          enKüçük = sağ;
        if (enKüçük === i) break;
        this.takas(i, enKüçük);
        i = enKüçük;
      }
    }
    return ilk;
  }

  private takas(a: number, b: number): void {
    [this.öğeler[a], this.öğeler[b]] = [this.öğeler[b]!, this.öğeler[a]!];
    [this.öncelikler[a], this.öncelikler[b]] = [this.öncelikler[b]!, this.öncelikler[a]!];
  }
}
