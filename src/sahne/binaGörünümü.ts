import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  IcosahedronGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  ShapeGeometry,
  Shape,
  type BufferGeometry,
  Vector3,
  type Material,
} from "three";
import type { Bina, BinaTürü } from "../binalar/bina";
import type { Takım } from "../birimler/birim";
import type { Harita } from "../dünya/harita";
import { TAKIM_RENKLERİ } from "./birimGörünümü";

function malzeme(renk: string, ek: Partial<MeshStandardMaterial> = {}): MeshStandardMaterial {
  return Object.assign(
    new MeshStandardMaterial({ color: renk, roughness: 0.9, flatShading: true }),
    ek,
  );
}

const keçe = malzeme("#f3ead6");
const ahşap = malzeme("#8a5a3b");
const koyuAhşap = malzeme("#5e3b26");
const tahta = malzeme("#b07a4f");
const toprak = malzeme("#c9a46a");
const sürülmüşToprak = malzeme("#8f6a42");
const ekin = malzeme("#d9b44a");
const taşDuvar = malzeme("#a3a3ad");
const koyuDemir = malzeme("#4a4a52");
const alev = new MeshStandardMaterial({
  color: "#ffb347",
  emissive: "#ff7a1a",
  emissiveIntensity: 1.4,
  flatShading: true,
});
const takımMalzemeleri: Record<Takım, MeshStandardMaterial> = {
  0: malzeme(TAKIM_RENKLERİ[0]),
  1: malzeme(TAKIM_RENKLERİ[1]),
};
const takımBayrakları: Record<Takım, MeshStandardMaterial> = {
  0: malzeme(TAKIM_RENKLERİ[0], { side: DoubleSide }),
  1: malzeme(TAKIM_RENKLERİ[1], { side: DoubleSide }),
};
const seçimMalzemesi = new MeshBasicMaterial({
  color: "#b8ff6a",
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
});

/** Üçgen bayrak bezi; direğin tepesinden sağa doğru açılır. */
function bayrakGeometrisi(boy: number): BufferGeometry {
  const biçim = new Shape();
  biçim.moveTo(0, 0);
  biçim.lineTo(boy, -boy * 0.3);
  biçim.lineTo(0, -boy * 0.6);
  biçim.closePath();
  return new ShapeGeometry(biçim);
}

