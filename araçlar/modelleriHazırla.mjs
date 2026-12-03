// Dış model paketlerini oyunun tek model dosyasına dönüştürür.
//
// Kullanım:
//   node araçlar/modelleriHazırla.mjs <paketler klasörü>
//
// Paketler klasöründe her paket kendi alt klasöründedir: `rts`, `karakter`,
// `hayvan`, `kale` (bkz. `src/sahne/modelListesi.ts`, `Paket`). Paketler depoda
// tutulmaz; yalnızca çıktısı (`src/sahne/varlıklar/modeller.glb`) tutulur.
//
// Sabit modeller (binalar, kaynaklar, mancınık) ortalanır, tabanı y = 0'a
// oturtulur ve listedeki genişliğe ölçeklenir. Dokulu sabit modellerde her
// üçgen dokudaki rengine göre ayrı bir malzemeye düşer; mavi parçalar takım
// malzemesi olur.
//
// Canlı modeller (birimler, hayvanlar) iskeletleriyle alınır. Kemiğe bağlı
// ayrı parçalar (silah, kemer, yüz) derili ağa o kemiğe tam ağırlıkla katılır;
// böylece her canlı tek bir ağ, tek bir malzemedir. Doku üçgen başına köşe
// rengine çevrilir ve atılır. Yalnızca listede adı geçen animasyonlar kalır.

import { statSync, existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join as yolBirleştir } from "node:path";
import { Accessor, Document, NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression, KHRMeshQuantization } from "@gltf-transform/extensions";
import { MeshoptEncoder } from "meshoptimizer";
import {
  dedup,
  getBounds,
  mergeDocuments,
  meshopt,
  prune,
  resample,
  unpartition,
  weld,
} from "@gltf-transform/functions";
import { getPixels } from "ndarray-pixels";
import { Matrix4, Vector3 } from "three";
import { CANLI_KAYNAKLARI, MODEL_KAYNAKLARI, TAKIM_MALZEMESİ } from "../src/sahne/modelListesi.ts";

const kaynak = process.argv[2];
if (!kaynak) {
  console.error("Kullanım: node araçlar/modelleriHazırla.mjs <paketler klasörü>");
  process.exit(1);
}
const çıktıKlasörü = new URL("../src/sahne/varlıklar/", import.meta.url);
const çıktı = new URL("modeller.glb", çıktıKlasörü);

await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions([KHRMeshQuantization, EXTMeshoptCompression])
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const hedef = new Document();
hedef.createBuffer();
const sahne = hedef.createScene("modeller");
hedef.getRoot().setDefaultScene(sahne);

/** Dosyanın varsayılan sahnesi. */
function kökSahnesi(belge) {
  return belge.getRoot().getDefaultScene() ?? belge.getRoot().listScenes()[0];
}

/** Paketteki dosyayı okur; `.gltf` yoksa `.glb` dener. */
async function oku(paket, dosya) {
  const yol = yolBirleştir(kaynak, paket, dosya);
  return io.read(existsSync(`${yol}.gltf`) ? `${yol}.gltf` : `${yol}.glb`);
}

/** sRGB renk bileşenini (0..1) doğrusal renge çevirir; glTF köşe rengi doğrusaldır. */
function doğrusal(c) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/**
 * Malzemenin (u, v) noktasındaki doğrusal rengini veren işlev. Dokusuz
 * malzemede renk sabittir. Dokunun her pikseli bir kez çözülür.
 */
async function renkÖrnekleyici(malzeme) {
  const çarpan = malzeme?.getBaseColorFactor() ?? [1, 1, 1, 1];
  const doku = malzeme?.getBaseColorTexture();
  if (!doku) return () => [çarpan[0], çarpan[1], çarpan[2]];
  const piksel = await getPixels(doku.getImage(), doku.getMimeType());
  const [g, y] = piksel.shape;
  const kesir = (a) => a - Math.floor(a);
  return (u, v) => {
    const px = Math.min(g - 1, Math.floor(kesir(u) * g));
    const py = Math.min(y - 1, Math.floor(kesir(v) * y));
    return [0, 1, 2].map((i) => doğrusal(piksel.get(px, py, i) / 255) * çarpan[i]);
  };
}

/** Parçanın üçgenlerinin köşe sıraları. */
function üçgenler(parça) {
  const sıra = parça.getIndices();
  const adet = sıra ? sıra.getCount() : parça.getAttribute("POSITION").getCount();
  const sonuç = new Uint32Array(adet);
  for (let i = 0; i < adet; i++) sonuç[i] = sıra ? sıra.getScalar(i) : i;
  return sonuç;
}

