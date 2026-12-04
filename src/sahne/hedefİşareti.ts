import type { Harita } from "../dünya/harita";
import { halkaZemini } from "./halkaZemini";
import { Group, Mesh, MeshBasicMaterial, RingGeometry } from "three";

const SÜRE = 0.6;
/** Aynı anda görünebilecek en fazla işaret; hepsi açılışta bir kez kurulur. */
const HAVUZ_BOYUTU = 8;
const halkaGeometrisi = new RingGeometry(0.32, 0.42, 28).rotateX(-Math.PI / 2);

interface İşaret {
  halka: Mesh;
  malzeme: MeshBasicMaterial;
  /** Gösterilmeye başladığından beri geçen süre; `SÜRE`yi aşınca işaret boştadır. */
  geçen: number;
}

/**
 * Komut verilen noktada genişleyip sönen küçük bir halka gösterir.
 * Halkalar her tıkta oluşturulmaz: sabit bir havuzdan alınır, sönünce
 * gizlenip yeniden kullanılır. Havuz doluysa en eski halka yeniden kullanılır.
 */
export class HedefİşaretiGösterici {
  readonly grup = new Group();
  private readonly havuz: İşaret[] = [];
  /** İşaret gösterilince (oyuncu komut verince) çağrılır; komut sesi buradan çalar. */
  gösterilince: (() => void) | null = null;

  /** Harita verilirse işaret basamak kenarında yandaki yüksek karoya gömülmez. */
  constructor(private readonly harita: Harita | null = null) {
    for (let i = 0; i < HAVUZ_BOYUTU; i++) {
      const malzeme = new MeshBasicMaterial({ transparent: true, depthWrite: false });
      const halka = new Mesh(halkaGeometrisi, malzeme);
      halka.renderOrder = 2;
      halka.visible = false;
      this.grup.add(halka);
      this.havuz.push({ halka, malzeme, geçen: SÜRE });
    }
  }

  /** Beyaz: yürü; sarı: topla, kur ya da yük bırak. */
  göster(x: number, y: number, z: number, renk = "#ffffff"): void {
    let işaret = this.havuz[0]!;
    for (const aday of this.havuz) if (aday.geçen > işaret.geçen) işaret = aday;
    işaret.geçen = 0;
    işaret.malzeme.color.set(renk);
    this.gösterilince?.();
    const zemin = this.harita ? Math.max(y, halkaZemini(this.harita, x, z, 0.42)) : y;
    işaret.halka.position.set(x, zemin + 0.03, z);
    işaret.halka.visible = true;
  }

  güncelle(dt: number): void {
    for (const işaret of this.havuz) {
      if (!işaret.halka.visible) continue;
      işaret.geçen += dt;
      const t = işaret.geçen / SÜRE;
      if (t >= 1) {
        işaret.halka.visible = false;
        continue;
      }
      işaret.halka.scale.setScalar(0.6 + t * 0.9);
      işaret.malzeme.opacity = 1 - t;
    }
  }
}
