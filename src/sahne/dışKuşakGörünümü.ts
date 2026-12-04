import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";
import { Gürültü } from "../çekirdek/gürültü";
import { Rastgele } from "../çekirdek/rastgele";
import type { DışArazi, DışKuşak } from "../dünya/dışKuşak";
import { SU_TABANI } from "../dünya/haritaÜreteci";
import type { ModelAdı } from "./modelListesi";
import { modelParçaları, type ModelParçası } from "./modeller";

/** Haritanın karolarıyla aynı taban; kuşaktaki bloklar da bu düzlemden yükselir. */
const TABAN = -0.7;
/** Açık denizin tabanı ve yüzeyi bu kenar uzunluğunda tek bir düzlemdir. */
const DENİZ_BOYU = 2400;

/**
 * Kuşak, haritadan uzaklaştıkça iri bloklarla çizilir: yakında karolarla aynı
 * incelikte, uzakta 2×2 ve 4×4 karoluk bloklarla. Her şerit bir öncekinin
 * dışından kendi dış sınırına kadar uzanır.
 */
const ŞERİTLER: readonly { boy: number; dış: number }[] = [
  { boy: 1, dış: 24 },
  { boy: 2, dış: 56 },
  { boy: 4, dış: 120 },
];

const RENKLER: Record<Exclude<DışArazi, "su">, string> = {
  kum: "#f1dc9c",
  çimen: "#7fc25c",
  kaya: "#9b9384",
  kar: "#f2f4f6",
};

/** Ağaçlar kenardan bu uzaklığa kadar ve bu yükseklikten alçak yamaçlara serpilir. */
const AĞAÇ_UZAKLIĞI = 40;
const AĞAÇ_YÜKSEKLİĞİ = 3;
const AĞAÇ_MODELLERİ: readonly ModelAdı[] = ["ağaç.0", "ağaç.1", "ağaç.2"];

const geçiciMatris = new Matrix4();
const geçiciKonum = new Vector3();
const geçiciÖlçek = new Vector3();
const dönüşsüz = new Quaternion();
const geçiciDönüş = new Quaternion();
const yukarı = new Vector3(0, 1, 0);
const geçiciRenk = new Color();

/**
 * Oynanabilir haritanın çevresindeki dağlar ve açık deniz. Yalnızca görünüştür;
 * kara blokları tek bir `InstancedMesh`, deniz tabanı ve yüzeyi birer düzlemdir.
 */
export function dışKuşakGörünümüKur(kuşak: DışKuşak, tohum: number): Group {
  const grup = new Group();
  grup.name = "dışKuşak";
  const genişlik = kuşak.toplamGenişlik - kuşak.pay * 2;
  const derinlik = kuşak.toplamDerinlik - kuşak.pay * 2;
  const rastgele = new Rastgele(tohum ^ 0x1d5);

  // Önce bloklar sayılır, sonra tek bir örnekli ağa yazılır.
  const bloklar: { x: number; z: number; boy: number; yükseklik: number; arazi: DışArazi }[] = [];
  let iç = 0;
  for (const { boy, dış } of ŞERİTLER) {
    const dış0 = Math.min(dış, kuşak.pay);
    for (let z = -dış0; z < derinlik + dış0; z += boy) {
      for (let x = -dış0; x < genişlik + dış0; x += boy) {
        // Bir önceki şeridin (ya da haritanın) içinde kalan blok atlanır.
        if (x >= -iç && z >= -iç && x + boy <= genişlik + iç && z + boy <= derinlik + iç) continue;
        const ox = x + (boy >> 1);
        const oz = z + (boy >> 1);
        const arazi = kuşak.arazi(ox, oz);
        if (arazi === "su") continue;
        bloklar.push({ x, z, boy, yükseklik: kuşak.yükseklik(ox, oz), arazi });
      }
    }
    iç = dış0;
  }

  const geometri = new BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5);
  const malzeme = new MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.95,
    metalness: 0,
    flatShading: true,
  });
  const örnekli = new InstancedMesh(geometri, malzeme, Math.max(1, bloklar.length));
  örnekli.count = bloklar.length;
  örnekli.name = "dışKuşakBlokları";
  örnekli.receiveShadow = true;
  bloklar.forEach((b, i) => {
    geçiciKonum.set(b.x, TABAN, b.z);
    geçiciÖlçek.set(b.boy, b.yükseklik - TABAN, b.boy);
    örnekli.setMatrixAt(i, geçiciMatris.compose(geçiciKonum, dönüşsüz, geçiciÖlçek));
    geçiciRenk.set(RENKLER[b.arazi as Exclude<DışArazi, "su">]);
    // Yükseldikçe çimen koyulaşır; basamaklar okunsun diye ton hafifçe oynar.
    if (b.arazi === "çimen") geçiciRenk.offsetHSL(0, -0.05, -b.yükseklik * 0.025);
    geçiciRenk.offsetHSL(0, 0, rastgele.aralık(-0.03, 0.03));
    örnekli.setColorAt(i, geçiciRenk);
  });
  örnekli.computeBoundingSphere();
  grup.add(örnekli);

  grup.add(...ağaçlarıKur(kuşak, genişlik, derinlik, tohum));

  // Açık denizin tabanı: haritanın su karolarıyla aynı renkte, onların biraz altında.
  const taban = new Mesh(
    new PlaneGeometry(DENİZ_BOYU, DENİZ_BOYU).rotateX(-Math.PI / 2),
    new MeshStandardMaterial({ color: "#5b9fc2", roughness: 0.9, metalness: 0 }),
  );
  taban.position.set(genişlik / 2, SU_TABANI - 0.01, derinlik / 2);
  taban.receiveShadow = true;
  taban.name = "denizTabanı";
  grup.add(taban);

  return grup;
}

