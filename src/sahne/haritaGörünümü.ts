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
  OctahedronGeometry,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type MeshStandardMaterialParameters,
} from "three";
import { Rastgele } from "../çekirdek/rastgele";
import type { DışKuşak } from "../dünya/dışKuşak";
import { KAYNAK_MİKTARI, type Harita, type KaynakTürü } from "../dünya/harita";
import { ARAZİ_RENKLERİ, ÇİMEN_AÇILMASI } from "./araziRengi";
import { SU_SEVİYESİ } from "../dünya/haritaÜreteci";
import { dışKuşakGörünümüKur } from "./dışKuşakGörünümü";
import type { ModelAdı } from "./modelListesi";
import { modelParçaları, type ModelParçası } from "./modeller";

/** Karoların alt yüzü; harita bu düzlemden yükselen bloklardan oluşur. */
const TABAN = -0.7;
/** Neredeyse tükenmiş bir kaynak, ilk boyunun bu oranına kadar küçülür. */
const EN_KÜÇÜK_ORAN = 0.55;
const MEYVE_SAYISI = 5;
/**
 * Örnekli nesneler bu kadar karoluk kare parçalara bölünür. Kamera ve güneşin
 * gölge kamerası görmedikleri parçayı çizmez; tek parça hâlinde bütün harita
 * her karede iki kez (ekran ve gölge) çiziliyordu.
 */
const PARÇA_BOYU = 16;
/** Su yüzeyinin kenar uzunluğu; kamera hiçbir açıdan ucunu göremez. */
const SU_YÜZEYİ_BOYU = 2400;

/** Bir kaynak karosunu oluşturan tek bir örnek (ağacın tacı, kayalardan biri, bir meyve). */
interface Parça {
  örnekli: InstancedMesh;
  i: number;
  konum: Vector3;
  dönüş: number;
  ölçek: Vector3;
  /**
   * Kaynağın küçülme merkezi: karonun ortası, zemin hizasında. Bütün parçalar
   * buna doğru birlikte küçülür; meyve öbekten ayrılmaz, öbek yerden kalkmaz.
   */
  çapa: Vector3;
  /** Meyveyse sırası; kaynak azaldıkça meyveler birer birer kaybolur. */
  meyve?: number;
}

const geçiciMatris = new Matrix4();
const geçiciDönüş = new Quaternion();
const geçiciÖlçek = new Vector3();
const geçiciKonum = new Vector3();
const geçiciRenk = new Color();
const yukarı = new Vector3(0, 1, 0);

/**
 * Haritanın üç boyutlu görünümü. Aynı türden her şey tek bir `InstancedMesh`
 * ile çizilir: 4096 karo da, yüzlerce ağaç da birkaç çizim çağrısına sığar.
 * Kaynak azaldıkça modeli küçülür, bitince kaybolur.
 */
export class HaritaGörünümü {
  readonly grup = new Group();
  /** Karo indeksi → o karodaki kaynağın parçaları. */
  private readonly parçalar = new Map<number, Parça[]>();
  private readonly rastgele: Rastgele;

  constructor(
    private readonly harita: Harita,
    dışKuşak: DışKuşak,
  ) {
    this.grup.name = "harita";
    // Görsel çeşitlilik de tohuma bağlıdır; aynı harita her açılışta aynı görünür.
    this.rastgele = new Rastgele(harita.tohum ^ 0x9e37);

    this.grup.add(this.karolarıKur(), dışKuşakGörünümüKur(dışKuşak, harita.tohum), this.suyuKur());
    // Paket modelleri yüklüyse kaynaklar onlarla, değilse yedek şekillerle çizilir.
    this.grup.add(
      ...(this.modelliKaynaklarıKur("ağaç", ["ağaç.0", "ağaç.1", "ağaç.2"]) ?? this.ağaçlarıKur()),
      ...(this.modelliKaynaklarıKur("taş", ["taş.0", "taş.1"]) ?? [this.taşlarıKur()]),
      ...this.çalılarıKur(),
      ...(this.modelliKaynaklarıKur("altın", ["altın.0", "altın.1"]) ?? this.altınlarıKur()),
    );

    this.örneklileriParçala();
    harita.kaynakDeğişince((x, z, kalan, tür) => this.kaynakGüncelle(x, z, kalan, tür));
  }

