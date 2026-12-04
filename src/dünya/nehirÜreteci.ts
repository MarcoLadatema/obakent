import { Rastgele } from "../çekirdek/rastgele";
import { Geçit, type GeçitTürü } from "./geçit";
import type { Harita, KaroKonumu } from "./harita";

/** Sığ geçidin tabanı: su yüzeyinin biraz altında, dibi görünür. */
export const SIĞ_YÜKSEKLİĞİ = -0.22;
/** Nehrin kıyısındaki kum şeridinin, su kenarından ötesi (karo). */
const KUM_ŞERİDİ = 1;
/** Geçidin çevresinde göl ve kaynak olmayan alanın yarıçapı (karo). */
const AÇIK_ÇEVRE = 5;
/** Geçidin uçlarında kaynak olmayan alanın yarıçapı (karo). */
const TEMİZ_ÇEVRE = 3;
/** Bundan uzun köprü yeri konmaz (karo). */
const EN_UZUN_KÖPRÜ = 8;

interface GeçitYeri {
  tür: GeçitTürü;
  /** Nehir boyunca konum: -1 bir uç, 0 merkez, 1 öbür uç. */
  u: number;
  genişlik: number;
}

/**
 * Merkezdeki taş köprü, nehrin uçlarındaki sığ geçit ve aradaki köprü yerleri.
 * `u > 0` olanların aynadaki eşi ayrıca konur; böylece iki taraf eşit uzaklıkta
 * geçit bulur. Sığ geçit üslerden uzaktır: kısa yol ya ortadan ya da kurulan
 * bir köprüden geçer.
 */
const GEÇİT_YERLERİ: readonly GeçitYeri[] = [
  { tür: "taşKöprü", u: 0, genişlik: 2 },
  { tür: "köprüYeri", u: 0.24, genişlik: 2 },
  { tür: "köprüYeri", u: 0.5, genişlik: 2 },
  { tür: "sığ", u: 0.76, genişlik: 3 },
];

/**
 * Haritaya iki başlangıcın arasından geçen kıvrımlı bir nehir oyar ve
 * geçitlerini koyar. Nehir haritanın merkezine göre ayna simetriklidir:
 * merkez çizgisi, öbür köşegen boyunca giden tek fonksiyonlu bir eğridir.
 *
 * Döndürülen dizide 1 olan karolara kaynak konmaz (geçitlerin çevresi).
 */
export function nehriÜret(
  harita: Harita,
  tohum: number,
  korunan: (x: number, z: number) => boolean,
): Uint8Array {
  const { genişlik, derinlik } = harita;
  const r = new Rastgele((tohum ^ 0x5e1f) >>> 0);
  const eğri = nehirEğrisiKur(genişlik, derinlik, r);
  const { cx, cz, d, n, L, kayma, eğim } = eğri;

  const nehir = new Uint8Array(genişlik * derinlik);
  for (let z = 0; z < derinlik; z++) {
    for (let x = 0; x < genişlik; x++) {
      const { fark, uzaklık, yarıGenişlik: yg } = eğri.ölç(x, z);
      const i = harita.indeks(x, z);
      harita.yakalar[i] = fark > 0 ? 1 : 0;
      if (korunan(x, z)) continue;
      if (uzaklık < yg) {
        nehir[i] = 1;
        harita.araziler[i] = "su";
        harita.yükseklikler[i] = -0.4;
      } else if (uzaklık < yg + KUM_ŞERİDİ && harita.araziler[i] === "çimen") {
        harita.araziler[i] = "kum";
        harita.yükseklikler[i] = -0.03;
      }
    }
  }

  const temiz = new Uint8Array(genişlik * derinlik);
  const ayna = (g: Geçit, kimlik: number) =>
    new Geçit(
      kimlik,
      g.tür,
      genişlik - 1 - g.x1,
      derinlik - 1 - g.z1,
      genişlik - 1 - g.x0,
      derinlik - 1 - g.z0,
      g.eksen,
    );
  let kimlik = 1;
  for (const yer of GEÇİT_YERLERİ) {
    const s = yer.u * L;
    const nokta = {
      x: cx + s * d.x + kayma(yer.u) * n.x,
      z: cz + s * d.z + kayma(yer.u) * n.z,
    };
    // Nehrin o noktadaki akış yönü; geçit nehri kısa yönden aşar.
    const akış = { x: d.x + eğim(yer.u) * n.x, z: d.z + eğim(yer.u) * n.z };
    const eksen = Math.abs(akış.x) > Math.abs(akış.z) ? "z" : "x";
    const geçit = geçitKur(harita, nehir, kimlik++, yer, nokta, eksen);
    if (!geçit) continue;
    if (geçit.tür === "köprüYeri" && geçit.uzunluk > EN_UZUN_KÖPRÜ) continue;
    const eşler = yer.u === 0 ? [geçit] : [geçit, ayna(geçit, kimlik++)];
    for (const g of eşler) {
      geçidiYerleştir(harita, nehir, temiz, g);
      harita.geçitler.push(g);
    }
  }
  return temiz;
}

