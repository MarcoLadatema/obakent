/**
 * Oyunun kullandığı her ses: hangi paketin hangi dosyasından, nasıl kesilerek
 * alındığı. `araçlar/sesleriHazırla.mjs` bu listeden `src/ses/varlıklar/`
 * altındaki MP3 dosyalarını üretir; oyun da aynı listeden yükler.
 *
 * Paketler depoya girmez (klasör düzeni `Documentation/Varlıklar.md`'de).
 */

/** Paket klasöründeki alt klasörler. */
export type SesPaketi =
  | "kenneyRpg"
  | "kenneyArayüz"
  | "kılıç"
  | "kılıçÇarpışma"
  | "ahşapMetal"
  | "atölye"
  | "ortaçağSilah"
  | "müzik"
  | "ortam";

/** Sesin karıştırıcıdaki kanalı; her kanalın ses düzeyi ayrı ayarlanır. */
export type SesKanalı = "efekt" | "müzik" | "ortam";

export interface SesKaynağı {
  paket: SesPaketi;
  dosya: string;
  kanal: SesKanalı;
  /** Baştaki sessizlik atılır (uzun kayıtlarda ses geç başlar). */
  sessizliğiAt?: boolean;
  /** Ses en fazla bu kadar saniye sürer; sonu yumuşakça kısılır. */
  enUzun?: number;
}

/**
 * Bir olayın birden çok çeşidi olabilir: aynı ses art arda çalınca yapay
 * duyulmasın diye çeşitlerden biri rastgele seçilir. Dosya adı
 * `<ad><sıra>.mp3` olur (`kılıç1.mp3`), tek çeşitliyse `<ad>.mp3`.
 */
export const SES_KAYNAKLARI = {
  // Arayüz
  tık: [{ paket: "kenneyArayüz", dosya: "click3.ogg", kanal: "efekt" }],
  uyarı: [{ paket: "kenneyArayüz", dosya: "switch2.ogg", kanal: "efekt" }],
  seçBirim: [
    { paket: "kenneyRpg", dosya: "cloth1.ogg", kanal: "efekt", enUzun: 0.4 },
    { paket: "kenneyRpg", dosya: "cloth2.ogg", kanal: "efekt", enUzun: 0.4 },
  ],
  seçBina: [{ paket: "ahşapMetal", dosya: "wood_close_01.ogg", kanal: "efekt" }],
  komut: [
    { paket: "kenneyRpg", dosya: "beltHandle1.ogg", kanal: "efekt" },
    { paket: "kenneyRpg", dosya: "beltHandle2.ogg", kanal: "efekt" },
  ],
  temel: [{ paket: "ahşapMetal", dosya: "wood_slam_01.ogg", kanal: "efekt" }],

  // Bildirimler: oyuncunun kendi tarafında olur, nerede olursa olsun duyulur.
  binaBitti: [{ paket: "atölye", dosya: "workshop - ping.wav", kanal: "efekt", enUzun: 0.9 }],
  birimHazır: [{ paket: "kenneyRpg", dosya: "drawKnife1.ogg", kanal: "efekt" }],
  çağ: [{ paket: "atölye", dosya: "workshop - dull pings.wav", kanal: "efekt", enUzun: 1.6 }],
  saldırıAltında: [{ paket: "ahşapMetal", dosya: "metal_slam_01.ogg", kanal: "efekt" }],
  takas: [{ paket: "kenneyRpg", dosya: "handleCoins.ogg", kanal: "efekt" }],

  // Dünya: kameraya yakınsa duyulur, uzaklaştıkça kısılır.
  kesme: [{ paket: "kenneyRpg", dosya: "chop.ogg", kanal: "efekt" }],
  kazma: [
    { paket: "ahşapMetal", dosya: "metal_hit_01.ogg", kanal: "efekt" },
    { paket: "ahşapMetal", dosya: "metal_hit_02.ogg", kanal: "efekt" },
  ],
  çekiç: [
    { paket: "ahşapMetal", dosya: "wood_hammer_01.ogg", kanal: "efekt" },
    { paket: "ahşapMetal", dosya: "wood_hammer_02.ogg", kanal: "efekt" },
  ],
  kılıç: [1, 2, 3, 4].map((i) => ({
    paket: "kılıçÇarpışma" as const,
    dosya: `sword_clash.${i}.ogg`,
    kanal: "efekt" as const,
    sessizliğiAt: true,
    enUzun: 0.6,
  })),
  savurma: [1, 2].map((i) => ({
    paket: "kılıç" as const,
    dosya: `sword.${i}.ogg`,
    kanal: "efekt" as const,
    sessizliğiAt: true,
    enUzun: 0.5,
  })),
  binayaVuruş: [
    { paket: "ahşapMetal", dosya: "wood_hit_01.ogg", kanal: "efekt" },
    { paket: "ahşapMetal", dosya: "wood_hit_02.ogg", kanal: "efekt" },
  ],
  ok: [
    {
      paket: "ortaçağSilah",
      dosya: "English Longbow Shoot.wav",
      kanal: "efekt",
      sessizliğiAt: true,
      enUzun: 0.7,
    },
    {
      paket: "ortaçağSilah",
      dosya: "Scythian Recurve Shoot.wav",
      kanal: "efekt",
      sessizliğiAt: true,
      enUzun: 0.7,
    },
  ],
  taş: [
    {
      paket: "ortaçağSilah",
      dosya: "Crossbow Shoot.wav",
      kanal: "efekt",
      sessizliğiAt: true,
      enUzun: 0.9,
    },
  ],
  ölüm: [{ paket: "kenneyRpg", dosya: "dropLeather.ogg", kanal: "efekt" }],
  yıkım: [
    { paket: "ahşapMetal", dosya: "wood_breaking_01.ogg", kanal: "efekt" },
    { paket: "ahşapMetal", dosya: "wood_falling_01.ogg", kanal: "efekt" },
  ],

  // Döngüler
  müzik: [
    { paket: "müzik", dosya: "Loop_The_Old_Tower_Inn.wav", kanal: "müzik" },
    { paket: "müzik", dosya: "Loop_The_Bards_Tale.wav", kanal: "müzik" },
    { paket: "müzik", dosya: "Medieval_fair_loop.ogg", kanal: "müzik" },
  ],
  ortam: [{ paket: "ortam", dosya: "Forest_Ambience.mp3", kanal: "ortam" }],
} satisfies Record<string, SesKaynağı[]>;

export type SesAdı = keyof typeof SES_KAYNAKLARI;

/** Çeşidin dosya adı (uzantısız). */
export function sesDosyaAdı(ad: SesAdı, sıra: number): string {
  return SES_KAYNAKLARI[ad].length > 1 ? `${ad}${sıra + 1}` : ad;
}
