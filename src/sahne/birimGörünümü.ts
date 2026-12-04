import { halkaZemini } from "./halkaZemini";
import {
  BoxGeometry,
  Frustum,
  Matrix4,
  Sphere,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  RingGeometry,
  TorusGeometry,
  Bone,
  type BufferGeometry,
  type Camera,
  type Material,
  type Object3D,
} from "three";
import type { Birim, BirimTürü, Takım } from "../birimler/birim";
import type { Harita } from "../dünya/harita";
import { KAYNAK_CİNSLERİ, type KaynakCinsi } from "../ekonomi/kaynak";
import { CanÇubuğu, ÇUBUK_GÖRÜNME_SÜRESİ } from "./canÇubuğu";
import { canlıKopyası, canlıyıSıfırla, klibeGeç, modelKopyası, type CanlıÖrneği } from "./modeller";

export const TAKIM_RENKLERİ: Record<Takım, string> = {
  0: "#3d7be0",
  1: "#e0503d",
};

const gövdeGeometrisi = new CylinderGeometry(0.13, 0.19, 0.34, 8).translate(0, 0.17, 0);
const başGeometrisi = new IcosahedronGeometry(0.13, 1).translate(0, 0.47, 0);
const şapkaKenarı = new CylinderGeometry(0.22, 0.22, 0.03, 10).translate(0, 0.56, 0);
const şapkaTepesi = new ConeGeometry(0.13, 0.13, 10).translate(0, 0.635, 0);
const halkaGeometrisi = new RingGeometry(0.3, 0.37, 28).rotateX(-Math.PI / 2);

const tenMalzemesi = new MeshStandardMaterial({
  color: "#f2c79b",
  roughness: 0.8,
  flatShading: true,
});
const şapkaMalzemesi = new MeshStandardMaterial({
  color: "#e8c25c",
  roughness: 0.9,
  flatShading: true,
});
const takımMalzemeleri: Record<Takım, MeshStandardMaterial> = {
  0: new MeshStandardMaterial({ color: TAKIM_RENKLERİ[0], roughness: 0.75, flatShading: true }),
  1: new MeshStandardMaterial({ color: TAKIM_RENKLERİ[1], roughness: 0.75, flatShading: true }),
};
function düzMalzeme(renk: string, ek: Partial<MeshStandardMaterial> = {}): MeshStandardMaterial {
  return Object.assign(
    new MeshStandardMaterial({ color: renk, roughness: 0.85, flatShading: true }),
    ek,
  );
}
const demir = düzMalzeme("#a3a3ad", { metalness: 0.3, roughness: 0.5 });
const ahşap = düzMalzeme("#8a5a3b");
const koyuAhşap = düzMalzeme("#5e3b26");
const başlıkYeşili = düzMalzeme("#4f7a3a");
const atKahvesi = düzMalzeme("#7a4f30");
const atBeyazı = düzMalzeme("#d8d8de");
const yeleMalzemesi = düzMalzeme("#3a2a1e");

/** Asker ve atlı parçaları; her türün modeli bunlardan kurulur. */
const parçalar = {
  miğfer: new ConeGeometry(0.15, 0.13, 8).translate(0, 0.6, 0),
  başlık: new ConeGeometry(0.16, 0.24, 8).translate(0, 0.62, -0.02),
  mızrakSapı: new CylinderGeometry(0.018, 0.018, 0.95, 5).translate(0, 0.42, 0),
  mızrakUcu: new ConeGeometry(0.04, 0.12, 5).translate(0, 0.95, 0),
  yay: new TorusGeometry(0.24, 0.016, 4, 12, Math.PI).rotateZ(-Math.PI / 2),
  kılıç: new BoxGeometry(0.035, 0.42, 0.06).translate(0, 0.28, 0),
  kalkan: new CylinderGeometry(0.15, 0.15, 0.04, 10).rotateZ(Math.PI / 2),
  sorguç: new BoxGeometry(0.03, 0.12, 0.12).translate(0, 0.72, 0),
  // At
  atGövdesi: new BoxGeometry(0.24, 0.24, 0.62).translate(0, 0.38, 0),
  atBacağı: new BoxGeometry(0.07, 0.3, 0.07).translate(0, 0.15, 0),
  atBoynu: new BoxGeometry(0.14, 0.3, 0.14),
  atBaşı: new BoxGeometry(0.12, 0.12, 0.24),
  yele: new BoxGeometry(0.04, 0.24, 0.1),
  örtü: new BoxGeometry(0.3, 0.16, 0.5).translate(0, 0.36, 0),
  // Mancınık
  kasa: new BoxGeometry(0.46, 0.12, 0.8).translate(0, 0.2, 0),
  tekerlek: new CylinderGeometry(0.13, 0.13, 0.06, 10).rotateZ(Math.PI / 2),
  kol: new BoxGeometry(0.06, 0.06, 0.8).translate(0, 0, -0.35),
  kepçe: new IcosahedronGeometry(0.09, 0),
  dayanak: new BoxGeometry(0.06, 0.4, 0.06).translate(0, 0.42, 0.05),
};

