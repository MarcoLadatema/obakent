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
 * Bir karede yol aramalarında açılabilecek en fazla karo. 128 × 128'lik
 * haritada bir uçtan öbür uca bir arama birkaç bin karo açar; bütçe birkaç
 * uzun aramaya yeter. Bütçe bitince iş mantığı yol istemeyi sonraki kareye
 * bırakır; böylece aynı anda çok sayıda komut tek karede takılma yapmaz.
 */
export const KARE_BÜTÇESİ = 40_000;
let kalanBütçe = KARE_BÜTÇESİ;

/** Yeni karede bütçeyi doldurur; oyun döngüsü her karenin başında çağırır. */
export function yolBütçesiniYenile(): void {
  kalanBütçe = KARE_BÜTÇESİ;
}

/** Bu karede yeni bir yol araması yapılabilir mi? */
export function yolBütçesiVarMı(): boolean {
  return kalanBütçe > 0;
}

/** Çok hedefli aramada bir aday: varılacak karo ve oraya varmanın ek bedeli. */
export interface YolHedefi {
  karo: KaroKonumu;
  /** Bu hedefi seçmenin yol uzunluğuna eklenen bedeli (karo cinsinden). */
  ceza?: number;
}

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
  takım = -1,
): KaroKonumu[] | null {
  return yolBulEnYakına(harita, başlangıç, [{ karo: hedef }], takım)?.yol ?? null;
}

/** Duvar kırma aramasında düşman duvarından geçmenin ek bedeli (karo). */
export const DUVAR_BEDELİ = 12;

/**
 * Duvar kırma araması: düşman duvarları (duvar, kapı, duvar kulesi) yüksek
 * bedelle geçilebilir sayılır. Yol bulunursa yolun ilk düşman duvarı döner;
 * birim önce onu yıkar. Duvar gerekmeden yol varsa ya da hiç yol yoksa `null`.
 */
export function yoldakiDuvar(
  harita: Harita,
  başlangıç: KaroKonumu,
  hedefler: readonly YolHedefi[],
  takım: number,
): KaroKonumu | null {
  const bulunan = yolBulEnYakına(harita, başlangıç, hedefler, takım, true);
  if (!bulunan) return null;
  for (const k of bulunan.yol) {
    const sahip = harita.duvarTakımı(k.x, k.z);
    if (sahip >= 0 && sahip !== takım) return k;
  }
  return null;
}

/**
 * Birden çok hedeften, yol uzunluğu ile cezası toplamı en küçük olana giden
 * yolu tek bir A* aramasıyla bulur. `hedef` seçilenin dizideki sırasıdır.
 * Hiçbirine yol yoksa `null` döner.
 */