/** Nehrin kıvrımlı merkez çizgisi; dış kuşak da nehri harita dışında sürdürmek için kullanır. */
export interface NehirEğrisi {
  cx: number;
  cz: number;
  d: { x: number; z: number };
  n: { x: number; z: number };
  L: number;
  kayma: (u: number) => number;
  eğim: (u: number) => number;
  /** Karonun nehrin hangi yanında olduğu, merkez çizgisine uzaklığı ve oradaki yarı genişlik. */
  ölç: (x: number, z: number) => { fark: number; uzaklık: number; yarıGenişlik: number };
}

/** Nehrin kıvrım ve genişlik değerlerini çeker; `r` nehir üretecinin rastgele üretecidir. */
function nehirEğrisiKur(genişlik: number, derinlik: number, r: Rastgele): NehirEğrisi {
  const ölçek = genişlik / 128;
  // Merkez çizgisi: merkezden geçen öbür köşegen (d) ve ona dik (n) eksen.
  const cx = genişlik / 2;
  const cz = derinlik / 2;
  const d = { x: Math.SQRT1_2, z: -Math.SQRT1_2 };
  const n = { x: Math.SQRT1_2, z: Math.SQRT1_2 };
  const L = Math.hypot(genişlik, derinlik) / 2;
  // Tek fonksiyon: f(-u) = -f(u). Aynadaki karo, eğrinin öbür yanına aynı uzaklıkta düşer.
  const k1 = r.aralık(2.5, 3.5);
  const g1 = r.aralık(9, 13) * ölçek * (r.sonraki() < 0.5 ? -1 : 1);
  const k2 = r.aralık(6.5, 9.5);
  const g2 = r.aralık(2.5, 4) * ölçek;
  const k3 = r.aralık(4, 7);
  const kayma = (u: number) => g1 * Math.sin(k1 * u) + g2 * Math.sin(k2 * u);
  const eğim = (u: number) => (g1 * k1 * Math.cos(k1 * u) + g2 * k2 * Math.cos(k2 * u)) / L;
  // Çift fonksiyon: yer yer daralır, aynada da aynı yerde daralır.
  const yarıGenişlik = (u: number) => 1.6 + 0.45 * (Math.cos(k3 * u) + 1) * 0.5;
  const ölç = (x: number, z: number) => {
    const px = x + 0.5 - cx;
    const pz = z + 0.5 - cz;
    const u = (px * d.x + pz * d.z) / L;
    const fark = px * n.x + pz * n.z - kayma(u);
    const e = eğim(u);
    return { fark, uzaklık: Math.abs(fark) / Math.sqrt(1 + e * e), yarıGenişlik: yarıGenişlik(u) };
  };
  return { cx, cz, d, n, L, kayma, eğim, ölç };
}

/** Haritanın nehir eğrisi; harita üretilirken kullanılanla aynıdır. */
export function nehirEğrisi(harita: Harita): NehirEğrisi {
  return nehirEğrisiKur(
    harita.genişlik,
    harita.derinlik,
    new Rastgele((harita.tohum ^ 0x5e1f) >>> 0),
  );
}

/** Nehrin o noktada kapladığı karolardan geçidin dikdörtgenini çıkarır. */
function geçitKur(
  harita: Harita,
  nehir: Uint8Array,
  kimlik: number,
  yer: GeçitYeri,
  nokta: { x: number; z: number },
  eksen: "x" | "z",
): Geçit | null {
  // Enine şeritler: noktanın çevresinde `genişlik` sıra.
  const enine = eksen === "x" ? nokta.z : nokta.x;
  const boyuna = Math.floor(eksen === "x" ? nokta.x : nokta.z);
  const ilk = Math.round(enine - yer.genişlik / 2);
  let en = Infinity;
  let boy = -Infinity;
  for (let sıra = ilk; sıra < ilk + yer.genişlik; sıra++) {
    for (let k = boyuna - 8; k <= boyuna + 8; k++) {
      const x = eksen === "x" ? k : sıra;
      const z = eksen === "x" ? sıra : k;
      if (!harita.içindeMi(x, z) || !nehir[harita.indeks(x, z)]) continue;
      en = Math.min(en, k);
      boy = Math.max(boy, k);
    }
  }
  if (en > boy) return null;
  const son = ilk + yer.genişlik - 1;
  return eksen === "x"
    ? new Geçit(kimlik, yer.tür, en, ilk, boy, son, eksen)
    : new Geçit(kimlik, yer.tür, ilk, en, son, boy, eksen);
}

