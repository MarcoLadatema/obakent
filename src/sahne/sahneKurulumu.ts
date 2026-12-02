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
}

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

  // Güneş: haritanın tamamını kapsayan tek gölge kamerası.
  const güneş = new DirectionalLight("#fff4dc", 2.4);
  const merkezX = harita.genişlik / 2;
  const merkezZ = harita.derinlik / 2;
  güneş.position.set(merkezX - 30, 45, merkezZ - 18);
  güneş.target.position.set(merkezX, 0, merkezZ);
  güneş.castShadow = true;
  // 2048 piksel, 64 karoluk haritada karo başına ~32 piksel gölge çözünürlüğü verir;
  // daha büyüğü zayıf ekran kartlarında kare hızını düşürür.
  güneş.shadow.mapSize.set(2048, 2048);
  const yarıBoy = Math.max(harita.genişlik, harita.derinlik) * 0.75;
  güneş.shadow.camera.left = -yarıBoy;
  güneş.shadow.camera.right = yarıBoy;
  güneş.shadow.camera.top = yarıBoy;
  güneş.shadow.camera.bottom = -yarıBoy;
  güneş.shadow.camera.near = 1;
  güneş.shadow.camera.far = 140;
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

  return { çizici, sahne, kamera };
}
