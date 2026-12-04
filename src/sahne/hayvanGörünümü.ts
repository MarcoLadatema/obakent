import { halkaZemini } from "./halkaZemini";
import {
  BoxGeometry,
  ConeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  type BufferGeometry,
  type Material,
} from "three";
import type { Hayvan, HayvanTürü } from "../doğa/hayvan";
import type { Harita } from "../dünya/harita";
import { CanÇubuğu, ÇUBUK_GÖRÜNME_SÜRESİ } from "./canÇubuğu";
import { canlıKopyası, canlıyıSıfırla, klibeGeç, type CanlıÖrneği } from "./modeller";

function düzMalzeme(renk: string): MeshStandardMaterial {
  return new MeshStandardMaterial({ color: renk, roughness: 0.85, flatShading: true });
}
const geyikRengi = düzMalzeme("#b9844f");
const açıkRenk = düzMalzeme("#efe3cf");
const boynuzRengi = düzMalzeme("#e6d6b0");
const domuzRengi = düzMalzeme("#5b4636");
const burunRengi = düzMalzeme("#c99a86");
const koyu = düzMalzeme("#2a2420");

const parçalar = {
  geyikGövdesi: new BoxGeometry(0.2, 0.2, 0.46).translate(0, 0.34, 0),
  geyikBacağı: new BoxGeometry(0.05, 0.26, 0.05).translate(0, 0.13, 0),
  geyikBoynu: new BoxGeometry(0.09, 0.24, 0.09),
  geyikBaşı: new BoxGeometry(0.1, 0.1, 0.18),
  kuyruk: new BoxGeometry(0.06, 0.07, 0.04),
  boynuz: new BoxGeometry(0.025, 0.16, 0.025),
  boynuzDalı: new BoxGeometry(0.02, 0.02, 0.09),
  domuzGövdesi: new BoxGeometry(0.26, 0.22, 0.44).translate(0, 0.24, 0),
  domuzBacağı: new BoxGeometry(0.06, 0.14, 0.06).translate(0, 0.07, 0),
  domuzBaşı: new BoxGeometry(0.18, 0.16, 0.16),
  burun: new BoxGeometry(0.1, 0.08, 0.06),
  diş: new ConeGeometry(0.015, 0.07, 4),
  sırt: new BoxGeometry(0.06, 0.06, 0.34),
  kulak: new BoxGeometry(0.05, 0.06, 0.02),
};

const halkaGeometrisi = new RingGeometry(0.3, 0.37, 28).rotateX(-Math.PI / 2);
const seçimMalzemesi = new MeshBasicMaterial({
  color: "#ffe08a",
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
});

interface HayvanModeli {
  kök: Group;
  /** Devrilen ve leş küçüldükçe küçülen kısım. */
  beden: Group;
  /** Baş ve boyun; otlarken öne eğilir. */
  baş: Group;
  halka: Mesh;
  çubuk: CanÇubuğu;
  tür: HayvanTürü;
  y: number;
  evre: number;
  kare: number;
  /** Paketteki iskeletli model; yedek şekilde (ve domuzda) `null`. */
  canlı: CanlıÖrneği | null;
}

/** Devrilme süresi (saniye). */
const DEVRİLME_SÜRESİ = 0.4;
/** Leş tükenirken model bu orana kadar küçülür. */
const EN_KÜÇÜK_LEŞ = 0.55;

/**
 * Av hayvanlarının ve leşlerin modellerini kurar ve her karede mantıkla
 * eşitler. Leşi tükenen hayvanın modeli gizlenip türünün havuzuna döner.
 */
export class HayvanGörünümü {
  readonly grup = new Group();
  private readonly modeller = new Map<number, HayvanModeli>();
  private readonly havuz: Record<HayvanTürü, HayvanModeli[]> = { geyik: [], domuz: [] };
  private kareNo = 0;

  constructor(private readonly harita: Harita) {
    this.grup.name = "hayvanlar";
  }

