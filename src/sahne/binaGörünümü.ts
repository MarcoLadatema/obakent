import { halkaZemini } from "./halkaZemini";
import { alanınZeminRengi } from "./araziRengi";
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
  Box3,
  ShapeGeometry,
  Shape,
  type BufferGeometry,
  Vector3,
  type Material,
} from "three";
import { BİNA_BİLGİSİ, duvarMı, type Bina, type BinaTürü } from "../binalar/bina";
import type { Takım } from "../birimler/birim";
import type { Harita } from "../dünya/harita";
import { TAKIM_RENKLERİ } from "./birimGörünümü";
import { CanÇubuğu, ÇUBUK_GÖRÜNME_SÜRESİ } from "./canÇubuğu";
import { MODEL_KAYNAKLARI, type ModelAdı } from "./modelListesi";
import { modelKopyası, modelParçaları } from "./modeller";

/**
 * Binanın görünüş dönemi: 0 Taş ve Tunç Çağları, 1 Demir ve Orta Çağ.
 * Taraf Demir Çağı'na geçince binaları ikinci dönemin modeline döner.
 */
export type Dönem = 0 | 1;

/** Birden çok modeli olan binalar; hangisinin çizileceği kimliğe göre seçilir. */
const ÇEŞİT_SAYISI: Partial<Record<BinaTürü, number>> = { çadır: 3 };

/** Binanın çeşidi: aynı türden yan yana binalar birbirinden ayrılsın diye. */
function binaÇeşidi(bina: Bina): number {
  // Duvar ailesinin çeşidi malzemesidir: 0 tahta, 1 taş.
  if (duvarMı(bina.tür)) return bina.taşMı ? 1 : 0;
  const adet = ÇEŞİT_SAYISI[bina.tür];
  // Yedek şekillerin tek çeşidi vardır; havuz da çeşide bölünmez.
  if (!adet || !modelParçaları(`${bina.tür}.0.0` as ModelAdı)) return 0;
  return bina.kimlik % adet;
}

/** Binanın paket modelinin adı; dönemin modeli yoksa öbür dönemin. Model yoksa `null`. */
function binaModelAdı(tür: BinaTürü, dönem: Dönem, çeşit: number): ModelAdı | null {
  for (const d of [dönem, 1 - dönem]) {
    for (const ad of [`${tür}.${d}.${çeşit}`, `${tür}.${d}`]) {
      if (ad in MODEL_KAYNAKLARI && modelParçaları(ad as ModelAdı)) return ad as ModelAdı;
    }
  }
  return null;
}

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
/**
 * Basamaklı zeminde binanın altındaki kaide. Rengi bina kurulurken altındaki
 * baskın zeminden gelir (`alanınZeminRengi`); her modelin kendi kopyası vardır.
 */
