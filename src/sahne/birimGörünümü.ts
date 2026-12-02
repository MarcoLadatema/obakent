import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  RingGeometry,
  type BufferGeometry,
} from "three";
import type { Birim, Takım } from "../birimler/birim";
import type { Harita } from "../dünya/harita";
import { KAYNAK_CİNSLERİ, type KaynakCinsi } from "../ekonomi/kaynak";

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
  yükler: Record<KaynakCinsi, Mesh>;
  halka: Mesh;
  /** Yumuşatılmış zemin yüksekliği; basamaklarda birim zıplamaz, süzülür. */
  y: number;
  /** Yürüme sallanmasının evresi; her birim farklı adımda başlar. */
  evre: number;
  takım: Takım;
  /** Modelin en son hangi karede bir birime eşlendiği; eşlenmeyen model ölmüş birimindir. */
  kare: number;
  /** Ölüm animasyonunda geçen süre. */
  ölüm: number;
}

/** Ölüm animasyonunun süreleri (saniye): önce devrilir, sonra toprağa gömülür. */
const DEVRİLME_SÜRESİ = 0.35;
const GÖMÜLME_BAŞI = 0.7;
const ÖLÜM_SÜRESİ = 1.5;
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
  private readonly havuz: Record<Takım, BirimModeli[]> = { 0: [], 1: [] };
  private kareNo = 0;

  constructor(private readonly harita: Harita) {
    this.grup.name = "birimler";
  }

  güncelle(
    birimler: readonly Birim[],
    seçililer: ReadonlySet<Birim>,
    dt: number,
    zaman: number,
  ): void {
    const kare = ++this.kareNo;
    for (const birim of birimler) {
      const model = this.modeller.get(birim.kimlik) ?? this.modelAl(birim);
      model.kare = kare;
      const zemin = this.harita.zeminYüksekliği(birim.x, birim.z);
      model.y += (zemin - model.y) * Math.min(1, dt * 12);

      const sallanma = birim.hareketEdiyorMu
        ? Math.abs(Math.sin(zaman * 11 + model.evre)) * 0.06
        : 0;
      model.kök.position.set(birim.x, model.y + sallanma, birim.z);
      model.kök.rotation.y = açıYaklaştır(model.kök.rotation.y, birim.yön, dt * 14);
      model.halka.visible = seçililer.has(birim);
      // Halka zıplamaz; hep zeminde kalır.
      model.halka.position.y = 0.02 - sallanma;

      // Çalışırken köylü ritmik biçimde öne eğilir: balta sallar, taş kırar, meyve toplar, çakar.
      const aşama = birim.görev?.aşama;
      const çalışıyor = aşama === "topluyor" || aşama === "kuruyor";
      const hedefEğim = çalışıyor ? Math.max(0, Math.sin(zaman * 7 + model.evre)) * 0.35 : 0;
      model.beden.rotation.x += (hedefEğim - model.beden.rotation.x) * Math.min(1, dt * 18);

      for (const cins of KAYNAK_CİNSLERİ) {
        model.yükler[cins].visible = birim.taşınan?.cins === cins && birim.taşınan.miktar > 0;
      }
    }

    // Bu karede hiçbir birime eşlenmeyen model, oyundan çıkmış (ölmüş) birimindir.
    if (this.modeller.size > birimler.length) {
      for (const [kimlik, model] of this.modeller) {
        if (model.kare === kare) continue;
        this.modeller.delete(kimlik);
        model.ölüm = 0;
        model.halka.visible = false;
        for (const cins of KAYNAK_CİNSLERİ) model.yükler[cins].visible = false;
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
      const devrilme = Math.min(1, model.ölüm / DEVRİLME_SÜRESİ);
      // Yavaş başlayıp hızlanan bir düşüş.
      model.beden.rotation.z = (Math.PI / 2) * devrilme * devrilme;
      const gömülme = Math.max(0, (model.ölüm - GÖMÜLME_BAŞI) / (ÖLÜM_SÜRESİ - GÖMÜLME_BAŞI));
      model.kök.position.y = model.y - GÖMÜLME_DERİNLİĞİ * Math.min(1, gömülme);
      if (model.ölüm < ÖLÜM_SÜRESİ) continue;
      model.kök.visible = false;
      this.ölenler.splice(i, 1);
      this.havuz[model.takım].push(model);
    }
  }

  /** Birime model verir: önce takımının havuzundan, havuz boşsa yeni kurar. */
  private modelAl(birim: Birim): BirimModeli {
    const model = this.havuz[birim.takım].pop();
    if (!model) return this.modelKur(birim);
    model.kök.visible = true;
    model.beden.rotation.set(0, 0, 0);
    model.y = this.harita.zeminYüksekliği(birim.x, birim.z);
    model.kök.position.set(birim.x, model.y, birim.z);
    model.evre = birim.kimlik * 1.7;
    this.modeller.set(birim.kimlik, model);
    return model;
  }

  private modelKur(birim: Birim): BirimModeli {
    const kök = new Group();
    const beden = new Group();
    const parçalar: Mesh[] = [
      new Mesh(gövdeGeometrisi, takımMalzemeleri[birim.takım]),
      new Mesh(başGeometrisi, tenMalzemesi),
      new Mesh(şapkaKenarı, şapkaMalzemesi),
      new Mesh(şapkaTepesi, şapkaMalzemesi),
    ];
    const yükler = {} as Record<KaynakCinsi, Mesh>;
    for (const cins of Object.keys(yükModelleri) as KaynakCinsi[]) {
      const { geometri, malzeme } = yükModelleri[cins];
      const yük = new Mesh(geometri, malzeme);
      // Sırtta, omuz hizasında taşınır.
      yük.position.set(0, 0.3, -0.2);
      yük.visible = false;
      yükler[cins] = yük;
      parçalar.push(yük);
    }
    for (const parça of parçalar) {
      parça.castShadow = true;
      parça.receiveShadow = true;
    }
    beden.add(...parçalar);

    const halka = new Mesh(halkaGeometrisi, seçimMalzemesi);
    halka.visible = false;
    halka.renderOrder = 1;
    kök.add(halka, beden);
    this.grup.add(kök);

    const model: BirimModeli = {
      kök,
      beden,
      yükler,
      halka,
      y: this.harita.zeminYüksekliği(birim.x, birim.z),
      evre: birim.kimlik * 1.7,
      takım: birim.takım,
      kare: 0,
      ölüm: 0,
    };
    this.modeller.set(birim.kimlik, model);
    return model;
  }
}

/** Bir açıyı hedef açıya en kısa yönden yaklaştırır. */
function açıYaklaştır(şimdiki: number, hedef: number, oran: number): number {
  let fark = hedef - şimdiki;
  fark = Math.atan2(Math.sin(fark), Math.cos(fark));
  return şimdiki + fark * Math.min(1, oran);
}
