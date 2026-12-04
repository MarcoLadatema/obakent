import { Gürültü } from "../çekirdek/gürültü";
import { Rastgele } from "../çekirdek/rastgele";
import { bölgeleriÜret } from "./bölgeÜreteci";
import { Harita, type KaroKonumu, type KaynakTürü } from "./harita";
import { köyleriYerleştir, köylerUlaşılabilirMi } from "./köyÜreteci";
import { geçitlerUlaşılabilirMi, nehriÜret } from "./nehirÜreteci";

export interface HaritaAyarları {
  genişlik: number;
  derinlik: number;
}

const VARSAYILAN_AYARLAR: HaritaAyarları = { genişlik: 128, derinlik: 128 };

/** Üretilen harita oynanamaz çıkarsa denenecek en fazla tohum sayısı. */
const EN_FAZLA_DENEME = 25;

/** Başlangıç noktasının çevresinde ağaç ve taş çıkmayan, düz kalan alanın yarıçapı. */
const AÇIK_YARIÇAP = 8;

/** Başlangıcın çevresinde göl çıkmayan alanın yarıçapı; başlangıç kaynaklarını da kapsar. */
const KURU_YARIÇAP = 11;

/** Su yüzeyinin yüksekliği. Su karolarının tabanı bunun altında kalır. */
export const SU_SEVİYESİ = -0.12;
export const SU_TABANI = -0.4;
export const KUM_YÜKSEKLİĞİ = -0.03;
/** Çimen karoları bu adımlarla yükselir; basamaklı bir diorama görünümü verir. */
const ÇİMEN_BASAMAĞI = 0.08;
/** Su gürültüsü bu eşiğin altındaysa karo sudur, kum eşiğinin altındaysa kumsaldır. */
export const SU_EŞİĞİ = 0.33;
export const KUM_EŞİĞİ = 0.38;
/** Orman gürültüsü bu eşiği geçen çimende ağaç çıkar. */
export const ORMAN_EŞİĞİ = 0.6;

/**
 * Haritanın zeminini üreten gürültüler. Dış kuşak da aynılarını kullanır: göller,
 * kıyılar ve ormanlar haritanın sınırında kesilmeden dışarıda sürer.
 */
export function zeminGürültüleri(tohum: number): { su: Gürültü; tepe: Gürültü; orman: Gürültü } {
  return {
    su: new Gürültü(tohum ^ 0x51a),
    tepe: new Gürültü(tohum ^ 0x7e1),
    orman: new Gürültü(tohum ^ 0x0a9),
  };
}

/** Su gürültüsünün değeri (0–1); küçükse su, büyükse kara. */
export function suDeğeri(gürültü: Gürültü, x: number, z: number): number {
  return gürültü.katmanlı(x / 13, z / 13);
}

/** Çimen karosunun basamaklı yüksekliği (0, 1 ya da 2 basamak). */
export function çimenYüksekliği(gürültü: Gürültü, x: number, z: number): number {
  const tepe = gürültü.katmanlı(x / 9, z / 9);
  return (tepe > 0.62 ? 2 : tepe > 0.5 ? 1 : 0) * ÇİMEN_BASAMAĞI;
}

/** Çimen karosunda orman var mı? */
export function ormanMı(gürültü: Gürültü, x: number, z: number): boolean {
  return gürültü.katmanlı(x / 8, z / 8) > ORMAN_EŞİĞİ;
}

/**
 * Tohumdan oynanabilir bir harita üretir.
 *
 * Aynı tohum her zaman aynı haritayı verir. Üretilen harita iki başlangıç
 * noktası arasında yürünebilir bir yol taşımıyorsa, bir geçidin ucu
 * kapalı kalıyorsa ya da dört köy konamıyorsa sonraki tohum denenir; döndürülen haritanın `tohum`
 * alanı fiilen kullanılan tohumdur.
 */
export function haritaÜret(tohum: number, ayarlar: HaritaAyarları = VARSAYILAN_AYARLAR): Harita {
  for (let deneme = 0; deneme < EN_FAZLA_DENEME; deneme++) {
    const harita = tekHaritaÜret(tohum + deneme, ayarlar);
    const [a, b] = harita.başlangıçNoktaları;
    if (
      a &&
      b &&
      ulaşılabilirMi(harita, a, b) &&
      geçitlerUlaşılabilirMi(harita, a) &&
      köylerUlaşılabilirMi(harita, a)
    ) {
      return harita;
    }
  }
  throw new Error(`${tohum} tohumundan oynanabilir harita üretilemedi.`);
}