const kaideMalzemesi = malzeme("#8ccf65");
/** Birim boyda kaide kutusu; üst yüzü y = 0'da, aşağı doğru uzar. Binaya göre ölçeklenir. */
const kaideGeometrisi = new BoxGeometry(1, 1, 1).translate(0, -0.5, 0);
const sürülmüşToprak = malzeme("#8f6a42");
const ekin = malzeme("#d9b44a");
const taşDuvar = malzeme("#a3a3ad");
const koyuDemir = malzeme("#4a4a52");
const koyuTaş = malzeme("#8a8a94");
const saman = malzeme("#e2c46a");
const hedefBeyazı = malzeme("#f3ead6");
const hedefKırmızısı = malzeme("#c0392b");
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
  // Kışla
  kışlaZemini: new BoxGeometry(2.86, 0.05, 2.86).translate(0, 0.025, 0),
  kışlaGövdesi: new BoxGeometry(2.2, 0.7, 1.5).translate(0, 0.4, -0.3),
  kışlaÇatısı: new CylinderGeometry(0.95, 0.95, 2.34, 3, 1, false, Math.PI / 2)
    .rotateZ(Math.PI / 2)
    .scale(1, 0.55, 0.85)
    .translate(0, 1.02, -0.3),
  kışlaKapısı: new BoxGeometry(0.42, 0.5, 0.05).translate(0, 0.3, 0.46),
  mızrak: new CylinderGeometry(0.02, 0.02, 0.9, 5).translate(0, 0.45, 0),
  mızrakUcu: new ConeGeometry(0.045, 0.12, 5).translate(0, 0.95, 0),
  // Atış alanı
  atölye: new BoxGeometry(1.3, 0.6, 0.9).translate(0, 0.35, 0),
  hedef: new CylinderGeometry(0.32, 0.32, 0.06, 14).rotateX(Math.PI / 2),
  hedefİçi: new CylinderGeometry(0.13, 0.13, 0.07, 10).rotateX(Math.PI / 2),
  hedefAyağı: new BoxGeometry(0.06, 0.55, 0.06).translate(0, 0.27, 0),
  çitDireği: new BoxGeometry(0.06, 0.3, 0.06).translate(0, 0.15, 0),
  çitTahtası: new BoxGeometry(1, 0.04, 0.03),
  // Ahır
  ahırGövdesi: new BoxGeometry(2.3, 0.65, 1.3).translate(0, 0.37, -0.5),
  ahırÇatısı: new CylinderGeometry(0.85, 0.85, 2.44, 3, 1, false, Math.PI / 2)
    .rotateZ(Math.PI / 2)
    .scale(1, 0.5, 0.85)
    .translate(0, 0.94, -0.5),
  balya: new BoxGeometry(0.34, 0.22, 0.24).translate(0, 0.11, 0),
  // Duvar ailesi: ortada bir direk, komşu duvara uzanan kollar. Kol +x yönüne
  // kurulur, dönerek öbür yönlere bakar; yan yana parçaların kolları birleşir.
  taşDireği: new BoxGeometry(0.56, 0.86, 0.56).translate(0, 0.43, 0),
  taşKolu: new BoxGeometry(0.5, 0.7, 0.44).translate(0.25, 0.35, 0),
  taşKoluDişi: new BoxGeometry(0.16, 0.14, 0.44).translate(0.34, 0.77, 0),
  tahtaDireği: new BoxGeometry(0.22, 0.86, 0.22).translate(0, 0.43, 0),
  tahtaKolu: new BoxGeometry(0.5, 0.6, 0.3).translate(0.25, 0.3, 0),
  kazıkUcu: new ConeGeometry(0.1, 0.2, 4).translate(0, 0.7, 0),
  kapıKanadı: new BoxGeometry(0.32, 0.56, 0.12).translate(0, 0.28, 0),
  kapıDireği: new BoxGeometry(0.18, 0.95, 0.5).translate(0, 0.475, 0),
  duvarKulesi: new BoxGeometry(0.92, 1.6, 0.92).translate(0, 0.8, 0),
  duvarKulesiTepesi: new BoxGeometry(1.06, 0.14, 1.06).translate(0, 1.67, 0),
  duvarKulesiDişi: new BoxGeometry(0.2, 0.2, 0.2).translate(0, 1.84, 0),
  // Gözcü kulesi
  kuleGövdesi: new CylinderGeometry(0.3, 0.38, 1.5, 8).translate(0, 0.75, 0),
  kuleTepesi: new BoxGeometry(0.86, 0.14, 0.86).translate(0, 1.55, 0),
  mazgal: new BoxGeometry(0.16, 0.16, 0.16).translate(0, 1.7, 0),
  // Kale
  kaleZemini: new BoxGeometry(3.86, 0.05, 3.86).translate(0, 0.025, 0),
  kaleDuvarı: new BoxGeometry(3.0, 0.85, 3.0).translate(0, 0.45, 0),
  kaleKulesi: new CylinderGeometry(0.42, 0.46, 1.3, 8).translate(0, 0.65, 0),
  kuleÇatısı: new ConeGeometry(0.5, 0.5, 8).translate(0, 1.55, 0),
  kaleBurcu: new BoxGeometry(1.3, 1.5, 1.3).translate(0, 0.8, 0),
  kaleKapısı: new BoxGeometry(0.55, 0.6, 0.06).translate(0, 0.32, 1.51),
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
  /**
   * Duvarın +x, -x, +z, -z yönündeki kolları; komşu duvar varsa görünür.
   * Kapıda iki yana açılan kanatların grubu tek öğedir ve çizginin yönüne döner.
   */
  kollar?: Group[];
}

