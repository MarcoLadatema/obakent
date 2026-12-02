import { BİNA_BİLGİSİ, type BinaTürü } from "../binalar/bina";
import type { KurmaSonucu, Oyun } from "../oyun/oyun";
import type { YerleştirmeHayaleti } from "../sahne/yerleştirmeHayaleti";
import type { SeçimDenetleyici } from "./seçimDenetleyici";

/**
 * Bina yerleştirme kipi. Açıkken tuval üzerindeki fare olaylarını seçimden
 * önce yakalar: sol tık seçili köylülerle temeli koyar (Shift ile kip açık
 * kalır), sağ tık vazgeçer. Kurulamayan yere tıklanınca nedeni `bildir` ile söylenir.
 */
export class YerleştirmeDenetleyici {
  private tür: BinaTürü | null = null;
  private fare: { x: number; y: number } | null = null;

  constructor(
    tuval: HTMLCanvasElement,
    private readonly oyun: Oyun,
    private readonly seçim: SeçimDenetleyici,
    private readonly hayalet: YerleştirmeHayaleti,
    private readonly bildir: (sonuç: Exclude<KurmaSonucu, "uygun">) => void,
  ) {
    // Yakalama evresinde dinlenir ki seçim denetleyicisinden önce çalışsın.
    tuval.addEventListener("pointerdown", (o) => this.basıldı(o), { capture: true });
    tuval.addEventListener("pointermove", (o) => (this.fare = { x: o.clientX, y: o.clientY }));
    tuval.addEventListener("pointerleave", () => (this.fare = null));
  }

  /** Yerleştirilen bina; kip kapalıysa `null`. */
  get yerleştirilen(): BinaTürü | null {
    return this.tür;
  }

  başla(tür: BinaTürü): void {
    this.tür = tür;
  }

  vazgeç(): void {
    this.tür = null;
    this.hayalet.gizle();
  }

  /** Her karede hayaleti imlecin altına taşır ve rengini yerin uygunluğuna göre ayarlar. */
  güncelle(): void {
    if (!this.tür) return;
    // Köylüler başka bir şeyle değiştirildiyse kip kapanır.
    if (!this.köylüVarMı()) {
      this.vazgeç();
      return;
    }
    const alan = this.alan();
    if (!alan) {
      this.hayalet.gizle();
      return;
    }
    const uygun = this.oyun.yerleşimDenetle(this.tür, 0, alan.x, alan.z) === "uygun";
    this.hayalet.göster(this.tür, alan.x, alan.z, uygun);
  }

  private basıldı(o: PointerEvent): void {
    if (!this.tür) return;
    o.stopImmediatePropagation();
    o.preventDefault();
    if (o.button === 2) {
      this.vazgeç();
      return;
    }
    if (o.button !== 0) return;
    this.fare = { x: o.clientX, y: o.clientY };
    const alan = this.alan();
    if (!alan) return;
    const sonuç = this.oyun.temelKoy(this.tür, 0, alan.x, alan.z, this.köylüler());
    if (sonuç !== "uygun") {
      this.bildir(sonuç);
      return;
    }
    if (!o.shiftKey) this.vazgeç();
  }

  /** İmlecin altına ortalanmış binanın sol alt karosu. */
  private alan(): { x: number; z: number } | null {
    if (!this.tür || !this.fare) return null;
    const nokta = this.seçim.zemindekiNokta(this.fare.x, this.fare.y);
    if (!nokta) return null;
    const boyut = BİNA_BİLGİSİ[this.tür].boyut;
    const { genişlik, derinlik } = this.oyun.harita;
    // Hayalet harita kenarında içeride tutulur; dışarı taşmaz.
    const sınırla = (değer: number, üst: number) => Math.min(Math.max(değer, 0), üst);
    return {
      x: sınırla(Math.floor(nokta.x - boyut / 2 + 0.5), genişlik - boyut),
      z: sınırla(Math.floor(nokta.z - boyut / 2 + 0.5), derinlik - boyut),
    };
  }

  /** Her karede çağrılır; liste açmadan bakar. */
  private köylüVarMı(): boolean {
    for (const b of this.seçim.seçim.birimler) if (b.tür === "köylü" && b.takım === 0) return true;
    return false;
  }

  private köylüler() {
    return [...this.seçim.seçim.birimler].filter((b) => b.tür === "köylü" && b.takım === 0);
  }
}