const geometriler = {
  // Oba
  zemin: new CylinderGeometry(1.45, 1.52, 0.06, 14).translate(0, 0.03, 0),
  duvar: new CylinderGeometry(0.95, 1.0, 0.55, 14).translate(0, 0.335, 0),
  bant: new CylinderGeometry(1.01, 1.01, 0.09, 14).translate(0, 0.52, 0),
  çatı: new ConeGeometry(1.14, 0.62, 14).translate(0, 0.92, 0),
  tepe: new CylinderGeometry(0.14, 0.16, 0.08, 10).translate(0, 1.25, 0),
  kapı: new BoxGeometry(0.34, 0.4, 0.06).translate(0, 0.26, 0.97),
  odun: new BoxGeometry(0.34, 0.07, 0.07),
  alev: new ConeGeometry(0.09, 0.26, 6).translate(0, 0.13, 0),
  direk: new CylinderGeometry(0.025, 0.03, 1.7, 6).translate(0, 0.85, 0),
  büyükBayrak: bayrakGeometrisi(0.5).translate(0, 1.65, 0),
  küçükDirek: new CylinderGeometry(0.02, 0.02, 0.7, 6).translate(0, 0.35, 0),
  küçükBayrak: bayrakGeometrisi(0.3).translate(0, 0.68, 0),
  // Çadır
  çadırZemini: new CylinderGeometry(0.9, 0.95, 0.05, 12).translate(0, 0.025, 0),
  çadırGövdesi: new ConeGeometry(0.72, 1.0, 9).translate(0, 0.53, 0),
  çadırTepesi: new ConeGeometry(0.33, 0.46, 9).translate(0, 0.8, 0),
  çadırDireği: new CylinderGeometry(0.025, 0.025, 0.28, 6).translate(0, 1.1, 0),
  çadırKapısı: new BoxGeometry(0.26, 0.36, 0.04).translate(0, 0.18, 0),
  // Ambar
  ambarZemini: new BoxGeometry(1.8, 0.05, 1.8).translate(0, 0.025, 0),
  ambarDuvarı: new BoxGeometry(1.36, 0.58, 1.1).translate(0, 0.34, 0),
  ambarÇatısı: new CylinderGeometry(0.82, 0.82, 1.56, 3, 1, false, Math.PI / 2)
    .rotateZ(Math.PI / 2)
    .scale(1, 0.62, 1)
    .translate(0, 0.88, 0),
  ambarKapısı: new BoxGeometry(0.34, 0.42, 0.05).translate(0, 0.26, 0.56),
  kütük: new CylinderGeometry(0.09, 0.09, 0.62, 7).rotateZ(Math.PI / 2),
  çuval: new DodecahedronGeometry(0.15, 0).scale(1, 0.8, 1),
  // Tarla
  tarlaZemini: new BoxGeometry(2.86, 0.06, 2.86).translate(0, 0.03, 0),
  ekinSırası: new BoxGeometry(2.5, 0.26, 0.24).translate(0, 0.13, 0),
  // Değirmen
  değirmenZemini: new BoxGeometry(1.8, 0.05, 1.8).translate(0, 0.025, 0),
  değirmenGövdesi: new CylinderGeometry(0.48, 0.6, 1.0, 10).translate(0, 0.55, 0),
  değirmenÇatısı: new ConeGeometry(0.62, 0.5, 10).translate(0, 1.3, 0),
  değirmenKapısı: new BoxGeometry(0.26, 0.38, 0.05).translate(0, 0.24, 0.58),
  kanat: new BoxGeometry(0.14, 0.72, 0.03).translate(0, 0.42, 0),
  göbek: new CylinderGeometry(0.07, 0.07, 0.12, 8).rotateX(Math.PI / 2),
  // Demirci
  demirciZemini: new BoxGeometry(1.8, 0.05, 1.8).translate(0, 0.025, 0),
  demirciDuvarı: new BoxGeometry(1.3, 0.62, 1.0).translate(0, 0.36, -0.15),
  demirciÇatısı: new CylinderGeometry(0.76, 0.76, 1.44, 3, 1, false, Math.PI / 2)
    .rotateZ(Math.PI / 2)
    .scale(1, 0.55, 0.9)
    .translate(0, 0.86, -0.15),
  baca: new BoxGeometry(0.26, 0.7, 0.26).translate(0, 0.35, 0),
  ocak: new BoxGeometry(0.34, 0.2, 0.06).translate(0, 0.2, 0.36),
  örsGövdesi: new BoxGeometry(0.12, 0.16, 0.12).translate(0, 0.08, 0),
  örsTepesi: new BoxGeometry(0.34, 0.08, 0.14).translate(0, 0.2, 0),
  // Temel
  kazık: new BoxGeometry(0.07, 0.26, 0.07).translate(0, 0.13, 0),
};

/** Seçim halkası binanın boyuna göre büyür. */
const halkaGeometrileri = new Map<number, BufferGeometry>();
function halkaGeometrisi(boyut: number): BufferGeometry {
  let g = halkaGeometrileri.get(boyut);
  if (!g) {
    const iç = boyut * 0.57;
    g = new RingGeometry(iç, iç + 0.14, 44).rotateX(-Math.PI / 2);
    halkaGeometrileri.set(boyut, g);
  }
  return g;
}

/** Temelin toprak zemini; boyuta göre önbellekte tutulur. */
const temelGeometrileri = new Map<number, BufferGeometry>();
function temelGeometrisi(boyut: number): BufferGeometry {
  let g = temelGeometrileri.get(boyut);
  if (!g) {
    g = new BoxGeometry(boyut - 0.1, 0.04, boyut - 0.1).translate(0, 0.02, 0);
    temelGeometrileri.set(boyut, g);
  }
  return g;
}

function parça(geometri: BufferGeometry, malz: Material, gölge = true): Mesh {
  const m = new Mesh(geometri, malz);
  m.castShadow = gölge;
  m.receiveShadow = true;
  return m;
}

/** Bir binanın kendisi: konumsuz, durumsuz. Hayalet de aynı modeli kullanır. */
export interface BinaGövdesi {
  kök: Group;
  /** Obanın ya da demircinin ateşi; titreme animasyonu için. */
  alev: Mesh | null;
  /** Tarlanın ekinleri; yiyecek azaldıkça kısalır. */
  ekin: Group | null;
  /** Değirmenin dönen kanatları. */
  pervane: Group | null;
}

