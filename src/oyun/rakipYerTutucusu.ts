import type { Bina } from "../binalar/bina";
import { BİNA_BİLGİSİ } from "../binalar/bina";
import type { Takım } from "../birimler/birim";
import type { KaynakCinsi } from "../ekonomi/kaynak";
import { toplamaGörevi, yakındakiKaynak } from "../ekonomi/toplama";
import type { Oyun } from "./oyun";

/** Boştaki rakip köylüler için kaynak aranacak yarıçap; yakındaki çalılar bitince uzağa gidilir. */
const ARAMA_YARIÇAPI = 40;
/** Öncelik hesabında gönderilen her köylünün o cinse eklediği sanal miktar. */
const KÖYLÜ_BAŞINA_PAY = 50;

/**
 * Geçici: rakip henüz düşünmüyor (gerçek yapay zekâ 5b'de gelir). Bu arada
 * boşta kalan rakip köylüleri en yakın kaynağa gönderilir ki rakip obası
 * ölü görünmesin. Hangi kaynağa gidileceğini, hazinede o an en az olan
 * cins belirler; bulunamazsa diğerlerine bakılır.
 *
 * 5b'de gerçek yapay zekâ geldiğinde bu dosya silinir.
 */
export function rakibinBoştakileriniİşeKoş(oyun: Oyun, takım: Takım = 1): number {
  const boştakiler = oyun.boştakiKöylüler(takım);
  if (boştakiler.length === 0) return 0;
  const hazine = oyun.hazine(takım);
  // Bu turda bir cinse gönderilen her köylü, o cinsi biraz daha "dolu" sayar;
  // böylece aynı anda boşa çıkan köylüler yiyecek ve oduna bölüşülür.
  const gönderilenler: Record<KaynakCinsi, number> = { yiyecek: 0, odun: 0, taş: 0, altın: 0 };
  const ihtiyaç = (c: KaynakCinsi) => hazine.miktar(c) + gönderilenler[c] * KÖYLÜ_BAŞINA_PAY;

  let gönderilen = 0;
  for (const köylü of boştakiler) {
    // Rakip bina kurmadığı için taş ve altın yalnızca başka kaynak yoksa toplanır.
    const öncelik: KaynakCinsi[] = [
      ...(["yiyecek", "odun"] as const).slice().sort((a, b) => ihtiyaç(a) - ihtiyaç(b)),
      "taş",
      "altın",
    ];
    for (const cins of öncelik) {
      const kaynak = yakındakiKaynak(oyun.harita, köylü.karo, cins, undefined, ARAMA_YARIÇAPI);
      if (kaynak && oyun.toplamayaGönder([köylü], kaynak) > 0) {
        gönderilenler[cins]++;
        gönderilen++;
        break;
      }
    }
  }
  return gönderilen;
}

/** Rakibin üreteceği en fazla köylü. */
const KÖYLÜ_HEDEFİ = 16;
/** Kışla bu dakikadan sonra kurulur. */
const KIŞLA_DAKİKASI = 2;
/** İlk saldırı bu dakikadan sonra, sonrakiler bu aralıkla. */
const İLK_SALDIRI_DAKİKASI = 7;
const SALDIRI_ARALIĞI = 3 * 60;
/** Saldırıya çıkmak için en az asker ve ordunun en fazla büyüklüğü. */
const EN_AZ_ORDU = 5;
const ORDU_SINIRI = 8;
/** Yiyecek bunun altına düşüp odun bundan fazla birikince oduncular yiyeceğe kaydırılır. */
const YİYECEK_ALT_SINIRI = 150;
const ODUN_FAZLASI = 300;
/** Nüfus sınırına bu kadar kalınca çadır kurulur. */
const NÜFUS_PAYI = 2;
/** Bir kararda yiyeceğe kaydırılan en fazla köylü. */
const KAYDIRMA_ADEDİ = 4;
/** Obadan bu kadar uzakta boşta duran asker saldırıyı sürdürür (karo). */
const EVDEN_UZAK = 20;
/** Rakibin kararlarını kaç saniyede bir verdiği. */
const KARAR_ARALIĞI = 2;

/**
 * 5a'nın geçici rakibi (belgedeki "Yapay zekâ" bölümü): köylülerini işe
 * koşar, 16 köylüye kadar üretir, bir kışla kurup mızraklı üretir ve
 * belli aralıklarla oyuncunun en yakın binasına saldırır. Çağ atlamaz.
 */
export class RakipYerTutucusu {
  private sayaç = 0;
  private sonrakiSaldırı = İLK_SALDIRI_DAKİKASI * 60;

  constructor(
    private readonly oyun: Oyun,
    private readonly takım: Takım = 1,
  ) {}

