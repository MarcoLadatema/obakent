import { Rastgele } from "../çekirdek/rastgele";
import { KÖY_BOYUTU } from "../köyler/köy";
import type { Harita, KaroKonumu } from "./harita";
import { ulaşılanKarolar } from "./nehirÜreteci";

/** Köyün çevresinde açık kalan halka (karo); kaynaklar buradan temizlenir. */
const KÖY_HALKASI = 1;
/** Köyün alanı bu kadar genişletilip kara ve tek yaka olmalı (karo). */
const KÖY_PAYI = 2;
/** Yakın köyün merkezinin başlangıca uzaklığı (karo). */
const YAKIN_ENAZ = 26;
const YAKIN_ENÇOK = 36;
/** Yakın köyün merkezi nehre (öbür yakaya) bundan yakın olmaz (karo). */
const YAKIN_NEHİR_PAYI = 10;
/** Kıyı köyünün merkezinin köprü yerinin ucuna uzaklığı (karo). */
const KIYI_ENAZ = 6;
const KIYI_ENÇOK = 14;
/** Köy başlangıçlara bundan yakın olmaz (karo). */
const BAŞLANGIÇ_PAYI = 18;
/** İki köyün merkezleri arasındaki en az uzaklık (karo). */
const KÖYLER_ARASI = 14;
/** Köy merkezi harita kenarına bundan yakın olmaz (karo). */
const KENAR_PAYI = 7;
/** Geçide bundan yakın köy konmaz (karo). */
const GEÇİT_PAYI = 4;
const DENEME = 400;
/** Bundan küçük haritaya (deneme haritaları) köy konmaz (karo). */
const KÖYLÜ_HARİTA = 96;

function köySığarMı(harita: Harita): boolean {
  return harita.genişlik >= KÖYLÜ_HARİTA && harita.derinlik >= KÖYLÜ_HARİTA;
}

/**
 * Haritaya ayna simetrik iki çift köy yerleştirir: her başlangıcın yakasında
 * bir yakın köy ve karşı yakada, bir köprü yerinin ucunda bir kıyı köyü.
 * Köylerin ve çevrelerinin kaynakları temizlenir. Yer bulunamayan köy konmaz;
 * harita üreteci dört köyü olmayan haritayı reddeder. Küçük haritaya köy konmaz.
 */
