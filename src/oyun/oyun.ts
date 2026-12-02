import { BİNA_BİLGİSİ, Bina, ÜRETİM_SIRASI_SINIRI, type BinaTürü } from "../binalar/bina";
import {
  kuranSayısı,
  kurmaBitti,
  kurmaGüncelle,
  kurmaHızı,
  kurmayaBaşlat,
  type KurmaOrtamı,
} from "../binalar/kurma";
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
} from "../ekonomi/toplama";
import { hedefleriDağıt, yolBul } from "../yolBulma/aYıldız";

export const BAŞLANGIÇ_KAYNAKLARI: Maliyet = { yiyecek: 200, odun: 200, taş: 100 };
/** Bina sayısı ne olursa olsun aşılamayan nüfus tavanı. */
export const NÜFUS_TAVANI = 100;

export type ÜretimSonucu = "tamam" | "kaynakYetersiz" | "sıraDolu";

/**
 * Bir binanın verilen yere kurulup kurulamayacağı:
 * - `engel`: alan harita dışına, suya, kaynağa ya da başka binaya değiyor;
 * - `sınırda`: alan iki bölgeye yayılıyor;
 * - `bölgeSeninDeğil`: çadır ve ambar yalnızca sahip olunan bölgeye kurulur;
 * - `obaVar`: bölgede zaten bir oba (ya da temeli) var.
 */
export type YerleşimSonucu = "uygun" | "engel" | "sınırda" | "bölgeSeninDeğil" | "obaVar";
export type KurmaSonucu = YerleşimSonucu | "kaynakYetersiz";

/**
 * Oyun dünyasının tamamı: harita, birimler, binalar ve hazineler.
 * Çizimden ve girdiden habersizdir; arayüz yalnızca buradaki komutları çağırır.
 */
export class Oyun implements KurmaOrtamı {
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

  /**
   * Merkezi verilen karoya gelecek biçimde bitmiş bir bina koyar. Bedel
   * alınmaz, kural denetlenmez; maç başındaki obalar ve testler içindir.
   */
  binaKur(tür: BinaTürü, takım: Takım, merkez: KaroKonumu): Bina {
    const yarı = Math.floor(BİNA_BİLGİSİ[tür].boyut / 2);
    return this.binaEkle(tür, takım, merkez.x - yarı, merkez.z - yarı, 1);
  }

  /**
   * Sol alt köşesi (x, z) olan alana bir temel koyar, bedeli düşer ve verilen
   * köylüleri kurmaya yollar. Kurulamıyorsa hiçbir şeye dokunmaz ve nedenini döndürür.
   */
  temelKoy(
    tür: BinaTürü,
    takım: Takım,
    x: number,
    z: number,
    köylüler: readonly Birim[] = [],
  ): KurmaSonucu {
    const yerleşim = this.yerleşimDenetle(tür, takım, x, z);
    if (yerleşim !== "uygun") return yerleşim;
    if (!this.hazine(takım).harca(BİNA_BİLGİSİ[tür].maliyet)) return "kaynakYetersiz";
    const bina = this.binaEkle(tür, takım, x, z, 0);
    this.kurmayaGönder(köylüler, bina);
    return "uygun";
  }

  /** Sol alt köşesi (x, z) olan alana bu bina kurulabilir mi? Bedele bakmaz. */
  yerleşimDenetle(tür: BinaTürü, takım: Takım, x: number, z: number): YerleşimSonucu {
    const { harita } = this;
    const boyut = BİNA_BİLGİSİ[tür].boyut;
    let bölge: number | null = null;
    for (let dz = 0; dz < boyut; dz++) {
      for (let dx = 0; dx < boyut; dx++) {
        const kx = x + dx;
        const kz = z + dz;
        if (!harita.içindeMi(kx, kz) || harita.arazi(kx, kz) === "su") return "engel";
        if (harita.kaynak(kx, kz) !== null || harita.binaKimliği(kx, kz) !== 0) return "engel";
        const b = harita.bölge(kx, kz);
        if (bölge === null) bölge = b;
        else if (b !== bölge) return "sınırda";
      }
    }
    if (bölge === null) return "engel";
    const sahip = this.bölgeSahibi(bölge);
    if (tür === "oba") return sahip === null ? "uygun" : "obaVar";
    return sahip === takım ? "uygun" : "bölgeSeninDeğil";
  }

  /** Temeli kaldırır ve yapılmamış kısmın bedelini geri verir. Bitmiş binaya dokunmaz. */
  temeliİptalEt(bina: Bina): void {
    if (bina.tamamlandı) return;
    const i = this.binalar.indexOf(bina);
    if (i < 0) return;
    this.binalar.splice(i, 1);
    this.harita.binaKaldır(bina.kimlik);
    const kalan = 1 - bina.ilerleme;
    const iade: Partial<Record<KaynakCinsi, number>> = {};
    for (const [cins, miktar] of Object.entries(bina.bilgi.maliyet) as [KaynakCinsi, number][]) {
      iade[cins] = Math.floor(miktar * kalan);
    }
    this.hazine(bina.takım).iadeEt(iade);
    for (const b of this.birimler) {
      if (b.görev?.tür === "kurma" && b.görev.bina === bina) {
        b.dur();
        b.görev = null;
      }
    }
  }

