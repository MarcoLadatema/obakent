import { BİNA_BİLGİSİ, Bina, ÜRETİM_SIRASI_SINIRI, type BinaTürü } from "../binalar/bina";
import type { Birim, BirimTürü, Takım } from "../birimler/birim";
import { BİRİM_BİLGİSİ } from "../birimler/birimBilgisi";
import { BirimYöneticisi } from "../birimler/birimYöneticisi";
import type { Harita, KaroKonumu } from "../dünya/harita";
import { Hazine, KAYNAĞIN_CİNSİ, type KaynakCinsi, type Maliyet } from "../ekonomi/kaynak";
import {
  bırakmayaYolla,
  toplamaGüncelle,
  toplamayaBaşlat,
  yaklaşılabilirMi,
  type ToplamaOrtamı,
} from "../ekonomi/toplama";

export const BAŞLANGIÇ_KAYNAKLARI: Maliyet = { yiyecek: 200, odun: 200, taş: 100 };
/** Bina sayısı ne olursa olsun aşılamayan nüfus tavanı. */
export const NÜFUS_TAVANI = 100;

export type ÜretimSonucu = "tamam" | "kaynakYetersiz" | "sıraDolu";

/**
 * Oyun dünyasının tamamı: harita, birimler, binalar ve hazineler.
 * Çizimden ve girdiden habersizdir; arayüz yalnızca buradaki komutları çağırır.
 */
export class Oyun implements ToplamaOrtamı {
  readonly birimYöneticisi: BirimYöneticisi;
  readonly binalar: Bina[] = [];
  private readonly hazineler: Record<Takım, Hazine>;
  private sonrakiBinaKimliği = 1;

  constructor(readonly harita: Harita) {
    this.birimYöneticisi = new BirimYöneticisi(harita);
    this.hazineler = { 0: new Hazine(BAŞLANGIÇ_KAYNAKLARI), 1: new Hazine(BAŞLANGIÇ_KAYNAKLARI) };
  }

  get birimler(): readonly Birim[] {
    return this.birimYöneticisi.birimler;
  }

  hazine(takım: Takım): Hazine {
    return this.hazineler[takım];
  }

  takımınBinaları(takım: Takım): readonly Bina[] {
    return this.binalar.filter((b) => b.takım === takım);
  }

  binaBul(kimlik: number): Bina | null {
    return this.binalar.find((b) => b.kimlik === kimlik) ?? null;
  }

  /** Merkezi verilen karoya gelecek biçimde bir bina kurar. */
  binaKur(tür: BinaTürü, takım: Takım, merkez: KaroKonumu): Bina {
    const boyut = BİNA_BİLGİSİ[tür].boyut;
    const yarı = Math.floor(boyut / 2);
    const bina = new Bina(this.sonrakiBinaKimliği++, tür, takım, merkez.x - yarı, merkez.z - yarı);
    this.harita.binaYerleştir(bina.kimlik, bina.x, bina.z, boyut);
    this.binalar.push(bina);
    return bina;
  }

  nüfus(takım: Takım): number {
    return this.birimler.filter((b) => b.takım === takım).length;
  }

  nüfusSınırı(takım: Takım): number {
    const toplam = this.takımınBinaları(takım).reduce((t, b) => t + BİNA_BİLGİSİ[b.tür].nüfus, 0);
    return Math.min(NÜFUS_TAVANI, toplam);
  }

  /** Görevi olmayan ve yürümeyen köylüler. */
  boştakiKöylüler(takım: Takım): Birim[] {
    return this.birimler.filter(
      (b) => b.takım === takım && b.tür === "köylü" && b.görev === null && !b.hareketEdiyorMu,
    );
  }

  /** Birimi sıraya alır; bedel hemen düşülür. */
  üretimeEkle(bina: Bina, tür: BirimTürü = "köylü"): ÜretimSonucu {
    if (bina.kuyruk.length >= ÜRETİM_SIRASI_SINIRI) return "sıraDolu";
    const bilgi = BİRİM_BİLGİSİ[tür];
    if (!this.hazine(bina.takım).harca(bilgi.maliyet)) return "kaynakYetersiz";
    bina.kuyruk.push({ tür, kalanSüre: bilgi.süre, toplamSüre: bilgi.süre });
    return "tamam";
  }

  /** Sıradaki bir üretimi iptal eder ve bedelini tam olarak geri verir. */
  üretimiİptalEt(bina: Bina, sıra: number): void {
    const [üretim] = bina.kuyruk.splice(sıra, 1);
    if (üretim) this.hazine(bina.takım).iadeEt(BİRİM_BİLGİSİ[üretim.tür].maliyet);
  }

  toplanmaNoktasıKoy(bina: Bina, karo: KaroKonumu): void {
    bina.toplanmaNoktası = { ...karo };
  }