export function yolBulEnYakına(
  harita: Harita,
  başlangıç: KaroKonumu,
  hedefler: readonly YolHedefi[],
  takım = -1,
  duvarKır = false,
): { yol: KaroKonumu[]; hedef: number } | null {
  /** Düşman duvarı mı? Duvar kırma aramasında bedelle geçilir. */
  const kırılır = (x: number, z: number) => {
    if (!duvarKır) return false;
    const sahip = harita.duvarTakımı(x, z);
    return sahip >= 0 && sahip !== takım;
  };
  const geçer = (x: number, z: number) => harita.geçilebilirMi(x, z, takım) || kırılır(x, z);
  const geçerli: { i: number; x: number; z: number; ceza: number; sıra: number }[] = [];
  hedefler.forEach((h, sıra) => {
    if (!harita.geçilebilirMi(h.karo.x, h.karo.z, takım)) return;
    const i = harita.indeks(h.karo.x, h.karo.z);
    geçerli.push({ i, x: h.karo.x, z: h.karo.z, ceza: h.ceza ?? 0, sıra });
  });
  if (geçerli.length === 0) return null;

  // Aynı karoyu gösteren hedeflerden cezası en küçük olanı geçerlidir.
  const hedefCezası = new Map<number, { ceza: number; sıra: number }>();
  for (const h of geçerli) {
    const önceki = hedefCezası.get(h.i);
    if (!önceki || h.ceza < önceki.ceza) hedefCezası.set(h.i, { ceza: h.ceza, sıra: h.sıra });
  }
  // Kabul edilebilir tahmin: en yakın hedefe octile uzaklık artı onun cezası.
  const sezgisel = (x: number, z: number) => {
    let enAz = Infinity;
    for (const h of geçerli) {
      const dx = Math.abs(x - h.x);
      const dz = Math.abs(z - h.z);
      const d = dx + dz + (KÖŞEGEN - 2) * Math.min(dx, dz) + h.ceza;
      if (d < enAz) enAz = d;
    }
    return enAz;
  };

  const t = tamponlar(harita.genişlik * harita.derinlik);
  const nesil = ++t.nesil;
  const başlangıçİ = harita.indeks(başlangıç.x, başlangıç.z);
  t.damga[başlangıçİ] = nesil;
  t.g[başlangıçİ] = 0;
  t.nereden[başlangıçİ] = -1;
  const açık = t.yığın;
  açık.temizle();
  açık.ekle(başlangıçİ, sezgisel(başlangıç.x, başlangıç.z));

  let enİyi: { i: number; toplam: number; sıra: number } | null = null;
  let açılan = 0;
  while (açık.boyut > 0) {
    // Açıktaki hiçbir yol bulunan en iyiden kısa olamaz: arama biter.
    if (enİyi && açık.enKüçükÖncelik >= enİyi.toplam) break;
    const i = açık.çıkar();
    if (t.kapalı[i] === nesil) continue;
    t.kapalı[i] = nesil;
    açılan++;
    const g = t.g[i]!;

    const hedef = hedefCezası.get(i);
    if (hedef && (!enİyi || g + hedef.ceza < enİyi.toplam)) {
      enİyi = { i, toplam: g + hedef.ceza, sıra: hedef.sıra };
    }

    const x = i % harita.genişlik;
    const z = (i - x) / harita.genişlik;
    for (const [dx, dz, maliyet] of YÖNLER) {
      const nx = x + dx;
      const nz = z + dz;
      if (!geçer(nx, nz)) continue;
      if (dx !== 0 && dz !== 0) {
        if (!geçer(x + dx, z) || !geçer(x, z + dz)) continue;
      }
      const ni = harita.indeks(nx, nz);
      if (t.kapalı[ni] === nesil) continue;
      const yeniG = g + maliyet + (kırılır(nx, nz) ? DUVAR_BEDELİ : 0);
      if (t.damga[ni] === nesil && yeniG >= t.g[ni]!) continue;
      t.damga[ni] = nesil;
      t.g[ni] = yeniG;
      t.nereden[ni] = i;
      açık.ekle(ni, yeniG + sezgisel(nx, nz));
    }
  }
  kalanBütçe -= açılan;
  if (!enİyi) return null;
  return { yol: yoluKur(harita, t.nereden, enİyi.i), hedef: enİyi.sıra };
}

interface Tamponlar {
  nesil: number;
  /** Karonun `g` değerinin yazıldığı nesil; eski nesildeki değer geçersizdir. */
  damga: Uint32Array;
  kapalı: Uint32Array;
  g: Float32Array;
  nereden: Int32Array;
  yığın: İkiliYığın;
}

/**
 * Arama dizileri bir kez ayrılır ve her aramada yeniden kullanılır. Diziler
 * sıfırlanmaz; her arama yeni bir nesil numarası alır ve damgası eski
 * nesilde kalan karo hiç ziyaret edilmemiş sayılır.
 */
let ortakTamponlar: Tamponlar | null = null;
function tamponlar(adet: number): Tamponlar {
  if (!ortakTamponlar || ortakTamponlar.g.length !== adet || ortakTamponlar.nesil > 4e9) {
    ortakTamponlar = {
      nesil: 0,
      damga: new Uint32Array(adet),
      kapalı: new Uint32Array(adet),
      g: new Float32Array(adet),
      nereden: new Int32Array(adet),
      yığın: new İkiliYığın(),
    };
  }
  return ortakTamponlar;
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

  get enKüçükÖncelik(): number {
    return this.öncelikler[0] ?? Infinity;
  }

  temizle(): void {
    this.öğeler.length = 0;
    this.öncelikler.length = 0;
  }

  ekle(öğe: number, öncelik: number): void {
    const ö = this.öğeler;
    const p = this.öncelikler;
    let i = ö.length;
    ö.push(öğe);
    p.push(öncelik);
    while (i > 0) {
      const ata = (i - 1) >> 1;
      if (p[ata]! <= öncelik) break;
      ö[i] = ö[ata]!;
      p[i] = p[ata]!;
      i = ata;
    }
    ö[i] = öğe;
    p[i] = öncelik;
  }

  çıkar(): number {
    const ö = this.öğeler;
    const p = this.öncelikler;
    const ilk = ö[0]!;
    const sonÖğe = ö.pop()!;
    const sonÖncelik = p.pop()!;
    const n = ö.length;
    if (n === 0) return ilk;
    let i = 0;
    for (;;) {
      const sol = 2 * i + 1;
      if (sol >= n) break;
      const sağ = sol + 1;
      const çocuk = sağ < n && p[sağ]! < p[sol]! ? sağ : sol;
      if (p[çocuk]! >= sonÖncelik) break;
      ö[i] = ö[çocuk]!;
      p[i] = p[çocuk]!;
      i = çocuk;
    }
    ö[i] = sonÖğe;
    p[i] = sonÖncelik;
    return ilk;
  }
}
