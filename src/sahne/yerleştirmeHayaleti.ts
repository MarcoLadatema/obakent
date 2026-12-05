import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  RingGeometry,
} from "three";
import { BİNA_BİLGİSİ, type BinaTürü } from "../binalar/bina";
import type { Harita } from "../dünya/harita";
import { SU_SEVİYESİ } from "../dünya/haritaÜreteci";
import { DUVAR_ÇİZGİ_SINIRI, YÜRÜME_PAYI } from "../oyun/oyun";
import { binaGövdesiKur, binaYönü } from "./binaGörünümü";

const UYGUN_RENGİ = "#7de36b";
const UYGUNSUZ_RENGİ = "#ff5a4a";
/** Izgara hayaletin her yanında bu kadar karo uzanır. */
const IZGARA_PAYI = 6;
/** Izgaranın en büyük kenarı (karo): en büyük bina ve iki yanındaki pay. */
const IZGARA_KENARI = 4 + IZGARA_PAYI * 2;
const IZGARA_YÜKSEKLİĞİ = 0.03;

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
/** Binanın çevresindeki yürüme payı: başka binanın giremeyeceği halka. */
const payMalzemesi = new MeshBasicMaterial({
  color: "#ffffff",
  transparent: true,
  opacity: 0.18,
  depthWrite: false,
});
const ızgaraMalzemesi = new LineBasicMaterial({
  color: "#ffffff",
  transparent: true,
  opacity: 0.5,
  depthWrite: false,
});

/** Duvar parçalarının hayaleti; her parçanın rengi ayrı (örnek rengi) yazılır. */
const duvarMalzemesi = new MeshStandardMaterial({
  color: "#ffffff",
  transparent: true,
  opacity: 0.6,
  depthWrite: false,
  flatShading: true,
});
const uygunRengi = new Color(UYGUN_RENGİ);
const uygunsuzRengi = new Color(UYGUNSUZ_RENGİ);
const geçiciNesne = new Object3D();

/**
 * Bina yerleştirilirken imlecin altında duran yarı saydam model. Altındaki
 * karolar boyanır, çevresinde yürüme payı ve karoları gösteren bir ızgara
 * çizilir ki binanın ızgaraya nasıl oturacağı görünsün. Sabitlenen hayalet
 * daha belirgin çizilir.
 */
export class YerleştirmeHayaleti {
  readonly grup = new Group();
  private readonly modeller = new Map<BinaTürü, Group>();
  private gösterilen: BinaTürü | null = null;
  private readonly ızgara: LineSegments;
  private readonly ızgaraKonumları: Float32Array;
  /** Izgara en son nereye çizildi; yer değişmedikçe yeniden yazılmaz. */
  private ızgaraX = NaN;
  private ızgaraZ = NaN;
  private ızgaraBoyutu = NaN;

  constructor(private readonly harita: Harita) {
    this.grup.name = "yerleştirme-hayaleti";
    this.grup.visible = false;
    // Her karo kenarı ayrı bir parça olur ki çizgi basamaklı zemini izlesin.
    const parça = IZGARA_KENARI * (IZGARA_KENARI + 1) * 2;
    this.ızgaraKonumları = new Float32Array(parça * 2 * 3);
    const geometri = new BufferGeometry();
    geometri.setAttribute("position", new BufferAttribute(this.ızgaraKonumları, 3));
    this.ızgara = new LineSegments(geometri, ızgaraMalzemesi);
    this.ızgara.frustumCulled = false;
    this.ızgara.renderOrder = 2;
    this.grup.add(this.ızgara);
    this.duvarParçaları = new InstancedMesh(
      new BoxGeometry(0.92, 0.7, 0.92).translate(0, 0.35, 0),
      duvarMalzemesi,
      DUVAR_ÇİZGİ_SINIRI,
    );
    this.duvarParçaları.frustumCulled = false;
    this.duvarParçaları.renderOrder = 2;
    this.duvarParçaları.visible = false;
    this.grup.add(this.duvarParçaları);
  }

  private readonly duvarParçaları: InstancedMesh;

