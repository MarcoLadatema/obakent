import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from "three";
import { Rastgele } from "../çekirdek/rastgele";
import type { Arazi, Harita } from "../dünya/harita";
import { SU_SEVİYESİ } from "../dünya/haritaÜreteci";

/** Karoların alt yüzü; harita bu düzlemden yükselen bloklardan oluşur. */
const TABAN = -0.7;

const ARAZİ_RENKLERİ: Record<Arazi, string> = {
  çimen: "#8ccf65",
  kum: "#f1dc9c",
  su: "#5b9fc2",
};

/**
 * Haritanın üç boyutlu görünümünü kurar. Aynı türden her şey tek bir
 * `InstancedMesh` ile çizilir: 4096 karo da, yüzlerce ağaç da birkaç çizim
 * çağrısına sığar.
 */
export function haritaGörünümüKur(harita: Harita): Group {
  const grup = new Group();
  grup.name = "harita";
  // Görsel çeşitlilik de tohuma bağlıdır; aynı harita her açılışta aynı görünür.
  const rastgele = new Rastgele(harita.tohum ^ 0x9e37);

  grup.add(karolarıKur(harita, rastgele));
  grup.add(tahtayıKur(harita));
  grup.add(suyuKur(harita));
  grup.add(...ağaçlarıKur(harita, rastgele));
  grup.add(taşlarıKur(harita, rastgele));
  grup.add(...çalılarıKur(harita, rastgele));
  return grup;
}

function malzeme(
  renk: string,
  ek: Partial<ConstructorParameters<typeof MeshStandardMaterial>[0]> = {},
) {
  return new MeshStandardMaterial({
    color: renk,
    roughness: 0.9,
    metalness: 0,
    flatShading: true,
    ...ek,
  });
}

function örnekliKur(
  geometri: BufferGeometry,
  malz: MeshStandardMaterial,
  adet: number,
  gölgeDüşür = true,
): InstancedMesh {
  const örnekli = new InstancedMesh(geometri, malz, Math.max(1, adet));
  örnekli.count = adet;
  örnekli.castShadow = gölgeDüşür;
  örnekli.receiveShadow = true;
  return örnekli;
}

const geçiciMatris = new Matrix4();
const geçiciKonum = new Vector3();
const geçiciDönüş = new Quaternion();
const geçiciÖlçek = new Vector3();
const geçiciRenk = new Color();
const yukarı = new Vector3(0, 1, 0);

function yerleştir(
  örnekli: InstancedMesh,
  i: number,
  x: number,
  y: number,
  z: number,
  dönüş: number,
  ölçek: number | Vector3,
): void {
  geçiciKonum.set(x, y, z);
  geçiciDönüş.setFromAxisAngle(yukarı, dönüş);
  if (typeof ölçek === "number") geçiciÖlçek.setScalar(ölçek);
  else geçiciÖlçek.copy(ölçek);
  örnekli.setMatrixAt(i, geçiciMatris.compose(geçiciKonum, geçiciDönüş, geçiciÖlçek));
}

/** Rengi hafifçe açıp koyulaştırır; karolar dama tahtası gibi çeşitlenir. */
function tonla(renk: string, rastgele: Rastgele, oran = 0.05): Color {
  geçiciRenk.set(renk);
  geçiciRenk.offsetHSL(0, 0, rastgele.aralık(-oran, oran));
  return geçiciRenk;
}

function karolarıKur(harita: Harita, rastgele: Rastgele): InstancedMesh {
  const geometri = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const adet = harita.genişlik * harita.derinlik;
  const örnekli = örnekliKur(geometri, malzeme("#ffffff"), adet);
  örnekli.name = "karolar";
  const ölçek = new Vector3();

  for (let z = 0; z < harita.derinlik; z++) {
    for (let x = 0; x < harita.genişlik; x++) {
      const i = harita.indeks(x, z);
      const üst = harita.yükseklik(x, z);
      ölçek.set(1, üst - TABAN, 1);
      yerleştir(örnekli, i, x + 0.5, TABAN, z + 0.5, 0, ölçek);
      const arazi = harita.arazi(x, z);
      // Yüksek çimen basamakları bir ton daha açık olur; tepeler okunur.
      const renk = tonla(ARAZİ_RENKLERİ[arazi], rastgele, arazi === "su" ? 0.02 : 0.035);
      if (arazi === "çimen") renk.offsetHSL(0, 0, üst * 0.35);
      örnekli.setColorAt(i, renk);
    }
  }
  return örnekli;
}

/** Haritanın oturduğu ahşap kaide: diorama görünümünü tamamlar. */
function tahtayıKur(harita: Harita): Mesh {
  const kalınlık = 0.5;
  const pay = 0.8;
  const tahta = new Mesh(
    new BoxGeometry(harita.genişlik + pay * 2, kalınlık, harita.derinlik + pay * 2),
    malzeme("#9a7350"),
  );
  tahta.position.set(harita.genişlik / 2, TABAN - kalınlık / 2, harita.derinlik / 2);
  tahta.receiveShadow = true;
  tahta.name = "kaide";
  return tahta;
}

function suyuKur(harita: Harita): Mesh {
  const su = new Mesh(
    new PlaneGeometry(harita.genişlik, harita.derinlik).rotateX(-Math.PI / 2),
    new MeshStandardMaterial({
      color: "#6cc8ea",
      roughness: 0.25,
      metalness: 0,
      transparent: true,
      opacity: 0.72,
    }),
  );
  su.position.set(harita.genişlik / 2, SU_SEVİYESİ, harita.derinlik / 2);
  su.receiveShadow = true;
  su.name = "su";
  return su;
}