/** Binanın modelini kurar; merkezi orijinde, kapısı +z yönüne bakar. */
export function binaGövdesiKur(tür: BinaTürü, takım: Takım): BinaGövdesi {
  const kök = new Group();
  switch (tür) {
    case "oba": {
      kök.add(
        parça(geometriler.zemin, toprak, false),
        parça(geometriler.duvar, keçe),
        parça(geometriler.bant, ahşap),
        parça(geometriler.çatı, takımMalzemeleri[takım]),
        parça(geometriler.tepe, ahşap),
        parça(geometriler.kapı, ahşap),
      );
      // Kapının önünde küçük bir ateş: iki çapraz odun ve titreyen bir alev.
      const ateş = new Group();
      ateş.position.set(0.75, 0.06, 1.15);
      const odun1 = parça(geometriler.odun, ahşap);
      const odun2 = parça(geometriler.odun, ahşap);
      odun1.rotation.y = Math.PI / 4;
      odun2.rotation.y = -Math.PI / 4;
      const alevParçası = parça(geometriler.alev, alev, false);
      ateş.add(odun1, odun2, alevParçası);
      kök.add(ateş);

      const bayrak = new Group();
      bayrak.position.set(-1.05, 0.06, -0.55);
      bayrak.add(
        parça(geometriler.direk, ahşap),
        parça(geometriler.büyükBayrak, takımBayrakları[takım]),
      );
      kök.add(bayrak);
      return { kök, alev: alevParçası, ekin: null, pervane: null };
    }

    case "çadır": {
      const kapı = parça(geometriler.çadırKapısı, koyuAhşap);
      // Kapı çadırın eğik yüzüne yaslanır.
      kapı.position.set(0, 0.03, 0.56);
      kapı.rotation.x = -0.62;
      kök.add(
        parça(geometriler.çadırZemini, toprak, false),
        parça(geometriler.çadırGövdesi, keçe),
        parça(geometriler.çadırTepesi, takımMalzemeleri[takım]),
        parça(geometriler.çadırDireği, ahşap),
        kapı,
      );
      return { kök, alev: null, ekin: null, pervane: null };
    }

    case "ambar": {
      kök.add(
        parça(geometriler.ambarZemini, toprak, false),
        parça(geometriler.ambarDuvarı, tahta),
        parça(geometriler.ambarÇatısı, ahşap),
        parça(geometriler.ambarKapısı, koyuAhşap),
      );
      // Yanında üst üste kütükler ve bir çuval.
      for (const [y, z] of [
        [0.14, 0.62],
        [0.14, 0.8],
        [0.3, 0.71],
      ] as const) {
        const kütük = parça(geometriler.kütük, ahşap);
        kütük.position.set(-0.5, y, z);
        kök.add(kütük);
      }
      const çuval = parça(geometriler.çuval, keçe);
      çuval.position.set(0.55, 0.14, 0.72);
      kök.add(çuval);

      const bayrak = new Group();
      bayrak.position.set(0.72, 0.05, -0.58);
      bayrak.add(
        parça(geometriler.küçükDirek, ahşap),
        parça(geometriler.küçükBayrak, takımBayrakları[takım]),
      );
      kök.add(bayrak);
      return { kök, alev: null, ekin: null, pervane: null };
    }

    case "tarla": {
      kök.add(parça(geometriler.tarlaZemini, sürülmüşToprak, false));
      const ekinler = new Group();
      for (let i = 0; i < 5; i++) {
        const sıra = parça(geometriler.ekinSırası, ekin);
        sıra.position.z = -1.0 + i * 0.5;
        ekinler.add(sıra);
      }
      kök.add(ekinler);
      const bayrak = new Group();
      bayrak.position.set(1.3, 0.05, -1.3);
      bayrak.add(
        parça(geometriler.küçükDirek, ahşap),
        parça(geometriler.küçükBayrak, takımBayrakları[takım]),
      );
      kök.add(bayrak);
      return { kök, alev: null, ekin: ekinler, pervane: null };
    }

    case "değirmen": {
      kök.add(
        parça(geometriler.değirmenZemini, toprak, false),
        parça(geometriler.değirmenGövdesi, keçe),
        parça(geometriler.değirmenÇatısı, takımMalzemeleri[takım]),
        parça(geometriler.değirmenKapısı, koyuAhşap),
      );
      const pervane = new Group();
      pervane.position.set(0, 1.05, 0.62);
      pervane.add(parça(geometriler.göbek, koyuAhşap));
      for (let i = 0; i < 4; i++) {
        const kanat = parça(geometriler.kanat, tahta);
        kanat.rotation.z = (i * Math.PI) / 2;
        pervane.add(kanat);
      }
      kök.add(pervane);
      const çuval = parça(geometriler.çuval, keçe);
      çuval.position.set(-0.6, 0.14, 0.65);
      kök.add(çuval);
      return { kök, alev: null, ekin: null, pervane };
    }

    case "demirci": {
      kök.add(
        parça(geometriler.demirciZemini, toprak, false),
        parça(geometriler.demirciDuvarı, taşDuvar),
        parça(geometriler.demirciÇatısı, koyuAhşap),
      );
      const baca = parça(geometriler.baca, taşDuvar);
      baca.position.set(0.45, 0.75, -0.45);
      const ocak = parça(geometriler.ocak, alev, false);
      ocak.position.set(-0.3, 0, 0);
      const örs = new Group();
      örs.position.set(0.35, 0.05, 0.6);
      örs.add(parça(geometriler.örsGövdesi, koyuDemir), parça(geometriler.örsTepesi, koyuDemir));
      kök.add(baca, ocak, örs);
      const bayrak = new Group();
      bayrak.position.set(-0.72, 0.05, 0.62);
      bayrak.add(
        parça(geometriler.küçükDirek, ahşap),
        parça(geometriler.küçükBayrak, takımBayrakları[takım]),
      );
      kök.add(bayrak);
      return { kök, alev: ocak, ekin: null, pervane: null };
    }
  }
}