/**
 * Paketteki modelden bina gövdesi. Takım rengi modelin vurgu malzemesindedir;
 * vurgusu olmayan modele köşesine takım bayrağı dikilir. Model yoksa `null`.
 */
function modelliGövde(
  tür: BinaTürü,
  takım: Takım,
  dönem: Dönem,
  çeşit: number,
): BinaGövdesi | null {
  if (duvarMı(tür)) return duvarModeli(tür, takım, çeşit === 1);
  const kök = new Group();
  if (tür === "tarla") {
    const toprak = modelKopyası("tarla.toprak", takım);
    const ekin = modelKopyası("tarla.ekin", takım);
    if (!toprak || !ekin) return null;
    toprak.traverse((nesne) => (nesne.castShadow = false));
    const köşe = BİNA_BİLGİSİ.tarla.boyut / 2 - 0.2;
    // Toprakta da buğdayda da takım rengi yoktur; tarlanın sahibini bayrak gösterir.
    kök.add(toprak, ekin, bayrakKur(takım, köşe, köşe));
    return { kök, alev: null, ekin, pervane: null };
  }
  const ad = binaModelAdı(tür, dönem, çeşit);
  const model = ad && modelKopyası(ad, takım);
  if (!ad || !model) return null;
  kök.add(model);
  if (!modelParçaları(ad)!.some((p) => p.takımRengi)) {
    const köşe = BİNA_BİLGİSİ[tür].boyut / 2 - 0.2;
    kök.add(bayrakKur(takım, köşe, köşe));
  }
  return { kök, alev: null, ekin: null, pervane: null };
}

/**
 * Paketteki modelden duvar, kapı ya da kule. Duvarın düz kesiti kollara
 * bölünür: dört yarım kol (+x, -x, +z, -z) ve iki tam kesit (x, z). İki yanı
 * da dolu parçada yarımlar yerine tam kesit görünür; tek ağ çizilir.
 */
function duvarModeli(tür: BinaTürü, takım: Takım, taş: boolean): BinaGövdesi | null {
  const ad = `${tür}.${taş ? "taş" : "tahta"}` as ModelAdı;
  if (!modelParçaları(ad)) return null;
  const kök = new Group();
  const boş = { alev: null, ekin: null, pervane: null };
  if (tür === "kule") {
    kök.add(modelKopyası(ad, takım)!);
    if (!modelParçaları(ad)!.some((p) => p.takımRengi)) {
      const bayrak = bayrakKur(takım, 0, 0);
      bayrak.position.y = new Box3().setFromObject(kök).max.y;
      kök.add(bayrak);
    }
    return { kök, ...boş, kollar: [] };
  }
  if (tür === "kapı") {
    const kapı = new Group();
    kapı.add(modelKopyası(ad, takım)!);
    if (!modelParçaları(ad)!.some((p) => p.takımRengi)) kapı.add(bayrakKur(takım, 0.5, 0));
    kök.add(kapı);
    return { kök, ...boş, kollar: [kapı] };
  }
  const uzunluk = MODEL_KAYNAKLARI[ad].genişlik;
  const kollar: Group[] = [];
  const kolKur = (açı: number, boy: number, kayma: number) => {
    const kol = new Group();
    kol.rotation.y = açı;
    const model = modelKopyası(ad, takım)!;
    model.scale.x = boy / uzunluk;
    model.position.x = kayma;
    kol.add(model);
    kollar.push(kol);
    kök.add(kol);
  };
  for (const açı of KOL_AÇILARI) kolKur(açı, 0.5, 0.25);
  kolKur(0, 1, 0);
  kolKur(Math.PI / 2, 1, 0);
  return { kök, ...boş, kollar };
}

