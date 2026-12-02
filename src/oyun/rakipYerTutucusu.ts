import type { Takım } from "../birimler/birim";
import type { KaynakCinsi } from "../ekonomi/kaynak";
import { yakındakiKaynak } from "../ekonomi/toplama";
import type { Oyun } from "./oyun";

/** Boştaki rakip köylüler için kaynak aranacak yarıçap. */
const ARAMA_YARIÇAPI = 20;
/** Öncelik hesabında gönderilen her köylünün o cinse eklediği sanal miktar. */
const KÖYLÜ_BAŞINA_PAY = 50;

/**
 * Geçici: rakip henüz düşünmüyor (yapay zekâ 5. fazda gelir). Bu arada
 * boşta kalan rakip köylüleri en yakın kaynağa gönderilir ki rakip obası
 * ölü görünmesin. Hangi kaynağa gidileceğini, hazinede o an en az olan
 * cins belirler; bulunamazsa diğerlerine bakılır.
 *
 * 5. fazda gerçek yapay zekâ geldiğinde bu dosya silinir.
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
