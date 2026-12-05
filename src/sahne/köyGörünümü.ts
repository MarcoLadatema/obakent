import { halkaZemini } from "./halkaZemini";
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RingGeometry,
  DoubleSide,
  type Material,
} from "three";
import type { Takım } from "../birimler/birim";
import { Rastgele } from "../çekirdek/rastgele";
import type { Harita } from "../dünya/harita";
import { KÖY_BOYUTU, type Köy } from "../köyler/köy";
import { alanınZeminRengi } from "./araziRengi";
import { TAKIM_RENKLERİ } from "./birimGörünümü";
import { modelKopyası } from "./modeller";

function düzMalzeme(renk: string, ek: Partial<{ side: typeof DoubleSide }> = {}) {
  return new MeshStandardMaterial({ color: renk, roughness: 0.9, flatShading: true, ...ek });
}
const duvarRengi = düzMalzeme("#d8c49a");
const çatıRengi = düzMalzeme("#a0523a");
const tahtaRengi = düzMalzeme("#7d5434");
const taşRengi = düzMalzeme("#a9a196");
const zeminRengi = düzMalzeme("#b9a27a");
const bayrakRenkleri: Record<Takım | "tarafsız" | "teslim", Material> = {
  0: düzMalzeme(TAKIM_RENKLERİ[0], { side: DoubleSide }),
  1: düzMalzeme(TAKIM_RENKLERİ[1], { side: DoubleSide }),
  tarafsız: düzMalzeme("#f2f2ee", { side: DoubleSide }),
  teslim: düzMalzeme("#8a8a84", { side: DoubleSide }),
};
const seçimMalzemesi = new MeshBasicMaterial({
  color: "#ffffff",
  transparent: true,
  opacity: 0.7,
  depthWrite: false,
});

const kutu = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const çatı = new ConeGeometry(0.72, 0.42, 4).rotateY(Math.PI / 4).translate(0, 0.21, 0);
const kuleGövdesi = new CylinderGeometry(0.32, 0.4, 1.3, 8).translate(0, 0.65, 0);
const kuleÇatısı = new ConeGeometry(0.46, 0.45, 8).translate(0, 0.225, 0);
const direk = new CylinderGeometry(0.03, 0.03, 1.1, 5).translate(0, 0.55, 0);
const bayrak = new PlaneGeometry(0.5, 0.3).translate(0.25, 0, 0);
const seçimHalkası = new RingGeometry(2.9, 3.1, 40).rotateX(-Math.PI / 2);

/** Bayrağın direkteki yüksekliği: sahibi olan köyde tepede, teslim olunca yarıda. */
const BAYRAK_TEPEDE = 1.25;
const BAYRAK_YARIDA = 0.75;

interface KöyModeli {
  köy: Köy;
  bayrak: Mesh;
  halka: Mesh;
  /** Son çizilen durum; değişmedikçe malzemeye dokunulmaz. */
  sonDurum: string;
}

/**
 * Tarafsız köyleri çizer: bir avlunun çevresinde üç ev, bir gözetleme kulesi
 * ve sahibini gösteren bayrak. Köyler oyun boyunca kalır; yalnızca bayrak
 * rengi, yüksekliği ve seçim halkası değişir.
 */
export class KöyGörünümü {
  readonly grup = new Group();
  private readonly modeller: KöyModeli[] = [];

  constructor(harita: Harita, köyler: readonly Köy[]) {
    this.grup.name = "köyler";
    const r = new Rastgele(harita.tohum ^ 0x2a91);
    for (const köy of köyler) this.modeller.push(this.kur(harita, köy, r));
  }

  /** Bayrak ve halka yalnızca durum değişince güncellenir. */
  güncelle(seçili: Köy | null): void {
    for (const m of this.modeller) {
      m.halka.visible = m.köy === seçili;
      const k = m.köy;
      const durum = k.teslim ? "teslim" : k.sahip === null ? "tarafsız" : k.sahip === 0 ? "0" : "1";
      if (durum === m.sonDurum) continue;
      m.sonDurum = durum;
      m.bayrak.material = k.teslim
        ? bayrakRenkleri.teslim
        : k.sahip === null
          ? bayrakRenkleri.tarafsız
          : bayrakRenkleri[k.sahip];
      m.bayrak.position.y = m.bayrak.userData.taban + (k.teslim ? BAYRAK_YARIDA : BAYRAK_TEPEDE);
    }
  }