/**
 * Binanın modelini kurar; merkezi orijinde, kapısı +z yönüne bakar. Paket
 * modeli yüklüyse o, değilse kodla üretilen yedek şekil kullanılır.
 */
export function binaGövdesiKur(
  tür: BinaTürü,
  takım: Takım,
  dönem: Dönem = 0,
  çeşit = 0,
): BinaGövdesi {
  const modelli = modelliGövde(tür, takım, dönem, çeşit);
  if (modelli) return modelli;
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

    case "kışla": {
      kök.add(
        parça(geometriler.kışlaZemini, toprak, false),
        parça(geometriler.kışlaGövdesi, tahta),
        parça(geometriler.kışlaÇatısı, takımMalzemeleri[takım]),
        parça(geometriler.kışlaKapısı, koyuAhşap),
      );
      for (let i = 0; i < 3; i++) {
        const sap = parça(geometriler.mızrak, ahşap);
        const uç = parça(geometriler.mızrakUcu, taşDuvar);
        sap.position.set(0.7 + i * 0.16, 0, 0.75);
        uç.position.copy(sap.position);
        kök.add(sap, uç);
      }
      kök.add(bayrakKur(takım, -1.25, 0.75));
      return { kök, alev: null, ekin: null, pervane: null };
    }

    case "atışAlanı": {
      kök.add(parça(geometriler.kışlaZemini, toprak, false));
      const atölye = parça(geometriler.atölye, tahta);
      atölye.position.set(-0.6, 0, -0.8);
      const çatı = parça(geometriler.kışlaÇatısı, takımMalzemeleri[takım]);
      çatı.scale.set(0.55, 0.75, 0.55);
      çatı.position.set(-0.6, -0.15, -0.65);
      kök.add(atölye, çatı);
      for (const x of [0.4, 1.0]) {
        const hedef = new Group();
        hedef.position.set(x, 0, -0.9);
        const tahta = parça(geometriler.hedef, hedefBeyazı);
        tahta.position.y = 0.6;
        const iç = parça(geometriler.hedefİçi, hedefKırmızısı);
        iç.position.y = 0.6;
        hedef.add(parça(geometriler.hedefAyağı, ahşap), tahta, iç);
        kök.add(hedef);
      }
      kök.add(çitKur(1.2), bayrakKur(takım, 1.25, 1.2));
      return { kök, alev: null, ekin: null, pervane: null };
    }

    case "ahır": {
      kök.add(
        parça(geometriler.kışlaZemini, toprak, false),
        parça(geometriler.ahırGövdesi, koyuAhşap),
        parça(geometriler.ahırÇatısı, takımMalzemeleri[takım]),
        çitKur(1.25),
      );
      for (const [x, z] of [
        [0.8, 0.3],
        [1.05, 0.55],
      ] as const) {
        const balya = parça(geometriler.balya, saman);
        balya.position.set(x, 0, z);
        kök.add(balya);
      }
      return { kök, alev: null, ekin: null, pervane: null };
    }

    case "duvar":
    case "kapı":
    case "kule": {
      // Çeşit 1 taştır, 0 tahta (`binaÇeşidi`).
      const kollar = duvarGövdesiKur(kök, tür, takım, çeşit === 1);
      return { kök, alev: null, ekin: null, pervane: null, kollar };
    }
    case "gözcüKulesi": {
      kök.add(parça(geometriler.kuleGövdesi, taşDuvar), parça(geometriler.kuleTepesi, koyuAhşap));
      for (const [x, z] of [
        [-0.33, -0.33],
        [0.33, -0.33],
        [-0.33, 0.33],
        [0.33, 0.33],
      ] as const) {
        const mazgal = parça(geometriler.mazgal, taşDuvar);
        mazgal.position.set(x, 0, z);
        kök.add(mazgal);
      }
      const bayrak = bayrakKur(takım, 0, 0);
      bayrak.position.y = 1.6;
      kök.add(bayrak);
      return { kök, alev: null, ekin: null, pervane: null };
    }

    case "kale": {
      kök.add(
        parça(geometriler.kaleZemini, toprak, false),
        parça(geometriler.kaleDuvarı, taşDuvar),
        parça(geometriler.kaleBurcu, koyuTaş),
        parça(geometriler.kaleKapısı, koyuAhşap),
      );
      for (const [x, z] of [
        [-1.45, -1.45],
        [1.45, -1.45],
        [-1.45, 1.45],
        [1.45, 1.45],
      ] as const) {
        const kule = parça(geometriler.kaleKulesi, koyuTaş);
        const çatı = parça(geometriler.kuleÇatısı, takımMalzemeleri[takım]);
        kule.position.set(x, 0, z);
        çatı.position.set(x, 0, z);
        kök.add(kule, çatı);
      }
      const bayrak = bayrakKur(takım, 0, 0);
      bayrak.position.y = 1.5;
      kök.add(bayrak);
      return { kök, alev: null, ekin: null, pervane: null };
    }
  }
}