/**
 * Kenara yakın alçak yamaçlara ormanlar serper; haritanın ormanları kuşakta
 * da sürer gibi görünür. Ağaç modelleri yüklenmediyse kuşak ağaçsız kalır.
 */
function ağaçlarıKur(
  kuşak: DışKuşak,
  genişlik: number,
  derinlik: number,
  tohum: number,
): InstancedMesh[] {
  const çeşitler: (readonly ModelParçası[])[] = [];
  for (const ad of AĞAÇ_MODELLERİ) {
    const parçalar = modelParçaları(ad);
    if (!parçalar) return [];
    çeşitler.push(parçalar);
  }
  const orman = new Gürültü(tohum ^ 0x3f1);
  const rastgele = new Rastgele(tohum ^ 0x77b);
  const yerler: { x: number; z: number; y: number; ç: number; dönüş: number; boy: number }[] = [];
  const p = Math.min(AĞAÇ_UZAKLIĞI, kuşak.pay);
  for (let z = -p; z < derinlik + p; z++) {
    for (let x = -p; x < genişlik + p; x++) {
      if (x >= 0 && z >= 0 && x < genişlik && z < derinlik) continue;
      if (kuşak.arazi(x, z) !== "çimen") continue;
      const y = kuşak.yükseklik(x, z);
      if (y > AĞAÇ_YÜKSEKLİĞİ || orman.katmanlı(x / 8, z / 8) < 0.5) continue;
      if (rastgele.sonraki() > 0.55) continue;
      yerler.push({
        x: x + 0.5 + rastgele.aralık(-0.15, 0.15),
        z: z + 0.5 + rastgele.aralık(-0.15, 0.15),
        y,
        ç: rastgele.tamSayı(0, çeşitler.length - 1),
        dönüş: rastgele.aralık(0, Math.PI * 2),
        boy: rastgele.aralık(0.85, 1.25),
      });
    }
  }
  const sonuç: InstancedMesh[] = [];
  çeşitler.forEach((parçalar, ç) => {
    const seçilen = yerler.filter((y) => y.ç === ç);
    for (const parça of parçalar) {
      const örnekli = new InstancedMesh(parça.geometri, parça.malzeme, Math.max(1, seçilen.length));
      örnekli.count = seçilen.length;
      örnekli.name = `dışKuşakAğacı-${ç}`;
      örnekli.receiveShadow = true;
      seçilen.forEach((y, i) => {
        geçiciKonum.set(y.x, y.y, y.z);
        geçiciÖlçek.setScalar(y.boy);
        geçiciDönüş.setFromAxisAngle(yukarı, y.dönüş);
        örnekli.setMatrixAt(i, geçiciMatris.compose(geçiciKonum, geçiciDönüş, geçiciÖlçek));
      });
      örnekli.computeBoundingSphere();
      sonuç.push(örnekli);
    }
  });
  return sonuç;
}
