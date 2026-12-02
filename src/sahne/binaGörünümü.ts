import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  ShapeGeometry,
  Shape,
  type BufferGeometry,
  type Material,
} from "three";
import type { Bina, BinaTürü } from "../binalar/bina";
import type { Takım } from "../birimler/birim";
import type { Harita } from "../dünya/harita";
import { TAKIM_RENKLERİ } from "./birimGörünümü";

function malzeme(renk: string, ek: Partial<MeshStandardMaterial> = {}): MeshStandardMaterial {
  return Object.assign(
    new MeshStandardMaterial({ color: renk, roughness: 0.9, flatShading: true }),
    ek,
  );
}

const keçe = malzeme("#f3ead6");
const ahşap = malzeme("#8a5a3b");
const koyuAhşap = malzeme("#5e3b26");
const tahta = malzeme("#b07a4f");
const toprak = malzeme("#c9a46a");
const alev = new MeshStandardMaterial({
  color: "#ffb347",
  emissive: "#ff7a1a",
  emissiveIntensity: 1.4,
  flatShading: true,
});
const takımMalzemeleri: Record<Takım, MeshStandardMaterial> = {
  0: malzeme(TAKIM_RENKLERİ[0]),
  1: malzeme(TAKIM_RENKLERİ[1]),
};
const takımBayrakları: Record<Takım, MeshStandardMaterial> = {
  0: malzeme(TAKIM_RENKLERİ[0], { side: DoubleSide }),
  1: malzeme(TAKIM_RENKLERİ[1], { side: DoubleSide }),
};
const seçimMalzemesi = new MeshBasicMaterial({
  color: "#b8ff6a",
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
});

/** Üçgen bayrak bezi; direğin tepesinden sağa doğru açılır. */
function bayrakGeometrisi(boy: number): BufferGeometry {
  const biçim = new Shape();
  biçim.moveTo(0, 0);
  biçim.lineTo(boy, -boy * 0.3);
  biçim.lineTo(0, -boy * 0.6);
  biçim.closePath();
  return new ShapeGeometry(biçim);
}

const geometriler = {
  // Oba
  zemin: new CylinderGeometry(1.45, 1.52, 0.06, 14).translate(0, 0.03, 0),
  duvar: new CylinderGeometry(0.95, 1.0, 0.55, 14).translate(0, 0.335, 0),
  bant: new CylinderGeometry(1.01, 1.01, 0.09, 14).translate(0, 0.52, 0),
  çatı: new ConeGeometry(1.14, 0.62, 14).translate(0, 0.92, 0),
  tepe: new CylinderGeometry(0.14, 0.16, 0.08, 10).translate(0, 1.25, 0),
  kapı: new BoxGeometry(0.34, 0.4, 0.06).translate(0, 0.26, 0.97),
  odun: new BoxGeometry(0.34, 0.07, 0.07),
  alev: new ConeGeometry(0.09, 0.26, 6).translate(0, 0.13, 0),
  direk: new CylinderGeometry(0.025, 0.03, 1.7, 6).translate(0, 0.85, 0),
  büyükBayrak: bayrakGeometrisi(0.5).translate(0, 1.65, 0),
  küçükDirek: new CylinderGeometry(0.02, 0.02, 0.7, 6).translate(0, 0.35, 0),
  küçükBayrak: bayrakGeometrisi(0.3).translate(0, 0.68, 0),
  // Çadır
  çadırZemini: new CylinderGeometry(0.9, 0.95, 0.05, 12).translate(0, 0.025, 0),
  çadırGövdesi: new ConeGeometry(0.72, 1.0, 9).translate(0, 0.53, 0),
  çadırTepesi: new ConeGeometry(0.33, 0.46, 9).translate(0, 0.8, 0),
  çadırDireği: new CylinderGeometry(0.025, 0.025, 0.28, 6).translate(0, 1.1, 0),
  çadırKapısı: new BoxGeometry(0.26, 0.36, 0.04).translate(0, 0.18, 0),
  // Ambar
  ambarZemini: new BoxGeometry(1.8, 0.05, 1.8).translate(0, 0.025, 0),
  ambarDuvarı: new BoxGeometry(1.36, 0.58, 1.1).translate(0, 0.34, 0),
  ambarÇatısı: new CylinderGeometry(0.82, 0.82, 1.56, 3, 1, false, Math.PI / 2)
    .rotateZ(Math.PI / 2)
    .scale(1, 0.62, 1)
    .translate(0, 0.88, 0),
  ambarKapısı: new BoxGeometry(0.34, 0.42, 0.05).translate(0, 0.26, 0.56),
  kütük: new CylinderGeometry(0.09, 0.09, 0.62, 7).rotateZ(Math.PI / 2),
  çuval: new DodecahedronGeometry(0.15, 0).scale(1, 0.8, 1),
  // Temel
  kazık: new BoxGeometry(0.07, 0.26, 0.07).translate(0, 0.13, 0),
};

