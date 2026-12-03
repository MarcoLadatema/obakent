import {
  BoxGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  type BufferGeometry,
  type Material,
} from "three";
import { Rastgele } from "../çekirdek/rastgele";
import type { Geçit } from "../dünya/geçit";
import { KÖPRÜ_YÜKSEKLİĞİ, type Harita } from "../dünya/harita";

function düzMalzeme(renk: string): MeshStandardMaterial {
  return new MeshStandardMaterial({ color: renk, roughness: 0.9, flatShading: true });
}
const taşRengi = düzMalzeme("#b4aea3");
const koyuTaş = düzMalzeme("#8f897f");
const tahtaRengi = düzMalzeme("#b07a4c");
const koyuTahta = düzMalzeme("#7d5434");
const ipRengi = düzMalzeme("#e2cf9c");
/** Kurulmamış köprünün taslağı: yarı saydam tahta rengi. */
const taslakMalzemesi = new MeshStandardMaterial({
  color: "#e9c48f",
  roughness: 0.9,
  transparent: true,
  opacity: 0.4,
  depthWrite: false,
});

const birimKutu = new BoxGeometry(1, 1, 1);
const kazıkGeometrisi = new CylinderGeometry(0.05, 0.06, 0.5, 6).translate(0, 0.25, 0);
const basamakGeometrisi = new DodecahedronGeometry(0.16, 0);

/** Tabliyenin kalınlığı. */
const TABLİYE = 0.08;
/** Köprü karaya bu kadar taşar; uçlar kıyıya oturur. */
const UÇ_PAYI = 0.35;
/** Bir karo uzunluğa düşen tahta sayısı. */
const KARO_BAŞINA_TAHTA = 3;

interface KöprüModeli {
  geçit: Geçit;
  tahtalar: Mesh[];
  korkuluk: Group;
  /** Kazıklar arasındaki ipler ve köprünün yarı saydam taslağı; köprü bitince kalkar. */
  ipler: Group;
  sonGörünen: number;
}

/**
 * Nehrin geçitlerini çizer: taş köprü, sığ geçitteki basamak taşları ve
 * köprü yerleri. Köprü yerinde kazıklar ve aralarına gerilmiş ipler durur;
 * köprü kuruldukça iki uçtan tahtalar dizilir, bitince korkuluk çıkar.
 */
export class GeçitGörünümü {
  readonly grup = new Group();
  private readonly köprüler: KöprüModeli[] = [];

  constructor(harita: Harita) {
    this.grup.name = "geçitler";
    const r = new Rastgele(harita.tohum ^ 0x6b1d);
    for (const g of harita.geçitler) {
      if (g.tür === "taşKöprü") this.grup.add(taşKöprü(g));
      else if (g.tür === "sığ") this.grup.add(basamaklar(harita, g, r));
      else this.köprüler.push(this.köprüYeri(g));
    }
    this.güncelle();
  }

  /** Yalnızca kurulmakta olan köprülerin tahtaları değişir; her karede ucuzdur. */
  güncelle(): void {
    for (const k of this.köprüler) {
      const görünen =
        k.geçit.durum === "bitti"
          ? k.tahtalar.length
          : Math.floor(k.geçit.ilerleme * k.tahtalar.length);
      if (görünen === k.sonGörünen) continue;
      k.sonGörünen = görünen;
      for (let i = 0; i < k.tahtalar.length; i++) k.tahtalar[i]!.visible = i < görünen;
      const bitti = k.geçit.durum === "bitti";
      k.korkuluk.visible = bitti;
      k.ipler.visible = !bitti;
    }
  }

