import type { Harita, KaroKonumu } from "../dünya/harita";
import { hedefleriDağıt, yolBul, yolBütçesiVarMı } from "../yolBulma/aYıldız";
import { Birim, BİRİM_YARIÇAPI, type BirimTürü, type DünyaNoktası, type Takım } from "./birim";

/** Haritadaki bütün birimleri tutar, günceller ve komutları uygular. */
export class BirimYöneticisi {
  readonly birimler: Birim[] = [];
  private sonrakiKimlik = 1;
  /** Kaçınma hesabında birimlerin gidiş yönleri; birim sayısı aşınca büyütülür. */
  private yönX = new Float64Array(0);
  private yönZ = new Float64Array(0);
  private yürüyor = new Uint8Array(0);

  constructor(private readonly harita: Harita) {}

  ekle(tür: BirimTürü, takım: Takım, konum: DünyaNoktası): Birim {
    const birim = new Birim(this.sonrakiKimlik++, tür, takım, konum);
    this.birimler.push(birim);
    return birim;
  }

  /** Birimi oyundan çıkarır (ölüm). Görünüm, modeli ölüm animasyonundan sonra kaldırır. */
  kaldır(birim: Birim): void {
    const i = this.birimler.indexOf(birim);
    if (i < 0) return;
    this.birimler.splice(i, 1);
    birim.dur();
    birim.görev = null;
    birim.canlı = false;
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
    // Gruba dahil olmayan duran birimlerin karoları ve köylülerin duruş yerleri
    // varış olarak seçilmez; yoksa varan birim orada duranı iterdi.
    const grup = new Set(seçililer);
    const dolu = new Set<string>();
    for (const b of this.birimler) {
      if (grup.has(b) || b.sığınak) continue;
      if (!b.hareketEdiyorMu) dolu.add(`${b.karo.x},${b.karo.z}`);
      if (b.görev?.yer) dolu.add(`${b.görev.yer.karo.x},${b.görev.yer.karo.z}`);
    }
    const ağırlıkMerkezi = {
      x: seçililer.reduce((t, b) => t + b.x, 0) / seçililer.length,
      z: seçililer.reduce((t, b) => t + b.z, 0) / seçililer.length,
    };
    const varışlar = hedefleriDağıt(this.harita, hedef, seçililer.length, dolu, ağırlıkMerkezi);
    const merkezX = hedef.x + 0.5;
    const merkezZ = hedef.z + 0.5;
    const sıralı = [...seçililer].sort(
      (a, b) => Math.hypot(a.x - merkezX, a.z - merkezZ) - Math.hypot(b.x - merkezX, b.z - merkezZ),
    );

    let başarılı = 0;
    sıralı.forEach((birim, i) => {
      const varış = varışlar[i];
      if (!varış) return;
      // Bütçe bittiyse yol sonraki karelerde aranır; birim bu arada bekler.
      if (!yolBütçesiVarMı()) {
        birim.dur();
        birim.bekleyenVarış = varış;
        başarılı++;
        return;
      }
      const yol = yolBul(this.harita, birim.karo, varış, birim.takım);
      if (yol === null) return;
      birim.yolAta(this.harita, yol);
      başarılı++;
    });
    return başarılı;
  }

  /** Yolu bütçe yüzünden ertelenmiş birimlerin yolunu, bütçe yettiğince arar. */
  private bekleyenYollarıAra(): void {
    for (const birim of this.birimler) {
      const varış = birim.bekleyenVarış;
      if (!varış) continue;
      if (!yolBütçesiVarMı()) return;
      const yol = yolBul(this.harita, birim.karo, varış, birim.takım);
      if (yol === null) birim.dur();
      else birim.yolAta(this.harita, yol);
    }
  }

  güncelle(dt: number): void {
    this.bekleyenYollarıAra();
    this.kaçınmayıUygula(dt);
    for (const birim of this.birimler) birim.güncelle(dt, this.harita);
    this.itişmeleriÇöz();
  }