/** Seçim halkası binanın boyuna göre büyür. */
const halkaGeometrileri = new Map<number, BufferGeometry>();
function halkaGeometrisi(boyut: number): BufferGeometry {
  let g = halkaGeometrileri.get(boyut);
  if (!g) {
    const iç = boyut * 0.57;
    g = new RingGeometry(iç, iç + 0.14, 44).rotateX(-Math.PI / 2);
    halkaGeometrileri.set(boyut, g);
  }
  return g;
}

/** Temelin toprak zemini; boyuta göre önbellekte tutulur. */
const temelGeometrileri = new Map<number, BufferGeometry>();
function temelGeometrisi(boyut: number): BufferGeometry {
  let g = temelGeometrileri.get(boyut);
  if (!g) {
    g = new BoxGeometry(boyut - 0.1, 0.04, boyut - 0.1).translate(0, 0.02, 0);
    temelGeometrileri.set(boyut, g);
  }
  return g;
}

function parça(geometri: BufferGeometry, malz: Material, gölge = true): Mesh {
  const m = new Mesh(geometri, malz);
  m.castShadow = gölge;
  m.receiveShadow = true;
  return m;
}

/** Bir binanın kendisi: konumsuz, durumsuz. Hayalet de aynı modeli kullanır. */
export interface BinaGövdesi {
  kök: Group;
  /** Obanın ateşi; titreme animasyonu için. */
  alev: Mesh | null;
}

/** Binanın modelini kurar; merkezi orijinde, kapısı +z yönüne bakar. */
export function binaGövdesiKur(tür: BinaTürü, takım: Takım): BinaGövdesi {
  const kök = new Group();
  switch (tür) {
    case "oba": {
      kök.add(
        parça(geometriler.zemin, toprak, false),
        parça(geometriler.duvar, keçe),
        parça(geometriler.bant, ahşap),
        parça(geometriler.çatı, takımMalzemeleri[takım]),
        parça(geometriler.tepe, ahşap),
        parça(geometriler.kapı, ahşap),
      );
      // Kapının önünde küçük bir ateş: iki çapraz odun ve titreyen bir alev.
      const ateş = new Group();
      ateş.position.set(0.75, 0.06, 1.15);
      const odun1 = parça(geometriler.odun, ahşap);
      const odun2 = parça(geometriler.odun, ahşap);
      odun1.rotation.y = Math.PI / 4;
      odun2.rotation.y = -Math.PI / 4;
      const alevParçası = parça(geometriler.alev, alev, false);
      ateş.add(odun1, odun2, alevParçası);
      kök.add(ateş);

      const bayrak = new Group();
      bayrak.position.set(-1.05, 0.06, -0.55);
      bayrak.add(
        parça(geometriler.direk, ahşap),
        parça(geometriler.büyükBayrak, takımBayrakları[takım]),
      );
      kök.add(bayrak);
      return { kök, alev: alevParçası };
    }

    case "çadır": {
      const kapı = parça(geometriler.çadırKapısı, koyuAhşap);
      // Kapı çadırın eğik yüzüne yaslanır.
      kapı.position.set(0, 0.03, 0.56);
      kapı.rotation.x = -0.62;
      kök.add(
        parça(geometriler.çadırZemini, toprak, false),
        parça(geometriler.çadırGövdesi, keçe),
        parça(geometriler.çadırTepesi, takımMalzemeleri[takım]),
        parça(geometriler.çadırDireği, ahşap),
        kapı,
      );
      return { kök, alev: null };
    }

    case "ambar": {
      kök.add(
        parça(geometriler.ambarZemini, toprak, false),
        parça(geometriler.ambarDuvarı, tahta),
        parça(geometriler.ambarÇatısı, ahşap),
        parça(geometriler.ambarKapısı, koyuAhşap),
      );
      // Yanında üst üste kütükler ve bir çuval.
      for (const [y, z] of [
        [0.14, 0.62],
        [0.14, 0.8],
        [0.3, 0.71],
      ] as const) {
        const kütük = parça(geometriler.kütük, ahşap);
        kütük.position.set(-0.5, y, z);
        kök.add(kütük);
      }
      const çuval = parça(geometriler.çuval, keçe);
      çuval.position.set(0.55, 0.14, 0.72);
      kök.add(çuval);

      const bayrak = new Group();
      bayrak.position.set(0.72, 0.05, -0.58);
      bayrak.add(
        parça(geometriler.küçükDirek, ahşap),
        parça(geometriler.küçükBayrak, takımBayrakları[takım]),
      );
      kök.add(bayrak);
      return { kök, alev: null };
    }
  }
}