function tekHaritaÜret(tohum: number, { genişlik, derinlik }: HaritaAyarları): Harita {
  const harita = new Harita(genişlik, derinlik, tohum);
  const rastgele = new Rastgele(tohum);
  const zemin = zeminGürültüleri(tohum);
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
      const başlangıcaUzaklık = Math.min(uzaklık({ x, z }, a), uzaklık({ x, z }, b));

      // Kenarda su artırılmaz: arazi sınırın dışındaki kuşakta kesilmeden sürer.
      let su = suDeğeri(zemin.su, x, z);
      // Başlangıç çevresi her zaman kuru ve düz kalır.
      if (başlangıcaUzaklık < KURU_YARIÇAP) su = Math.max(su, 0.6);

      if (su < SU_EŞİĞİ) {
        harita.araziler[i] = "su";
        harita.yükseklikler[i] = SU_TABANI;
      } else if (su < KUM_EŞİĞİ) {
        harita.araziler[i] = "kum";
        harita.yükseklikler[i] = KUM_YÜKSEKLİĞİ;
      } else {
        harita.araziler[i] = "çimen";
        harita.yükseklikler[i] =
          başlangıcaUzaklık < AÇIK_YARIÇAP - 1 ? 0 : çimenYüksekliği(zemin.tepe, x, z);
      }
    }
  }

  // 1b) Nehir ve geçitleri; kendi rastgele üretecini kullanır.
  const temiz = nehriÜret(
    harita,
    tohum,
    (x, z) => Math.min(uzaklık({ x, z }, a), uzaklık({ x, z }, b)) < KURU_YARIÇAP,
  );

  // 2) Gürültüden doğan ormanlar, taş yatakları ve seyrek altın madenleri.
  for (let z = 0; z < derinlik; z++) {
    for (let x = 0; x < genişlik; x++) {
      if (harita.arazi(x, z) !== "çimen") continue;
      if (temiz[harita.indeks(x, z)]) continue;
      const başlangıcaUzaklık = Math.min(uzaklık({ x, z }, a), uzaklık({ x, z }, b));
      if (başlangıcaUzaklık < AÇIK_YARIÇAP) continue;

      if (ormanMı(zemin.orman, x, z)) {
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

  // 3b) Tarafsız köyler; kendi rastgele üretecini kullanır.
  köyleriYerleştir(harita, tohum);

  // 4) Bölgeler.
  bölgeleriÜret(harita);

  // 5) Av hayvanları. Ayrı bir üreteç kullanılır ki kaynakların yeri değişmesin.
  hayvanlarıYerleştir(harita, new Rastgele((tohum ^ 0x2b9d) >>> 0));
  return harita;
}

/** Başlangıçlara göre ayna simetrili av yerleri: yakında sürü ve domuz, uzakta dağınık çiftler. */
function hayvanlarıYerleştir(harita: Harita, rastgele: Rastgele): void {
  const [a, b] = harita.başlangıçNoktaları;
  if (!a || !b) return;
  const ayna = (k: KaroKonumu): KaroKonumu => ({
    x: harita.genişlik - 1 - k.x,
    z: harita.derinlik - 1 - k.z,
  });
  const uygunMu = (k: KaroKonumu): boolean => {
    if (harita.arazi(k.x, k.z) !== "çimen" || !harita.geçilebilirMi(k.x, k.z)) return false;
    // Çevresinde otlayacak kadar açık yer olmalı.
    let açık = 0;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) if (harita.geçilebilirMi(k.x + dx, k.z + dz)) açık++;
    }
    if (açık < 7) return false;
    for (const y of harita.hayvanYerleri) if (uzaklık(y, k) < 6) return false;
    // Köyün içinde ve dibinde hayvan otlamaz.
    for (const y of harita.köyYerleri) if (uzaklık({ x: y.x + 2, z: y.z + 2 }, k) < 7) return false;
    return true;
  };
  const çiftKoy = (tür: "geyik" | "domuz", adet: number, aday: () => KaroKonumu | null): void => {
    for (let deneme = 0; deneme < 200; deneme++) {
      const k = aday();
      if (!k) continue;
      const karşı = ayna(k);
      if (!uygunMu(k) || !uygunMu(karşı) || uzaklık(k, karşı) < 12) continue;
      harita.hayvanYerleri.push({ tür, ...k, adet }, { tür, ...karşı, adet });
      return;
    }
  };
  const halkada = (enAz: number, enÇok: number) => (): KaroKonumu => {
    const açı = rastgele.aralık(0, Math.PI * 2);
    const r = rastgele.aralık(enAz, enÇok);
    return { x: Math.round(a.x + Math.cos(açı) * r), z: Math.round(a.z + Math.sin(açı) * r) };
  };
  // Küçük haritada başlangıçlardan yeterince uzak yer hiç olmayabilir; aday yoksa `null`.
  const uzakta = (): KaroKonumu | null => {
    const k = {
      x: rastgele.tamSayı(4, harita.genişlik - 5),
      z: rastgele.tamSayı(4, harita.derinlik - 5),
    };
    return Math.min(uzaklık(k, a), uzaklık(k, b)) >= HAYVANSIZ_YARIÇAP ? k : null;
  };

  çiftKoy("geyik", 5, halkada(10, 14));
  çiftKoy("domuz", 1, halkada(14, 18));
  çiftKoy("domuz", 1, halkada(14, 18));
  for (let i = 0; i < 6; i++) çiftKoy("geyik", rastgele.tamSayı(4, 6), uzakta);
  for (let i = 0; i < 5; i++) çiftKoy("domuz", 1, uzakta);
}

/** Dağınık hayvanlar başlangıçlara bundan yakın konmaz (karo). */
const HAYVANSIZ_YARIÇAP = 22;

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