/** Üçgenin dokudaki ortalama rengi: üç köşenin UV ortalamasından okunur. */
function üçgenRengi(örnekle, uv, a, b, c) {
  if (!uv) return örnekle(0, 0);
  const [ua, va] = uv.getElement(a, []);
  const [ub, vb] = uv.getElement(b, []);
  const [uc, vc] = uv.getElement(c, []);
  return örnekle((ua + ub + uc) / 3, (va + vb + vc) / 3);
}

/** Kenney paletindeki mavi: sancaklar ve kuşatma makinelerinin boyalı parçaları. */
function maviMi([r, g, b]) {
  return b > 0.05 && b > r * 1.6 && b > g * 1.15;
}

/**
 * Dokulu sabit modelin her parçasını, üçgenlerinin dokudaki rengine göre
 * malzemelere böler. Mavi üçgenler takım malzemesine düşer.
 */
async function paletiAyır(belge) {
  const malzemeler = new Map();
  for (const ağ of belge.getRoot().listMeshes()) {
    for (const parça of ağ.listPrimitives()) {
      const eski = parça.getMaterial();
      if (!eski?.getBaseColorTexture()) continue;
      const örnekle = await renkÖrnekleyici(eski);
      const uv = parça.getAttribute("TEXCOORD_0");
      const sıra = üçgenler(parça);
      const kümeler = new Map();
      for (let i = 0; i < sıra.length; i += 3) {
        const renk = üçgenRengi(örnekle, uv, sıra[i], sıra[i + 1], sıra[i + 2]);
        const ad = maviMi(renk)
          ? TAKIM_MALZEMESİ
          : "Palet_" +
            renk
              .map((c) =>
                Math.round(c * 255)
                  .toString(16)
                  .padStart(2, "0"),
              )
              .join("");
        if (!kümeler.has(ad)) kümeler.set(ad, { renk, sıra: [] });
        kümeler.get(ad).sıra.push(sıra[i], sıra[i + 1], sıra[i + 2]);
      }
      for (const [ad, { renk, sıra: küme }] of kümeler) {
        let malzeme = malzemeler.get(ad);
        if (!malzeme) {
          malzeme = belge.createMaterial(ad).setBaseColorFactor([...renk, 1]);
          malzemeler.set(ad, malzeme);
        }
        const yeni = belge
          .createPrimitive()
          .setAttribute("POSITION", parça.getAttribute("POSITION"))
          .setIndices(
            belge.createAccessor().setType(Accessor.Type.SCALAR).setArray(new Uint32Array(küme)),
          )
          .setMaterial(malzeme);
        ağ.addPrimitive(yeni);
      }
      ağ.removePrimitive(parça);
      parça.dispose();
    }
  }
}

/** Sabit modeli ortalar, ölçekler ve ad taşıyan bir kaba koyar. */
async function sabitHazırla(ad, { paket = "rts", dosya, genişlik, sınırDosyası }) {
  const belge = await oku(paket, dosya);
  await paletiAyır(belge);
  const kökSahne = kökSahnesi(belge);
  const sınırBelgesi = sınırDosyası ? await oku(paket, sınırDosyası) : belge;
  const { min, max } = getBounds(kökSahnesi(sınırBelgesi));
  const ölçek = genişlik / Math.max(max[0] - min[0], max[2] - min[2]);
  const kap = belge
    .createNode(ad)
    .setScale([ölçek, ölçek, ölçek])
    .setTranslation([
      (-(min[0] + max[0]) / 2) * ölçek,
      -min[1] * ölçek,
      (-(min[2] + max[2]) / 2) * ölçek,
    ]);
  for (const çocuk of kökSahne.listChildren()) {
    kökSahne.removeChild(çocuk);
    kap.addChild(çocuk);
  }
  kökSahne.addChild(kap);
  // Oyun düz gölgelendirme kullanır (flatShading): yüz normali çizimde
  // hesaplanır. Normal ve UV atılınca aynı konumdaki köşeler birleşebilir.
  for (const ağ of belge.getRoot().listMeshes()) {
    for (const parça of ağ.listPrimitives()) {
      parça.setAttribute("NORMAL", null);
      parça.setAttribute("TEXCOORD_0", null);
    }
  }
  for (const malzeme of belge.getRoot().listMaterials()) malzeme.setBaseColorTexture(null);
  return belge;
}

/** Düğümün dünya matrisi (three biçiminde). */
function dünyaMatrisi(düğüm) {
  return new Matrix4().fromArray(düğüm.getWorldMatrix());
}

