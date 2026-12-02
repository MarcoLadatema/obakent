import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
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
import type { Bina } from "../binalar/bina";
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
  seçimHalkası: new RingGeometry(1.72, 1.86, 44).rotateX(-Math.PI / 2),
};

function parça(geometri: BufferGeometry, malz: Material, gölge = true): Mesh {
  const m = new Mesh(geometri, malz);
  m.castShadow = gölge;
  m.receiveShadow = true;
  return m;
}

interface BinaModeli {
  kök: Group;
  alev: Mesh;
  halka: Mesh;
  toplanmaBayrağı: Group;
}

/** Binaların üç boyutlu modelleri; şimdilik yalnızca oba. */
export class BinaGörünümü {
  readonly grup = new Group();
  private readonly modeller = new Map<number, BinaModeli>();

  constructor(private readonly harita: Harita) {
    this.grup.name = "binalar";
  }

  güncelle(binalar: readonly Bina[], seçili: Bina | null, zaman: number): void {
    for (const bina of binalar) {
      const model = this.modeller.get(bina.kimlik) ?? this.obaKur(bina);
      // Ateş titrer; her obanın ateşi farklı evrede yanar.
      const titreme = 1 + Math.sin(zaman * 13 + bina.kimlik) * 0.12 + Math.sin(zaman * 7.3) * 0.08;
      model.alev.scale.set(1, titreme, 1);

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

  private obaKur(bina: Bina): BinaModeli {
    const kök = new Group();
    const { x, z } = bina.merkez;
    kök.position.set(x, this.harita.zeminYüksekliği(x, z), z);
    // Kapı harita ortasına, yani karşı tarafa bakar.
    kök.rotation.y = Math.atan2(this.harita.genişlik / 2 - x, this.harita.derinlik / 2 - z);

    kök.add(
      parça(geometriler.zemin, toprak, false),
      parça(geometriler.duvar, keçe),
      parça(geometriler.bant, ahşap),
      parça(geometriler.çatı, takımMalzemeleri[bina.takım]),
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
      parça(geometriler.büyükBayrak, takımBayrakları[bina.takım]),
    );
    kök.add(bayrak);

    const halka = new Mesh(geometriler.seçimHalkası, seçimMalzemesi);
    halka.position.y = 0.08;
    halka.visible = false;
    halka.renderOrder = 1;
    kök.add(halka);
    this.grup.add(kök);

    const toplanmaBayrağı = new Group();
    toplanmaBayrağı.add(
      parça(geometriler.küçükDirek, ahşap),
      parça(geometriler.küçükBayrak, takımBayrakları[bina.takım]),
    );
    toplanmaBayrağı.visible = false;
    this.grup.add(toplanmaBayrağı);

    const model: BinaModeli = { kök, alev: alevParçası, halka, toplanmaBayrağı };
    this.modeller.set(bina.kimlik, model);
    return model;
  }
}
