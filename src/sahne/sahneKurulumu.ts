import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "three";
import type { Harita } from "../dünya/harita";

export interface SahneParçaları {
  çizici: WebGLRenderer;
  sahne: Scene;
  kamera: PerspectiveCamera;
  güneş: DirectionalLight;
}

/** Güneşin odak noktasına göre yeri: gölgeler hep aynı yöne düşer. */
const GÜNEŞ_YÖNÜ = { x: -30, y: 45, z: -18 };
/** Gölge alanının yarı boyu, kameranın odağa uzaklığıyla bu oranda büyür. */
const GÖLGE_ORANI = 1.25;
const EN_KÜÇÜK_GÖLGE = 14;
const EN_BÜYÜK_GÖLGE = 64;
/** Gölge haritası çözünürlüğü (piksel). */
const GÖLGE_ÇÖZÜNÜRLÜĞÜ = 2048;

const GÖK_RENGİ = "#bfe6f2";

/** Çiziciyi, sahneyi, ışıkları ve kamerayı kurar; pencere boyutunu izler. */
export function sahneKur(kap: HTMLElement, harita: Harita): SahneParçaları {
  const çizici = new WebGLRenderer({ antialias: true });
  çizici.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  çizici.shadowMap.enabled = true;
  çizici.shadowMap.type = PCFShadowMap;
  kap.appendChild(çizici.domElement);

  const sahne = new Scene();
  sahne.background = new Color(GÖK_RENGİ);
  sahne.fog = new Fog(GÖK_RENGİ, 60, 140);

  const kamera = new PerspectiveCamera(40, 1, 0.1, 400);

  // Gökyüzünden gelen yumuşak dolgu ışığı: gölgeler kapkara olmaz, oyuncak tonu korunur.
  sahne.add(new HemisphereLight("#ffffff", "#9c8a66", 1.7));

  // Güneş: gölge kamerası haritanın tamamını değil, yalnızca kameranın
  // baktığı yeri kapsar (bkz. gölgeyiOdağaTaşı). Böylece büyük haritada da
  // gölge çözünürlüğü yüksek kalır.
  const güneş = new DirectionalLight("#fff4dc", 2.4);
  güneş.castShadow = true;
  // 2048 piksel daha büyüğü zayıf ekran kartlarında kare hızını düşürür.
  güneş.shadow.mapSize.set(GÖLGE_ÇÖZÜNÜRLÜĞÜ, GÖLGE_ÇÖZÜNÜRLÜĞÜ);
  güneş.shadow.camera.near = 1;
  güneş.shadow.camera.far = 140;
  gölgeyiOdağaTaşı(güneş, { x: harita.genişlik / 2, z: harita.derinlik / 2 }, 22);
  güneş.shadow.bias = -0.0004;
  güneş.shadow.normalBias = 0.02;
  sahne.add(güneş, güneş.target);

  const boyutla = () => {
    const genişlik = kap.clientWidth;
    const yükseklik = kap.clientHeight;
    çizici.setSize(genişlik, yükseklik);
    kamera.aspect = genişlik / Math.max(1, yükseklik);
    kamera.updateProjectionMatrix();
  };
  boyutla();
  new ResizeObserver(boyutla).observe(kap);

  return { çizici, sahne, kamera, güneş };
}

/**
 * Güneşi ve gölge kamerasını kameranın odağına taşır; gölge alanı
 * yakınlaştırmaya göre büyür ya da küçülür. Odak, gölge haritasının bir
 * pikseline denk gelen adımlarla taşınır ki kamera kayarken gölge
 * kenarları titremesin.
 */
export function gölgeyiOdağaTaşı(
  güneş: DirectionalLight,
  odak: { x: number; z: number },
  görüşUzaklığı: number,
): void {
  const yarıBoy = Math.min(
    EN_BÜYÜK_GÖLGE,
    Math.max(EN_KÜÇÜK_GÖLGE, Math.round(görüşUzaklığı * GÖLGE_ORANI)),
  );
  const kamera = güneş.shadow.camera;
  if (kamera.right !== yarıBoy) {
    kamera.left = -yarıBoy;
    kamera.right = yarıBoy;
    kamera.top = yarıBoy;
    kamera.bottom = -yarıBoy;
    kamera.updateProjectionMatrix();
  }
  const adım = (yarıBoy * 2) / GÖLGE_ÇÖZÜNÜRLÜĞÜ;
  const x = Math.round(odak.x / adım) * adım;
  const z = Math.round(odak.z / adım) * adım;
  güneş.position.set(x + GÜNEŞ_YÖNÜ.x, GÜNEŞ_YÖNÜ.y, z + GÜNEŞ_YÖNÜ.z);
  güneş.target.position.set(x, 0, z);
  güneş.target.updateMatrixWorld();
}