/** Seçim halkasının ve can çubuğunun türe göre boyu. */
const TÜR_ÖLÇÜLERİ: Record<BirimTürü, { halka: number; çubukY: number }> = {
  köylü: { halka: 1, çubukY: 0.9 },
  kervan: { halka: 1.6, çubukY: 1.05 },
  mızraklı: { halka: 1, çubukY: 1.12 },
  okçu: { halka: 1, çubukY: 0.95 },
  kılıçlı: { halka: 1, çubukY: 0.95 },
  atlı: { halka: 1.5, çubukY: 1.25 },
  şövalye: { halka: 1.55, çubukY: 1.35 },
  mancınık: { halka: 1.6, çubukY: 1.0 },
  bey: { halka: 1.5, çubukY: 1.4 },
};

/** Beyin başındaki altın taç; atlıyken binicinin başına, yayayken kendi başına oturur. */
const taçGeometrisi = new CylinderGeometry(0.12, 0.1, 0.1, 6, 1, true);
const taçMalzemesi = new MeshStandardMaterial({
  color: "#e8b730",
  metalness: 0.4,
  roughness: 0.35,
  flatShading: true,
  side: DoubleSide,
});
/** Taçın yüksekliği: yaya ve atlı bey için. */
const TAÇ_YÜKSEKLİĞİ = { yaya: 0.98, atlı: 1.3 };

/** Bey çağ atlayınca ata biner; modeli bu değişince yeniden kurulur. */
function beyAtlıMı(birim: Birim): boolean {
  return birim.bilgi.sınıf === "atlı";
}

/** Modelli birimin ayağının altındaki ince takım halkası; modelin rengi takımı göstermez. */
const takımHalkasıGeometrisi = new RingGeometry(0.19, 0.25, 24).rotateX(-Math.PI / 2);
const takımHalkasıMalzemeleri: Record<Takım, MeshBasicMaterial> = {
  0: new MeshBasicMaterial({
    color: TAKIM_RENKLERİ[0],
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  }),
  1: new MeshBasicMaterial({
    color: TAKIM_RENKLERİ[1],
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  }),
};

const seçimMalzemesi = new MeshBasicMaterial({
  color: "#b8ff6a",
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
});

/** Sırttaki yükün görünümü: odun demeti, meyve sepeti, taş. */
const yükModelleri: Record<
  KaynakCinsi,
  { geometri: BufferGeometry; malzeme: MeshStandardMaterial }
> = {
  odun: {
    geometri: new BoxGeometry(0.26, 0.11, 0.11),
    malzeme: new MeshStandardMaterial({ color: "#8a5a3b", roughness: 0.9, flatShading: true }),
  },
  yiyecek: {
    geometri: new IcosahedronGeometry(0.1, 0),
    malzeme: new MeshStandardMaterial({ color: "#e0344a", roughness: 0.6, flatShading: true }),
  },
  taş: {
    geometri: new DodecahedronGeometry(0.1, 0),
    malzeme: new MeshStandardMaterial({ color: "#a9a9b3", roughness: 0.9, flatShading: true }),
  },
  altın: {
    geometri: new OctahedronGeometry(0.09, 0),
    malzeme: new MeshStandardMaterial({
      color: "#f2c14e",
      roughness: 0.4,
      metalness: 0.4,
      flatShading: true,
    }),
  },
};