/** Düğümün iskelette yer alan en yakın atası; yoksa `null`. */
function enYakınEklem(düğüm, eklemSırası) {
  for (let ata = düğüm.getParentNode(); ata; ata = ata.getParentNode()) {
    if (eklemSırası.has(ata)) return eklemSırası.get(ata);
  }
  return null;
}

/**
 * Canlı modeli hazırlar: bütün parçalar tek bir derili ağa, tek malzemeye
 * toplanır; renk köşelere yazılır; listede olmayan animasyonlar atılır.
 */
async function canlıHazırla(ad, { paket, dosya, boy, klipler, parlaklık = 1 }) {
  const belge = await oku(paket, dosya);
  const kök = belge.getRoot();
  const kökSahne = kökSahnesi(belge);
  const deri = kök.listSkins()[0];
  const eklemSırası = new Map(deri.listJoints().map((eklem, i) => [eklem, i]));
  const düğümler = kök.listNodes();
  const derili = düğümler.find((d) => d.getSkin() === deri);
  const derilininTersi = dünyaMatrisi(derili).invert();

  const konumlar = [];
  const renkler = [];
  const eklemler = [];
  const ağırlıklar = [];
  const sıralar = [];
  const v = new Vector3();
  for (const düğüm of düğümler) {
    const ağ = düğüm.getMesh();
    if (!ağ) continue;
    // Derili ağın köşeleri zaten bağlanma uzayındadır. Kemiğe bağlı sabit
    // parça ise duruş anındaki dünya konumundan bu uzaya taşınır.
    const derilMi = düğüm.getSkin() === deri;
    const dönüşüm = derilMi ? new Matrix4() : derilininTersi.clone().multiply(dünyaMatrisi(düğüm));
    const sabitEklem = derilMi ? null : enYakınEklem(düğüm, eklemSırası);
    if (!derilMi && sabitEklem === null) {
      throw new Error(`${dosya}: ${düğüm.getName()} hiçbir kemiğe bağlı değil`);
    }
    for (const parça of ağ.listPrimitives()) {
      const örnekle = await renkÖrnekleyici(parça.getMaterial());
      const konum = parça.getAttribute("POSITION");
      const uv = parça.getAttribute("TEXCOORD_0");
      const eklem = parça.getAttribute("JOINTS_0");
      const ağırlık = parça.getAttribute("WEIGHTS_0");
      const ilk = konumlar.length / 3;
      for (let s = 0; s < konum.getCount(); s++) {
        v.fromArray(konum.getElement(s, [])).applyMatrix4(dönüşüm);
        konumlar.push(v.x, v.y, v.z);
        // Renk köşenin dokudaki noktasından okunur; dokusuz malzemede sabittir.
        const [u, w] = uv ? uv.getElement(s, []) : [0, 0];
        for (const c of örnekle(u, w)) renkler.push(Math.min(1, c * parlaklık));
        if (derilMi) {
          eklemler.push(...eklem.getElement(s, []));
          ağırlıklar.push(...ağırlık.getElement(s, []));
        } else {
          eklemler.push(sabitEklem, 0, 0, 0);
          ağırlıklar.push(1, 0, 0, 0);
        }
      }
      for (const s of üçgenler(parça)) sıralar.push(ilk + s);
    }
  }
  for (const düğüm of düğümler) if (düğüm.getMesh()) düğüm.setMesh(null);

  const erişimci = (tür, dizi) => belge.createAccessor().setType(tür).setArray(dizi);
  const parça = belge
    .createPrimitive()
    .setAttribute("POSITION", erişimci("VEC3", new Float32Array(konumlar)))
    .setAttribute("COLOR_0", erişimci("VEC3", new Float32Array(renkler)))
    .setAttribute("JOINTS_0", erişimci("VEC4", new Uint16Array(eklemler)))
    .setAttribute("WEIGHTS_0", erişimci("VEC4", new Float32Array(ağırlıklar)))
    .setIndices(erişimci("SCALAR", new Uint32Array(sıralar)))
    .setMaterial(belge.createMaterial("Canlı"));
  derili.setMesh(belge.createMesh(ad).addPrimitive(parça));

  // Yalnızca istenen animasyonlar kalır; adları `ad:klip` olur.
  const istenen = new Map(Object.entries(klipler).map(([klip, paketAdı]) => [paketAdı, klip]));
  for (const animasyon of kök.listAnimations()) {
    const paketAdı = animasyon.getName().split("|").pop();
    const klip = istenen.get(paketAdı);
    if (klip) {
      animasyon.setName(`${ad}:${klip}`);
      istenen.delete(paketAdı);
    } else animasyonuSil(animasyon);
  }
  for (const animasyon of kök.listAnimations()) durağanİzleriAt(animasyon);
  if (istenen.size) throw new Error(`${dosya}: animasyon yok: ${[...istenen.keys()].join(", ")}`);

  // Boy bağlanma duruşundaki köşelerden ölçülür; ayaklar y = 0'a oturur.
  let enAz = [Infinity, Infinity, Infinity];
  let enÇok = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < konumlar.length; i += 3) {
    for (let e = 0; e < 3; e++) {
      enAz[e] = Math.min(enAz[e], konumlar[i + e]);
      enÇok[e] = Math.max(enÇok[e], konumlar[i + e]);
    }
  }
  const ölçek = boy / (enÇok[1] - enAz[1]);
  const kap = belge
    .createNode(ad)
    .setScale([ölçek, ölçek, ölçek])
    .setTranslation([
      (-(enAz[0] + enÇok[0]) / 2) * ölçek,
      -enAz[1] * ölçek,
      (-(enAz[2] + enÇok[2]) / 2) * ölçek,
    ]);
  for (const çocuk of kökSahne.listChildren()) {
    kökSahne.removeChild(çocuk);
    kap.addChild(çocuk);
  }
  kökSahne.addChild(kap);
  for (const malzeme of kök.listMaterials()) if (malzeme.getName() !== "Canlı") malzeme.dispose();
  return belge;
}

