import {
  AnimationMixer,
  BufferAttribute,
  Color,
  Group,
  LoopOnce,
  Mesh,
  MeshStandardMaterial,
  PropertyBinding,
  SkinnedMesh,
  type AnimationAction,
  type AnimationClip,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { clone as iskeletliKopya } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { Takım } from "../birimler/birim";
import { TAKIM_RENKLERİ } from "./birimGörünümü";
import {
  CANLI_KAYNAKLARI,
  MODEL_KAYNAKLARI,
  TAKIM_MALZEMESİ,
  type CanlıAdı,
  type KlipAdı,
  type ModelAdı,
} from "./modelListesi";
import modelAdresi from "./varlıklar/modeller.glb?url";

/** Bir modelin tek malzemeli parçası; dönüşümü geometriye işlenmiştir. */
export interface ModelParçası {
  geometri: BufferGeometry;
  malzeme: MeshStandardMaterial;
  /** Takım rengine boyanan parça mı? */
  takımRengi: boolean;
}

/** Sahipsiz (köy ya da hayalet) modellerde takım malzemesinin yerine geçen renk. */
const TARAFSIZ_RENK = "#9b5a3c";

let parçalar: Map<ModelAdı, ModelParçası[]> | null = null;
const takımMalzemeleri = new Map<Takım | null, MeshStandardMaterial>();

/** İskeletli bir modelin kopyalanacak kalıbı ve klipleri. */
interface CanlıKalıbı {
  kök: Object3D;
  klipler: Map<KlipAdı, AnimationClip>;
}
let canlılar: Map<CanlıAdı, CanlıKalıbı> | null = null;

/** Bütün canlıların ortak malzemesi: renk köşelerdedir. */
const canlıMalzemesi = new MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.9,
  metalness: 0,
  flatShading: true,
});

/**
 * Modelleri bir kez yükler. Yükleme başarısız olursa oyun kodla üretilen
 * yedek şekillerle sürer; görünümler `modelParçaları` boş dönünce yedeğe geçer.
 * Testler bu işlevi çağırmaz, yedek şekilleri kullanır.
 */
export async function modelleriYükle(ilerleme?: (oran: number) => void): Promise<void> {
  const yükleyici = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  // İlerleme indirilen baytın toplam bayta oranıdır; toplam bilinmiyorsa bildirilmez.
  const gltf = await yükleyici.loadAsync(modelAdresi, (olay) => {
    if (ilerleme && olay.lengthComputable && olay.total > 0) ilerleme(olay.loaded / olay.total);
  });
  gltf.scene.updateMatrixWorld(true);
  const ortakMalzemeler = new Map<string, MeshStandardMaterial>();
  const sonuç = new Map<ModelAdı, ModelParçası[]>();
  for (const ad of Object.keys(MODEL_KAYNAKLARI) as ModelAdı[]) {
    // Yükleyici düğüm adlarındaki noktaları siler (`oba.0` → `oba0`); arama da aynı adla yapılır.
    const kök = gltf.scene.getObjectByName(PropertyBinding.sanitizeNodeName(ad));
    if (!kök) continue;
    const liste: ModelParçası[] = [];
    kök.traverse((nesne) => {
      if (!(nesne instanceof Mesh)) return;
      const geometri = (nesne.geometry as BufferGeometry).clone();
      geometri.deleteAttribute("normal");
      geometri.setAttribute("position", açılmışKonum(geometri.getAttribute("position")));
      geometri.applyMatrix4(nesne.matrixWorld);
      const kaynak = nesne.material as Material & { color?: Color };
      const malzemeAdı = kaynak.name;
      const takımRengi = malzemeAdı === TAKIM_MALZEMESİ;
      let malzeme = ortakMalzemeler.get(malzemeAdı);
      if (!malzeme) {
        malzeme = new MeshStandardMaterial({
          color: kaynak.color ?? new Color("#ffffff"),
          roughness: 0.9,
          metalness: 0,
          flatShading: true,
        });
        malzeme.name = malzemeAdı;
        ortakMalzemeler.set(malzemeAdı, malzeme);
      }
      liste.push({ geometri, malzeme, takımRengi });
    });
    sonuç.set(ad, liste);
  }
  if (sonuç.size === 0) throw new Error("Model dosyasında tanınan model yok");
  parçalar = sonuç;

  const kalıplar = new Map<CanlıAdı, CanlıKalıbı>();
  for (const ad of Object.keys(CANLI_KAYNAKLARI) as CanlıAdı[]) {
    const kök = gltf.scene.getObjectByName(PropertyBinding.sanitizeNodeName(ad));
    if (!kök) continue;
    kök.traverse((nesne) => {
      if (!(nesne instanceof SkinnedMesh)) return;
      nesne.material = canlıMalzemesi;
      nesne.castShadow = true;
      nesne.receiveShadow = true;
    });
    const klipler = new Map<KlipAdı, AnimationClip>();
    for (const klip of gltf.animations) {
      const [sahibi, klipAdı] = klip.name.split(":");
      if (sahibi === ad) klipler.set(klipAdı as KlipAdı, klip);
    }
    kalıplar.set(ad, { kök, klipler });
  }
  canlılar = kalıplar;
}