  /**
   * Duvar çizgisi: her karoya bir parça; `uygunlar[i]` 1 ise yeşil, 0 ise kırmızı.
   * Her karede çağrılır; yeni nesne oluşturmaz.
   */
  duvarGöster(
    karolar: readonly { x: number; z: number }[],
    uygunlar: ArrayLike<number>,
    sabit: boolean,
  ): void {
    if (this.gösterilen) {
      this.modeller.get(this.gösterilen)!.visible = false;
      this.gösterilen = null;
    }
    const parçalar = this.duvarParçaları;
    const adet = Math.min(karolar.length, DUVAR_ÇİZGİ_SINIRI);
    for (let i = 0; i < adet; i++) {
      const k = karolar[i]!;
      const y = this.harita.içindeMi(k.x, k.z) ? this.harita.yükseklik(k.x, k.z) : 0;
      geçiciNesne.position.set(k.x + 0.5, y, k.z + 0.5);
      geçiciNesne.updateMatrix();
      parçalar.setMatrixAt(i, geçiciNesne.matrix);
      parçalar.setColorAt(i, uygunlar[i] ? uygunRengi : uygunsuzRengi);
    }
    parçalar.count = adet;
    parçalar.instanceMatrix.needsUpdate = true;
    if (parçalar.instanceColor) parçalar.instanceColor.needsUpdate = true;
    duvarMalzemesi.opacity = sabit ? 0.75 : 0.55;
    parçalar.visible = true;
    const son = karolar[adet - 1];
    if (son) this.ızgarayıKur(son.x, son.z, 1);
    this.grup.visible = true;
  }

  /** Hayaleti sol alt köşesi (x, z) olan alana koyar; `uygun` rengi belirler. */
  göster(tür: BinaTürü, x: number, z: number, uygun: boolean, sabit = false): void {
    this.duvarParçaları.visible = false;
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
    gövdeMalzemesi.opacity = sabit ? 0.75 : 0.55;
    tabanMalzemesi.opacity = sabit ? 0.5 : 0.35;
    this.ızgarayıKur(x, z, boyut);
    this.grup.visible = true;
  }

  gizle(): void {
    this.grup.visible = false;
  }

  /** Hayaletin çevresindeki karo çizgileri; yalnızca hayalet başka karoya geçince yazılır. */
  private ızgarayıKur(x: number, z: number, boyut: number): void {
    if (x === this.ızgaraX && z === this.ızgaraZ && boyut === this.ızgaraBoyutu) return;
    this.ızgaraX = x;
    this.ızgaraZ = z;
    this.ızgaraBoyutu = boyut;
    const { harita } = this;
    const x0 = Math.max(0, x - IZGARA_PAYI);
    const z0 = Math.max(0, z - IZGARA_PAYI);
    const x1 = Math.min(harita.genişlik, x + boyut + IZGARA_PAYI);
    const z1 = Math.min(harita.derinlik, z + boyut + IZGARA_PAYI);
    // Çizgi iki yanındaki karonun yüksek olanının (ya da suyun) üstündedir.
    const yüzey = (kx: number, kz: number) =>
      harita.içindeMi(kx, kz) ? Math.max(harita.yükseklik(kx, kz), SU_SEVİYESİ) : -Infinity;
    const k = this.ızgaraKonumları;
    let i = 0;
    const yaz = (ax: number, az: number, bx: number, bz: number, y: number) => {
      k[i++] = ax;
      k[i++] = y;
      k[i++] = az;
      k[i++] = bx;
      k[i++] = y;
      k[i++] = bz;
    };
    // x sabit çizgiler: (gx, gz)–(gx, gz+1) parçası, solundaki ve sağındaki karonun üstünde.
    for (let gx = x0; gx <= x1; gx++) {
      for (let gz = z0; gz < z1; gz++) {
        const y = Math.max(yüzey(gx - 1, gz), yüzey(gx, gz)) + IZGARA_YÜKSEKLİĞİ;
        yaz(gx, gz, gx, gz + 1, y);
      }
    }
    for (let gz = z0; gz <= z1; gz++) {
      for (let gx = x0; gx < x1; gx++) {
        const y = Math.max(yüzey(gx, gz - 1), yüzey(gx, gz)) + IZGARA_YÜKSEKLİĞİ;
        yaz(gx, gz, gx + 1, gz, y);
      }
    }
    const geometri = this.ızgara.geometry;
    geometri.setDrawRange(0, i / 3);
    geometri.getAttribute("position").needsUpdate = true;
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
    // Yürüme payı: binanın çevresinde, başka binanın giremeyeceği bir karoluk halka.
    // Dört dilimli halka bir karedir; yarıçapı kenarın değil köşenin uzaklığıdır.
    const pay = new Mesh(
      new RingGeometry(
        (boyut / 2) * Math.SQRT2,
        (boyut / 2 + YÜRÜME_PAYI) * Math.SQRT2,
        4,
        1,
        Math.PI / 4,
      )
        .rotateX(-Math.PI / 2)
        .translate(0, 0.035, 0),
      payMalzemesi,
    );
    pay.renderOrder = 1;
    model.add(taban, pay, kök);
    model.visible = false;
    this.modeller.set(tür, model);
    this.grup.add(model);
    return model;
  }
}