interface BirimModeli {
  kök: Group;
  /** Gövde, baş, şapka ve yük; toplarken birlikte öne eğilir. */
  beden: Group;
  /** Yalnızca köylüde: sırttaki yük modelleri. */
  yükler: Record<KaynakCinsi, Mesh> | null;
  halka: Mesh;
  çubuk: CanÇubuğu;
  /** Havuz anahtarı: aynı tür ve takımın modelleri birbirinin yerine kullanılır. */
  anahtar: string;
  /** Yumuşatılmış zemin yüksekliği; basamaklarda birim zıplamaz, süzülür. */
  y: number;
  /** Yürüme sallanmasının evresi; her birim farklı adımda başlar. */
  evre: number;
  takım: Takım;
  /** Modelin en son hangi karede bir birime eşlendiği; eşlenmeyen model ölmüş birimindir. */
  kare: number;
  /** Ölüm animasyonunda geçen süre. */
  ölüm: number;
  /** Modelli birimde canlının kopyası (atlıda at); yedek şekilde `null`. */
  canlı: CanlıÖrneği | null;
  /** Atlının ve şövalyenin binicisi. */
  binici: CanlıÖrneği | null;
  /** Modelli birimin takım halkası. */
  takımHalkası: Mesh | null;
  /** Ekran dışındayken güncellenmeyen karelerde biriken animasyon süresi. */
  biriken: number;
  /** Bey modeli atlı mı kuruldu? Öbür birimlerde `false`. */
  atlı: boolean;
}

/** Birimin ekranda sayılması için çevresinde bırakılan pay (karo). */
const GÖRÜŞ_PAYI = 1.5;
const görüş = new Frustum();
const görüşMatrisi = new Matrix4();
const birimKüresi = new Sphere();

/** Ölüm animasyonunun süreleri (saniye): önce devrilir, sonra toprağa gömülür. */
const DEVRİLME_SÜRESİ = 0.35;
const GÖMÜLME_BAŞI = 0.7;
/** Canlı modelin ölüm klipleri 1 ile 1,7 saniye arasıdır; gömülme hepsinden sonra başlar. */
const CANLI_GÖMÜLME_BAŞI = 1.9;
const GÖMÜLME_SÜRESİ = 0.8;
/** Gömülürken modelin ineceği derinlik; karo bloğunun içinde kalır, görünmez. */
const GÖMÜLME_DERİNLİĞİ = 0.5;

/**
 * Birimlerin üç boyutlu modellerini kurar ve her karede mantıkla eşitler.
 *
 * Model oluşturup silmek yerine havuz kullanılır: ölen birimin modeli
 * devrilip toprağa gömülür, sonra gizlenip takımının havuzuna döner. Yeni
 * birim önce havuzdan model alır; havuz boşsa yeni model kurulur.
 */
export class BirimGörünümü {
  readonly grup = new Group();
  private readonly modeller = new Map<number, BirimModeli>();
  private readonly ölenler: BirimModeli[] = [];
  private readonly havuz = new Map<string, BirimModeli[]>();
  private kareNo = 0;

  constructor(
    private readonly harita: Harita,
    private readonly kamera: Camera | null = null,
  ) {
    this.grup.name = "birimler";
  }