  /**
   * Yürüyen birim, önündeki birimi yandan dolaşır. Karşıdan gelen iki birim
   * ikisi de kendi sağına (aynı kurala göre) kaydığı için çarpışmadan geçer.
   * Aynı yöne yürüyen birimler (bir grubun üyeleri) birbirinden kaçınmaz.
   */
  private kaçınmayıUygula(dt: number): void {
    const çap = BİRİM_YARIÇAPI * 2;
    const liste = this.birimler;
    const n = liste.length;
    // Her birimin gidiş yönü bir kez hesaplanıp yeniden kullanılan dizilere yazılır;
    // ikili karşılaştırmada her çift için yeni yön nesnesi oluşturulmaz.
    if (this.yönX.length < n) {
      const boy = Math.max(64, n * 2);
      this.yönX = new Float64Array(boy);
      this.yönZ = new Float64Array(boy);
      this.yürüyor = new Uint8Array(boy);
    }
    const { yönX, yönZ, yürüyor } = this;
    for (let i = 0; i < n; i++) {
      const birim = liste[i]!;
      const hedef = birim.sıradakiNokta;
      yürüyor[i] = 0;
      if (!hedef || birim.sığınak) continue;
      const dx = hedef.x - birim.x;
      const dz = hedef.z - birim.z;
      const uzunluk = Math.hypot(dx, dz);
      if (uzunluk <= 1e-4) continue;
      yönX[i] = dx / uzunluk;
      yönZ[i] = dz / uzunluk;
      yürüyor[i] = 1;
    }

    for (let i = 0; i < n; i++) {
      if (!yürüyor[i]) continue;
      const a = liste[i]!;
      const ax = yönX[i]!;
      const az = yönZ[i]!;
      // Sıradaki noktanın ötesindeki birim yol üstünde değildir.
      const bakış = Math.min(KAÇINMA_BAKIŞI, a.sıradakiNoktayaUzaklık + çap);
      let enYakınİleri = Infinity;
      let kaçışYanı = 0;

      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const b = liste[j]!;
        if (b.sığınak) continue;
        const rx = b.x - a.x;
        const rz = b.z - a.z;
        const ileri = rx * ax + rz * az;
        if (ileri <= 0.05 || ileri > bakış) continue;
        // Yürüme yönüne dik eksende (sol pozitif) b'nin konumu.
        const yanal = -rx * az + rz * ax;
        if (Math.abs(yanal) > çap + 0.1) continue;
        if (yürüyor[j] && yönX[j]! * ax + yönZ[j]! * az > 0.5) continue;
        if (ileri < enYakınİleri) {
          enYakınİleri = ileri;
          // b solda ya da tam öndeyse sağa, sağdaysa sola kaçılır.
          kaçışYanı = yanal < -0.04 ? 1 : -1;
        }
      }
      if (kaçışYanı === 0) continue;
      const güç = (1 - enYakınİleri / KAÇINMA_BAKIŞI) * a.hız * dt * KAÇINMA_GÜCÜ;
      this.it(a, -az * kaçışYanı * güç, ax * kaçışYanı * güç);
    }
  }

  /**
   * Üst üste binen birimleri birbirinden uzaklaştırır. Kim ne kadar yol
   * verir `esneklik` belirler: çalışan köylü yerinden oynamaz, duran birim
   * biraz kayar, yürüyen birim çarptığının etrafından süzülür.
   * Birim sayısı yüzleri geçmediği sürece ikili karşılaştırma yeterince hızlıdır.
   */
  private itişmeleriÇöz(): void {
    const enAzMesafe = BİRİM_YARIÇAPI * 2;
    const liste = this.birimler;
    for (let i = 0; i < liste.length; i++) {
      const a = liste[i]!;
      if (a.sığınak) continue;
      for (let j = i + 1; j < liste.length; j++) {
        const b = liste[j]!;
        if (b.sığınak) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const mesafeKare = dx * dx + dz * dz;
        if (mesafeKare >= enAzMesafe * enAzMesafe) continue;

        const mesafe = Math.sqrt(mesafeKare) || 1e-3;
        const örtüşme = enAzMesafe - mesafe;
        // Tam üst üste duranlar için kimlikten türeyen sabit bir yön kullanılır.
        const yx = mesafeKare > 1e-6 ? dx / mesafe : Math.cos(a.kimlik);
        const yz = mesafeKare > 1e-6 ? dz / mesafe : Math.sin(a.kimlik);
        const ea = esneklik(a);
        const eb = esneklik(b);
        const aPayı = ea + eb > 0 ? ea / (ea + eb) : 0.5;
        this.it(a, -yx * örtüşme * aPayı, -yz * örtüşme * aPayı);
        this.it(b, yx * örtüşme * (1 - aPayı), yz * örtüşme * (1 - aPayı));
      }
    }
  }

  /** Birimi, varacağı yer geçilebilirse iter; suya ya da ağacın içine itmez. */
  private it(birim: Birim, dx: number, dz: number): void {
    const yeniX = birim.x + dx;
    const yeniZ = birim.z + dz;
    if (this.harita.geçilebilirMi(Math.floor(yeniX), Math.floor(yeniZ), birim.takım)) {
      birim.x = yeniX;
      birim.z = yeniZ;
    }
  }
}

/** Yürüyen birimin önüne ne kadar ileri baktığı (karo). */
const KAÇINMA_BAKIŞI = 1.1;
/** Yandan dolaşırken yürüme hızının ne kadarıyla yana kayıldığı. */
const KAÇINMA_GÜCÜ = 0.9;

/** Bir birimin itişmede ne kadar yol verdiği: 0 hiç kıpırdamaz, 1 tamamen kayar. */
function esneklik(birim: Birim): number {
  const aşama = birim.görev?.aşama;
  if (aşama === "topluyor" || aşama === "kuruyor") return 0;
  return birim.hareketEdiyorMu ? 1 : 0.35;
}
