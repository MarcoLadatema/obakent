import { Group, Mesh, MeshBasicMaterial, RingGeometry } from "three";

const SÜRE = 0.6;
const halkaGeometrisi = new RingGeometry(0.32, 0.42, 28).rotateX(-Math.PI / 2);

interface Etkin {
  halka: Mesh;
  malzeme: MeshBasicMaterial;
  geçen: number;
}

/** Yürüme komutu verilen noktada genişleyip sönen küçük bir halka gösterir. */
export class HedefİşaretiGösterici {
  readonly grup = new Group();
  private readonly etkinler: Etkin[] = [];

  /** Beyaz: yürü; sarı: topla ya da yük bırak. */
  göster(x: number, y: number, z: number, renk = "#ffffff"): void {
    const malzeme = new MeshBasicMaterial({
      color: renk,
      transparent: true,
      depthWrite: false,
    });
    const halka = new Mesh(halkaGeometrisi, malzeme);
    halka.position.set(x, y + 0.03, z);
    halka.renderOrder = 2;
    this.grup.add(halka);
    this.etkinler.push({ halka, malzeme, geçen: 0 });
  }

  güncelle(dt: number): void {
    for (let i = this.etkinler.length - 1; i >= 0; i--) {
      const e = this.etkinler[i]!;
      e.geçen += dt;
      const t = e.geçen / SÜRE;
      if (t >= 1) {
        this.grup.remove(e.halka);
        e.malzeme.dispose();
        this.etkinler.splice(i, 1);
        continue;
      }
      e.halka.scale.setScalar(0.6 + t * 0.9);
      e.malzeme.opacity = 1 - t;
    }
  }
}