  private kur(harita: Harita, köy: Köy, r: Rastgele): KöyModeli {
    const grup = new Group();
    const { x: mx, z: mz } = köy.merkez;
    const y = harita.zeminYüksekliği(mx, mz);
    grup.position.set(mx, y, mz);
    // Grup köyün merkezinde; içindekiler -2..2 arasına dizilir.
    grup.rotation.y = r.tamSayı(0, 3) * (Math.PI / 2);

    const avlu = new Mesh(kutu, zeminRengi);
    avlu.scale.set(3.8, 0.04, 3.8);
    avlu.receiveShadow = true;
    grup.add(avlu);
    // Köy alanının en yüksek karosuna oturur; alçak kalan karoların üstünü kaide doldurur.
    const derinlik = y - harita.alanınEnAlçağı(köy.x, köy.z, KÖY_BOYUTU);
    if (derinlik > 0.001) {
      // Kaide altındaki baskın zeminin rengini alır; çevreden ayrı bir toprak gibi görünmez.
      const kaideRengi = düzMalzeme("#8ccf65");
      alanınZeminRengi(harita, köy.x, köy.z, KÖY_BOYUTU, y - derinlik, kaideRengi.color);
      const kaide = new Mesh(kutu, kaideRengi);
      kaide.scale.set(KÖY_BOYUTU, derinlik + 0.02, KÖY_BOYUTU);
      kaide.position.y = -(derinlik + 0.02) - 0.004;
      kaide.receiveShadow = true;
      grup.add(kaide);
    }

    const evler: [number, number, number][] = [
      [-1.05, -1.0, 0],
      [1.0, -1.1, Math.PI / 2],
      [-1.0, 1.05, Math.PI / 2],
    ];
    evler.forEach(([ex, ez, dön], i) => {
      // Paket modeli yüklüyse köyün evleri ondan; değilse yedek şekil.
      const model = modelKopyası(i === 0 ? "köy.ev.0" : i === 1 ? "köy.ev.1" : "köy.ev.2", null);
      if (model) {
        model.position.set(ex, 0, ez);
        model.rotation.y = dön;
        grup.add(model);
        return;
      }
      const ev = new Group();
      const gövde = new Mesh(kutu, duvarRengi);
      const g = 0.85 + r.aralık(0, 0.2);
      gövde.scale.set(g, 0.55, 0.75);
      const tepe = new Mesh(çatı, çatıRengi);
      tepe.position.y = 0.55;
      tepe.scale.set(g * 0.95, 1, 0.75);
      ev.add(gövde, tepe);
      ev.position.set(ex, 0, ez);
      ev.rotation.y = dön;
      for (const m of [gövde, tepe]) m.castShadow = true;
      grup.add(ev);
    });

    // Gözetleme kulesi: köyün oku buradan çıkar.
    const kule = modelKopyası("köy.kule", null) ?? new Group();
    if (kule.children.length === 0) {
      const gövde = new Mesh(kuleGövdesi, taşRengi);
      const tepe = new Mesh(kuleÇatısı, tahtaRengi);
      tepe.position.y = 1.3;
      gövde.castShadow = true;
      tepe.castShadow = true;
      kule.add(gövde, tepe);
    }
    kule.position.set(1.05, 0, 1.05);
    grup.add(kule);

    // Bayrak direği avlunun ortasında.
    const direkMesh = new Mesh(direk, tahtaRengi);
    direkMesh.position.set(0.1, 0.04, 0.1);
    const bayrakMesh = new Mesh(bayrak, bayrakRenkleri.tarafsız);
    bayrakMesh.userData.taban = 0.04;
    bayrakMesh.position.set(0.1, 0.04 + BAYRAK_TEPEDE, 0.1);
    bayrakMesh.castShadow = true;
    grup.add(direkMesh, bayrakMesh);

    const halka = new Mesh(seçimHalkası, seçimMalzemesi);
    // Halka köyün dışına taşar; çevredeki yüksek karolara gömülmesin.
    halka.position.y = Math.max(0.06, halkaZemini(harita, mx, mz, 3.1) - y + 0.04);
    halka.visible = false;
    grup.add(halka);

    this.grup.add(grup);
    return { köy, bayrak: bayrakMesh, halka, sonDurum: "" };
  }
}
