import { describe, expect, it } from "vitest";
import {
  döngüSınırları,
  duymaYarıçapı,
  konumDüzeyi,
  OLAY_SESİ,
  sağSolPayı,
  SES_DÜZEYİ,
} from "../src/ses/sesKuralları";
import { SES_KAYNAKLARI } from "../src/ses/sesListesi";
import süreler from "../src/ses/varlıklar/süreler.json";

describe("Ses kuralları", () => {
  it("ses uzaklaştıkça kısılır, duyma yarıçapının dışında duyulmaz", () => {
    const uzaklık = 22;
    const yakın = konumDüzeyi(0, 0, uzaklık);
    const orta = konumDüzeyi(10, 0, uzaklık);
    expect(yakın).toBeGreaterThan(orta);
    expect(orta).toBeGreaterThan(0);
    expect(konumDüzeyi(duymaYarıçapı(uzaklık) + 1, 0, uzaklık)).toBe(0);
  });

  it("kamera uzaklaşınca odaktaki ses de biraz kısılır ama susmaz", () => {
    expect(konumDüzeyi(0, 0, 48)).toBeLessThan(konumDüzeyi(0, 0, 12));
    expect(konumDüzeyi(0, 0, 48)).toBeGreaterThan(0.3);
  });

  it("ekranın sağındaki ses sağdan, solundaki soldan gelir; açıya göre döner", () => {
    // Açı 0'da ekranın sağı +x yönüdür.
    expect(sağSolPayı(10, 0, 0, 20)).toBeGreaterThan(0);
    expect(sağSolPayı(-10, 0, 0, 20)).toBeLessThan(0);
    // Kamera yarım tur dönünce taraflar yer değiştirir.
    expect(sağSolPayı(10, 0, Math.PI, 20)).toBeLessThan(0);
    // Hiçbir ses tamamen tek kulakta kalmaz.
    expect(Math.abs(sağSolPayı(1000, 0, 0, 20))).toBeLessThanOrEqual(0.7);
  });

  it("MP3'ün eklediği boşluk döngüden çıkarılır", () => {
    const hız = 44100;
    expect(döngüSınırları(50, 50, hız)).toEqual({ baş: 0, son: 50 });
    const { baş, son } = döngüSınırları(50.05, 50, hız);
    expect(baş).toBeCloseTo(1105 / hız);
    expect(son - baş).toBeCloseTo(50);
  });

  it("her olayın sesi listede, her sesin dosyası ve süresi var", () => {
    for (const kural of Object.values(OLAY_SESİ)) {
      if (kural.ses) expect(SES_KAYNAKLARI[kural.ses]).toBeDefined();
    }
    for (const [ad, çeşitler] of Object.entries(SES_KAYNAKLARI)) {
      expect(SES_DÜZEYİ[ad as keyof typeof SES_DÜZEYİ]).toBeGreaterThan(0);
      çeşitler.forEach((_, i) => {
        const dosya = çeşitler.length > 1 ? `${ad}${i + 1}` : ad;
        expect((süreler as Record<string, number>)[dosya]).toBeGreaterThan(0);
      });
    }
  });
});