  private köprüYeri(g: Geçit): KöprüModeli {
    const kök = new Group();
    const { boy, en, merkezX, merkezZ, döndür } = ölçüler(g);
    kök.position.set(merkezX, 0, merkezZ);
    if (döndür) kök.rotation.y = Math.PI / 2;
    this.grup.add(kök);

    // Uçlardaki kazıklar ve aralarındaki ipler: köprü yerini uzaktan belli eder.
    const yarıBoy = boy / 2 + UÇ_PAYI * 0.6;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        kök.add(parça(kazıkGeometrisi, koyuTahta, sx * yarıBoy, -0.03, (sz * en) / 2));
      }
    }
    const ipler = new Group();
    for (const sz of [-1, 1]) {
      ipler.add(
        parça(birimKutu, ipRengi, 0, 0.36, (sz * en) / 2, boy + UÇ_PAYI * 1.2, 0.025, 0.025),
      );
    }
    const taslak = parça(
      birimKutu,
      taslakMalzemesi,
      0,
      KÖPRÜ_YÜKSEKLİĞİ - 0.06,
      0,
      boy + UÇ_PAYI * 2,
      0.04,
      en,
    );
    taslak.castShadow = false;
    taslak.renderOrder = 1;
    ipler.add(taslak);
    kök.add(ipler);

    // Tahtalar iki uçtan ortaya doğru dizilir; sıraları kurulma sırasıdır.
    const adet = Math.max(2, Math.round((boy + UÇ_PAYI * 2) * KARO_BAŞINA_TAHTA));
    const adım = (boy + UÇ_PAYI * 2) / adet;
    const sıra = Array.from({ length: adet }, (_, i) => i).sort(
      (a, b) => Math.min(a, adet - 1 - a) - Math.min(b, adet - 1 - b) || a - b,
    );
    const tahtalar = sıra.map((i) => {
      const x = -boy / 2 - UÇ_PAYI + adım * (i + 0.5);
      const tahta = parça(
        birimKutu,
        i % 2 ? tahtaRengi : koyuTahta,
        x,
        KÖPRÜ_YÜKSEKLİĞİ - TABLİYE / 2,
        0,
        adım * 0.9,
        TABLİYE,
        en,
      );
      tahta.visible = false;
      kök.add(tahta);
      return tahta;
    });

    const korkuluk = new Group();
    for (const sz of [-1, 1]) {
      const z = (sz * (en - 0.1)) / 2;
      korkuluk.add(
        parça(birimKutu, koyuTahta, 0, KÖPRÜ_YÜKSEKLİĞİ + 0.2, z, boy + UÇ_PAYI * 2, 0.05, 0.05),
      );
      for (let i = 0; i <= Math.ceil(boy); i++) {
        const x = -boy / 2 - UÇ_PAYI + ((boy + UÇ_PAYI * 2) * i) / Math.ceil(boy);
        korkuluk.add(parça(birimKutu, koyuTahta, x, KÖPRÜ_YÜKSEKLİĞİ + 0.1, z, 0.05, 0.2, 0.05));
      }
    }
    korkuluk.visible = false;
    kök.add(korkuluk);
    return { geçit: g, tahtalar, korkuluk, ipler, sonGörünen: -1 };
  }
}

/** Geçidin boyu (nehri aşan), eni ve merkezi; `döndür` boyun z ekseninde olduğunu söyler. */
function ölçüler(g: Geçit) {
  return {
    boy: g.uzunluk,
    en: g.genişlik,
    merkezX: g.merkez.x,
    merkezZ: g.merkez.z,
    döndür: g.eksen === "z",
  };
}

/** Taş köprü: kalın tabliye, iki yanda alçak duvar, suya inen ayaklar. */
function taşKöprü(g: Geçit): Group {
  const kök = new Group();
  const { boy, en, merkezX, merkezZ, döndür } = ölçüler(g);
  kök.position.set(merkezX, 0, merkezZ);
  if (döndür) kök.rotation.y = Math.PI / 2;
  const uzun = boy + UÇ_PAYI * 2;
  kök.add(parça(birimKutu, taşRengi, 0, KÖPRÜ_YÜKSEKLİĞİ - 0.07, 0, uzun, 0.14, en));
  for (const sz of [-1, 1]) {
    kök.add(
      parça(
        birimKutu,
        koyuTaş,
        0,
        KÖPRÜ_YÜKSEKLİĞİ + 0.08,
        (sz * (en - 0.12)) / 2,
        uzun,
        0.16,
        0.12,
      ),
    );
  }
  // Ayaklar: suyun içinde, tabliyenin altında birkaç kalın sütun.
  const ayak = Math.max(1, Math.floor(boy / 2));
  for (let i = 1; i <= ayak; i++) {
    const x = -boy / 2 + (boy * i) / (ayak + 1);
    kök.add(parça(birimKutu, koyuTaş, x, -0.25, 0, 0.3, 0.5, en * 0.8));
  }
  return kök;
}

/** Sığ geçit: suyun yüzüne çıkan yassı basamak taşları. */
function basamaklar(harita: Harita, g: Geçit, r: Rastgele): Group {
  const kök = new Group();
  for (let z = g.z0; z <= g.z1; z++) {
    for (let x = g.x0; x <= g.x1; x++) {
      if (harita.arazi(x, z) !== "sığ") continue;
      for (let k = 0; k < 2; k++) {
        const taş = parça(
          basamakGeometrisi,
          k ? taşRengi : koyuTaş,
          x + 0.5 + r.aralık(-0.3, 0.3),
          -0.15,
          z + 0.5 + r.aralık(-0.3, 0.3),
        );
        const boy = r.aralık(0.8, 1.3);
        taş.scale.set(boy, 0.45, boy);
        taş.rotation.y = r.aralık(0, Math.PI * 2);
        taş.castShadow = false;
        kök.add(taş);
      }
    }
  }
  return kök;
}

function parça(
  geometri: BufferGeometry,
  malzeme: Material,
  x: number,
  y: number,
  z: number,
  sx = 1,
  sy = 1,
  sz = 1,
): Mesh {
  const m = new Mesh(geometri, malzeme);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