  /** Köylüleri bir temeli kurmaya yollar; işe başlayan köylü sayısını döndürür. */
  kurmayaGönder(birimler: readonly Birim[], bina: Bina): number {
    return birimler.filter((b) => kurmayaBaşlat(b, bina)).length;
  }

  /** Bölgenin sahibi: içinde obası (ya da oba temeli) olan taraf. */
  bölgeSahibi(bölge: number): Takım | null {
    for (const bina of this.binalar) {
      if (bina.tür !== "oba") continue;
      const m = bina.merkez;
      if (this.harita.bölge(Math.floor(m.x), Math.floor(m.z)) === bölge) return bina.takım;
    }
    return null;
  }

  /** Her bölgenin sahibi; dizinin sırası bölge numarasıdır. */
  bölgeSahipleri(): (Takım | null)[] {
    return Array.from({ length: this.harita.bölgeSayısı }, (_, i) => this.bölgeSahibi(i));
  }

  /** Takımın sahip olduğu bölge sayısı. */
  bölgeSayısı(takım: Takım): number {
    return this.bölgeSahipleri().filter((s) => s === takım).length;
  }

  nüfus(takım: Takım): number {
    return this.birimler.filter((b) => b.takım === takım).length;
  }

  /** Bitmiş binaların sağladığı nüfus; temeller nüfus vermez. */
  nüfusSınırı(takım: Takım): number {
    const toplam = this.takımınBinaları(takım).reduce(
      (t, b) => t + (b.tamamlandı ? b.bilgi.nüfus : 0),
      0,
    );
    return Math.min(NÜFUS_TAVANI, toplam);
  }

  /** Görevi olmayan ve yürümeyen köylüler. */
  boştakiKöylüler(takım: Takım): Birim[] {
    return this.birimler.filter(
      (b) => b.takım === takım && b.tür === "köylü" && b.görev === null && !b.hareketEdiyorMu,
    );
  }

  /** Birimi sıraya alır; bedel hemen düşülür. Bitmemiş ya da üretmeyen binaya `sıraDolu` döner. */
  üretimeEkle(bina: Bina, tür: BirimTürü = "köylü"): ÜretimSonucu {
    if (!bina.tamamlandı || !bina.bilgi.üretim) return "sıraDolu";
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
    if (!bina.tamamlandı || !bina.bilgi.üretim) return;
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
    for (const bina of this.binalar) {
      if (bina.tamamlandı) this.üretimGüncelle(bina, dt);
      else this.kurmaİlerlet(bina, dt);
    }
    for (const birim of this.birimler) {
      toplamaGüncelle(this, birim, dt);
      kurmaGüncelle(this, birim, dt);
    }
    this.birimYöneticisi.güncelle(dt);
  }

  private kurmaİlerlet(bina: Bina, dt: number): void {
    const hız = kurmaHızı(kuranSayısı(this.birimler, bina));
    if (hız === 0) return;
    bina.ilerleme = Math.min(1, bina.ilerleme + (dt / bina.bilgi.süre) * hız);
    if (!bina.tamamlandı) return;
    for (const b of this.birimler) {
      if (b.görev?.tür === "kurma" && b.görev.bina === bina) kurmaBitti(this, b, bina);
    }
  }

  private binaEkle(tür: BinaTürü, takım: Takım, x: number, z: number, ilerleme: number): Bina {
    const bina = new Bina(this.sonrakiBinaKimliği++, tür, takım, x, z, ilerleme);
    this.harita.binaYerleştir(bina.kimlik, x, z, bina.boyut);
    this.binalar.push(bina);
    this.engelDeğişti(bina);
    return bina;
  }

  /**
   * Yeni kapanan alanın içinde kalan birimleri en yakın boş karoya çıkarır;
   * yolu oradan geçen birimlere yeni yol bulur.
   */
  private engelDeğişti(bina: Bina): void {
    const { harita } = this;
    for (const birim of this.birimler) {
      const karo = birim.karo;
      if (bina.içerirMi(karo.x, karo.z)) {
        const [çıkış] = hedefleriDağıt(harita, karo, 1);
        if (çıkış) {
          birim.x = çıkış.x + 0.5;
          birim.z = çıkış.z + 0.5;
        }
      }
      if (!birim.hareketEdiyorMu || !birim.yoluKesildiMi(harita)) continue;
      const varış = birim.varışNoktası!;
      const varışKarosu = harita.karoBul(varış.x, varış.z);
      const yol = harita.geçilebilirMi(varışKarosu.x, varışKarosu.z)
        ? yolBul(harita, birim.karo, varışKarosu)
        : null;
      // Yol bulunamazsa birim durur; işi varsa iş mantığı yeni yer arar.
      if (yol === null) birim.dur();
      else birim.yolAta(harita, yol, varış);
    }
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