  güncelle(
    hayvanlar: readonly Hayvan[],
    seçili: Hayvan | null,
    dt: number,
    zaman: number,
    oyunZamanı: number,
  ): void {
    const kare = ++this.kareNo;
    for (const h of hayvanlar) {
      const model = this.modeller.get(h.kimlik) ?? this.modelAl(h);
      model.kare = kare;
      const zemin = this.harita.zeminYüksekliği(h.x, h.z);
      model.y += (zemin - model.y) * Math.min(1, dt * 12);
      const koşuyor = h.hareketEdiyorMu && h.hız > 1;
      const sallanma =
        h.hareketEdiyorMu && !model.canlı
          ? Math.abs(Math.sin(zaman * (koşuyor ? 14 : 7) + model.evre)) * (koşuyor ? 0.06 : 0.025)
          : 0;
      model.kök.position.set(h.x, model.y + sallanma, h.z);
      model.kök.rotation.y = açıYaklaştır(model.kök.rotation.y, h.yön, dt * 10);
      model.halka.visible = seçili === h;
      if (model.halka.visible) {
        // Basamak kenarında halka yandaki yüksek karoya gömülmesin.
        model.halka.position.y =
          halkaZemini(this.harita, h.x, h.z, 0.37 * model.halka.scale.x) -
          model.y -
          sallanma +
          0.02;
      }

      if (model.canlı) {
        // Otlarken arada başını eğip otlar, arada başını kaldırıp bakınır.
        const otluyor = !h.hareketEdiyorMu && h.durum === "otluyor";
        const yiyor = otluyor && Math.sin(zaman * 0.35 + model.evre) > -0.2;
        klibeGeç(
          model.canlı,
          !h.canlı
            ? "öl"
            : h.hareketEdiyorMu
              ? koşuyor
                ? "koş"
                : "yürü"
              : yiyor
                ? "çalış"
                : "dur",
          h.canlı ? 0.25 : 0.1,
        );
        model.canlı.karıştırıcı.update(dt);
      }
      if (h.canlı) {
        if (!model.canlı) {
          // Otlarken arada başını eğer.
          const otluyor = !h.hareketEdiyorMu && h.durum === "otluyor";
          const eğim = otluyor ? Math.max(0, Math.sin(zaman * 0.9 + model.evre)) * 0.9 : 0;
          model.baş.rotation.x += (eğim - model.baş.rotation.x) * Math.min(1, dt * 6);
        }
        model.beden.rotation.z = 0;
        model.beden.scale.setScalar(1);
        const yaralı = h.can < h.bilgi.can && oyunZamanı - h.sonHasar < ÇUBUK_GÖRÜNME_SÜRESİ;
        model.çubuk.grup.visible = yaralı || (seçili === h && h.can < h.bilgi.can);
        if (model.çubuk.grup.visible) model.çubuk.ayarla(h.can / h.bilgi.can);
      } else {
        // Canlı model ölüm klibiyle yere düşer; yedek şekil yana devrilir.
        if (!model.canlı) {
          const devrilme = Math.min(1, (oyunZamanı - h.ölümZamanı) / DEVRİLME_SÜRESİ);
          model.baş.rotation.x = 0;
          model.beden.rotation.z = (Math.PI / 2) * devrilme * devrilme;
        }
        const oran = h.kalanYiyecek / h.bilgi.yiyecek;
        model.beden.scale.setScalar(EN_KÜÇÜK_LEŞ + (1 - EN_KÜÇÜK_LEŞ) * oran);
        model.çubuk.grup.visible = false;
      }
    }

    if (this.modeller.size > hayvanlar.length) {
      for (const [kimlik, model] of this.modeller) {
        if (model.kare === kare) continue;
        this.modeller.delete(kimlik);
        model.kök.visible = false;
        this.havuz[model.tür].push(model);
      }
    }
  }

  private modelAl(h: Hayvan): HayvanModeli {
    const model = this.havuz[h.tür].pop() ?? this.modelKur(h.tür);
    model.kök.visible = true;
    model.beden.rotation.set(0, 0, 0);
    model.baş.rotation.set(0, 0, 0);
    model.beden.scale.setScalar(1);
    if (model.canlı) canlıyıSıfırla(model.canlı);
    model.y = this.harita.zeminYüksekliği(h.x, h.z);
    model.kök.position.set(h.x, model.y, h.z);
    model.kök.rotation.y = h.yön;
    model.evre = h.kimlik * 2.3;
    this.modeller.set(h.kimlik, model);
    return model;
  }

