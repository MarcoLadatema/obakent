// Dış model paketini oyunun tek model dosyasına dönüştürür.
//
// Kullanım:
//   node araçlar/modelleriHazırla.mjs <paketin glTF klasörü>
//
// Paket depoda tutulmaz; yalnızca çıktısı (`src/sahne/varlıklar/modeller.glb`)
// tutulur. Hangi dosyanın hangi adla alınacağı `src/sahne/modelListesi.ts`
// içindedir. Her model ortalanır, tabanı y = 0'a oturtulur ve listedeki
// genişliğe ölçeklenir; sonra hepsi tek bir sahnede, adlarıyla toplanır.
// Aynı malzemeler birleştirilir, köşe verisi meshopt ile sıkıştırılır.

import { statSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join as yolBirleştir } from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression, KHRMeshQuantization } from "@gltf-transform/extensions";
import { MeshoptEncoder } from "meshoptimizer";
import {
  dedup,
  getBounds,
  mergeDocuments,
  meshopt,
  prune,
  unpartition,
  weld,
} from "@gltf-transform/functions";
import { MODEL_KAYNAKLARI } from "../src/sahne/modelListesi.ts";

const kaynak = process.argv[2];
if (!kaynak) {
  console.error("Kullanım: node araçlar/modelleriHazırla.mjs <paketin glTF klasörü>");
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

for (const [ad, { dosya, genişlik, sınırDosyası }] of Object.entries(MODEL_KAYNAKLARI)) {
  const belge = await io.read(yolBirleştir(kaynak, `${dosya}.gltf`));
  const kökSahne = kökSahnesi(belge);
  const sınırBelgesi = sınırDosyası
    ? await io.read(yolBirleştir(kaynak, `${sınırDosyası}.gltf`))
    : belge;
  const { min, max } = getBounds(kökSahnesi(sınırBelgesi));
  const ölçek = genişlik / Math.max(max[0] - min[0], max[2] - min[2]);
  const ortaX = (min[0] + max[0]) / 2;
  const ortaZ = (min[2] + max[2]) / 2;
  const kap = belge
    .createNode(ad)
    .setScale([ölçek, ölçek, ölçek])
    .setTranslation([-ortaX * ölçek, -min[1] * ölçek, -ortaZ * ölçek]);
  for (const çocuk of kökSahne.listChildren()) {
    kökSahne.removeChild(çocuk);
    kap.addChild(çocuk);
  }
  kökSahne.addChild(kap);
  // Oyun düz gölgelendirme kullanır (flatShading): yüz normali çizimde
  // hesaplanır. Normal atılınca aynı konumdaki köşeler birleşebilir.
  for (const ağ of belge.getRoot().listMeshes()) {
    for (const parça of ağ.listPrimitives()) parça.setAttribute("NORMAL", null);
  }

  const eşleme = mergeDocuments(hedef, belge);
  const taşınan = eşleme.get(kökSahne);
  for (const çocuk of taşınan.listChildren()) {
    taşınan.removeChild(çocuk);
    sahne.addChild(çocuk);
  }
  taşınan.dispose();
}

await hedef.transform(
  unpartition(),
  dedup(),
  weld(),
  prune(),
  meshopt({ encoder: MeshoptEncoder, level: "medium" }),
);
await mkdir(çıktıKlasörü, { recursive: true });
await io.write(fileURLToPath(çıktı), hedef);
const boyut = statSync(çıktı).size;
console.log(`${Object.keys(MODEL_KAYNAKLARI).length} model, ${(boyut / 1024).toFixed(0)} KB`);
