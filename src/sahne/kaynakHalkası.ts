import { halkaZemini } from "./halkaZemini";
import { Mesh, MeshBasicMaterial, RingGeometry } from "three";
import type { Harita, KaroKonumu } from "../dünya/harita";

/** İncelenmek üzere seçilen kaynağın altında duran ince, açık renkli halka. */
export class KaynakHalkası {
  readonly halka = new Mesh(
    new RingGeometry(0.5, 0.58, 32).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: "#fff6d6", transparent: true, opacity: 0.9, depthWrite: false }),
  );

  constructor(private readonly harita: Harita) {
    this.halka.visible = false;
    this.halka.renderOrder = 1;
  }

  güncelle(kaynak: KaroKonumu | null): void {
    this.halka.visible = kaynak !== null;
    if (!kaynak) return;
    this.halka.position.set(
      kaynak.x + 0.5,
      halkaZemini(this.harita, kaynak.x + 0.5, kaynak.z + 0.5, 0.58) + 0.03,
      kaynak.z + 0.5,
    );
  }
}