  /** `oyunZamanı` can çubuğunun ne zamandır hasar almadığını ölçmek içindir. */
  güncelle(
    birimler: readonly Birim[],
    seçililer: ReadonlySet<Birim>,
    dt: number,
    zaman: number,
    oyunZamanı: number,
  ): void {
    const kare = ++this.kareNo;
    const kamera = this.kamera;
    if (kamera) {
      görüşMatrisi.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse);
      görüş.setFromProjectionMatrix(görüşMatrisi);
    }
    for (const birim of birimler) {
      let model = this.modeller.get(birim.kimlik);
      // Bey ata bindi: yaya modeli havuza döner, atlı model kurulur.
      if (model && birim.tür === "bey" && model.atlı !== beyAtlıMı(birim)) {
        this.havuzaKoy(model);
        model = undefined;
      }
      model ??= this.modelAl(birim);
      model.kare = kare;
      // Sığınaktaki birim görünmez; çıkınca yerinde belirir.
      model.kök.visible = birim.sığınak === null;
      if (!model.kök.visible) continue;
      const zemin = this.harita.zeminYüksekliği(birim.x, birim.z);
      model.y += (zemin - model.y) * Math.min(1, dt * 12);

      // Canlı modelin adımı animasyondadır; yedek şekil yürürken zıplar.
      const sallanma =
        birim.hareketEdiyorMu && !model.canlı
          ? Math.abs(Math.sin(zaman * 11 + model.evre)) * 0.06
          : 0;
      model.kök.position.set(birim.x, model.y + sallanma, birim.z);
      model.kök.rotation.y = açıYaklaştır(model.kök.rotation.y, birim.yön, dt * 14);
      const seçili = seçililer.has(birim);
      model.halka.visible = seçili;
      const enYüksek = birim.bilgi.can;
      const çubukGörünür =
        birim.can < enYüksek && (seçili || oyunZamanı - birim.sonHasar < ÇUBUK_GÖRÜNME_SÜRESİ);
      model.çubuk.grup.visible = çubukGörünür || (seçili && birim.tür !== "köylü");
      if (model.çubuk.grup.visible) model.çubuk.ayarla(birim.can / enYüksek);
      // Halka zıplamaz; hep zeminde kalır. Basamak kenarında yandaki yüksek
      // karonun içine gömülmesin diye altındaki en yüksek zemine oturur.
      const halkaY =
        halkaZemini(this.harita, birim.x, birim.z, 0.37 * TÜR_ÖLÇÜLERİ[birim.tür].halka) -
        model.y -
        sallanma;
      model.halka.position.y = halkaY + 0.02;
      if (model.takımHalkası) model.takımHalkası.position.y = halkaY + 0.015;

      const aşama = birim.görev?.aşama;
      const vuruyor = aşama === "vuruyor";
      const çalışıyor = aşama === "topluyor" || aşama === "kuruyor";
      if (model.canlı) {
        if (model.binici) {
          klibeGeç(model.canlı, birim.hareketEdiyorMu ? "koş" : "dur");
          klibeGeç(model.binici, vuruyor ? "saldır" : "dur");
        } else {
          klibeGeç(
            model.canlı,
            birim.hareketEdiyorMu ? "yürü" : vuruyor ? "saldır" : çalışıyor ? "çalış" : "dur",
          );
        }
        // Animasyon karıştırıcıları birim görünümünün en pahalı işidir. Ekran dışındaki
        // birimin animasyonu hiç ilerlemez; süre birikir, birim ekrana girdiği karede
        // (çizimden önce) tek seferde ilerler: kaldığı yerden değil, olması gereken yerden sürer.
        model.biriken += dt;
        let güncellenir = true;
        if (kamera) {
          birimKüresi.center.copy(model.kök.position);
          birimKüresi.radius = GÖRÜŞ_PAYI;
          güncellenir = görüş.intersectsSphere(birimKüresi);
        }
        if (güncellenir) {
          model.binici?.karıştırıcı.update(model.biriken);
          model.canlı.karıştırıcı.update(model.biriken);
          model.biriken = 0;
        }
      } else {
        // Çalışırken köylü ritmik biçimde öne eğilir: balta sallar, taş kırar, meyve toplar, çakar.
        const eğilir = çalışıyor || vuruyor;
        const hedefEğim = eğilir ? Math.max(0, Math.sin(zaman * 7 + model.evre)) * 0.35 : 0;
        model.beden.rotation.x += (hedefEğim - model.beden.rotation.x) * Math.min(1, dt * 18);
      }

      if (model.yükler) {
        for (const cins of KAYNAK_CİNSLERİ) {
          model.yükler[cins].visible = birim.taşınan?.cins === cins && birim.taşınan.miktar > 0;
        }
      }
    }