/** Temelin köşe kazıkları ve toprağı; bina bitince gizlenir. */
function temelKur(boyut: number): Group {
  const temel = new Group();
  temel.add(parça(temelGeometrisi(boyut), toprak, false));
  const yarı = boyut / 2 - 0.12;
  for (const [x, z] of [
    [-yarı, -yarı],
    [yarı, -yarı],
    [-yarı, yarı],
    [yarı, yarı],
  ] as const) {
    const kazık = parça(geometriler.kazık, ahşap);
    kazık.position.set(x, 0, z);
    temel.add(kazık);
  }
  return temel;
}

interface BinaModeli {
  kök: Group;
  gövde: Group;
  alev: Mesh | null;
  ekin: Group | null;
  pervane: Group | null;
  temel: Group;
  halka: Mesh;
  toplanmaBayrağı: Group;
  /** Havuz anahtarı: aynı tür ve takımın modelleri birbirinin yerine kullanılır. */
  anahtar: string;
  /** Modelin en son hangi karede bir binaya eşlendiği; eşlenmeyen model yıkılmış binanındır. */
  kare: number;
  /** Yıkılma animasyonunda geçen süre. */
  yıkım: number;
  /** Yıkılırken gövdenin başlangıçtaki boyu (yarım temel daha kısa başlar). */
  yıkımBoyu: number;
  /** Binanın bulunduğu zemin noktası; sallanma bunun çevresinde olur. */
  yer: Vector3;
  boyut: number;
}

/** Yıkılma animasyonu süresi (saniye): bina sallanır, yana yatarak çöker, toz kalkar. */
const YIKIM_SÜRESİ = 1.1;
/** Toz bulutu parçalarının ömrü ve havuz boyu; parçalar açılışta bir kez kurulur. */
const TOZ_ÖMRÜ = 1.2;
const TOZ_HAVUZU = 48;
const BİNA_BAŞINA_TOZ = 10;

interface Toz {
  parça: Mesh;
  malzeme: MeshStandardMaterial;
  yaş: number;
  hız: Vector3;
}

const tozGeometrisi = new IcosahedronGeometry(0.22, 0);

/**
 * Binaların üç boyutlu modelleri. Temel, kurulurken yerden yükselir.
 *
 * Model oluşturup silmek yerine havuz kullanılır: yıkılan ya da iptal edilen
 * binanın modeli çöküş animasyonundan sonra gizlenip tür ve takımına göre
 * havuza döner; aynı türden yeni bina önce havuzdan model alır. Toz
 * parçaları da açılışta kurulmuş sabit bir havuzdan gelir.
 */
