import { BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial } from "three";
import { BİNA_BİLGİSİ, type BinaTürü } from "../binalar/bina";
import type { Harita } from "../dünya/harita";
import { binaGövdesiKur, binaYönü } from "./binaGörünümü";

const UYGUN_RENGİ = "#7de36b";
const UYGUNSUZ_RENGİ = "#ff5a4a";

/** Hayalet modelin yarı saydam malzemesi; rengi yerin uygunluğuna göre değişir. */
const gövdeMalzemesi = new MeshStandardMaterial({
  color: UYGUN_RENGİ,
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
  flatShading: true,
});
const tabanMalzemesi = new MeshBasicMaterial({
  color: UYGUN_RENGİ,
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
});

/**
 * Bina yerleştirilirken imlecin altında duran yarı saydam model.
 * Altındaki karolar da boyanır ki binanın tam olarak nereyi kaplayacağı görünsün.
 */
export class YerleştirmeHayaleti {
  readonly grup = new Group();
  private readonly modeller = new Map<BinaTürü, Group>();
  private gösterilen: BinaTürü | null = null;

  constructor(private readonly harita: Harita) {
    this.grup.name = "yerleştirme-hayaleti";
    this.grup.visible = false;
  }

  /** Hayaleti sol alt köşesi (x, z) olan alana koyar; `uygun` rengi belirler. */
  göster(tür: BinaTürü, x: number, z: number, uygun: boolean): void {
    if (this.gösterilen !== tür) {
      if (this.gösterilen) this.modeller.get(this.gösterilen)!.visible = false;
      this.modelAl(tür).visible = true;
      this.gösterilen = tür;
    }
    const model = this.modelAl(tür);
    const boyut = BİNA_BİLGİSİ[tür].boyut;
    const merkez = { x: x + boyut / 2, z: z + boyut / 2 };
    let y = -Infinity;
    for (let dz = 0; dz < boyut; dz++) {
      for (let dx = 0; dx < boyut; dx++) {
        if (this.harita.içindeMi(x + dx, z + dz))
          y = Math.max(y, this.harita.yükseklik(x + dx, z + dz));
      }
    }
    model.position.set(merkez.x, Number.isFinite(y) ? y : 0, merkez.z);
    model.rotation.y = binaYönü(this.harita, merkez);
    const renk = uygun ? UYGUN_RENGİ : UYGUNSUZ_RENGİ;
    gövdeMalzemesi.color.set(renk);
    tabanMalzemesi.color.set(renk);
    this.grup.visible = true;
  }

  gizle(): void {
    this.grup.visible = false;
  }

  private modelAl(tür: BinaTürü): Group {
    let model = this.modeller.get(tür);
    if (model) return model;
    model = new Group();
    const { kök } = binaGövdesiKur(tür, 0);
    kök.traverse((nesne) => {
      if (nesne instanceof Mesh) {
        nesne.material = gövdeMalzemesi;
        nesne.castShadow = false;
        nesne.receiveShadow = false;
      }
    });
    const boyut = BİNA_BİLGİSİ[tür].boyut;
    const taban = new Mesh(
      new BoxGeometry(boyut, 0.03, boyut).translate(0, 0.03, 0),
      tabanMalzemesi,
    );
    taban.renderOrder = 1;
    model.add(taban, kök);
    model.visible = false;
    this.modeller.set(tür, model);
    this.grup.add(model);
    return model;
  }
}
