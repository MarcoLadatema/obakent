import {
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
} from "three";
import type { Birim, Takım } from "../birimler/birim";
import type { Harita } from "../dünya/harita";

export const TAKIM_RENKLERİ: Record<Takım, string> = {
  0: "#3d7be0",
  1: "#e0503d",
};

const gövdeGeometrisi = new CylinderGeometry(0.13, 0.19, 0.34, 8).translate(0, 0.17, 0);
const başGeometrisi = new IcosahedronGeometry(0.13, 1).translate(0, 0.47, 0);
const şapkaKenarı = new CylinderGeometry(0.22, 0.22, 0.03, 10).translate(0, 0.56, 0);
const şapkaTepesi = new ConeGeometry(0.13, 0.13, 10).translate(0, 0.635, 0);
const halkaGeometrisi = new RingGeometry(0.3, 0.37, 28).rotateX(-Math.PI / 2);

const tenMalzemesi = new MeshStandardMaterial({
  color: "#f2c79b",
  roughness: 0.8,
  flatShading: true,
});
const şapkaMalzemesi = new MeshStandardMaterial({
  color: "#e8c25c",
  roughness: 0.9,
  flatShading: true,
});
const takımMalzemeleri: Record<Takım, MeshStandardMaterial> = {
  0: new MeshStandardMaterial({ color: TAKIM_RENKLERİ[0], roughness: 0.75, flatShading: true }),
  1: new MeshStandardMaterial({ color: TAKIM_RENKLERİ[1], roughness: 0.75, flatShading: true }),
};
const seçimMalzemesi = new MeshBasicMaterial({
  color: "#b8ff6a",
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
});

interface BirimModeli {
  kök: Group;
  halka: Mesh;
  /** Yumuşatılmış zemin yüksekliği; basamaklarda birim zıplamaz, süzülür. */
  y: number;
  /** Yürüme sallanmasının evresi; her birim farklı adımda başlar. */
  evre: number;
}

/** Birimlerin üç boyutlu modellerini kurar ve her karede mantıkla eşitler. */
export class BirimGörünümü {
  readonly grup = new Group();
  private readonly modeller = new Map<number, BirimModeli>();

  constructor(private readonly harita: Harita) {
    this.grup.name = "birimler";
  }

  güncelle(
    birimler: readonly Birim[],
    seçililer: ReadonlySet<Birim>,
    dt: number,
    zaman: number,
  ): void {
    for (const birim of birimler) {
      const model = this.modeller.get(birim.kimlik) ?? this.modelKur(birim);
      const zemin = this.harita.zeminYüksekliği(birim.x, birim.z);
      model.y += (zemin - model.y) * Math.min(1, dt * 12);

      const sallanma = birim.hareketEdiyorMu
        ? Math.abs(Math.sin(zaman * 11 + model.evre)) * 0.06
        : 0;
      model.kök.position.set(birim.x, model.y + sallanma, birim.z);
      model.kök.rotation.y = açıYaklaştır(model.kök.rotation.y, birim.yön, dt * 14);
      model.halka.visible = seçililer.has(birim);
      // Halka zıplamaz; hep zeminde kalır.
      model.halka.position.y = 0.02 - sallanma;
    }
  }

  private modelKur(birim: Birim): BirimModeli {
    const kök = new Group();
    const parçalar = [
      new Mesh(gövdeGeometrisi, takımMalzemeleri[birim.takım]),
      new Mesh(başGeometrisi, tenMalzemesi),
      new Mesh(şapkaKenarı, şapkaMalzemesi),
      new Mesh(şapkaTepesi, şapkaMalzemesi),
    ];
    for (const parça of parçalar) {
      parça.castShadow = true;
      parça.receiveShadow = true;
    }
    const halka = new Mesh(halkaGeometrisi, seçimMalzemesi);
    halka.visible = false;
    halka.renderOrder = 1;
    kök.add(halka, ...parçalar);
    this.grup.add(kök);

    const model: BirimModeli = {
      kök,
      halka,
      y: this.harita.zeminYüksekliği(birim.x, birim.z),
      evre: birim.kimlik * 1.7,
    };
    this.modeller.set(birim.kimlik, model);
    return model;
  }
}

/** Bir açıyı hedef açıya en kısa yönden yaklaştırır. */
function açıYaklaştır(şimdiki: number, hedef: number, oran: number): number {
  let fark = hedef - şimdiki;
  fark = Math.atan2(Math.sin(fark), Math.cos(fark));
  return şimdiki + fark * Math.min(1, oran);
}
