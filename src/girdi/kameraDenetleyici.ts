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
 * Harita kenarı ekranın kenarından kameranın uzaklığının bu katı kadar içeri
 * girebilir: sınır çizgisi ve dış kuşağın ilk birkaç karosu görünür.
 */
const KUŞAK_GÖRÜNÜMÜ = 0.08;

/** Ekranın zemindeki dört köşesi, odağa göre (x, z) çiftleri; her karede yeniden yazılır. */
const köşeler = new Float64Array(8);
/** `köşeyeDerinlik` sonucunu tutar; her karede yeniden yazılır. */
const köşeDerinliği = new Float64Array(2);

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
  /** Klavye ve ekran kenarıyla kaydırmanın hız çarpanı (ayarlardan). */
  kaydırmaHızı = 1;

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
      const hız = this.uzaklık * 1.1 * this.kaydırmaHızı * dt;
      const uzunluk = Math.hypot(ileri, sağ);
      this.kaydır((sağ / uzunluk) * hız, (ileri / uzunluk) * hız);
    }

    this.uzaklık += (this.hedefUzaklık - this.uzaklık) * Math.min(1, dt * 10);
    // Uzaklaşınca ya da dönünce ekranın izi değişir; kenardaki odak yeniden sınırlanır.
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

  /**
   * Odağı, harita kenarı ekrana girebilecek ama dış kuşak fazla görünmeyecek
   * aralıkta tutar. Her yön için odaktan o yöndeki ekran kenarına (zemin
   * üzerinde) uzaklık hesaplanır; kenar ekranın o kenarına gelince odak durur.
   * Böylece açı, yakınlık ve ekran oranı ne olursa olsun oynanabilir alanın
   * her yeri ekrana girer.
   */
  private odağıSınırla(): void {
    const { genişlik, derinlik } = this.harita;
    this.ekranİziniHesapla();
    const pay = this.uzaklık * KUŞAK_GÖRÜNÜMÜ;
    // Kenarlar: odak, o yöndeki ekran kenarı harita kenarına gelince durur.
    const batı = Math.max(0, this.kenaraUzaklık(-1, 0) - pay);
    const doğu = genişlik - Math.max(0, this.kenaraUzaklık(1, 0) - pay);
    const güney = Math.max(0, this.kenaraUzaklık(0, -1) - pay);
    const kuzey = derinlik - Math.max(0, this.kenaraUzaklık(0, 1) - pay);
    const ox = this.odak.x;
    const oz = this.odak.z;
    let enİyiX = aralığaÇek(ox, batı, doğu);
    let enİyiZ = aralığaÇek(oz, güney, kuzey);
    let enAz = (enİyiX - ox) ** 2 + (enİyiZ - oz) ** 2;
    // Köşeler: ekranın izi yamuk olduğundan kenar sınırlarının köşesinden harita
    // köşesi her açıda görünmez. Her köşe için odağın köşeyi ekrana alabileceği
    // yer bulunur; odak kenar kutusunun köşesiyle o yer arasındaki dikdörtgende
    // de durabilir.
    for (let i = 0; i < 4; i++) {
      const yx = i & 1 ? 1 : -1;
      const yz = i & 2 ? 1 : -1;
      if (!this.köşeyeDerinlik(yx, yz)) continue;
      const kx = yx > 0 ? genişlik : 0;
      const kz = yz > 0 ? derinlik : 0;
      const fx = MathUtils.clamp(kx - yx * Math.max(0, köşeDerinliği[0]! - pay), 0, genişlik);
      const fz = MathUtils.clamp(kz - yz * Math.max(0, köşeDerinliği[1]! - pay), 0, derinlik);
      const bx = yx > 0 ? doğu : batı;
      const bz = yz > 0 ? kuzey : güney;
      const x = aralığaÇek(ox, Math.min(fx, bx), Math.max(fx, bx));
      const z = aralığaÇek(oz, Math.min(fz, bz), Math.max(fz, bz));
      const uzaklık = (x - ox) ** 2 + (z - oz) ** 2;
      if (uzaklık < enAz) {
        enAz = uzaklık;
        enİyiX = x;
        enİyiZ = z;
      }
    }
    this.odak.x = enİyiX;
    this.odak.z = enİyiZ;
  }

  /**
   * Ekranın zemindeki izinin (yx, yz) köşesine doğru en derin noktası:
   * min(yx·x, yz·z) en büyük olan nokta. Sonuç `köşeDerinliği`ne
   * (|x|, |z|) olarak yazılır; iz o yöne hiç uzanmıyorsa `false` döner.
   */
  private köşeyeDerinlik(yx: number, yz: number): boolean {
    let enİyi = 0;
    köşeDerinliği[0] = 0;
    köşeDerinliği[1] = 0;
    const dene = (x: number, z: number) => {
      const değer = Math.min(yx * x, yz * z);
      if (değer > enİyi) {
        enİyi = değer;
        köşeDerinliği[0] = yx * x;
        köşeDerinliği[1] = yz * z;
      }
    };
    for (let i = 0; i < 4; i++) {
      const px = köşeler[i * 2]!;
      const pz = köşeler[i * 2 + 1]!;
      dene(px, pz);
      // Kenarın köşegenle (yx·x = yz·z) kesiştiği nokta.
      const j = (i + 1) % 4;
      const kx = köşeler[j * 2]! - px;
      const kz = köşeler[j * 2 + 1]! - pz;
      const bölen = yx * kx - yz * kz;
      if (Math.abs(bölen) < 1e-9) continue;
      const u = (yz * pz - yx * px) / bölen;
      if (u >= 0 && u <= 1) dene(px + u * kx, pz + u * kz);
    }
    return enİyi > 0;
  }

  /**
   * Ekranın dört köşesinden geçen ışınların zemine değdiği noktalar, odağa
   * göre. Zemin odak yüksekliğinde düz kabul edilir; sonuç odağın yerinden
   * bağımsızdır, yalnızca açıya, uzaklığa ve ekran oranına bağlıdır.
   */
  private ekranİziniHesapla(): void {
    const e = EĞİM;
    const d = this.uzaklık;
    const yarıDikey = Math.tan(MathUtils.degToRad(this.kamera.fov / 2));
    const yarıYatay = yarıDikey * this.kamera.aspect;
    // İleri yön (kameradan odağa, yatay) ve ekranın sağı.
    const ix = -Math.sin(this.açı);
    const iz = -Math.cos(this.açı);
    const sx = -iz;
    const sz = ix;
    const yükseklik = Math.sin(e) * d;
    // Köşe sırası: sol alt, sağ alt, sağ üst, sol üst (dışbükey dörtgen).
    for (let i = 0; i < 4; i++) {
      const a = i === 0 || i === 3 ? -1 : 1;
      const b = i < 2 ? -1 : 1;
      // Işın: bakış yönü + b·dikey + a·yatay (kamera ekseninde).
      const dy = -Math.sin(e) + b * yarıDikey * Math.cos(e);
      const ileri = Math.cos(e) + b * yarıDikey * Math.sin(e);
      const yan = a * yarıYatay;
      // Ufka bakan ışın zemine değmez; çok uzak sayılır.
      const t = dy < -1e-3 ? yükseklik / -dy : 1e4;
      const öne = ileri * t - Math.cos(e) * d;
      const sağa = yan * t;
      köşeler[i * 2] = ix * öne + sx * sağa;
      köşeler[i * 2 + 1] = iz * öne + sz * sağa;
    }
  }

  /** Odaktan (yx, yz) yönünde ekranın zemindeki izinin kenarına uzaklık. */
  private kenaraUzaklık(yx: number, yz: number): number {
    let enAz = Infinity;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const px = köşeler[i * 2]!;
      const pz = köşeler[i * 2 + 1]!;
      const kx = köşeler[j * 2]! - px;
      const kz = köşeler[j * 2 + 1]! - pz;
      // odak + t·y = p + u·k çözümü (iki boyutta).
      const bölen = yx * kz - yz * kx;
      if (Math.abs(bölen) < 1e-9) continue;
      const t = (px * kz - pz * kx) / bölen;
      const u = (px * yz - pz * yx) / bölen;
      if (t > 0 && u >= 0 && u <= 1 && t < enAz) enAz = t;
    }
    return Number.isFinite(enAz) ? enAz : 0;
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

/** Alt sınır üstten büyükse (harita ekrandan küçük) ortaya çeker. */
function aralığaÇek(değer: number, alt: number, üst: number): number {
  if (alt > üst) return (alt + üst) / 2;
  return MathUtils.clamp(değer, alt, üst);
}
