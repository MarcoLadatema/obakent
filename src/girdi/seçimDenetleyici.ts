import { Plane, Raycaster, Vector2, Vector3, type PerspectiveCamera } from "three";
import type { Birim } from "../birimler/birim";
import type { BirimYöneticisi } from "../birimler/birimYöneticisi";
import type { Harita } from "../dünya/harita";
import type { HedefİşaretiGösterici } from "../sahne/hedefİşareti";

/** Fare bu kadar pikselden az kıpırdarsa tıklama sayılır, sürükleme değil. */
const SÜRÜKLEME_EŞİĞİ = 6;
/** Tıklamada bir birimin ekrandaki merkezine en fazla bu kadar uzak olunabilir. */
const TIKLAMA_YARIÇAPI = 22;

/**
 * Sol tıkla seçim, sürükleyerek kutu seçimi ve sağ tıkla yürüme komutu.
 * Yalnızca oyuncunun (takım 0) birimleri seçilebilir.
 */
export class SeçimDenetleyici {
  readonly seçililer = new Set<Birim>();
  private başlangıç: { x: number; y: number } | null = null;
  private sürükleniyor = false;
  private readonly ışın = new Raycaster();
  private readonly zemin = new Plane(new Vector3(0, 1, 0), 0);
  private readonly geçici = new Vector3();

  constructor(
    private readonly tuval: HTMLCanvasElement,
    private readonly kamera: PerspectiveCamera,
    private readonly harita: Harita,
    private readonly yönetici: BirimYöneticisi,
    private readonly işaret: HedefİşaretiGösterici,
    private readonly kutu: HTMLElement,
    private readonly değişince: (seçililer: ReadonlySet<Birim>) => void,
  ) {
    tuval.addEventListener("contextmenu", (o) => o.preventDefault());
    tuval.addEventListener("pointerdown", (o) => this.basıldı(o));
    tuval.addEventListener("pointermove", (o) => this.kıpırdadı(o));
    tuval.addEventListener("pointerup", (o) => this.bırakıldı(o));
    window.addEventListener("keydown", (o) => {
      if (o.code === "Escape") this.seçimiDeğiştir([], false);
    });
  }

  private basıldı(o: PointerEvent): void {
    if (o.button === 0) {
      this.başlangıç = { x: o.clientX, y: o.clientY };
      this.sürükleniyor = false;
      this.tuval.setPointerCapture(o.pointerId);
    } else if (o.button === 2) {
      this.yürümeKomutu(o.clientX, o.clientY);
    }
  }

  private kıpırdadı(o: PointerEvent): void {
    if (!this.başlangıç) return;
    const dx = o.clientX - this.başlangıç.x;
    const dy = o.clientY - this.başlangıç.y;
    if (!this.sürükleniyor && Math.hypot(dx, dy) > SÜRÜKLEME_EŞİĞİ) this.sürükleniyor = true;
    if (this.sürükleniyor) this.kutuyuÇiz(this.başlangıç.x, this.başlangıç.y, o.clientX, o.clientY);
  }

  private bırakıldı(o: PointerEvent): void {
    if (o.button !== 0 || !this.başlangıç) return;
    const ekle = o.shiftKey;
    if (this.sürükleniyor) {
      this.seçimiDeğiştir(
        this.kutudakiler(this.başlangıç.x, this.başlangıç.y, o.clientX, o.clientY),
        ekle,
      );
    } else {
      const birim = this.tıklananBirim(o.clientX, o.clientY);
      if (birim && ekle && this.seçililer.has(birim)) {
        // Shift ile seçili birime tıklamak onu seçimden çıkarır.
        this.seçililer.delete(birim);
        this.değişince(this.seçililer);
      } else {
        this.seçimiDeğiştir(birim ? [birim] : [], ekle);
      }
    }
    this.başlangıç = null;
    this.sürükleniyor = false;
    this.kutu.hidden = true;
  }

  private seçimiDeğiştir(birimler: readonly Birim[], ekle: boolean): void {
    if (!ekle) this.seçililer.clear();
    for (const b of birimler) this.seçililer.add(b);
    this.değişince(this.seçililer);
  }

  private yürümeKomutu(ekranX: number, ekranY: number): void {
    if (this.seçililer.size === 0) return;
    const nokta = this.zemindekiNokta(ekranX, ekranY);
    if (!nokta) return;
    const karo = this.harita.karoBul(nokta.x, nokta.z);
    if (!this.harita.içindeMi(karo.x, karo.z)) return;
    if (this.yönetici.yürüt([...this.seçililer], karo) > 0) {
      this.işaret.göster(nokta.x, this.harita.zeminYüksekliği(nokta.x, nokta.z), nokta.z);
    }
  }

  /** Ekran noktasının altındaki zemin noktası (y = 0 düzlemiyle kesişim). */
  private zemindekiNokta(ekranX: number, ekranY: number): Vector3 | null {
    const kutu = this.tuval.getBoundingClientRect();
    const ndc = new Vector2(
      ((ekranX - kutu.left) / kutu.width) * 2 - 1,
      -((ekranY - kutu.top) / kutu.height) * 2 + 1,
    );
    this.ışın.setFromCamera(ndc, this.kamera);
    return this.ışın.ray.intersectPlane(this.zemin, new Vector3());
  }

  /** Bir birimin gövde ortasının ekrandaki konumu (piksel). */
  private ekrandakiKonum(birim: Birim): { x: number; y: number } | null {
    const kutu = this.tuval.getBoundingClientRect();
    const y = this.harita.zeminYüksekliği(birim.x, birim.z) + 0.3;
    this.geçici.set(birim.x, y, birim.z).project(this.kamera);
    if (this.geçici.z > 1) return null; // Kameranın arkasında.
    return {
      x: kutu.left + ((this.geçici.x + 1) / 2) * kutu.width,
      y: kutu.top + ((1 - this.geçici.y) / 2) * kutu.height,
    };
  }

  private oyuncununBirimleri(): Birim[] {
    return this.yönetici.birimler.filter((b) => b.takım === 0);
  }

  private tıklananBirim(ekranX: number, ekranY: number): Birim | null {
    let enYakın: Birim | null = null;
    let enYakınMesafe = TIKLAMA_YARIÇAPI;
    for (const birim of this.oyuncununBirimleri()) {
      const konum = this.ekrandakiKonum(birim);
      if (!konum) continue;
      const mesafe = Math.hypot(konum.x - ekranX, konum.y - ekranY);
      if (mesafe < enYakınMesafe) {
        enYakın = birim;
        enYakınMesafe = mesafe;
      }
    }
    return enYakın;
  }

  private kutudakiler(x1: number, y1: number, x2: number, y2: number): Birim[] {
    const sol = Math.min(x1, x2);
    const sağ = Math.max(x1, x2);
    const üst = Math.min(y1, y2);
    const alt = Math.max(y1, y2);
    return this.oyuncununBirimleri().filter((birim) => {
      const k = this.ekrandakiKonum(birim);
      return k !== null && k.x >= sol && k.x <= sağ && k.y >= üst && k.y <= alt;
    });
  }

  private kutuyuÇiz(x1: number, y1: number, x2: number, y2: number): void {
    const s = this.kutu.style;
    s.left = `${Math.min(x1, x2)}px`;
    s.top = `${Math.min(y1, y2)}px`;
    s.width = `${Math.abs(x2 - x1)}px`;
    s.height = `${Math.abs(y2 - y1)}px`;
    this.kutu.hidden = false;
  }
}