    // Bu karede hiçbir birime eşlenmeyen model, oyundan çıkmış (ölmüş) birimindir.
    if (this.modeller.size > birimler.length) {
      for (const [kimlik, model] of this.modeller) {
        if (model.kare === kare) continue;
        this.modeller.delete(kimlik);
        model.ölüm = 0;
        model.halka.visible = false;
        model.çubuk.grup.visible = false;
        if (model.takımHalkası) model.takımHalkası.visible = false;
        if (model.yükler) for (const cins of KAYNAK_CİNSLERİ) model.yükler[cins].visible = false;
        if (model.canlı) klibeGeç(model.canlı, "öl", 0.1);
        if (model.binici) klibeGeç(model.binici, "öl", 0.1);
        this.ölenler.push(model);
      }
    }
    this.ölümleriOynat(dt);
  }

  /** Devrilme ve gömülme; biten model gizlenip havuza döner. */
  private ölümleriOynat(dt: number): void {
    for (let i = this.ölenler.length - 1; i >= 0; i--) {
      const model = this.ölenler[i]!;
      model.ölüm += dt;
      let başı = GÖMÜLME_BAŞI;
      if (model.canlı) {
        // Canlı model ölüm klibiyle yere düşer; gömülme klip bitince başlar.
        model.canlı.karıştırıcı.update(dt);
        model.binici?.karıştırıcı.update(dt);
        başı = CANLI_GÖMÜLME_BAŞI;
      } else {
        const devrilme = Math.min(1, model.ölüm / DEVRİLME_SÜRESİ);
        // Yavaş başlayıp hızlanan bir düşüş.
        model.beden.rotation.z = (Math.PI / 2) * devrilme * devrilme;
      }
      const son = başı + GÖMÜLME_SÜRESİ;
      const gömülme = Math.max(0, (model.ölüm - başı) / GÖMÜLME_SÜRESİ);
      model.kök.position.y = model.y - GÖMÜLME_DERİNLİĞİ * Math.min(1, gömülme);
      if (model.ölüm < son) continue;
      this.ölenler.splice(i, 1);
      this.havuzaKoy(model);
    }
  }

  /** Modeli gizler ve anahtarının havuzuna koyar. */
  private havuzaKoy(model: BirimModeli): void {
    model.kök.visible = false;
    for (const [kimlik, m] of this.modeller) if (m === model) this.modeller.delete(kimlik);
    const liste = this.havuz.get(model.anahtar) ?? [];
    liste.push(model);
    this.havuz.set(model.anahtar, liste);
  }

  private modelAnahtarı(birim: Birim): string {
    const biçim = birim.tür === "bey" && beyAtlıMı(birim) ? "atlı" : "";
    return `${birim.tür}${biçim}:${birim.takım}`;
  }

  /** Birime model verir: önce takımının havuzundan, havuz boşsa yeni kurar. */
  private modelAl(birim: Birim): BirimModeli {
    const model = this.havuz.get(this.modelAnahtarı(birim))?.pop();
    if (!model) return this.modelKur(birim);
    model.kök.visible = true;
    model.beden.rotation.set(0, 0, 0);
    if (model.canlı) canlıyıSıfırla(model.canlı);
    if (model.binici) canlıyıSıfırla(model.binici);
    if (model.takımHalkası) model.takımHalkası.visible = true;
    model.y = this.harita.zeminYüksekliği(birim.x, birim.z);
    model.kök.position.set(birim.x, model.y, birim.z);
    model.evre = birim.kimlik * 1.7;
    this.modeller.set(birim.kimlik, model);
    return model;
  }

  private modelKur(birim: Birim): BirimModeli {
    const kök = new Group();
    const modelli = modelliBedenKur(birim);
    const atlı = birim.tür === "bey" && beyAtlıMı(birim);
    const { beden, yükler } = modelli ?? birimBedeniKur(birim.tür, birim.takım, atlı);
    if (birim.tür === "bey") {
      const taç = parça(
        taçGeometrisi,
        taçMalzemesi,
        0,
        atlı ? TAÇ_YÜKSEKLİĞİ.atlı : TAÇ_YÜKSEKLİĞİ.yaya,
        0,
      );
      beden.add(taç);
    }
    const ölçü = TÜR_ÖLÇÜLERİ[birim.tür];
    let takımHalkası: Mesh | null = null;
    if (modelli) {
      takımHalkası = new Mesh(takımHalkasıGeometrisi, takımHalkasıMalzemeleri[birim.takım]);
      takımHalkası.position.y = 0.015;
      takımHalkası.scale.setScalar(ölçü.halka);
      kök.add(takımHalkası);
    }

    const halka = new Mesh(halkaGeometrisi, seçimMalzemesi);
    halka.visible = false;
    halka.renderOrder = 1;
    halka.scale.setScalar(ölçü.halka);
    const çubuk = new CanÇubuğu(birim.takım, birim.tür === "köylü" ? 0.5 : 0.6);
    çubuk.grup.position.y = ölçü.çubukY;
    kök.add(halka, beden, çubuk.grup);
    this.grup.add(kök);

    const model: BirimModeli = {
      kök,
      beden,
      yükler,
      halka,
      çubuk,
      anahtar: this.modelAnahtarı(birim),
      y: this.harita.zeminYüksekliği(birim.x, birim.z),
      evre: birim.kimlik * 1.7,
      takım: birim.takım,
      kare: 0,
      ölüm: 0,
      canlı: modelli?.canlı ?? null,
      binici: modelli?.binici ?? null,
      takımHalkası,
      biriken: 0,
      atlı,
    };
    this.modeller.set(birim.kimlik, model);
    return model;
  }
}