/** Bir canlının sahnedeki kopyası; kendi iskeleti ve animasyon karıştırıcısı vardır. */
export interface CanlıÖrneği {
  /** Kopyanın kökü; birimin konumu ve yönü bu gruba verilir. */
  kök: Group;
  karıştırıcı: AnimationMixer;
  eylemler: Partial<Record<KlipAdı, AnimationAction>>;
  /** Oynayan klip; ilk klip `dur`. */
  oynayan: KlipAdı | null;
}

/** Canlının modeli yüklü mü? Yüklü değilse görünümler yedek şekle düşer. */
export function canlıVarMı(ad: CanlıAdı): boolean {
  return canlılar?.has(ad) ?? false;
}

/** Canlının klibinin süresi (saniye); klip yoksa 0. */
export function klipSüresi(ad: CanlıAdı, klip: KlipAdı): number {
  return canlılar?.get(ad)?.klipler.get(klip)?.duration ?? 0;
}

/**
 * Canlının yeni bir kopyası. Geometri ve malzeme paylaşılır; iskelet ve
 * karıştırıcı kopyanındır. `ayıkla` verilirse adı ona uyan kemiklerin izleri
 * kliplerden çıkarılır (binicinin bacakları). Model yoksa `null`.
 */
export function canlıKopyası(ad: CanlıAdı, ayıkla?: RegExp): CanlıÖrneği | null {
  const kalıp = canlılar?.get(ad);
  if (!kalıp) return null;
  const kök = new Group();
  kök.add(iskeletliKopya(kalıp.kök));
  const karıştırıcı = new AnimationMixer(kök);
  const eylemler: Partial<Record<KlipAdı, AnimationAction>> = {};
  for (const [adı, klip] of kalıp.klipler) {
    const kullanılan = ayıkla ? ayıklanmışKlip(klip, ayıkla) : klip;
    const eylem = karıştırıcı.clipAction(kullanılan);
    if (adı === "öl") {
      eylem.setLoop(LoopOnce, 1);
      eylem.clampWhenFinished = true;
    }
    eylemler[adı] = eylem;
  }
  const örnek: CanlıÖrneği = { kök, karıştırıcı, eylemler, oynayan: null };
  klibeGeç(örnek, "dur", 0);
  return örnek;
}

/** Ayıklanmış klipler kopyalar arasında paylaşılır; karıştırıcı aynı klibi bir kez bağlar. */
const ayıklananlar = new Map<AnimationClip, Map<string, AnimationClip>>();

