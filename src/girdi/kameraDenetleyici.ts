import { MathUtils, Vector3, type PerspectiveCamera } from "three";
import type { Harita, KaroKonumu } from "../dünya/harita";

const EN_YAKIN = 9;
const EN_UZAK = 48;
/** Kameranın yatayla yaptığı açı (radyan); tepeden ama biraz eğik bakar. */
const EĞİM = MathUtils.degToRad(52);
/** Ekran kenarına bu kadar piksel yaklaşan fare kamerayı kaydırır. */
const KENAR_PAYI = 14;
const DÖNÜŞ_HIZI = 1.8;
/**
 * Odak, harita kenarından kameranın uzaklığının bu katı kadar içeride tutulur:
 * uzaklaştıkça odak içeri çekilir, ekranın çoğu oynanabilir alanda kalır ve
 * kamera dış kuşağa fazla bakamaz.
 */
const KENAR_ORANI = 0.32;

/**
 * Tepeden bakan RTS kamerası.
 *
 * Klavye (WASD / oklar), ekran kenarı ve orta tuşla sürükleme kamerayı
 * kaydırır; tekerlek yakınlaştırır; Q / E döndürür. Kamera bir odak
 * noktasına bakar ve odak harita sınırları içinde tutulur.
 */
export class KameraDenetleyici {
  private readonly odak = new Vector3();
  private uzaklık = 22;
  private hedefUzaklık = 22;
  /**
   * Kameranın odak çevresindeki yatay açısı. Başlangıçta kenarlara dik bakar:
   * kamera haritanın batısında durur, ileri yön +x, ekranın sağı +z olur.
   * Oyuncunun köşesi sol altta, rakibinki sağ üstte görünür.
   */
  private açı = MathUtils.degToRad(270);
  private readonly basılıTuşlar = new Set<string>();
  private fare: { x: number; y: number } | null = null;
  private ortaSürükleme: { x: number; y: number } | null = null;

  constructor(
    private readonly kamera: PerspectiveCamera,
    private readonly tuval: HTMLCanvasElement,
    private readonly harita: Harita,
  ) {
    window.addEventListener("keydown", (o) => this.basılıTuşlar.add(o.code));
    window.addEventListener("keyup", (o) => this.basılıTuşlar.delete(o.code));
    window.addEventListener("blur", () => {
      this.basılıTuşlar.clear();
      this.fare = null;
    });

    tuval.addEventListener("pointermove", (o) => {
      if (o.pointerType === "touch") {
        this.fare = null;
        return;
      }
      this.fare = { x: o.clientX, y: o.clientY };
      if (this.ortaSürükleme) {
        this.sürüklemeyleKaydır(o.clientX - this.ortaSürükleme.x, o.clientY - this.ortaSürükleme.y);
        this.ortaSürükleme = { x: o.clientX, y: o.clientY };
      }
    });
    tuval.addEventListener("pointerleave", () => (this.fare = null));
    tuval.addEventListener("pointerdown", (o) => {
      if (o.button !== 1) return;
      o.preventDefault();
      this.ortaSürükleme = { x: o.clientX, y: o.clientY };
      tuval.setPointerCapture(o.pointerId);
    });
    tuval.addEventListener("pointerup", (o) => {
      if (o.button === 1) this.ortaSürükleme = null;
    });
    tuval.addEventListener(
      "wheel",
      (o) => {
        o.preventDefault();
        this.yakınlaştır(1 + o.deltaY * 0.0012);
      },
      { passive: false },
    );
  }

  /** Kamerayı bir karoya odaklar (ör. oyuncunun başlangıç noktası). */
  odakla(karo: KaroKonumu): void {
    this.noktayaOdakla(karo.x + 0.5, karo.z + 0.5);
  }

  /** Kamerayı dünya koordinatındaki bir noktaya odaklar (ör. küçük haritaya tıklanınca). */
  noktayaOdakla(x: number, z: number): void {
    this.odak.set(x, 0, z);
    this.odağıSınırla();
    this.kameraKonumla();
  }

  /** Kameranın baktığı nokta. Her karede okunduğu için kopya değil, iç vektör döner. */
  get odakNoktası(): Readonly<{ x: number; z: number }> {
    return this.odak;
  }

  /** Kameranın odak çevresindeki yatay açısı (radyan). */
  get yönAçısı(): number {
    return this.açı;
  }