  private modelKur(tür: HayvanTürü): HayvanModeli {
    const kök = new Group();
    const canlı = tür === "geyik" ? canlıKopyası("geyik") : null;
    const { beden, baş } = canlı
      ? { beden: new Group().add(canlı.kök), baş: new Group() }
      : tür === "geyik"
        ? geyik()
        : domuz();
    const halka = new Mesh(halkaGeometrisi, seçimMalzemesi);
    halka.visible = false;
    halka.renderOrder = 1;
    halka.scale.setScalar(tür === "geyik" ? 1.2 : 1.1);
    const çubuk = new CanÇubuğu(1, 0.45);
    çubuk.grup.position.y = tür === "geyik" ? 0.85 : 0.65;
    kök.add(halka, beden, çubuk.grup);
    this.grup.add(kök);
    return { kök, beden, baş, halka, çubuk, tür, y: 0, evre: 0, kare: 0, canlı };
  }
}

function parça(geometri: BufferGeometry, malzeme: Material, x = 0, y = 0, z = 0): Mesh {
  const m = new Mesh(geometri, malzeme);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Geyik: ince bacaklar, uzun boyun, boynuzlar, açık renk kuyruk. Burnu +z yönüne bakar. */
function geyik(): { beden: Group; baş: Group } {
  const g = new Group();
  g.add(parça(parçalar.geyikGövdesi, geyikRengi));
  for (const [x, z] of [
    [-0.06, 0.17],
    [0.06, 0.17],
    [-0.06, -0.17],
    [0.06, -0.17],
  ] as const) {
    g.add(parça(parçalar.geyikBacağı, geyikRengi, x, 0, z));
  }
  // Baş grubu boynun dibinden döner; parçalar bu noktaya göre konur.
  const baş = new Group();
  baş.position.set(0, 0.4, 0.17);
  const boyun = parça(parçalar.geyikBoynu, geyikRengi, 0, 0.1, 0.04);
  boyun.rotation.x = 0.45;
  baş.add(
    boyun,
    parça(parçalar.geyikBaşı, geyikRengi, 0, 0.21, 0.13),
    parça(parçalar.kulak, koyu, 0, 0.2, 0.23),
  );
  for (const yan of [-1, 1]) {
    const boynuz = parça(parçalar.boynuz, boynuzRengi, yan * 0.04, 0.32, 0.1);
    boynuz.rotation.z = yan * -0.35;
    baş.add(boynuz, parça(parçalar.boynuzDalı, boynuzRengi, yan * 0.06, 0.34, 0.13));
  }
  g.add(baş, parça(parçalar.kuyruk, açıkRenk, 0, 0.4, -0.24));
  return { beden: g, baş };
}

/** Yaban domuzu: alçak, tıknaz gövde, sırt yelesi, pembe burun ve iki diş. */
function domuz(): { beden: Group; baş: Group } {
  const g = new Group();
  g.add(parça(parçalar.domuzGövdesi, domuzRengi), parça(parçalar.sırt, koyu, 0, 0.37, -0.02));
  for (const [x, z] of [
    [-0.08, 0.14],
    [0.08, 0.14],
    [-0.08, -0.14],
    [0.08, -0.14],
  ] as const) {
    g.add(parça(parçalar.domuzBacağı, koyu, x, 0, z));
  }
  const baş = new Group();
  baş.position.set(0, 0.27, 0.2);
  baş.add(
    parça(parçalar.domuzBaşı, domuzRengi, 0, 0, 0.07),
    parça(parçalar.burun, burunRengi, 0, -0.03, 0.17),
  );
  for (const yan of [-1, 1]) {
    const diş = parça(parçalar.diş, açıkRenk, yan * 0.05, -0.02, 0.18);
    diş.rotation.x = -0.6;
    baş.add(diş, parça(parçalar.kulak, koyu, yan * 0.07, 0.1, 0.04));
  }
  g.add(baş);
  return { beden: g, baş };
}

function açıYaklaştır(şimdiki: number, hedef: number, oran: number): number {
  let fark = hedef - şimdiki;
  fark = Math.atan2(Math.sin(fark), Math.cos(fark));
  return şimdiki + fark * Math.min(1, oran);
}
