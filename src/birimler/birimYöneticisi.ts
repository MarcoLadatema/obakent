import type { Harita, KaroKonumu } from "../dünya/harita";
import { hedefleriDağıt, yolBul } from "../yolBulma/aYıldız";
import { Birim, BİRİM_YARIÇAPI, type BirimTürü, type DünyaNoktası, type Takım } from "./birim";

/** Haritadaki bütün birimleri tutar, günceller ve komutları uygular. */
export class BirimYöneticisi {
  readonly birimler: Birim[] = [];
  private sonrakiKimlik = 1;

  constructor(private readonly harita: Harita) {}

  ekle(tür: BirimTürü, takım: Takım, konum: DünyaNoktası): Birim {
    const birim = new Birim(this.sonrakiKimlik++, tür, takım, konum);
    this.birimler.push(birim);
    return birim;
  }

  /** Bir karo çevresine `adet` birim yerleştirir. */
  kümeHalindeEkle(tür: BirimTürü, takım: Takım, merkez: KaroKonumu, adet: number): Birim[] {
    return hedefleriDağıt(this.harita, merkez, adet).map((k) =>
      this.ekle(tür, takım, { x: k.x + 0.5, z: k.z + 0.5 }),
    );
  }

  /**
   * Seçili birimleri hedef karoya yürütür. Her birime hedefin çevresinde
   * ayrı bir varış karosu verilir; hedefe en yakın birim en yakın karoyu alır.
   * Varış karosu bulunan birim sayısını döndürür.
   */
  yürüt(seçililer: readonly Birim[], hedef: KaroKonumu): number {
    if (seçililer.length === 0) return 0;
    const varışlar = hedefleriDağıt(this.harita, hedef, seçililer.length);
    const merkezX = hedef.x + 0.5;
    const merkezZ = hedef.z + 0.5;
    const sıralı = [...seçililer].sort(
      (a, b) => Math.hypot(a.x - merkezX, a.z - merkezZ) - Math.hypot(b.x - merkezX, b.z - merkezZ),
    );

    let başarılı = 0;
    sıralı.forEach((birim, i) => {
      const varış = varışlar[i];
      if (!varış) return;
      const yol = yolBul(this.harita, birim.karo, varış);
      if (yol === null) return;
      birim.yolAta(this.harita, yol);
      başarılı++;
    });
    return başarılı;
  }

  güncelle(dt: number): void {
    for (const birim of this.birimler) birim.güncelle(dt);
    this.itişmeleriÇöz();
  }

  /**
   * Üst üste binen birimleri birbirinden uzaklaştırır. Duran birim hareket
   * edenden daha az itilir; böylece yürüyen birim duranın etrafından süzülür.
   * Birim sayısı yüzleri geçmediği sürece ikili karşılaştırma yeterince hızlıdır.
   */
  private itişmeleriÇöz(): void {
    const enAzMesafe = BİRİM_YARIÇAPI * 2;
    const liste = this.birimler;
    for (let i = 0; i < liste.length; i++) {
      const a = liste[i]!;
      for (let j = i + 1; j < liste.length; j++) {
        const b = liste[j]!;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const mesafeKare = dx * dx + dz * dz;
        if (mesafeKare >= enAzMesafe * enAzMesafe) continue;

        const mesafe = Math.sqrt(mesafeKare) || 1e-3;
        const örtüşme = (enAzMesafe - mesafe) * 0.5;
        // Tam üst üste duranlar için kimlikten türeyen sabit bir yön kullanılır.
        const yx = mesafeKare > 1e-6 ? dx / mesafe : Math.cos(a.kimlik);
        const yz = mesafeKare > 1e-6 ? dz / mesafe : Math.sin(a.kimlik);
        const aPayı = a.hareketEdiyorMu === b.hareketEdiyorMu ? 0.5 : a.hareketEdiyorMu ? 0.8 : 0.2;
        this.it(a, -yx * örtüşme * 2 * aPayı, -yz * örtüşme * 2 * aPayı);
        this.it(b, yx * örtüşme * 2 * (1 - aPayı), yz * örtüşme * 2 * (1 - aPayı));
      }
    }
  }

  /** Birimi, varacağı yer geçilebilirse iter; suya ya da ağacın içine itmez. */
  private it(birim: Birim, dx: number, dz: number): void {
    const yeniX = birim.x + dx;
    const yeniZ = birim.z + dz;
    if (this.harita.geçilebilirMi(Math.floor(yeniX), Math.floor(yeniZ))) {
      birim.x = yeniX;
      birim.z = yeniZ;
    }
  }
}
