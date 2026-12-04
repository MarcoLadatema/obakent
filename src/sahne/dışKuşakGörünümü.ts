import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";
import { Rastgele } from "../çekirdek/rastgele";
import type { DışArazi, DışKuşak } from "../dünya/dışKuşak";
import { ormanMı, SU_SEVİYESİ, SU_TABANI, zeminGürültüleri } from "../dünya/haritaÜreteci";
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
  // Haritanın karolarıyla aynı renkler: sınırın iki yanı ayırt edilmez.
  çimen: "#8ccf65",
  kaya: "#9b9384",
  kar: "#f2f4f6",
};

/**
 * Kuşak kare parçalara bölünür (karo); her parça kendi ağıdır ve görüş alanı
 * dışındaysa çizilmez. Ağaçlar sık olduğu için daha küçük parçalara bölünür.
 */
const BLOK_PARÇASI = 64;
const AĞAÇ_PARÇASI = 32;

/** Haritadaki en yüksek çimen basamağı; bunun üstü dağ yamacıdır. */
const OVA_YÜKSEKLİĞİ = 0.16;
/** Ağaçlar kenardan bu uzaklığa kadar ve bu yükseklikten alçak yamaçlara serpilir. */
const AĞAÇ_UZAKLIĞI = 28;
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
  // Bloklar parçalara bölünür: ekranın dışında kalan parça çizilmez.
  for (const parça of parçalara(bloklar, BLOK_PARÇASI)) {
    const örnekli = new InstancedMesh(geometri, malzeme, parça.length);
    örnekli.name = "dışKuşakBlokları";
    örnekli.receiveShadow = true;
    parça.forEach((b, i) => {
      geçiciKonum.set(b.x, TABAN, b.z);
      geçiciÖlçek.set(b.boy, b.yükseklik - TABAN, b.boy);
      örnekli.setMatrixAt(i, geçiciMatris.compose(geçiciKonum, dönüşsüz, geçiciÖlçek));
      geçiciRenk.set(RENKLER[b.arazi as Exclude<DışArazi, "su">]);
      geçiciRenk.offsetHSL(0, 0, rastgele.aralık(-0.035, 0.035));
      // Ovada çimen, haritadaki gibi basamak yükseldikçe açılır; dağ yamaçlarında koyulaşır.
      if (b.arazi === "çimen") {
        if (b.yükseklik <= OVA_YÜKSEKLİĞİ) geçiciRenk.offsetHSL(0, 0, b.yükseklik * 0.35);
        else geçiciRenk.offsetHSL(0, -0.06, OVA_YÜKSEKLİĞİ * 0.35 - b.yükseklik * 0.025);
      }
      örnekli.setColorAt(i, geçiciRenk);
    });
    örnekli.computeBoundingSphere();
    grup.add(örnekli);
  }

  grup.add(
    ...ağaçlarıKur(kuşak, genişlik, derinlik, tohum),
    sınırÇizgisiKur(kuşak, genişlik, derinlik),
  );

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
  // Haritanın orman gürültüsü: ormanlar sınırda kesilmeden dışarıda sürer.
  const orman = zeminGürültüleri(tohum).orman;
  const rastgele = new Rastgele(tohum ^ 0x77b);
  const yerler: { x: number; z: number; y: number; ç: number; dönüş: number; boy: number }[] = [];
  const p = Math.min(AĞAÇ_UZAKLIĞI, kuşak.pay);
  for (let z = -p; z < derinlik + p; z++) {
    for (let x = -p; x < genişlik + p; x++) {
      if (x >= 0 && z >= 0 && x < genişlik && z < derinlik) continue;
      if (kuşak.arazi(x, z) !== "çimen") continue;
      const y = kuşak.yükseklik(x, z);
      if (y > AĞAÇ_YÜKSEKLİĞİ || !ormanMı(orman, x, z)) continue;
      // Sınırın yakınında haritadaki kadar sık, uzaklaştıkça seyrelir.
      const d = kuşak.kenaraUzaklık(x, z);
      const sıklık = d < 8 ? 1 : 1 - 0.8 * Math.min(1, (d - 8) / (p - 8));
      if (rastgele.sonraki() > sıklık) continue;
      yerler.push({
        x: x + 0.5 + rastgele.aralık(-0.15, 0.15),
        z: z + 0.5 + rastgele.aralık(-0.15, 0.15),
        y,
        ç: rastgele.tamSayı(0, çeşitler.length - 1),
        dönüş: rastgele.aralık(0, Math.PI * 2),
        boy: rastgele.aralık(0.85, 1.15),
      });
    }
  }
  const sonuç: InstancedMesh[] = [];
  for (const bölüm of parçalara(yerler, AĞAÇ_PARÇASI)) {
    çeşitler.forEach((parçalar, ç) => {
      const seçilen = bölüm.filter((y) => y.ç === ç);
      if (seçilen.length === 0) return;
      for (const parça of parçalar) {
        const örnekli = new InstancedMesh(parça.geometri, parça.malzeme, seçilen.length);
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
  }
  return sonuç;
}

/** Sınır çizgisinin genişliği ve zeminden yüksekliği. */
const ÇİZGİ_GENİŞLİĞİ = 0.12;
const ÇİZGİ_PAYI = 0.025;

/**
 * Oynanabilir alanın kenarında ince kırmızı bir kare. Çizgi zemini izler:
 * her karoda iki yandaki zeminin (ya da suyun) yükseklerinin biraz üstündedir,
 * basamaklarda kesilmesin diye komşu karoya kadar aşağı iner.
 */
function sınırÇizgisiKur(kuşak: DışKuşak, genişlik: number, derinlik: number): InstancedMesh {
  const yüzey = (x: number, z: number) => Math.max(kuşak.yükseklik(x, z), SU_SEVİYESİ);
  // Her kenar: karo sırası, içerideki ve dışarıdaki karo, çizginin üzerindeki nokta.
  const kenarlar: {
    adet: number;
    iç: (i: number) => [number, number];
    dış: (i: number) => [number, number];
    nokta: (i: number) => [number, number];
    boyunca: "x" | "z";
  }[] = [
    {
      adet: genişlik,
      iç: (i) => [i, 0],
      dış: (i) => [i, -1],
      nokta: (i) => [i + 0.5, 0],
      boyunca: "x",
    },
    {
      adet: genişlik,
      iç: (i) => [i, derinlik - 1],
      dış: (i) => [i, derinlik],
      nokta: (i) => [i + 0.5, derinlik],
      boyunca: "x",
    },
    {
      adet: derinlik,
      iç: (i) => [0, i],
      dış: (i) => [-1, i],
      nokta: (i) => [0, i + 0.5],
      boyunca: "z",
    },
    {
      adet: derinlik,
      iç: (i) => [genişlik - 1, i],
      dış: (i) => [genişlik, i],
      nokta: (i) => [genişlik, i + 0.5],
      boyunca: "z",
    },
  ];
  const toplam = (genişlik + derinlik) * 2;
  const örnekli = new InstancedMesh(
    new BoxGeometry(1, 1, 1),
    new MeshBasicMaterial({ color: "#d8352a" }),
    toplam,
  );
  örnekli.name = "sınırÇizgisi";
  let k = 0;
  for (const kenar of kenarlar) {
    const yükseklik = (i: number) => {
      const [ix, iz] = kenar.iç(i);
      const [dx, dz] = kenar.dış(i);
      return Math.max(yüzey(ix, iz), yüzey(dx, dz)) + ÇİZGİ_PAYI;
    };
    for (let i = 0; i < kenar.adet; i++) {
      const üst = yükseklik(i);
      const alt = Math.min(
        üst - ÇİZGİ_PAYI,
        i > 0 ? yükseklik(i - 1) : üst,
        i < kenar.adet - 1 ? yükseklik(i + 1) : üst,
      );
      const [px, pz] = kenar.nokta(i);
      // Kare köşelerde birleşsin diye her parça çizgi genişliği kadar uzatılır.
      const boy = 1 + ÇİZGİ_GENİŞLİĞİ;
      geçiciKonum.set(px, (üst + alt) / 2, pz);
      if (kenar.boyunca === "x") geçiciÖlçek.set(boy, üst - alt, ÇİZGİ_GENİŞLİĞİ);
      else geçiciÖlçek.set(ÇİZGİ_GENİŞLİĞİ, üst - alt, boy);
      örnekli.setMatrixAt(k++, geçiciMatris.compose(geçiciKonum, dönüşsüz, geçiciÖlçek));
    }
  }
  örnekli.computeBoundingSphere();
  return örnekli;
}

/** Öğeleri konumlarına göre kare parçalara ayırır. */
function parçalara<T extends { x: number; z: number }>(öğeler: readonly T[], boy: number): T[][] {
  const parçalar = new Map<string, T[]>();
  for (const ö of öğeler) {
    const anahtar = `${Math.floor(ö.x / boy)},${Math.floor(ö.z / boy)}`;
    let liste = parçalar.get(anahtar);
    if (!liste) parçalar.set(anahtar, (liste = []));
    liste.push(ö);
  }
  return [...parçalar.values()];
}