  /**
   * Her örnekli nesneyi, örneklerinin konumuna göre `PARÇA_BOYU` karoluk
   * parçalara böler. Geometri ve malzeme paylaşılır; kaynak parçalarının
   * başvuruları yeni parçalara taşınır ki kaynak küçülürken doğru örnek değişsin.
   */
  private örneklileriParçala(): void {
    const matris = new Matrix4();
    const renk = new Color();
    const yeniYer = new Map<InstancedMesh, { örnekli: InstancedMesh; i: number }[]>();
    for (const çocuk of [...this.grup.children]) {
      if (!(çocuk instanceof InstancedMesh) || çocuk.count === 0) continue;
      const öbekler = new Map<number, number[]>();
      for (let i = 0; i < çocuk.count; i++) {
        çocuk.getMatrixAt(i, matris);
        const px = Math.floor(matris.elements[12]! / PARÇA_BOYU);
        const pz = Math.floor(matris.elements[14]! / PARÇA_BOYU);
        const anahtar = (px + 1000) * 4096 + (pz + 1000);
        let liste = öbekler.get(anahtar);
        if (!liste) öbekler.set(anahtar, (liste = []));
        liste.push(i);
      }
      const yerler: { örnekli: InstancedMesh; i: number }[] = [];
      for (const liste of öbekler.values()) {
        const parça = new InstancedMesh(çocuk.geometry, çocuk.material, liste.length);
        parça.name = çocuk.name;
        parça.castShadow = çocuk.castShadow;
        parça.receiveShadow = çocuk.receiveShadow;
        parça.renderOrder = çocuk.renderOrder;
        liste.forEach((eski, yeni) => {
          çocuk.getMatrixAt(eski, matris);
          parça.setMatrixAt(yeni, matris);
          if (çocuk.instanceColor) {
            çocuk.getColorAt(eski, renk);
            parça.setColorAt(yeni, renk);
          }
          yerler[eski] = { örnekli: parça, i: yeni };
        });
        parça.computeBoundingSphere();
        this.grup.add(parça);
      }
      this.grup.remove(çocuk);
      çocuk.dispose();
      yeniYer.set(çocuk, yerler);
    }
    for (const liste of this.parçalar.values()) {
      for (const p of liste) {
        const yer = yeniYer.get(p.örnekli)?.[p.i];
        if (!yer) continue;
        p.örnekli = yer.örnekli;
        p.i = yer.i;
      }
    }
  }

  private kaynakGüncelle(x: number, z: number, kalan: number, tür: KaynakTürü): void {
    const parçalar = this.parçalar.get(this.harita.indeks(x, z));
    if (!parçalar) return;
    const oran = kalan / KAYNAK_MİKTARI[tür];
    const görünenMeyve = Math.ceil(oran * MEYVE_SAYISI);
    const çarpan = kalan === 0 ? 0 : EN_KÜÇÜK_ORAN + (1 - EN_KÜÇÜK_ORAN) * oran;

    for (const p of parçalar) {
      const görünür = p.meyve === undefined || p.meyve < görünenMeyve;
      // Konum da boyutla aynı oranda çapaya yaklaşır; parçalar birbirine ve zemine yapışık kalır.
      geçiciKonum.copy(p.konum).sub(p.çapa).multiplyScalar(çarpan).add(p.çapa);
      geçiciÖlçek.copy(p.ölçek).multiplyScalar(görünür ? çarpan : 0);
      geçiciDönüş.setFromAxisAngle(yukarı, p.dönüş);
      p.örnekli.setMatrixAt(p.i, geçiciMatris.compose(geçiciKonum, geçiciDönüş, geçiciÖlçek));
      p.örnekli.instanceMatrix.needsUpdate = true;
    }
    if (kalan === 0) this.parçalar.delete(this.harita.indeks(x, z));
  }