  /** Kameranın odağa uzaklığı; yakınlaştırdıkça küçülür. */
  get görüşUzaklığı(): number {
    return this.uzaklık;
  }

  güncelle(dt: number): void {
    let ileri = 0;
    let sağ = 0;
    const t = this.basılıTuşlar;
    if (t.has("KeyW") || t.has("ArrowUp")) ileri += 1;
    if (t.has("KeyS") || t.has("ArrowDown")) ileri -= 1;
    if (t.has("KeyD") || t.has("ArrowRight")) sağ += 1;
    if (t.has("KeyA") || t.has("ArrowLeft")) sağ -= 1;
    if (t.has("KeyQ")) this.açı -= DÖNÜŞ_HIZI * dt;
    if (t.has("KeyE")) this.açı += DÖNÜŞ_HIZI * dt;

    // Ekran kenarı kaydırması yalnızca pencere odaktayken ve fare tuvalin içindeyken çalışır;
    // site çerçevesinde fare oyunun yanından geçerken kamera kaçmasın.
    if (this.fare && !this.ortaSürükleme && document.hasFocus()) {
      const kutu = this.tuval.getBoundingClientRect();
      const fx = this.fare.x - kutu.left;
      const fy = this.fare.y - kutu.top;
      if (fx < KENAR_PAYI) sağ -= 1;
      if (fx > kutu.width - KENAR_PAYI) sağ += 1;
      if (fy < KENAR_PAYI) ileri += 1;
      if (fy > kutu.height - KENAR_PAYI) ileri -= 1;
    }

    if (ileri !== 0 || sağ !== 0) {
      const hız = this.uzaklık * 1.1 * dt;
      const uzunluk = Math.hypot(ileri, sağ);
      this.kaydır((sağ / uzunluk) * hız, (ileri / uzunluk) * hız);
    }

    this.uzaklık += (this.hedefUzaklık - this.uzaklık) * Math.min(1, dt * 10);
    // Uzaklaştıkça sınır daralır; kenardaki odak içeri kayar.
    this.odağıSınırla();
    this.kameraKonumla();
  }

  /** Ekrana göre sağa ve ileri kaydırır (dünya birimi cinsinden). */
  private kaydır(sağ: number, ileri: number): void {
    // Kameradan odağa bakan yönün yatay izdüşümü "ileri"dir.
    const ix = -Math.sin(this.açı);
    const iz = -Math.cos(this.açı);
    // Ekranın sağı, ileri yönün saat yönünde çeyrek dönüşüdür.
    const sx = -iz;
    const sz = ix;
    this.odak.x += sx * sağ + ix * ileri;
    this.odak.z += sz * sağ + iz * ileri;
    this.odağıSınırla();
  }

  /** Odağı, kenardan yakınlaştırmaya göre içeride kalan alana çeker. */
  private odağıSınırla(): void {
    const { genişlik, derinlik } = this.harita;
    const pay = this.uzaklık * KENAR_ORANI;
    const px = Math.min(pay, genişlik / 2);
    const pz = Math.min(pay, derinlik / 2);
    this.odak.x = MathUtils.clamp(this.odak.x, px, genişlik - px);
    this.odak.z = MathUtils.clamp(this.odak.z, pz, derinlik - pz);
  }

  sürüklemeyleKaydır(dx: number, dy: number): void {
    // Sürüklenen zemin imlecin altında kalsın diye kaydırma uzaklıkla ölçeklenir.
    const ölçek = (this.uzaklık / this.tuval.clientHeight) * 1.4;
    this.kaydır(-dx * ölçek, dy * ölçek);
    this.kameraKonumla();
  }

  yakınlaştır(oran: number): void {
    this.hedefUzaklık = MathUtils.clamp(this.hedefUzaklık * oran, EN_YAKIN, EN_UZAK);
  }

  döndür(radyan: number): void {
    this.açı += radyan;
  }

  private kameraKonumla(): void {
    const yatay = Math.cos(EĞİM) * this.uzaklık;
    this.kamera.position.set(
      this.odak.x + Math.sin(this.açı) * yatay,
      this.odak.y + Math.sin(EĞİM) * this.uzaklık,
      this.odak.z + Math.cos(this.açı) * yatay,
    );
    this.kamera.lookAt(this.odak);
    this.kamera.updateMatrixWorld();
  }
}