/** Animasyonu kanalları ve örnekleyicileriyle siler; yalnız animasyonu silmek erişimcileri bırakır. */
function animasyonuSil(animasyon) {
  for (const kanal of animasyon.listChannels()) kanal.dispose();
  for (const örnekleyici of animasyon.listSamplers()) örnekleyici.dispose();
  animasyon.dispose();
}

/**
 * Kemiği dinlenme duruşundan hiç ayırmayan izleri atar. İzi olmayan kemik
 * three.js'te dinlenme duruşunda kalır; sonuç aynıdır, dosya küçülür.
 */
function durağanİzleriAt(animasyon) {
  const yol = { translation: "getTranslation", rotation: "getRotation", scale: "getScale" };
  for (const kanal of animasyon.listChannels()) {
    const düğüm = kanal.getTargetNode();
    const okuyucu = yol[kanal.getTargetPath()];
    if (!düğüm || !okuyucu) continue;
    const dinlenme = düğüm[okuyucu]();
    const çıktı = kanal.getSampler().getOutput();
    let durağan = true;
    for (let i = 0; i < çıktı.getCount() && durağan; i++) {
      const değer = çıktı.getElement(i, []);
      for (let e = 0; e < değer.length; e++) {
        if (Math.abs(değer[e] - dinlenme[e]) > 1e-4) durağan = false;
      }
    }
    if (!durağan) continue;
    const örnekleyici = kanal.getSampler();
    kanal.dispose();
    if (!örnekleyici.listParents().some((p) => p !== animasyon && p.propertyType !== "Root")) {
      örnekleyici.dispose();
    }
  }
}

/** Belgenin sahnesini ortak belgeye taşır. */
function ekle(belge) {
  const kökSahne = kökSahnesi(belge);
  const eşleme = mergeDocuments(hedef, belge);
  const taşınan = eşleme.get(kökSahne);
  for (const çocuk of taşınan.listChildren()) {
    taşınan.removeChild(çocuk);
    sahne.addChild(çocuk);
  }
  for (const sahneler of hedef.getRoot().listScenes()) if (sahneler !== sahne) sahneler.dispose();
}

for (const [ad, model] of Object.entries(MODEL_KAYNAKLARI)) ekle(await sabitHazırla(ad, model));
for (const [ad, canlı] of Object.entries(CANLI_KAYNAKLARI)) ekle(await canlıHazırla(ad, canlı));

await hedef.transform(
  unpartition(),
  dedup(),
  weld(),
  resample(),
  dedup(),
  prune({ keepLeaves: true }),
  meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  prune({ keepLeaves: true }),
);
await mkdir(çıktıKlasörü, { recursive: true });
await io.write(fileURLToPath(çıktı), hedef);
const boyut = statSync(çıktı).size;
const adet = Object.keys(MODEL_KAYNAKLARI).length + Object.keys(CANLI_KAYNAKLARI).length;
console.log(`${adet} model, ${(boyut / 1024).toFixed(0)} KB`);
