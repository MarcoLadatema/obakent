import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial } from "three";
import type { Takım } from "../birimler/birim";
import type { Harita } from "../dünya/harita";
import { TAKIM_RENKLERİ } from "./birimGörünümü";

/** Sınır şeridinin sınırın bir yanındaki genişliği (karo). */
const ŞERİT_GENİŞLİĞİ = 0.09;
/** Şerit zeminin bu kadar üstünde durur; karo yüzüyle çakışıp titremesin. */
const ŞERİT_YÜKSEKLİĞİ = 0.012;
const SAHİPSİZ_RENGİ = "#fff6dc";

/**
 * Bölge sınırları: iki farklı bölgeye ait komşu kara karoları arasındaki
 * kenara ince bir şerit çizilir. Şerit sınırın iki yanında ayrı boyanır;
 * her yan kendi bölgesinin sahibinin rengini taşır, sahipsiz bölge açık renktir.
 * Bütün şeritler tek bir geometridir.
 */
export class BölgeGörünümü {
  readonly şeritler: Mesh;
  /** Her köşe noktasının hangi bölgenin yanında olduğu; renk güncellemesi için. */
  private readonly köşeBölgeleri: number[] = [];
  private readonly renkler: BufferAttribute;
  /** En son boyanan sahipler dizisi; oyun binalar değişmedikçe aynı diziyi verir. */
  private sonSahipler: readonly (Takım | null)[] | null = null;

  constructor(harita: Harita) {
    const konumlar: number[] = [];
    const ekle = (bölge: number, y: number, köşeler: [number, number][]) => {
      // İki üçgen: 0-1-2, 0-2-3.
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const [x, z] = köşeler[i]!;
        konumlar.push(x, y, z);
        this.köşeBölgeleri.push(bölge);
      }
    };
    const w = ŞERİT_GENİŞLİĞİ;
    for (let z = 0; z < harita.derinlik; z++) {
      for (let x = 0; x < harita.genişlik; x++) {
        const a = harita.bölge(x, z);
        if (a === null) continue;
        const ya = harita.yükseklik(x, z) + ŞERİT_YÜKSEKLİĞİ;
        // Sağdaki komşuyla ortak kenar: x + 1 doğrusu.
        const sağ = harita.bölge(x + 1, z);
        if (sağ !== null && sağ !== a) {
          const yb = harita.yükseklik(x + 1, z) + ŞERİT_YÜKSEKLİĞİ;
          const k = x + 1;
          ekle(a, ya, [
            [k - w, z],
            [k, z],
            [k, z + 1],
            [k - w, z + 1],
          ]);
          ekle(sağ, yb, [
            [k, z],
            [k + w, z],
            [k + w, z + 1],
            [k, z + 1],
          ]);
        }
        // Üstteki komşuyla ortak kenar: z + 1 doğrusu.
        const üst = harita.bölge(x, z + 1);
        if (üst !== null && üst !== a) {
          const yb = harita.yükseklik(x, z + 1) + ŞERİT_YÜKSEKLİĞİ;
          const k = z + 1;
          ekle(a, ya, [
            [x, k - w],
            [x + 1, k - w],
            [x + 1, k],
            [x, k],
          ]);
          ekle(üst, yb, [
            [x, k],
            [x + 1, k],
            [x + 1, k + w],
            [x, k + w],
          ]);
        }
      }
    }

    const geometri = new BufferGeometry();
    geometri.setAttribute("position", new BufferAttribute(new Float32Array(konumlar), 3));
    this.renkler = new BufferAttribute(new Float32Array(konumlar.length), 3);
    geometri.setAttribute("color", this.renkler);
    this.şeritler = new Mesh(
      geometri,
      new MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        side: DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    this.şeritler.name = "bölge-sınırları";
    this.şeritler.renderOrder = 1;
  }

  /** Bölge sahipleri değiştiyse şeritleri yeniden boyar. */
  güncelle(sahipler: readonly (Takım | null)[]): void {
    if (sahipler === this.sonSahipler) return;
    this.sonSahipler = sahipler;
    const renkler = [
      new Color(TAKIM_RENKLERİ[0]),
      new Color(TAKIM_RENKLERİ[1]),
      new Color(SAHİPSİZ_RENGİ),
    ];
    this.köşeBölgeleri.forEach((bölge, i) => {
      const sahip = sahipler[bölge] ?? null;
      const renk = renkler[sahip ?? 2]!;
      this.renkler.setXYZ(i, renk.r, renk.g, renk.b);
    });
    this.renkler.needsUpdate = true;
  }
}