function kaynakKaroları(harita: Harita, tür: "ağaç" | "taş" | "çalı"): { x: number; z: number }[] {
  const sonuç: { x: number; z: number }[] = [];
  for (let z = 0; z < harita.derinlik; z++) {
    for (let x = 0; x < harita.genişlik; x++) {
      if (harita.kaynak(x, z) === tür) sonuç.push({ x, z });
    }
  }
  return sonuç;
}

/** Oyuncak çam ağaçları: kısa bir gövde ve üst üste iki koni. */
function ağaçlarıKur(harita: Harita, rastgele: Rastgele): InstancedMesh[] {
  const karolar = kaynakKaroları(harita, "ağaç");
  const gövde = örnekliKur(
    new CylinderGeometry(0.07, 0.1, 0.32, 6).translate(0, 0.16, 0),
    malzeme("#8a5a3b"),
    karolar.length,
  );
  const altTaç = örnekliKur(
    new ConeGeometry(0.36, 0.55, 7).translate(0, 0.5, 0),
    malzeme("#ffffff"),
    karolar.length,
  );
  const üstTaç = örnekliKur(
    new ConeGeometry(0.26, 0.45, 7).translate(0, 0.82, 0),
    malzeme("#ffffff"),
    karolar.length,
  );
  const yeşiller = ["#3f9a4a", "#4aa653", "#358a45", "#5bb35a"];

  karolar.forEach(({ x, z }, i) => {
    const px = x + 0.5 + rastgele.aralık(-0.12, 0.12);
    const pz = z + 0.5 + rastgele.aralık(-0.12, 0.12);
    const y = harita.yükseklik(x, z);
    const dönüş = rastgele.aralık(0, Math.PI * 2);
    const ölçek = rastgele.aralık(0.8, 1.2);
    yerleştir(gövde, i, px, y, pz, dönüş, ölçek);
    yerleştir(altTaç, i, px, y, pz, dönüş, ölçek);
    yerleştir(üstTaç, i, px, y, pz, dönüş, ölçek);
    const renk = tonla(rastgele.seç(yeşiller), rastgele, 0.03);
    altTaç.setColorAt(i, renk);
    üstTaç.setColorAt(i, renk.offsetHSL(0, 0, 0.04));
  });
  gövde.name = "ağaçGövdeleri";
  altTaç.name = "ağaçTaçları";
  return [gövde, altTaç, üstTaç];
}

/** Taş yatakları: her karoda iki üç irili ufaklı kaya. */
function taşlarıKur(harita: Harita, rastgele: Rastgele): InstancedMesh {
  const karolar = kaynakKaroları(harita, "taş");
  const kayaSayısı = 3;
  const örnekli = örnekliKur(
    new DodecahedronGeometry(0.22, 0),
    malzeme("#ffffff"),
    karolar.length * kayaSayısı,
  );
  const ölçek = new Vector3();
  let i = 0;
  for (const { x, z } of karolar) {
    const y = harita.yükseklik(x, z);
    for (let k = 0; k < kayaSayısı; k++) {
      const boy = rastgele.aralık(0.6, 1.25);
      ölçek.set(boy, boy * rastgele.aralık(0.6, 0.9), boy);
      yerleştir(
        örnekli,
        i,
        x + 0.5 + rastgele.aralık(-0.25, 0.25),
        y + 0.08 * boy,
        z + 0.5 + rastgele.aralık(-0.25, 0.25),
        rastgele.aralık(0, Math.PI * 2),
        ölçek,
      );
      örnekli.setColorAt(i, tonla("#a9a9b3", rastgele, 0.06));
      i++;
    }
  }
  örnekli.name = "taşlar";
  return örnekli;
}

/** Meyve çalıları: yuvarlak yeşil bir öbek ve üzerinde kırmızı meyveler. */
function çalılarıKur(harita: Harita, rastgele: Rastgele): InstancedMesh[] {
  const karolar = kaynakKaroları(harita, "çalı");
  const meyveSayısı = 5;
  const öbek = örnekliKur(new IcosahedronGeometry(0.3, 0), malzeme("#ffffff"), karolar.length);
  const meyve = örnekliKur(
    new IcosahedronGeometry(0.055, 0),
    malzeme("#e0344a", { roughness: 0.5 }),
    karolar.length * meyveSayısı,
    false,
  );
  const ölçek = new Vector3(1, 0.8, 1);
  let m = 0;
  karolar.forEach(({ x, z }, i) => {
    const px = x + 0.5;
    const pz = z + 0.5;
    const y = harita.yükseklik(x, z) + 0.22;
    yerleştir(öbek, i, px, y, pz, rastgele.aralık(0, Math.PI * 2), ölçek);
    öbek.setColorAt(i, tonla("#4f9e45", rastgele, 0.04));
    for (let k = 0; k < meyveSayısı; k++) {
      // Meyveler öbeğin üst yarısındaki yüzeye serpilir.
      const açı = rastgele.aralık(0, Math.PI * 2);
      const eğim = rastgele.aralık(0.2, 1.1);
      yerleştir(
        meyve,
        m++,
        px + Math.cos(açı) * Math.sin(eğim) * 0.29,
        y + Math.cos(eğim) * 0.23,
        pz + Math.sin(açı) * Math.sin(eğim) * 0.29,
        0,
        1,
      );
    }
  });
  öbek.name = "çalılar";
  return [öbek, meyve];
}