export function köyleriYerleştir(harita: Harita, tohum: number): void {
  const [a, b] = harita.başlangıçNoktaları;
  if (!a || !b || !köySığarMı(harita)) return;
  const r = new Rastgele((tohum ^ 0x7c3e) >>> 0);
  const ayna = (k: KaroKonumu): KaroKonumu => ({
    x: harita.genişlik - KÖY_BOYUTU - k.x,
    z: harita.derinlik - KÖY_BOYUTU - k.z,
  });
  const merkez = (k: KaroKonumu) => ({ x: k.x + KÖY_BOYUTU / 2, z: k.z + KÖY_BOYUTU / 2 });
  const yaka = (x: number, z: number) => harita.yakalar[harita.indeks(x, z)];
  const yakaA = yaka(a.x, a.z);
  const yakaB = yaka(b.x, b.z);

  const uygunMu = (k: KaroKonumu): boolean => {
    const m = merkez(k);
    if (
      m.x < KENAR_PAYI ||
      m.z < KENAR_PAYI ||
      m.x > harita.genişlik - KENAR_PAYI ||
      m.z > harita.derinlik - KENAR_PAYI
    ) {
      return false;
    }
    for (const s of harita.başlangıçNoktaları) {
      if (Math.hypot(m.x - s.x, m.z - s.z) < BAŞLANGIÇ_PAYI) return false;
    }
    for (const y of harita.köyYerleri) {
      const öbür = merkez(y);
      if (Math.hypot(m.x - öbür.x, m.z - öbür.z) < KÖYLER_ARASI) return false;
    }
    const ilkYaka = yaka(k.x, k.z);
    for (let z = k.z - KÖY_PAYI; z < k.z + KÖY_BOYUTU + KÖY_PAYI; z++) {
      for (let x = k.x - KÖY_PAYI; x < k.x + KÖY_BOYUTU + KÖY_PAYI; x++) {
        if (!harita.karaMı(x, z) || yaka(x, z) !== ilkYaka) return false;
      }
    }
    for (const g of harita.geçitler) {
      if (g.uzaklık(m) < GEÇİT_PAYI + KÖY_BOYUTU / 2) return false;
    }
    return true;
  };

  /** Merkezin `yarıçap` içinde öbür yakadan karo var mı? */
  const nehreYakın = (k: KaroKonumu, yarıçap: number): boolean => {
    const m = merkez(k);
    const kendi = yaka(k.x, k.z);
    for (let z = Math.floor(m.z - yarıçap); z <= m.z + yarıçap; z++) {
      for (let x = Math.floor(m.x - yarıçap); x <= m.x + yarıçap; x++) {
        if (!harita.içindeMi(x, z) || Math.hypot(x + 0.5 - m.x, z + 0.5 - m.z) > yarıçap) continue;
        if (yaka(x, z) !== kendi) return true;
      }
    }
    return false;
  };

  const çiftKoy = (aday: () => KaroKonumu | null): void => {
    for (let deneme = 0; deneme < DENEME; deneme++) {
      const k = aday();
      if (!k || !uygunMu(k)) continue;
      const eş = ayna(k);
      const mk = merkez(k);
      const me = merkez(eş);
      if (Math.hypot(mk.x - me.x, mk.z - me.z) < KÖYLER_ARASI) continue;
      harita.köyYerleri.push(k);
      if (!uygunMu(eş)) {
        harita.köyYerleri.pop();
        continue;
      }
      harita.köyYerleri.push(eş);
      return;
    }
  };

  // Yakın köy: A'nın yakasında, nehirden uzak; eşi B'nin yakasında.
  çiftKoy(() => {
    const açı = r.aralık(0, Math.PI * 2);
    const uz = r.aralık(YAKIN_ENAZ, YAKIN_ENÇOK);
    const k = {
      x: Math.round(a.x + Math.cos(açı) * uz - KÖY_BOYUTU / 2),
      z: Math.round(a.z + Math.sin(açı) * uz - KÖY_BOYUTU / 2),
    };
    if (!harita.içindeMi(k.x, k.z) || yaka(k.x, k.z) !== yakaA) return null;
    return nehreYakın(k, YAKIN_NEHİR_PAYI) ? null : k;
  });

  // Kıyı köyü: B'nin yakasında, bir köprü yerinin ucunun yakınında; eşi A'nın yakasında.
  const köprüUçları: KaroKonumu[] = [];
  for (const g of harita.geçitler) {
    if (g.tür !== "köprüYeri") continue;
    for (const u of g.uçKaroları()) {
      if (harita.içindeMi(u.x, u.z) && harita.karaMı(u.x, u.z) && yaka(u.x, u.z) === yakaB) {
        köprüUçları.push(u);
      }
    }
  }
  if (köprüUçları.length > 0) {
    çiftKoy(() => {
      const u = köprüUçları[r.tamSayı(0, köprüUçları.length - 1)]!;
      const açı = r.aralık(0, Math.PI * 2);
      const uz = r.aralık(KIYI_ENAZ, KIYI_ENÇOK);
      const k = {
        x: Math.round(u.x + Math.cos(açı) * uz - KÖY_BOYUTU / 2),
        z: Math.round(u.z + Math.sin(açı) * uz - KÖY_BOYUTU / 2),
      };
      if (!harita.içindeMi(k.x, k.z) || yaka(k.x, k.z) !== yakaB) return null;
      return k;
    });
  }

  // Köyün ve çevresindeki halkanın kaynakları temizlenir.
  for (const k of harita.köyYerleri) {
    for (let z = k.z - KÖY_HALKASI; z < k.z + KÖY_BOYUTU + KÖY_HALKASI; z++) {
      for (let x = k.x - KÖY_HALKASI; x < k.x + KÖY_BOYUTU + KÖY_HALKASI; x++) {
        const i = harita.indeks(x, z);
        harita.kaynaklar[i] = null;
        harita.kaynakMiktarları[i] = 0;
      }
    }
  }
}

/**
 * Dört köy de konmuş ve hepsinin çevresine başlangıçtan yürünerek varılıyor mu?
 * Köy konmayan küçük haritada her zaman `true`.
 */
export function köylerUlaşılabilirMi(harita: Harita, başlangıç: KaroKonumu): boolean {
  if (!köySığarMı(harita)) return true;
  if (harita.köyYerleri.length !== 4) return false;
  const ulaşılan = ulaşılanKarolar(harita, başlangıç);
  return harita.köyYerleri.every((k) => {
    for (let i = 0; i < KÖY_BOYUTU; i++) {
      for (const [x, z] of [
        [k.x + i, k.z - 1],
        [k.x + i, k.z + KÖY_BOYUTU],
        [k.x - 1, k.z + i],
        [k.x + KÖY_BOYUTU, k.z + i],
      ] as const) {
        if (harita.içindeMi(x, z) && ulaşılan[harita.indeks(x, z)]) return true;
      }
    }
    return false;
  });
}