/** Kolların yönleri: +x, -x, +z, -z (kol +x'e kurulur, y çevresinde döner). */
const KOL_AÇILARI = [0, Math.PI, -Math.PI / 2, Math.PI / 2] as const;

/**
 * Duvar, kapı ve kule; taş ya da tahta. Duvarın kollarını, kapının dönen
 * grubunu döndürür; kulede kol yoktur.
 */
function duvarGövdesiKur(kök: Group, tür: BinaTürü, takım: Takım, taş: boolean): Group[] {
  const gövdeMalz = taş ? taşDuvar : tahta;
  const koyu = taş ? koyuTaş : koyuAhşap;
  if (tür === "kule") {
    kök.add(parça(geometriler.duvarKulesi, gövdeMalz), parça(geometriler.duvarKulesiTepesi, koyu));
    for (const [x, z] of [
      [-0.38, -0.38],
      [0.38, -0.38],
      [-0.38, 0.38],
      [0.38, 0.38],
    ] as const) {
      const diş = parça(geometriler.duvarKulesiDişi, gövdeMalz);
      diş.position.set(x, 0, z);
      kök.add(diş);
    }
    const bayrak = bayrakKur(takım, 0, 0);
    bayrak.position.y = 1.72;
    kök.add(bayrak);
    return [];
  }
  if (tür === "kapı") {
    // Kapı x yönünde kurulur; çizgi z boyuncaysa grup çeyrek döner.
    const kapı = new Group();
    for (const x of [-0.41, 0.41]) {
      const direk = parça(geometriler.kapıDireği, gövdeMalz);
      direk.position.x = x;
      kapı.add(direk);
    }
    for (const x of [-0.16, 0.16]) {
      const kanat = parça(geometriler.kapıKanadı, koyuAhşap);
      kanat.position.x = x;
      kapı.add(kanat);
    }
    const bayrak = bayrakKur(takım, 0.41, 0);
    bayrak.position.y = 0.9;
    kapı.add(bayrak);
    kök.add(kapı);
    return [kapı];
  }
  kök.add(parça(taş ? geometriler.taşDireği : geometriler.tahtaDireği, gövdeMalz));
  const kollar: Group[] = [];
  for (const açı of KOL_AÇILARI) {
    const kol = new Group();
    kol.rotation.y = açı;
    if (taş) {
      kol.add(parça(geometriler.taşKolu, gövdeMalz), parça(geometriler.taşKoluDişi, koyu));
    } else {
      kol.add(parça(geometriler.tahtaKolu, gövdeMalz));
      for (const x of [0.125, 0.375]) {
        const uç = parça(geometriler.kazıkUcu, gövdeMalz);
        uç.position.x = x;
        kol.add(uç);
      }
    }
    kollar.push(kol);
    kök.add(kol);
  }
  return kollar;
}