  /** Bir örneği yerleştirir; karo verilirse parçayı o karonun kaynağına kaydeder. */
  private yerleştir(
    örnekli: InstancedMesh,
    i: number,
    konum: Vector3,
    dönüş: number,
    ölçek: number | Vector3,
    karo?: { x: number; z: number },
    meyve?: number,
  ): void {
    const ölçekVektörü = typeof ölçek === "number" ? new Vector3().setScalar(ölçek) : ölçek.clone();
    geçiciDönüş.setFromAxisAngle(yukarı, dönüş);
    örnekli.setMatrixAt(i, geçiciMatris.compose(konum, geçiciDönüş, ölçekVektörü));
    if (!karo) return;
    const anahtar = this.harita.indeks(karo.x, karo.z);
    const liste = this.parçalar.get(anahtar) ?? [];
    const çapa = new Vector3(karo.x + 0.5, this.harita.yükseklik(karo.x, karo.z), karo.z + 0.5);
    liste.push({ örnekli, i, konum: konum.clone(), dönüş, ölçek: ölçekVektörü, çapa, meyve });
    this.parçalar.set(anahtar, liste);
  }

  /** Rengi hafifçe açıp koyulaştırır; karolar dama tahtası gibi çeşitlenir. */
  private tonla(renk: string, oran = 0.05): Color {
    geçiciRenk.set(renk);
    geçiciRenk.offsetHSL(0, 0, this.rastgele.aralık(-oran, oran));
    return geçiciRenk;
  }

  private kaynakKaroları(tür: KaynakTürü): { x: number; z: number }[] {
    const sonuç: { x: number; z: number }[] = [];
    for (let z = 0; z < this.harita.derinlik; z++) {
      for (let x = 0; x < this.harita.genişlik; x++) {
        if (this.harita.kaynak(x, z) === tür) sonuç.push({ x, z });
      }
    }
    return sonuç;
  }

  private karolarıKur(): InstancedMesh {
    const { harita } = this;
    const geometri = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const örnekli = örnekliKur(geometri, malzeme("#ffffff"), harita.genişlik * harita.derinlik);
    örnekli.name = "karolar";

    for (let z = 0; z < harita.derinlik; z++) {
      for (let x = 0; x < harita.genişlik; x++) {
        const i = harita.indeks(x, z);
        const üst = harita.yükseklik(x, z);
        this.yerleştir(
          örnekli,
          i,
          new Vector3(x + 0.5, TABAN, z + 0.5),
          0,
          new Vector3(1, üst - TABAN, 1),
        );
        const arazi = harita.arazi(x, z);
        // Yüksek çimen basamakları bir ton daha açık olur; tepeler okunur.
        const renk = this.tonla(ARAZİ_RENKLERİ[arazi], arazi === "su" ? 0.02 : 0.035);
        if (arazi === "çimen") renk.offsetHSL(0, 0, üst * ÇİMEN_AÇILMASI);
        örnekli.setColorAt(i, renk);
      }
    }
    return örnekli;
  }