/**
 * Geçidin çevresindeki gölleri kurutur, uçlarını kaynaktan temizler ve
 * geçidin kendisini kurar: sığ geçidin suyu sığlaşır, taş köprü açılır.
 */
function geçidiYerleştir(harita: Harita, nehir: Uint8Array, temiz: Uint8Array, g: Geçit): void {
  for (let z = g.z0 - AÇIK_ÇEVRE; z <= g.z1 + AÇIK_ÇEVRE; z++) {
    for (let x = g.x0 - AÇIK_ÇEVRE; x <= g.x1 + AÇIK_ÇEVRE; x++) {
      if (!harita.içindeMi(x, z)) continue;
      const i = harita.indeks(x, z);
      const dx = Math.max(g.x0 - x, 0, x - g.x1);
      const dz = Math.max(g.z0 - z, 0, z - g.z1);
      const uzaklık = Math.hypot(dx, dz);
      if (uzaklık > AÇIK_ÇEVRE) continue;
      if (uzaklık <= TEMİZ_ÇEVRE) temiz[i] = 1;
      // Nehrin dışında kalan su (göl) kurutulur; geçidin iki ucu karaya çıkar.
      if (harita.araziler[i] === "su" && !nehir[i]) {
        harita.araziler[i] = "kum";
        harita.yükseklikler[i] = -0.03;
      }
    }
  }
  for (let z = g.z0; z <= g.z1; z++) {
    for (let x = g.x0; x <= g.x1; x++) {
      const i = harita.indeks(x, z);
      if (g.tür === "sığ" && harita.araziler[i] === "su") {
        harita.araziler[i] = "sığ";
        harita.yükseklikler[i] = SIĞ_YÜKSEKLİĞİ;
      }
    }
  }
  if (g.tür === "taşKöprü") harita.köprüyüAç(g);
}

/**
 * Başlangıçtan yürünerek varılan karolar (1); köprü yerleri kurulmuş sayılır.
 * Harita kabul edilirken geçitlerin ve köylerin çevresi buna bakılarak denetlenir.
 */
export function ulaşılanKarolar(harita: Harita, başlangıç: KaroKonumu): Uint8Array {
  const açılan: number[] = [];
  for (const g of harita.geçitler) {
    if (g.açık) continue;
    for (let z = g.z0; z <= g.z1; z++) {
      for (let x = g.x0; x <= g.x1; x++) {
        const i = harita.indeks(x, z);
        if (harita.köprülü[i] === 0) {
          harita.köprülü[i] = 1;
          açılan.push(i);
        }
      }
    }
  }
  const ulaşılan = new Uint8Array(harita.genişlik * harita.derinlik);
  const kuyruk = [harita.indeks(başlangıç.x, başlangıç.z)];
  ulaşılan[kuyruk[0]!] = 1;
  while (kuyruk.length > 0) {
    const i = kuyruk.pop()!;
    const x = i % harita.genişlik;
    const z = (i - x) / harita.genişlik;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      if (!harita.geçilebilirMi(x + dx, z + dz)) continue;
      const ni = harita.indeks(x + dx, z + dz);
      if (ulaşılan[ni]) continue;
      ulaşılan[ni] = 1;
      kuyruk.push(ni);
    }
  }
  for (const i of açılan) harita.köprülü[i] = 0;
  return ulaşılan;
}

/**
 * Bütün geçitlerin iki ucu da başlangıçtan yürünerek varılabilir mi?
 * Köprü yerleri kurulmuş sayılır. Geçidin bir ucu göl ya da ormanla
 * kapalı kalırsa harita reddedilir.
 */
export function geçitlerUlaşılabilirMi(harita: Harita, başlangıç: KaroKonumu): boolean {
  const ulaşılan = ulaşılanKarolar(harita, başlangıç);
  return harita.geçitler.every((g) => {
    const uçlar = g.uçKaroları();
    const yarı = uçlar.length / 2;
    // uçKaroları iki ucu sırayla verir: çift sıradakiler bir uç, tek sıradakiler öbürü.
    let baş = false;
    let son = false;
    for (let k = 0; k < uçlar.length; k++) {
      const { x, z } = uçlar[k]!;
      if (!harita.içindeMi(x, z) || !ulaşılan[harita.indeks(x, z)]) continue;
      if (k % 2 === 0) baş = true;
      else son = true;
    }
    return yarı > 0 && baş && son;
  });
}