function ayıklanmışKlip(klip: AnimationClip, ayıkla: RegExp): AnimationClip {
  let liste = ayıklananlar.get(klip);
  if (!liste) ayıklananlar.set(klip, (liste = new Map()));
  let sonuç = liste.get(ayıkla.source);
  if (!sonuç) {
    sonuç = klip.clone();
    sonuç.tracks = sonuç.tracks.filter((iz) => !ayıkla.test(iz.name.split(".")[0]!));
    liste.set(ayıkla.source, sonuç);
  }
  return sonuç;
}

/**
 * Oynayan klibi yumuşak bir geçişle değiştirir. Klip yoksa `dur` oynar.
 * Aynı klip zaten oynuyorsa bir şey yapmaz; her karede çağrılabilir.
 */
export function klibeGeç(örnek: CanlıÖrneği, klip: KlipAdı, geçiş = 0.18): void {
  const hedef = örnek.eylemler[klip] ? klip : "dur";
  if (örnek.oynayan === hedef) return;
  const eski = örnek.oynayan ? örnek.eylemler[örnek.oynayan] : undefined;
  const yeni = örnek.eylemler[hedef];
  örnek.oynayan = hedef;
  if (!yeni) return;
  yeni.reset();
  if (geçiş > 0 && eski) {
    yeni.play();
    yeni.crossFadeFrom(eski, geçiş, false);
  } else {
    eski?.stop();
    yeni.play();
  }
}

/** Havuzdan dönen kopyayı baştan başlatır: bütün klipler durur, `dur` oynar. */
export function canlıyıSıfırla(örnek: CanlıÖrneği): void {
  örnek.karıştırıcı.stopAllAction();
  örnek.oynayan = null;
  klibeGeç(örnek, "dur", 0);
}

/**
 * Sıkıştırılmış konumu 32 bitlik kayan noktaya açar. Dosyadaki konumlar
 * -1..1 aralığına normalleştirilmiş tam sayılardır; dönüşüm doğrudan onlara
 * uygulansa bu aralığın dışına çıkan köşeler kırpılırdı.
 */
function açılmışKonum(kaynak: BufferGeometry["attributes"][string]): BufferAttribute {
  const dizi = new Float32Array(kaynak.count * 3);
  for (let i = 0; i < kaynak.count; i++) {
    dizi[i * 3] = kaynak.getX(i);
    dizi[i * 3 + 1] = kaynak.getY(i);
    dizi[i * 3 + 2] = kaynak.getZ(i);
  }
  return new BufferAttribute(dizi, 3);
}

/** Modelin parçaları; modeller yüklenmediyse ya da bu model yoksa `null`. */
export function modelParçaları(ad: ModelAdı): readonly ModelParçası[] | null {
  return parçalar?.get(ad) ?? null;
}

/** Takımın rengindeki malzeme; `null` takım tarafsız renktir. */
export function takımMalzemesi(takım: Takım | null): MeshStandardMaterial {
  let malzeme = takımMalzemeleri.get(takım);
  if (!malzeme) {
    malzeme = new MeshStandardMaterial({
      color: takım === null ? TARAFSIZ_RENK : TAKIM_RENKLERİ[takım],
      roughness: 0.85,
      metalness: 0,
      flatShading: true,
    });
    takımMalzemeleri.set(takım, malzeme);
  }
  return malzeme;
}

/**
 * Modelin yeni bir kopyası: geometri ve malzemeler paylaşılır, yalnızca
 * `Mesh` nesneleri yenidir. Takım malzemesi verilen takımın rengini alır.
 * Model yoksa `null`.
 */
export function modelKopyası(ad: ModelAdı, takım: Takım | null): Group | null {
  const liste = modelParçaları(ad);
  if (!liste) return null;
  const grup = new Group();
  grup.name = ad;
  for (const parça of liste) {
    const ağ = new Mesh(parça.geometri, parça.takımRengi ? takımMalzemesi(takım) : parça.malzeme);
    ağ.castShadow = true;
    ağ.receiveShadow = true;
    grup.add(ağ);
  }
  return grup;
}