function parça(geometri: BufferGeometry, malzeme: Material, x = 0, y = 0, z = 0): Mesh {
  const m = new Mesh(geometri, malzeme);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Ayakta duran bir kişi: takım renginde gövde ve baş. Atlı için yukarı taşınır. */
function kişi(takım: Takım, y = 0): Group {
  const g = new Group();
  g.position.y = y;
  g.add(parça(gövdeGeometrisi, takımMalzemeleri[takım]), parça(başGeometrisi, tenMalzemesi));
  return g;
}

/** At: gövde, dört bacak, boyun, baş ve yele. Burnu +z yönüne bakar. */
function at(malzeme: Material): Group {
  const g = new Group();
  g.add(parça(parçalar.atGövdesi, malzeme));
  for (const [x, z] of [
    [-0.08, 0.22],
    [0.08, 0.22],
    [-0.08, -0.22],
    [0.08, -0.22],
  ] as const) {
    g.add(parça(parçalar.atBacağı, malzeme, x, 0, z));
  }
  const boyun = parça(parçalar.atBoynu, malzeme, 0, 0.58, 0.3);
  boyun.rotation.x = 0.5;
  const baş = parça(parçalar.atBaşı, malzeme, 0, 0.7, 0.42);
  const yele = parça(parçalar.yele, yeleMalzemesi, 0, 0.6, 0.26);
  yele.rotation.x = 0.5;
  g.add(boyun, baş, yele);
  return g;
}

/** Kervanın takım renginde örtülü yük arabası; çeken hayvanın arkasında durur. */
function arabaEkle(beden: Group, takım: Takım): void {
  const kasa = parça(parçalar.kasa, ahşap, 0, 0, -0.32);
  kasa.scale.set(0.9, 1, 0.6);
  const örtü = parça(parçalar.örtü, takımMalzemeleri[takım], 0, 0.04, -0.32);
  örtü.scale.set(1.3, 1.3, 0.9);
  beden.add(kasa, örtü);
  for (const x of [-0.24, 0.24]) beden.add(parça(parçalar.tekerlek, koyuAhşap, x, 0.13, -0.32));
}

/** Köylünün sırtındaki yük modelleri; hepsi gizli başlar. */
function yükleriKur(beden: Group, y: number, z: number): Record<KaynakCinsi, Mesh> {
  const yükler = {} as Record<KaynakCinsi, Mesh>;
  for (const cins of Object.keys(yükModelleri) as KaynakCinsi[]) {
    const { geometri, malzeme } = yükModelleri[cins];
    const yük = parça(geometri, malzeme, 0, y, z);
    yük.visible = false;
    yükler[cins] = yük;
    beden.add(yük);
  }
  return yükler;
}

/** Binicinin kliplerinden çıkarılan ve gizlenen kemikler: bacaklar atın gövdesine girmesin. */
const BİNİCİ_BACAKLARI = /^(UpperLeg|Foot)[LR](_\d+)?$/;
/** Binicinin ayaklarının atın sırtına göre yeri; bacaklar gizlenince kalçası eyere oturur. */
const EYER = { y: 0.3, z: -0.04 };

/** Binicinin bacak kemiklerini sıfıra yakın küçültür; altındaki köşeler kalçada toplanır. */
function bacaklarıGizle(kök: Object3D): void {
  kök.traverse((nesne) => {
    if (nesne instanceof Bone && BİNİCİ_BACAKLARI.test(nesne.name)) nesne.scale.setScalar(0.001);
  });
}

/**
 * Biniciyi atın sırt kemiğine bağlar; at dörtnala kalktıkça binici de onunla
 * sallanır. Bağlama dinlenme duruşunda yapılır, konum korunur.
 */
function eyereOtur(at: CanlıÖrneği, binici: CanlıÖrneği): void {
  binici.kök.position.set(0, EYER.y, EYER.z);
  at.kök.add(binici.kök);
  at.kök.updateMatrixWorld(true);
  let sırt: Object3D | null = null;
  at.kök.traverse((nesne) => {
    if (!sırt && nesne instanceof Bone && /^Back(_\d+)?$/.test(nesne.name)) sırt = nesne;
  });
  if (sırt) (sırt as Object3D).attach(binici.kök);
}

/**
 * Paketteki modellerden birimin bedeni. Kişiler ve hayvanlar iskeletli,
 * animasyonludur; mancınık sabit modeldir. Model yoksa `null` döner ve yedek
 * şekil kurulur.
 */
function modelliBedenKur(birim: Birim): {
  beden: Group;
  yükler: Record<KaynakCinsi, Mesh> | null;
  canlı: CanlıÖrneği | null;
  binici: CanlıÖrneği | null;
} | null {
  const { tür, takım } = birim;
  const beden = new Group();
  switch (tür) {
    case "köylü":
    case "mızraklı":
    case "okçu":
    case "kılıçlı": {
      const canlı = canlıKopyası(tür);
      if (!canlı) return null;
      beden.add(canlı.kök);
      saldırıHızınıAyarla(canlı, birim);
      const yükler = tür === "köylü" ? yükleriKur(beden, 0.36, -0.13) : null;
      return { beden, yükler, canlı, binici: null };
    }
    case "bey": {
      if (!beyAtlıMı(birim)) {
        const canlı = canlıKopyası("kılıçlı");
        if (!canlı) return null;
        beden.add(canlı.kök);
        saldırıHızınıAyarla(canlı, birim);
        return { beden, yükler: null, canlı, binici: null };
      }
      const at = canlıKopyası("akAt");
      const binici = canlıKopyası("kılıçlı", BİNİCİ_BACAKLARI);
      if (!at || !binici) return null;
      bacaklarıGizle(binici.kök);
      eyereOtur(at, binici);
      saldırıHızınıAyarla(binici, birim);
      beden.add(at.kök);
      return { beden, yükler: null, canlı: at, binici };
    }
    case "atlı":
    case "şövalye": {
      const şövalye = tür === "şövalye";
      const at = canlıKopyası(şövalye ? "akAt" : "at");
      const binici = canlıKopyası(şövalye ? "kılıçlı" : "binici", BİNİCİ_BACAKLARI);
      if (!at || !binici) return null;
      bacaklarıGizle(binici.kök);
      eyereOtur(at, binici);
      saldırıHızınıAyarla(binici, birim);
      beden.add(at.kök);
      return { beden, yükler: null, canlı: at, binici };
    }
    case "kervan": {
      const eşek = canlıKopyası("eşek");
      if (!eşek) return null;
      eşek.kök.position.z = 0.3;
      beden.add(eşek.kök);
      arabaEkle(beden, takım);
      return { beden, yükler: null, canlı: eşek, binici: null };
    }
    case "mancınık": {
      const model = modelKopyası("mancınık", takım);
      if (!model) return null;
      beden.add(model);
      return { beden, yükler: null, canlı: null, binici: null };
    }
  }
}

/** Saldırı klibi iki darbe arasındaki süreye yayılır: her darbede bir kez savrulur. */
function saldırıHızınıAyarla(canlı: CanlıÖrneği, birim: Birim): void {
  const saldır = canlı.eylemler.saldır;
  if (!saldır) return;
  const süre = saldır.getClip().duration;
  saldır.timeScale = Math.min(2, Math.max(0.5, süre / birim.bilgi.aralık));
}

/** Bir birim türünün bedeni (hareket eden kısmı); köylüde sırttaki yükler de. */
function birimBedeniKur(
  tür: BirimTürü,
  takım: Takım,
  atlı = false,
): { beden: Group; yükler: Record<KaynakCinsi, Mesh> | null } {
  const beden = new Group();
  switch (tür) {
    case "bey": {
      const binici = kişi(takım, atlı ? 0.42 : 0);
      binici.add(parça(parçalar.kılıç, demir, 0.2, 0, 0.08));
      if (atlı) beden.add(at(atBeyazı), parça(parçalar.örtü, takımMalzemeleri[takım]));
      beden.add(binici);
      break;
    }
    case "köylü": {
      beden.add(
        kişi(takım),
        parça(şapkaKenarı, şapkaMalzemesi),
        parça(şapkaTepesi, şapkaMalzemesi),
      );
      // Sırtta, omuz hizasında taşınır.
      return { beden, yükler: yükleriKur(beden, 0.3, -0.2) };
    }
    case "mızraklı":
      beden.add(
        kişi(takım),
        parça(parçalar.miğfer, demir),
        parça(parçalar.mızrakSapı, ahşap, 0.2, 0, 0.05),
        parça(parçalar.mızrakUcu, demir, 0.2, 0, 0.05),
      );
      break;
    case "okçu": {
      const yay = parça(parçalar.yay, koyuAhşap, 0.2, 0.34, 0.08);
      beden.add(kişi(takım), parça(parçalar.başlık, başlıkYeşili), yay);
      break;
    }
    case "kılıçlı": {
      const kalkan = parça(parçalar.kalkan, takımMalzemeleri[takım], -0.2, 0.24, 0.06);
      beden.add(
        kişi(takım),
        parça(parçalar.miğfer, demir),
        parça(parçalar.kılıç, demir, 0.2, 0, 0.08),
        kalkan,
      );
      break;
    }
    case "atlı":
    case "şövalye": {
      const şövalye = tür === "şövalye";
      beden.add(at(şövalye ? atBeyazı : atKahvesi));
      if (şövalye) beden.add(parça(parçalar.örtü, takımMalzemeleri[takım]));
      const binici = kişi(takım, 0.42);
      binici.add(parça(parçalar.miğfer, demir));
      if (şövalye) binici.add(parça(parçalar.sorguç, takımMalzemeleri[takım]));
      binici.add(
        parça(parçalar.mızrakSapı, ahşap, 0.2, -0.1, 0.1),
        parça(parçalar.mızrakUcu, demir, 0.2, -0.1, 0.1),
      );
      beden.add(binici);
      break;
    }
    case "kervan": {
      // Önde çeken at, arkada takım renginde örtülü yük arabası.
      const çeken = at(atKahvesi);
      çeken.position.z = 0.32;
      çeken.scale.setScalar(0.85);
      beden.add(çeken);
      arabaEkle(beden, takım);
      break;
    }
    case "mancınık": {
      beden.add(parça(parçalar.kasa, ahşap));
      for (const [x, z] of [
        [-0.25, 0.28],
        [0.25, 0.28],
        [-0.25, -0.28],
        [0.25, -0.28],
      ] as const) {
        beden.add(parça(parçalar.tekerlek, koyuAhşap, x, 0.13, z));
      }
      beden.add(parça(parçalar.dayanak, koyuAhşap));
      const kol = parça(parçalar.kol, ahşap, 0, 0.6, 0.1);
      kol.rotation.x = -0.5;
      kol.add(parça(parçalar.kepçe, demir, 0, 0.05, -0.75));
      // Takım rengi küçük bir bayrakla gösterilir.
      beden.add(kol, parça(parçalar.kalkan, takımMalzemeleri[takım], 0.25, 0.32, -0.2));
      break;
    }
  }
  return { beden, yükler: null };
}

/** Bir açıyı hedef açıya en kısa yönden yaklaştırır. */
function açıYaklaştır(şimdiki: number, hedef: number, oran: number): number {
  let fark = hedef - şimdiki;
  fark = Math.atan2(Math.sin(fark), Math.cos(fark));
  return şimdiki + fark * Math.min(1, oran);
}