  güncelle(dt: number): void {
    this.sayaç += dt;
    if (this.sayaç < KARAR_ARALIĞI) return;
    this.sayaç = 0;
    const { oyun, takım } = this;
    rakibinBoştakileriniİşeKoş(oyun, takım);

    const binalar = oyun.binalar.filter((b) => b.takım === takım);
    const oba = binalar.find((b) => b.tür === "oba" && b.tamamlandı);
    const kışla = binalar.find((b) => b.tür === "kışla");
    let köylü = 0;
    let asker = 0;
    for (const b of oyun.birimler) {
      if (b.takım !== takım) continue;
      if (b.tür === "köylü") köylü++;
      else asker++;
    }

    if (oba && köylü < KÖYLÜ_HEDEFİ && oba.kuyruk.length < 2) oyun.üretimeEkle(oba);
    this.yiyeceğeKaydır();
    if (!kışla && oba && oyun.zaman > KIŞLA_DAKİKASI * 60) this.binaKur("kışla", oba);
    // Nüfus dolmak üzereyse ve yarım çadır yoksa çadır kurulur.
    const yarımÇadır = binalar.some((b) => b.tür === "çadır" && !b.tamamlandı);
    if (oba && !yarımÇadır && oyun.nüfusSınırı(takım) - (köylü + asker) <= NÜFUS_PAYI) {
      this.binaKur("çadır", oba);
    }
    if (kışla?.tamamlandı && kışla.kuyruk.length < 2 && asker < ORDU_SINIRI) {
      oyun.üretimeEkle(kışla, "mızraklı");
    }

    if (oyun.zaman >= this.sonrakiSaldırı && asker >= EN_AZ_ORDU) {
      this.sonrakiSaldırı = oyun.zaman + SALDIRI_ARALIĞI;
      this.saldır(false);
    } else if (oba) {
      // Hedefini yıkıp oyuncunun topraklarında boşta kalan askerler sıradaki binaya geçer.
      this.saldır(true, oba);
    }
  }

  /**
   * Odun birikip yiyecek tükenince (yakındaki çalılar bitince olur) birkaç
   * oduncuyu en yakın yiyeceğe gönderir; yoksa mızraklı üretimi durur.
   */
  private yiyeceğeKaydır(): void {
    const { oyun, takım } = this;
    const hazine = oyun.hazine(takım);
    if (hazine.miktar("yiyecek") >= YİYECEK_ALT_SINIRI) return;
    if (hazine.miktar("odun") < hazine.miktar("yiyecek") + ODUN_FAZLASI) return;
    let kaydırılan = 0;
    for (const b of oyun.birimler) {
      if (kaydırılan >= KAYDIRMA_ADEDİ) return;
      if (b.takım !== takım || toplamaGörevi(b)?.cins !== "odun") continue;
      const kaynak = yakındakiKaynak(oyun.harita, b.karo, "yiyecek", undefined, ARAMA_YARIÇAPI);
      if (!kaynak) return;
      if (oyun.toplamayaGönder([b], kaynak) > 0) kaydırılan++;
    }
  }

  /** Obanın çevresinde binaya uygun ilk yere, iki köylüyle temel koyar. */
  private binaKur(tür: "kışla" | "çadır", oba: Bina): void {
    const { oyun, takım } = this;
    if (!oyun.hazine(takım).karşılarMı(BİNA_BİLGİSİ[tür].maliyet)) return;
    const köylüler = oyun.birimler.filter((b) => b.takım === takım && b.tür === "köylü");
    if (köylüler.length < 2) return;
    const m = oba.merkez;
    for (let yarıçap = 4; yarıçap <= 12; yarıçap++) {
      for (let dz = -yarıçap; dz <= yarıçap; dz++) {
        for (let dx = -yarıçap; dx <= yarıçap; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== yarıçap) continue;
          const x = Math.floor(m.x) + dx;
          const z = Math.floor(m.z) + dz;
          if (oyun.yerleşimDenetle(tür, takım, x, z) !== "uygun") continue;
          const kuranlar = köylüler
            .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))
            .slice(0, 2);
          oyun.temelKoy(tür, takım, x, z, kuranlar);
          return;
        }
      }
    }
  }

  /**
   * Askerleri ordunun ortasına en yakın oyuncu binasına yollar. `boştakiler`
   * verilirse yalnızca obadan uzakta boşta duran askerler gider.
   */
  private saldır(boştakiler: boolean, oba?: Bina): void {
    const { oyun, takım } = this;
    const ordu = oyun.birimler.filter(
      (b) =>
        b.takım === takım &&
        b.tür !== "köylü" &&
        (!boştakiler ||
          (b.görev === null && !b.hareketEdiyorMu && !!oba && oba.uzaklık(b) > EVDEN_UZAK)),
    );
    if (ordu.length === 0) return;
    const ortaX = ordu.reduce((t, b) => t + b.x, 0) / ordu.length;
    const ortaZ = ordu.reduce((t, b) => t + b.z, 0) / ordu.length;
    let hedef: Bina | null = null;
    let enYakın = Infinity;
    for (const bina of oyun.binalar) {
      if (bina.takım === takım) continue;
      const u = bina.uzaklık({ x: ortaX, z: ortaZ });
      if (u < enYakın) {
        hedef = bina;
        enYakın = u;
      }
    }
    if (hedef) {
      oyun.saldırtGönder(ordu, hedef);
      return;
    }
    // Oyuncunun binası kalmadıysa kalan birimleri avlanır.
    let enYakınBirim = null;
    enYakın = Infinity;
    for (const b of oyun.birimler) {
      if (b.takım === takım) continue;
      const u = Math.hypot(b.x - ortaX, b.z - ortaZ);
      if (u < enYakın) {
        enYakınBirim = b;
        enYakın = u;
      }
    }
    if (enYakınBirim) oyun.saldırtGönder(ordu, enYakınBirim);
  }
}