/** Temelin köşe kazıkları ve toprağı; bina bitince gizlenir. */
function temelKur(boyut: number): Group {
  const temel = new Group();
  temel.add(parça(temelGeometrisi(boyut), toprak, false));
  const yarı = boyut / 2 - 0.12;
  for (const [x, z] of [
    [-yarı, -yarı],
    [yarı, -yarı],
    [-yarı, yarı],
    [yarı, yarı],
  ] as const) {
    const kazık = parça(geometriler.kazık, ahşap);
    kazık.position.set(x, 0, z);
    temel.add(kazık);
  }
  return temel;
}

interface BinaModeli {
  kök: Group;
  gövde: Group;
  alev: Mesh | null;
  temel: Group;
  halka: Mesh;
  toplanmaBayrağı: Group;
}

/** Binaların üç boyutlu modelleri. Temel, kurulurken yerden yükselir. */
export class BinaGörünümü {
  readonly grup = new Group();
  private readonly modeller = new Map<number, BinaModeli>();

  constructor(private readonly harita: Harita) {
    this.grup.name = "binalar";
  }

  güncelle(binalar: readonly Bina[], seçili: Bina | null, zaman: number): void {
    // İptal edilen temellerin modeli kaldırılır.
    if (this.modeller.size > binalar.length || binalar.some((b) => !this.modeller.has(b.kimlik))) {
      const kimlikler = new Set(binalar.map((b) => b.kimlik));
      for (const [kimlik, model] of this.modeller) {
        if (kimlikler.has(kimlik)) continue;
        this.grup.remove(model.kök, model.toplanmaBayrağı);
        this.modeller.delete(kimlik);
      }
    }

    for (const bina of binalar) {
      const model = this.modeller.get(bina.kimlik) ?? this.modelKur(bina);
      if (model.alev) {
        // Ateş titrer; her obanın ateşi farklı evrede yanar.
        const titreme =
          1 + Math.sin(zaman * 13 + bina.kimlik) * 0.12 + Math.sin(zaman * 7.3) * 0.08;
        model.alev.scale.set(1, titreme, 1);
        model.alev.visible = bina.tamamlandı;
      }
      // Kurulan bina yerden yükselir; boyu ilerlemeyle büyür. Hiç kurulmamış
      // temelde yalnızca toprak ve kazıklar görünür.
      model.gövde.visible = bina.ilerleme > 0;
      model.gövde.scale.y = bina.tamamlandı ? 1 : 0.15 + 0.85 * bina.ilerleme;
      model.temel.visible = !bina.tamamlandı;

      const seçiliMi = bina === seçili;
      model.halka.visible = seçiliMi;
      const nokta = bina.toplanmaNoktası;
      model.toplanmaBayrağı.visible = seçiliMi && nokta !== null;
      if (nokta) {
        model.toplanmaBayrağı.position.set(
          nokta.x + 0.5,
          this.harita.zeminYüksekliği(nokta.x + 0.5, nokta.z + 0.5),
          nokta.z + 0.5,
        );
      }
    }
  }

  private modelKur(bina: Bina): BinaModeli {
    const kök = new Group();
    const { x, z } = bina.merkez;
    kök.position.set(x, this.harita.zeminYüksekliği(x, z), z);
    kök.rotation.y = binaYönü(this.harita, bina.merkez);

    const { kök: gövde, alev } = binaGövdesiKur(bina.tür, bina.takım);
    const temel = temelKur(bina.boyut);
    const halka = new Mesh(halkaGeometrisi(bina.boyut), seçimMalzemesi);
    halka.position.y = 0.08;
    halka.visible = false;
    halka.renderOrder = 1;
    kök.add(gövde, temel, halka);
    this.grup.add(kök);

    const toplanmaBayrağı = new Group();
    toplanmaBayrağı.add(
      parça(geometriler.küçükDirek, ahşap),
      parça(geometriler.küçükBayrak, takımBayrakları[bina.takım]),
    );
    toplanmaBayrağı.visible = false;
    this.grup.add(toplanmaBayrağı);

    const model: BinaModeli = { kök, gövde, alev, temel, halka, toplanmaBayrağı };
    this.modeller.set(bina.kimlik, model);
    return model;
  }
}

/** Binaların kapısı harita ortasına, yani karşı tarafa bakar. */
export function binaYönü(harita: Harita, merkez: { x: number; z: number }): number {
  return Math.atan2(harita.genişlik / 2 - merkez.x, harita.derinlik / 2 - merkez.z);
}