  private suyuKur(): Mesh {
    const { harita } = this;
    const su = new Mesh(
      // Su yüzeyi haritanın dışında açık denize kadar uzanır.
      new PlaneGeometry(SU_YÜZEYİ_BOYU, SU_YÜZEYİ_BOYU).rotateX(-Math.PI / 2),
      new MeshStandardMaterial({
        color: "#6cc8ea",
        // Güneşin parlaması açık denizde geniş beyaz bir leke olmasın diye yüzey biraz mattır.
        roughness: 0.5,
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

  /**
   * Kaynakları paket modelleriyle çizer: her karoya çeşitlerden biri, rastgele
   * bir dönüş ve boyla konur. Her çeşidin her parçası tek bir `InstancedMesh`
   * olur. Modellerden biri bile yoksa `null` döner, yedek şekiller kullanılır.
   */
  private modelliKaynaklarıKur(
    tür: KaynakTürü,
    adlar: readonly ModelAdı[],
  ): InstancedMesh[] | null {
    const çeşitler: (readonly ModelParçası[])[] = [];
    for (const ad of adlar) {
      const parçalar = modelParçaları(ad);
      if (!parçalar) return null;
      çeşitler.push(parçalar);
    }
    const r = this.rastgele;
    const karolar = this.kaynakKaroları(tür);
    const seçilen = karolar.map(() => r.tamSayı(0, çeşitler.length - 1));
    const sonuç: InstancedMesh[] = [];
    çeşitler.forEach((parçalar, ç) => {
      const adet = seçilen.filter((s) => s === ç).length;
      const örnekliler = parçalar.map((p) => {
        const örnekli = örnekliKur(p.geometri, kaynakMalzemesi(tür, p.malzeme), adet);
        örnekli.name = `${tür}-${ç}`;
        sonuç.push(örnekli);
        return örnekli;
      });
      let i = 0;
      karolar.forEach((karo, k) => {
        if (seçilen[k] !== ç) return;
        const konum = new Vector3(
          karo.x + 0.5 + r.aralık(-0.1, 0.1),
          this.harita.yükseklik(karo.x, karo.z),
          karo.z + 0.5 + r.aralık(-0.1, 0.1),
        );
        const dönüş = r.aralık(0, Math.PI * 2);
        const ölçek = r.aralık(0.85, 1.15);
        const ton = this.tonla("#f2f2f2", 0.05);
        for (const örnekli of örnekliler) {
          this.yerleştir(örnekli, i, konum, dönüş, ölçek, karo);
          örnekli.setColorAt(i, ton);
        }
        i++;
      });
    });
    return sonuç;
  }

  /** Oyuncak çam ağaçları: kısa bir gövde ve üst üste iki koni. */
  private ağaçlarıKur(): InstancedMesh[] {
    const karolar = this.kaynakKaroları("ağaç");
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
    const r = this.rastgele;

    karolar.forEach((karo, i) => {
      const konum = new Vector3(
        karo.x + 0.5 + r.aralık(-0.12, 0.12),
        this.harita.yükseklik(karo.x, karo.z),
        karo.z + 0.5 + r.aralık(-0.12, 0.12),
      );
      const dönüş = r.aralık(0, Math.PI * 2);
      const ölçek = r.aralık(0.8, 1.2);
      for (const parça of [gövde, altTaç, üstTaç])
        this.yerleştir(parça, i, konum, dönüş, ölçek, karo);
      const renk = this.tonla(r.seç(yeşiller), 0.03);
      altTaç.setColorAt(i, renk);
      üstTaç.setColorAt(i, renk.offsetHSL(0, 0, 0.04));
    });
    gövde.name = "ağaçGövdeleri";
    altTaç.name = "ağaçTaçları";
    return [gövde, altTaç, üstTaç];
  }

  /** Taş yatakları: her karoda üç irili ufaklı kaya. */
  private taşlarıKur(): InstancedMesh {
    const karolar = this.kaynakKaroları("taş");
    const kayaSayısı = 3;
    const örnekli = örnekliKur(
      new DodecahedronGeometry(0.22, 0),
      malzeme("#ffffff"),
      karolar.length * kayaSayısı,
    );
    const r = this.rastgele;
    let i = 0;
    for (const karo of karolar) {
      const y = this.harita.yükseklik(karo.x, karo.z);
      for (let k = 0; k < kayaSayısı; k++) {
        const boy = r.aralık(0.6, 1.25);
        const konum = new Vector3(
          karo.x + 0.5 + r.aralık(-0.25, 0.25),
          y + 0.08 * boy,
          karo.z + 0.5 + r.aralık(-0.25, 0.25),
        );
        const ölçek = new Vector3(boy, boy * r.aralık(0.6, 0.9), boy);
        this.yerleştir(örnekli, i, konum, r.aralık(0, Math.PI * 2), ölçek, karo);
        örnekli.setColorAt(i, this.tonla("#a9a9b3", 0.06));
        i++;
      }
    }
    örnekli.name = "taşlar";
    return örnekli;
  }

  /** Altın madenleri: koyu kayalar ve aralarından parlayan altın parçaları. */
  private altınlarıKur(): InstancedMesh[] {
    const karolar = this.kaynakKaroları("altın");
    const kayaSayısı = 2;
    const parçaSayısı = 3;
    const kaya = örnekliKur(
      new DodecahedronGeometry(0.22, 0),
      malzeme("#ffffff"),
      karolar.length * kayaSayısı,
    );
    const parça = örnekliKur(
      new OctahedronGeometry(0.1, 0),
      malzeme("#f2c14e", { roughness: 0.35, metalness: 0.45 }),
      karolar.length * parçaSayısı,
    );
    const r = this.rastgele;
    let k = 0;
    let p = 0;
    for (const karo of karolar) {
      const y = this.harita.yükseklik(karo.x, karo.z);
      for (let i = 0; i < kayaSayısı; i++) {
        const boy = r.aralık(0.8, 1.2);
        const konum = new Vector3(
          karo.x + 0.5 + r.aralık(-0.2, 0.2),
          y + 0.08 * boy,
          karo.z + 0.5 + r.aralık(-0.2, 0.2),
        );
        const ölçek = new Vector3(boy, boy * r.aralık(0.6, 0.85), boy);
        this.yerleştir(kaya, k, konum, r.aralık(0, Math.PI * 2), ölçek, karo);
        kaya.setColorAt(k, this.tonla("#a8874c", 0.05));
        k++;
      }
      for (let i = 0; i < parçaSayısı; i++) {
        // Parça yarısı toprağa gömülü durur; havada asılı kalmaz.
        const boy = r.aralık(0.7, 1.2);
        const konum = new Vector3(
          karo.x + 0.5 + r.aralık(-0.28, 0.28),
          y + 0.04 * boy,
          karo.z + 0.5 + r.aralık(-0.28, 0.28),
        );
        const ölçek = new Vector3().setScalar(boy);
        this.yerleştir(parça, p++, konum, r.aralık(0, Math.PI * 2), ölçek, karo);
      }
    }
    kaya.name = "altın-kayaları";
    parça.name = "altın-parçaları";
    return [kaya, parça];
  }

  /** Meyve çalıları: yuvarlak yeşil bir öbek ve üzerinde kırmızı meyveler. */
  private çalılarıKur(): InstancedMesh[] {
    const karolar = this.kaynakKaroları("çalı");
    const öbek = örnekliKur(new IcosahedronGeometry(0.3, 0), malzeme("#ffffff"), karolar.length);
    const meyve = örnekliKur(
      new IcosahedronGeometry(0.055, 0),
      malzeme("#e0344a", { roughness: 0.5 }),
      karolar.length * MEYVE_SAYISI,
      false,
    );
    const r = this.rastgele;
    let m = 0;
    karolar.forEach((karo, i) => {
      const px = karo.x + 0.5;
      const pz = karo.z + 0.5;
      const y = this.harita.yükseklik(karo.x, karo.z) + 0.22;
      this.yerleştir(
        öbek,
        i,
        new Vector3(px, y, pz),
        r.aralık(0, Math.PI * 2),
        new Vector3(1, 0.8, 1),
        karo,
      );
      öbek.setColorAt(i, this.tonla("#4f9e45", 0.04));
      for (let k = 0; k < MEYVE_SAYISI; k++) {
        // Meyveler öbeğin üst yarısındaki yüzeye serpilir.
        const açı = r.aralık(0, Math.PI * 2);
        const eğim = r.aralık(0.2, 1.1);
        const konum = new Vector3(
          px + Math.cos(açı) * Math.sin(eğim) * 0.29,
          y + Math.cos(eğim) * 0.23,
          pz + Math.sin(açı) * Math.sin(eğim) * 0.29,
        );
        this.yerleştir(meyve, m++, konum, 0, 1, karo, k);
      }
    });
    öbek.name = "çalılar";
    return [öbek, meyve];
  }
}

function malzeme(renk: string, ek: MeshStandardMaterialParameters = {}): MeshStandardMaterial {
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

/** Altın madeninin kendine ait malzemeleri; ilk istekte kurulur, paylaşılır. */
const altınMalzemeleri = new Map<string, MeshStandardMaterial>();

/**
 * Paketteki altın madeni taş madeniyle aynı gri kayayı kullanır ve damarları
 * incedir; uzaktan ayırt edilmez. Altın madeninde kaya sıcak toprak sarısına,
 * damarlar doygun, hafif parlayan altına döner. Öbür modeller etkilenmez.
 */
function kaynakMalzemesi(tür: KaynakTürü, m: MeshStandardMaterial): MeshStandardMaterial {
  if (tür !== "altın" || (m.name !== "Gold" && m.name !== "Stone")) return m;
  let yeni = altınMalzemeleri.get(m.name);
  if (!yeni) {
    yeni = m.clone();
    if (m.name === "Gold") {
      yeni.color.set("#ffc21f");
      yeni.emissive.set("#c08400");
      yeni.emissiveIntensity = 0.55;
      yeni.metalness = 0.5;
      yeni.roughness = 0.3;
    } else {
      yeni.color.set("#a8874c");
    }
    altınMalzemeleri.set(m.name, yeni);
  }
  return yeni;
}
