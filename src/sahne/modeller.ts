import {
  BufferAttribute,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  PropertyBinding,
  type BufferGeometry,
  type Material,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { Takım } from "../birimler/birim";
import { TAKIM_RENKLERİ } from "./birimGörünümü";
import { MODEL_KAYNAKLARI, TAKIM_MALZEMESİ, type ModelAdı } from "./modelListesi";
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

/**
 * Modelleri bir kez yükler. Yükleme başarısız olursa oyun kodla üretilen
 * yedek şekillerle sürer; görünümler `modelParçaları` boş dönünce yedeğe geçer.
 * Testler bu işlevi çağırmaz, yedek şekilleri kullanır.
 */
export async function modelleriYükle(): Promise<void> {
  const yükleyici = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await yükleyici.loadAsync(modelAdresi);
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