/** Takım renginde küçük bir bayrak. */
function bayrakKur(takım: Takım, x: number, z: number): Group {
  const bayrak = new Group();
  bayrak.position.set(x, 0.05, z);
  bayrak.add(
    parça(geometriler.küçükDirek, ahşap),
    parça(geometriler.küçükBayrak, takımBayrakları[takım]),
  );
  return bayrak;
}

/** Binanın önünde alçak bir çit: üç direk, iki tahta. */
function çitKur(z: number): Group {
  const çit = new Group();
  for (const x of [-1.2, -0.25, 0.7]) {
    const direk = parça(geometriler.çitDireği, ahşap);
    direk.position.set(x, 0, z);
    çit.add(direk);
  }
  for (const x of [-0.72, 0.22]) {
    for (const y of [0.12, 0.24]) {
      const tahta = parça(geometriler.çitTahtası, ahşap);
      tahta.position.set(x, y, z);
      çit.add(tahta);
    }
  }
  return çit;
}

/** Can çubuğunun binanın üstündeki yüksekliği. */
const ÇUBUK_YÜKSEKLİKLERİ: Record<BinaTürü, number> = {
  oba: 1.7,
  çadır: 1.5,
  ambar: 1.4,
  tarla: 0.7,
  değirmen: 1.9,
  demirci: 1.4,
  kışla: 1.5,
  atışAlanı: 1.3,
  ahır: 1.4,
  gözcüKulesi: 2.2,
  kale: 2.3,
  duvar: 1.2,
  kapı: 1.2,
  kule: 2.3,
};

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
  /** Duvarın kolları ya da kapının dönen grubu; yoksa boş. */
  kollar: Group[];
  temel: Group;
  /** Bina en yüksek karoya oturur; alçak kalan karoların üstünü bu kaide doldurur. */
  kaide: Mesh;
  halka: Mesh;
  toplanmaBayrağı: Group;
  çubuk: CanÇubuğu;
  /** Havuz anahtarı: aynı tür, takım, dönem ve çeşidin modelleri birbirinin yerine kullanılır. */
  anahtar: string;
  /** Modelin dönemi; taraf çağ atlayınca model değişir. */
  dönem: Dönem;
  /** Modelin türü ve çeşidi; duvar kapıya, kuleye ya da taşa dönünce model değişir. */
  tür: BinaTürü;
  çeşit: number;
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

  /** `oyunZamanı` can çubuğunun ne zamandır hasar almadığını ölçmek içindir. */
  güncelle(
    binalar: readonly Bina[],
    seçili: Bina | null,
    zaman: number,
    dt: number,
    oyunZamanı = 0,
    dönem: (takım: Takım) => Dönem = () => 0,
  ): void {
    const kare = ++this.kareNo;
    for (const bina of binalar) {
      const istenen = dönem(bina.takım);
      let model = this.modeller.get(bina.kimlik);
      if (
        model &&
        (model.dönem !== istenen || model.tür !== bina.tür || model.çeşit !== binaÇeşidi(bina))
      ) {
        // Taraf çağ atladı ya da duvar dönüştü: bina yeni modele geçer, eskisi havuza döner.
        this.havuzaKoy(model);
        model = undefined;
      }
      model ??= this.modelAl(bina, istenen);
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
        // Ekin yiyecekle kısalır; biten tarla çıplak toprak olur, ekilirken
        // filizler yeniden belirir.
        const bitti = bina.ekimBekliyor;
        const oran = bitti
          ? bina.ekimİlerlemesi * 0.15
          : bina.kalanYiyecek / (bina.bilgi.tarlaYiyeceği ?? 1);
        model.ekin.visible = !bitti || bina.ekimİlerlemesi > 0;
        model.ekin.scale.y = bitti ? Math.max(0.02, oran) : 0.15 + 0.85 * oran;
      }
      if (model.pervane && bina.tamamlandı) model.pervane.rotation.z = -zaman * 1.4;
      if (model.kollar.length > 0) this.kollarıAyarla(model.kollar, bina);
      model.gövde.visible = bina.ilerleme > 0;
      // Taşınmak için sökülen bina kurulurken olduğu gibi yavaş yavaş alçalır.
      const boy = bina.sökülüyor ? 1 - bina.sökümİlerlemesi : bina.ilerleme;
      model.gövde.scale.y = bina.tamamlandı && !bina.sökülüyor ? 1 : 0.15 + 0.85 * boy;
      model.temel.visible = !bina.tamamlandı || bina.sökülüyor;

      const seçiliMi = bina === seçili;
      model.halka.visible = seçiliMi;
      const enYüksek = bina.enYüksekCan;
      model.çubuk.grup.visible =
        bina.can < enYüksek - 0.5 &&
        (seçiliMi || oyunZamanı - bina.sonHasar < ÇUBUK_GÖRÜNME_SÜRESİ);
      if (model.çubuk.grup.visible) model.çubuk.ayarla(bina.can / enYüksek);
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

  /** Duvar kolları komşu duvara uzanır; kapı çizginin yönüne döner. */
  private kollarıAyarla(kollar: Group[], bina: Bina): void {
    const h = this.harita;
    const { x, z, takım } = bina;
    const xKomşu = h.duvarTakımı(x + 1, z) === takım || h.duvarTakımı(x - 1, z) === takım;
    const zKomşu = h.duvarTakımı(x, z + 1) === takım || h.duvarTakımı(x, z - 1) === takım;
    if (kollar.length === 1) {
      kollar[0]!.rotation.y = zKomşu && !xKomşu ? Math.PI / 2 : 0;
      return;
    }
    const artıX = h.duvarTakımı(x + 1, z) === takım;
    const eksiX = h.duvarTakımı(x - 1, z) === takım;
    const artıZ = h.duvarTakımı(x, z + 1) === takım;
    const eksiZ = h.duvarTakımı(x, z - 1) === takım;
    // Tek komşulu parça karşı yöne de uzanır; çizginin ucu kesik durmaz.
    const yalnız = !xKomşu && !zKomşu;
    kollar[0]!.visible = artıX || yalnız || (eksiX && !zKomşu);
    kollar[1]!.visible = eksiX || yalnız || (artıX && !zKomşu);
    kollar[2]!.visible = artıZ || (eksiZ && !xKomşu);
    kollar[3]!.visible = eksiZ || (artıZ && !xKomşu);
    if (kollar.length < 6) return;
    // Paket modelinde iki yarım yerine tek tam kesit çizilir.
    const tamX = kollar[0]!.visible && kollar[1]!.visible;
    const tamZ = kollar[2]!.visible && kollar[3]!.visible;
    kollar[4]!.visible = tamX;
    kollar[5]!.visible = tamZ;
    if (tamX) kollar[0]!.visible = kollar[1]!.visible = false;
    if (tamZ) kollar[2]!.visible = kollar[3]!.visible = false;
  }

  private yıkımıBaşlat(model: BinaModeli): void {
    model.yıkım = 0;
    model.yıkımBoyu = model.gövde.visible ? model.gövde.scale.y : 0;
    model.halka.visible = false;
    model.çubuk.grup.visible = false;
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
      this.yıkılanlar.splice(i, 1);
      this.havuzaKoy(model);
    }
  }

  /** Modeli gizler ve türünün havuzuna koyar. */
  private havuzaKoy(model: BinaModeli): void {
    model.kök.visible = false;
    model.halka.visible = false;
    model.toplanmaBayrağı.visible = false;
    const liste = this.havuz.get(model.anahtar) ?? [];
    liste.push(model);
    this.havuz.set(model.anahtar, liste);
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
  private modelAl(bina: Bina, dönem: Dönem): BinaModeli {
    const model = this.havuz.get(havuzAnahtarı(bina, dönem))?.pop() ?? this.modelKur(bina, dönem);
    const { x, z } = bina.merkez;
    // Bina alanın en yüksek karosuna oturur; altındaki en alçak karoya kadar kaide iner.
    const üst = this.harita.alanınEnYükseği(bina.x, bina.z, bina.boyut);
    const alçak = this.harita.alanınEnAlçağı(bina.x, bina.z, bina.boyut);
    const derinlik = üst - alçak;
    model.kaide.visible = derinlik > 0.001;
    if (model.kaide.visible) {
      const renk = (model.kaide.material as MeshStandardMaterial).color;
      alanınZeminRengi(this.harita, bina.x, bina.z, bina.boyut, alçak, renk);
    }
    // Üst yüzü zeminin biraz altında kalır ki temelin toprağıyla çakışıp titremesin.
    model.kaide.scale.set(bina.boyut, derinlik + 0.02, bina.boyut);
    model.kaide.position.y = -0.004;
    model.yer.set(x, üst, z);
    // Halka binanın dışına taşar; çevredeki yüksek karolara gömülmesin.
    const halkaÜstü = halkaZemini(this.harita, x, z, bina.boyut * 0.57 + 0.14) - üst;
    model.halka.position.y = Math.max(0.08, halkaÜstü + 0.04);
    model.kök.position.copy(model.yer);
    // Duvar ailesi haritanın ızgarasına göre durur; yönünü kollar belirler.
    model.kök.rotation.y = duvarMı(bina.tür) ? 0 : binaYönü(this.harita, bina.merkez);
    model.kök.visible = true;
    model.gövde.rotation.z = 0;
    this.modeller.set(bina.kimlik, model);
    return model;
  }

  private modelKur(bina: Bina, dönem: Dönem): BinaModeli {
    const kök = new Group();
    const {
      kök: gövde,
      alev,
      ekin,
      pervane,
      kollar = [],
    } = binaGövdesiKur(bina.tür, bina.takım, dönem, binaÇeşidi(bina));
    const temel = temelKur(bina.boyut);
    const kaide = parça(kaideGeometrisi, kaideMalzemesi.clone(), false);
    const halka = new Mesh(halkaGeometrisi(bina.boyut), seçimMalzemesi);
    halka.position.y = 0.08;
    halka.visible = false;
    halka.renderOrder = 1;
    const çubuk = new CanÇubuğu(bina.takım, Math.min(1.6, 0.5 + bina.boyut * 0.3));
    // Paket modellerinin boyu türden türe değişir; çubuk modelin tepesine oturur.
    çubuk.grup.position.y = modelParçaları("oba.0")
      ? new Box3().setFromObject(gövde).max.y + 0.35
      : ÇUBUK_YÜKSEKLİKLERİ[bina.tür];
    kök.add(gövde, temel, kaide, halka, çubuk.grup);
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
      kollar,
      temel,
      kaide,
      halka,
      toplanmaBayrağı,
      çubuk,
      anahtar: havuzAnahtarı(bina, dönem),
      dönem,
      tür: bina.tür,
      çeşit: binaÇeşidi(bina),
      kare: 0,
      yıkım: 0,
      yıkımBoyu: 0,
      yer: new Vector3(),
      boyut: bina.boyut,
    };
  }
}

function havuzAnahtarı(bina: Bina, dönem: Dönem): string {
  return `${bina.tür}:${bina.takım}:${dönem}:${binaÇeşidi(bina)}`;
}

/** Binaların kapısı harita ortasına, yani karşı tarafa bakar. */
export function binaYönü(harita: Harita, merkez: { x: number; z: number }): number {
  const açı = Math.atan2(harita.genişlik / 2 - merkez.x, harita.derinlik / 2 - merkez.z);
  // Binalar ızgaraya otursun diye yön çeyrek dönüşlere yuvarlanır; hiçbir bina çapraz durmaz.
  const çeyrek = Math.PI / 2;
  return Math.round(açı / çeyrek) * çeyrek;
}