export class BinaGörünümü {
  readonly grup = new Group();
  private readonly modeller = new Map<number, BinaModeli>();
  private readonly yıkılanlar: BinaModeli[] = [];
  private readonly havuz = new Map<string, BinaModeli[]>();
  private readonly tozlar: Toz[] = [];
  private kareNo = 0;

  constructor(private readonly harita: Harita) {
    this.grup.name = "binalar";
    for (let i = 0; i < TOZ_HAVUZU; i++) {
      const tozMalzemesi = malzeme("#d8c7a4", { transparent: true, depthWrite: false });
      const tozParçası = new Mesh(tozGeometrisi, tozMalzemesi);
      tozParçası.visible = false;
      this.grup.add(tozParçası);
      this.tozlar.push({
        parça: tozParçası,
        malzeme: tozMalzemesi,
        yaş: TOZ_ÖMRÜ,
        hız: new Vector3(),
      });
    }
  }

  güncelle(binalar: readonly Bina[], seçili: Bina | null, zaman: number, dt: number): void {
    const kare = ++this.kareNo;
    for (const bina of binalar) {
      const model = this.modeller.get(bina.kimlik) ?? this.modelAl(bina);
      model.kare = kare;
      if (model.alev) {
        // Ateş titrer; her obanın ateşi farklı evrede yanar.
        const titreme =
          1 + Math.sin(zaman * 13 + bina.kimlik) * 0.12 + Math.sin(zaman * 7.3) * 0.08;
        model.alev.scale.set(1, titreme, 1);
        model.alev.visible = bina.tamamlandı;
      }
      // Kurulan bina yerden yükselir; boyu ilerlemeyle büyür. Hiç kurulmamış
      // temelde yalnızca toprak ve kazıklar görünür.
      if (model.ekin && bina.tamamlandı) {
        const oran = bina.kalanYiyecek / (bina.bilgi.tarlaYiyeceği ?? 1);
        model.ekin.scale.y = 0.15 + 0.85 * oran;
      }
      if (model.pervane && bina.tamamlandı) model.pervane.rotation.z = -zaman * 1.4;
      model.gövde.visible = bina.ilerleme > 0;
      model.gövde.scale.y = bina.tamamlandı ? 1 : 0.15 + 0.85 * bina.ilerleme;
      model.temel.visible = !bina.tamamlandı;

      const seçiliMi = bina === seçili;
      model.halka.visible = seçiliMi;
      const nokta = bina.toplanmaNoktası;
      model.toplanmaBayrağı.visible = seçiliMi && nokta !== null;
      if (nokta) {
        model.toplanmaBayrağı.position.set(
          nokta.x + 0.5,
          this.harita.zeminYüksekliği(nokta.x + 0.5, nokta.z + 0.5),
          nokta.z + 0.5,
        );
      }
    }

    // Bu karede hiçbir binaya eşlenmeyen model, yıkılan ya da iptal edilen binanındır.
    if (this.modeller.size > binalar.length) {
      for (const [kimlik, model] of this.modeller) {
        if (model.kare === kare) continue;
        this.modeller.delete(kimlik);
        this.yıkımıBaşlat(model);
      }
    }
    this.yıkımlarıOynat(dt);
    this.tozlarıOynat(dt);
  }

  private yıkımıBaşlat(model: BinaModeli): void {
    model.yıkım = 0;
    model.yıkımBoyu = model.gövde.visible ? model.gövde.scale.y : 0;
    model.halka.visible = false;
    model.toplanmaBayrağı.visible = false;
    model.temel.visible = false;
    if (model.alev) model.alev.visible = false;
    this.yıkılanlar.push(model);
    this.tozKaldır(model.yer, model.boyut, model.yıkımBoyu > 0 ? BİNA_BAŞINA_TOZ : 4);
  }