  /** Birimleri yürütür; süren işlerini bırakırlar. */
  yürüt(birimler: readonly Birim[], hedef: KaroKonumu): number {
    for (const b of birimler) b.görev = null;
    return this.birimYöneticisi.yürüt(birimler, hedef);
  }

  /**
   * Köylüleri bir kaynağa gönderir. Aynı karoya ikiden fazla köylü
   * yığılmasın diye kalabalık bir grup yakındaki aynı cins kaynaklara dağıtılır.
   * İşe başlayan köylü sayısını döndürür.
   */
  toplamayaGönder(birimler: readonly Birim[], karo: KaroKonumu): number {
    const tür = this.harita.kaynak(karo.x, karo.z);
    if (tür === null) return 0;
    const köylüler = birimler
      .filter((b) => b.tür === "köylü")
      .sort((a, b) => uzaklık(a, karo) - uzaklık(b, karo));

    const hedefler: KaroKonumu[] = [karo];
    const cins = KAYNAĞIN_CİNSİ[tür];
    const kullanılan = new Set([`${karo.x},${karo.z}`]);
    while (hedefler.length * 2 < köylüler.length) {
      const yeni = this.yakındakiBoşKaynak(karo, cins, kullanılan);
      if (!yeni) break;
      kullanılan.add(`${yeni.x},${yeni.z}`);
      hedefler.push(yeni);
    }

    let başlayan = 0;
    köylüler.forEach((köylü, i) => {
      const hedef = hedefler[Math.min(Math.floor(i / 2), hedefler.length - 1)]!;
      if (toplamayaBaşlat(köylü, this.harita, hedef)) başlayan++;
    });
    return başlayan;
  }

  /** Yük taşıyan köylüleri yüklerini en yakın obaya bırakmaya yollar. */
  bırakmayaGönder(birimler: readonly Birim[]): number {
    return birimler.filter((b) => bırakmayaYolla(b)).length;
  }

  güncelle(dt: number): void {
    for (const bina of this.binalar) this.üretimGüncelle(bina, dt);
    for (const birim of this.birimler) toplamaGüncelle(this, birim, dt);
    this.birimYöneticisi.güncelle(dt);
  }

  private üretimGüncelle(bina: Bina, dt: number): void {
    const üretim = bina.kuyruk[0];
    if (!üretim) {
      bina.bekliyor = false;
      return;
    }
    bina.bekliyor = this.nüfus(bina.takım) >= this.nüfusSınırı(bina.takım);
    if (bina.bekliyor) return;
    üretim.kalanSüre -= dt;
    if (üretim.kalanSüre > 0) return;
    bina.kuyruk.shift();
    this.doğur(bina, üretim.tür);
  }

  /** Üretilen birimi binanın toplanma noktasına bakan yanına koyar ve oraya yollar. */
  private doğur(bina: Bina, tür: BirimTürü): void {
    const hedef = bina.toplanmaNoktası;
    const yön = hedef
      ? { x: hedef.x + 0.5, z: hedef.z + 0.5 }
      : { x: this.harita.genişlik / 2, z: this.harita.derinlik / 2 };
    const çıkış = bina.çevreKaroları(this.harita, yön)[0];
    if (!çıkış) return;
    const birim = this.birimYöneticisi.ekle(tür, bina.takım, {
      x: çıkış.x + 0.5,
      z: çıkış.z + 0.5,
    });
    if (!hedef) return;
    if (this.harita.kaynak(hedef.x, hedef.z) !== null) this.toplamayaGönder([birim], hedef);
    else this.yürüt([birim], hedef);
  }

  /** Kullanılmamış, yaklaşılabilir ve aynı cinsten en yakın kaynak karosu (halka halka aranır). */
  private yakındakiBoşKaynak(
    merkez: KaroKonumu,
    cins: KaynakCinsi,
    kullanılan: Set<string>,
  ): KaroKonumu | null {
    for (let yarıçap = 1; yarıçap <= 6; yarıçap++) {
      for (let dz = -yarıçap; dz <= yarıçap; dz++) {
        for (let dx = -yarıçap; dx <= yarıçap; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== yarıçap) continue;
          const x = merkez.x + dx;
          const z = merkez.z + dz;
          if (kullanılan.has(`${x},${z}`)) continue;
          const tür = this.harita.kaynak(x, z);
          if (tür === null || KAYNAĞIN_CİNSİ[tür] !== cins) continue;
          if (yaklaşılabilirMi(this.harita, { x, z })) return { x, z };
        }
      }
    }
    return null;
  }
}

function uzaklık(birim: Birim, karo: KaroKonumu): number {
  return Math.hypot(birim.x - (karo.x + 0.5), birim.z - (karo.z + 0.5));
}
