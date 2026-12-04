const SÜRÜKLEME_EŞİĞİ = 8;
const BASILI_TUTMA_SÜRESİ = 350;
const EN_KISA_PARMAK_ARALIĞI = 12;
const DÖNÜŞ_EŞİĞİ = (4 * Math.PI) / 180;

interface DokunmatikEylemler {
  dokun(x: number, y: number): void;
  kaydır(dx: number, dy: number): void;
  yakınlaştır(oran: number): void;
  döndür(radyan: number): void;
  kutuSeçilebilirMi(): boolean;
  kutuyuÇiz(x1: number, y1: number, x2: number, y2: number): void;
  kutuyuSeç(x1: number, y1: number, x2: number, y2: number): void;
  kutuyuGizle(): void;
  /** Parmak bu noktada bir şeyi tutuyor mu (yerleştirilen binanın hayaleti)? */
  tutulabilirMi(x: number, y: number): boolean;
  /** Tutulan şeyi parmağın altına taşır. */
  taşı(x: number, y: number): void;
}

interface Parmak {
  x: number;
  y: number;
}

interface ParmakÇifti {
  ilk: Parmak;
  ikinci: Parmak;
  uzaklık: number;
  açı: number;
  dönüyor: boolean;
}

type Kip = "bekliyor" | "kaydır" | "seçim" | "çoklu" | "taşı";

export class DokunmatikDenetleyici {
  private readonly parmaklar = new Map<number, Parmak>();
  private kip: Kip = "bekliyor";
  private basılıTutma: ReturnType<typeof setTimeout> | undefined;
  private başlangıçX = 0;
  private başlangıçY = 0;
  private çift: ParmakÇifti | null = null;
  private çiftDeğişti = false;

  constructor(
    tuval: HTMLCanvasElement,
    private readonly eylemler: DokunmatikEylemler,
  ) {
    tuval.addEventListener("pointerdown", (o) => {
      if (o.pointerType !== "touch") return;
      const parmak = { x: o.clientX, y: o.clientY };
      this.parmaklar.set(o.pointerId, parmak);
      if (this.parmaklar.size === 1) this.bekle(parmak);
      else this.çokluyaGeç();
      tuval.setPointerCapture(o.pointerId);
    });
    tuval.addEventListener("pointermove", (o) => this.hareket(o));
    tuval.addEventListener("pointerup", (o) => this.bitir(o));
    const iptal = (o: PointerEvent) => {
      if (this.parmaklar.delete(o.pointerId)) this.çokluyaGeç();
    };
    tuval.addEventListener("pointercancel", iptal);
    tuval.addEventListener("lostpointercapture", iptal);
  }

  /** İki parmağın o karedeki son konumlarını birlikte değerlendirir. */
  güncelle(): void {
    const çift = this.çift;
    if (!çift || !this.çiftDeğişti) return;
    this.çiftDeğişti = false;
    const dx = çift.ikinci.x - çift.ilk.x;
    const dy = çift.ikinci.y - çift.ilk.y;
    const uzaklık = Math.hypot(dx, dy);
    if (uzaklık < EN_KISA_PARMAK_ARALIĞI) {
      çift.uzaklık = 0;
      çift.dönüyor = false;
      return;
    }

    const açı = Math.atan2(dy, dx);
    if (çift.uzaklık === 0) {
      çift.uzaklık = uzaklık;
      çift.açı = açı;
      return;
    }

    // Çok küçük mesafe farklarını biriktir; parmak titremesi yakınlaştırmayı tetiklemesin.
    if (Math.abs(uzaklık - çift.uzaklık) >= 1) {
      this.eylemler.yakınlaştır(çift.uzaklık / uzaklık);
      çift.uzaklık = uzaklık;
    }
    const fark = açı - çift.açı;
    const dönüş = Math.atan2(Math.sin(fark), Math.cos(fark));
    if (çift.dönüyor || Math.abs(dönüş) >= DÖNÜŞ_EŞİĞİ) {
      if (dönüş !== 0) this.eylemler.döndür(dönüş);
      çift.açı = açı;
      çift.dönüyor = true;
    }
  }

  private bekle(parmak: Parmak): void {
    this.kip = "bekliyor";
    this.başlangıçX = parmak.x;
    this.başlangıçY = parmak.y;
    // Hayaletin üstünden başlayan sürükleme kamerayı değil hayaleti taşır.
    if (this.eylemler.tutulabilirMi(parmak.x, parmak.y)) {
      this.kip = "taşı";
      return;
    }
    if (!this.eylemler.kutuSeçilebilirMi()) return;
    this.basılıTutma = setTimeout(() => {
      if (!this.eylemler.kutuSeçilebilirMi()) return;
      this.kip = "seçim";
      this.eylemler.kutuyuÇiz(parmak.x, parmak.y, parmak.x, parmak.y);
    }, BASILI_TUTMA_SÜRESİ);
  }

  private çokluyaGeç(): void {
    clearTimeout(this.basılıTutma);
    if (this.kip === "seçim") this.eylemler.kutuyuGizle();
    this.kip = "çoklu";
    this.çift = null;
    this.çiftDeğişti = false;
    if (this.parmaklar.size !== 2) return;
    const [ilk, ikinci] = this.parmaklar.values();
    if (!ilk || !ikinci) return;
    this.çift = { ilk, ikinci, uzaklık: 0, açı: 0, dönüyor: false };
    this.çiftDeğişti = true;
    this.güncelle();
  }

  private hareket(o: PointerEvent): void {
    const parmak = this.parmaklar.get(o.pointerId);
    if (!parmak) return;
    const { clientX: x, clientY: y } = o;
    const dx = x - parmak.x;
    const dy = y - parmak.y;
    if (this.kip === "bekliyor") {
      if (Math.hypot(dx, dy) < SÜRÜKLEME_EŞİĞİ) return;
      clearTimeout(this.basılıTutma);
      this.kip = "kaydır";
    }
    if (this.kip === "kaydır") this.eylemler.kaydır(dx, dy);
    if (this.kip === "taşı") this.eylemler.taşı(x, y);
    if (this.kip === "seçim") this.eylemler.kutuyuÇiz(this.başlangıçX, this.başlangıçY, x, y);
    if (this.çift) this.çiftDeğişti = true;
    parmak.x = x;
    parmak.y = y;
  }

  private bitir(o: PointerEvent): void {
    if (!this.parmaklar.has(o.pointerId)) return;
    const { clientX: x, clientY: y } = o;
    this.güncelle();
    this.parmaklar.delete(o.pointerId);
    clearTimeout(this.basılıTutma);
    const sürüklendi = Math.hypot(x - this.başlangıçX, y - this.başlangıçY) >= SÜRÜKLEME_EŞİĞİ;
    if (this.kip === "seçim") {
      if (sürüklendi) this.eylemler.kutuyuSeç(this.başlangıçX, this.başlangıçY, x, y);
      this.eylemler.kutuyuGizle();
    } else if ((this.kip === "bekliyor" || this.kip === "taşı") && !sürüklendi) {
      this.eylemler.dokun(x, y);
    } else if (this.kip === "çoklu") this.çokluyaGeç();
  }
}