  /** Sallanma, yana yatma ve çökme; biten model gizlenip havuza döner. */
  private yıkımlarıOynat(dt: number): void {
    for (let i = this.yıkılanlar.length - 1; i >= 0; i--) {
      const model = this.yıkılanlar[i]!;
      model.yıkım += dt;
      const t = Math.min(1, model.yıkım / YIKIM_SÜRESİ);
      // Çöküş yavaş başlar, sonra hızlanır.
      const çöküş = t * t;
      model.gövde.scale.y = Math.max(0.001, model.yıkımBoyu * (1 - çöküş));
      model.gövde.rotation.z = 0.25 * çöküş;
      const sarsıntı = (1 - t) * 0.06;
      model.kök.position.set(
        model.yer.x + Math.sin(model.yıkım * 47) * sarsıntı,
        model.yer.y,
        model.yer.z + Math.cos(model.yıkım * 39) * sarsıntı,
      );
      if (t < 1) continue;
      model.kök.visible = false;
      this.yıkılanlar.splice(i, 1);
      const liste = this.havuz.get(model.anahtar) ?? [];
      liste.push(model);
      this.havuz.set(model.anahtar, liste);
    }
  }

  /** Bina alanının çevresinden yükselip dağılan toz; parçalar havuzdan alınır. */
  private tozKaldır(yer: Vector3, boyut: number, adet: number): void {
    for (let k = 0; k < adet; k++) {
      // En eski (ya da boştaki) parça yeniden kullanılır.
      let toz = this.tozlar[0]!;
      for (const aday of this.tozlar) if (aday.yaş > toz.yaş) toz = aday;
      const açı = (k / adet) * Math.PI * 2 + Math.random() * 0.4;
      const yarıçap = boyut * 0.4;
      toz.yaş = 0;
      toz.parça.position.set(
        yer.x + Math.cos(açı) * yarıçap,
        yer.y + 0.15,
        yer.z + Math.sin(açı) * yarıçap,
      );
      toz.hız.set(Math.cos(açı) * 0.6, 0.5 + Math.random() * 0.3, Math.sin(açı) * 0.6);
      toz.parça.visible = true;
    }
  }

  private tozlarıOynat(dt: number): void {
    for (const toz of this.tozlar) {
      if (!toz.parça.visible) continue;
      toz.yaş += dt;
      const t = toz.yaş / TOZ_ÖMRÜ;
      if (t >= 1) {
        toz.parça.visible = false;
        continue;
      }
      toz.parça.position.addScaledVector(toz.hız, dt);
      toz.parça.scale.setScalar(0.6 + t * 1.2);
      toz.malzeme.opacity = 0.75 * (1 - t);
    }
  }

  /** Binaya model verir: önce havuzdan, havuz boşsa yeni kurar. */
  private modelAl(bina: Bina): BinaModeli {
    const model = this.havuz.get(havuzAnahtarı(bina))?.pop() ?? this.modelKur(bina);
    const { x, z } = bina.merkez;
    model.yer.set(x, this.harita.zeminYüksekliği(x, z), z);
    model.kök.position.copy(model.yer);
    model.kök.rotation.y = binaYönü(this.harita, bina.merkez);
    model.kök.visible = true;
    model.gövde.rotation.z = 0;
    this.modeller.set(bina.kimlik, model);
    return model;
  }

  private modelKur(bina: Bina): BinaModeli {
    const kök = new Group();
    const { kök: gövde, alev, ekin, pervane } = binaGövdesiKur(bina.tür, bina.takım);
    const temel = temelKur(bina.boyut);
    const halka = new Mesh(halkaGeometrisi(bina.boyut), seçimMalzemesi);
    halka.position.y = 0.08;
    halka.visible = false;
    halka.renderOrder = 1;
    kök.add(gövde, temel, halka);
    this.grup.add(kök);

    const toplanmaBayrağı = new Group();
    toplanmaBayrağı.add(
      parça(geometriler.küçükDirek, ahşap),
      parça(geometriler.küçükBayrak, takımBayrakları[bina.takım]),
    );
    toplanmaBayrağı.visible = false;
    this.grup.add(toplanmaBayrağı);

    return {
      kök,
      gövde,
      alev,
      ekin,
      pervane,
      temel,
      halka,
      toplanmaBayrağı,
      anahtar: havuzAnahtarı(bina),
      kare: 0,
      yıkım: 0,
      yıkımBoyu: 0,
      yer: new Vector3(),
      boyut: bina.boyut,
    };
  }
}

function havuzAnahtarı(bina: Bina): string {
  return `${bina.tür}:${bina.takım}`;
}

/** Binaların kapısı harita ortasına, yani karşı tarafa bakar. */
export function binaYönü(harita: Harita, merkez: { x: number; z: number }): number {
  return Math.atan2(harita.genişlik / 2 - merkez.x, harita.derinlik / 2 - merkez.z);
}
