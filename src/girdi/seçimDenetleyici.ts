import { Plane, Raycaster, Vector2, Vector3, type PerspectiveCamera } from "three";
import type { Bina } from "../binalar/bina";
import { hasarlıMı } from "../binalar/kurma";
import type { Birim } from "../birimler/birim";
import { savaşçıMı } from "../birimler/birimBilgisi";
import type { Geçit } from "../dünya/geçit";
import type { KaroKonumu } from "../dünya/harita";
import type { Hayvan } from "../doğa/hayvan";
import type { Köy } from "../köyler/köy";
import type { KöprüSonucu, Oyun } from "../oyun/oyun";

/** Oyuncuya söylenen köprü sorunları; öbür sonuçlar komutu sessizce geçersiz kılar. */
export type KöprüUyarısı = Extract<KöprüSonucu, "kaynakYetersiz" | "başkasının">;
import type { HedefİşaretiGösterici } from "../sahne/hedefİşareti";

/** Fare bu kadar pikselden az kıpırdarsa tıklama sayılır, sürükleme değil. */
const SÜRÜKLEME_EŞİĞİ = 6;
/** Tıklamada bir birimin ekrandaki merkezine en fazla bu kadar uzak olunabilir. */
const TIKLAMA_YARIÇAPI = 22;
/** İki tıklama arasında bu süreden az varsa çift tıklama sayılır (ms). */
const ÇİFT_TIKLAMA_SÜRESİ = 350;

const YÜRÜ_RENGİ = "#ffffff";
const İŞ_RENGİ = "#ffd34d";
const SALDIRI_RENGİ = "#ff5a4d";
/** Küçük haritadan ya da zemin noktasından komutta düşman birimi bu yarıçapta aranır (karo). */
const DÜNYA_SEÇİM_YARIÇAPI = 0.7;
/** Kaynağın ekrandaki gövde ortasına en fazla bu kadar uzaktan tıklanabilir (piksel). */
const KAYNAK_TIKLAMA_YARIÇAPI = 30;

/**
 * Oyuncunun o an seçtiği şey: bir grup birim, tek bir bina ya da incelenen
 * tek bir kaynak, hayvan, geçit ya da köy. Aynı anda yalnızca biri doludur.
 */
export interface Seçim {
  readonly birimler: ReadonlySet<Birim>;
  readonly bina: Bina | null;
  readonly kaynak: KaroKonumu | null;
  /** İncelenen av hayvanı ya da leş. */
  readonly hayvan: Hayvan | null;
  /** İncelenen köprü yeri, köprü ya da sığ geçit. */
  readonly geçit: Geçit | null;
  /** İncelenen tarafsız ya da ele geçirilmiş köy. */
  readonly köy: Köy | null;
}

/**
 * Fareyle seçim ve komut:
 * - sol tık birim, bina ya da (incelemek için) kaynak seçer; sürükleme kutu içindeki birimleri seçer,
 *   çift tık ekrandaki bütün köylüleri seçer, Shift seçime ekler;
 * - sağ tık bağlama göre yürütür, kaynak toplatır, temel kurdurur, yük bıraktırır
 *   ya da (oba seçiliyse) toplanma noktası koyar.
 * Yalnızca oyuncunun (takım 0) birim ve binaları seçilebilir.
 */
export class SeçimDenetleyici {
  private readonly seçiliBirimler = new Set<Birim>();
  /** Oyuncu her seçim yaptığında artar; ses seçimi buradan anlar. Ölen birimin seçimden düşmesi saymaz. */
  private sürüm = 0;
  private seçiliBina: Bina | null = null;
  private seçiliKaynak: KaroKonumu | null = null;
  private seçiliHayvan: Hayvan | null = null;
  private seçiliGeçit: Geçit | null = null;
  private seçiliKöy: Köy | null = null;
  private readonly seçimNesnesi: {
    birimler: ReadonlySet<Birim>;
    bina: Bina | null;
    kaynak: KaroKonumu | null;
    hayvan: Hayvan | null;
    geçit: Geçit | null;
    köy: Köy | null;
  } = {
    birimler: this.seçiliBirimler,
    bina: null,
    kaynak: null,
    hayvan: null,
    geçit: null,
    köy: null,
  };
  private başlangıç: { x: number; y: number } | null = null;
  private sürükleniyor = false;
  /** Saldırarak yürü kipi: sonraki sol tık (ya da dokunuş) yeri seçer. */
  private saldırıYürüyüşü = false;
  private sonTıklama = { zaman: 0, birim: null as Birim | null };
  private readonly ışın = new Raycaster();
  private readonly zemin = new Plane(new Vector3(0, 1, 0), 0);
  private readonly geçici = new Vector3();

  constructor(
    private readonly tuval: HTMLCanvasElement,
    private readonly kamera: PerspectiveCamera,
    private readonly oyun: Oyun,
    private readonly işaret: HedefİşaretiGösterici,
    private readonly kutu: HTMLElement,
    /** Köprü komutu yerine getirilemeyince oyuncuya söylenecek neden. */
    private readonly köprüUyarısı: (sonuç: KöprüUyarısı) => void = () => {},
  ) {
    tuval.addEventListener("pointerdown", (o) => this.basıldı(o));
    tuval.addEventListener("pointermove", (o) => this.kıpırdadı(o));
    tuval.addEventListener("pointerup", (o) => this.bırakıldı(o));
  }

  /**
   * O anki seçim. Her karede okunduğu için yeni nesne oluşturulmaz; aynı
   * nesne güncellenip döndürülür. Tükenen kaynak, ölen birim ve yıkılan bina
   * seçimden kendiliğinden düşer.
   */
  get seçim(): Seçim {
    const k = this.seçiliKaynak;
    if (k && this.oyun.harita.kaynak(k.x, k.z) === null) this.seçiliKaynak = null;
    // Ölen ya da sığınağa giren birim seçimden düşer.
    for (const b of this.seçiliBirimler) if (!b.canlı || b.sığınak) this.seçiliBirimler.delete(b);
    if (this.seçiliBina && !this.oyun.binalar.includes(this.seçiliBina)) this.seçiliBina = null;
    if (this.seçiliHayvan?.kaldırıldı) this.seçiliHayvan = null;
    this.seçimNesnesi.bina = this.seçiliBina;
    this.seçimNesnesi.kaynak = this.seçiliKaynak;
    this.seçimNesnesi.hayvan = this.seçiliHayvan;
    this.seçimNesnesi.geçit = this.seçiliGeçit;
    this.seçimNesnesi.köy = this.seçiliKöy;
    return this.seçimNesnesi;
  }

  /** Seçim sayacı: oyuncunun yaptığı her seçimde bir artar. */
  get seçimSürümü(): number {
    return this.sürüm;
  }

  birimleriSeç(birimler: readonly Birim[], ekle = false): void {
    this.sürüm++;
    if (!ekle) this.seçiliBirimler.clear();
    this.seçiliBina = null;
    this.seçiliKaynak = null;
    this.seçiliHayvan = null;
    this.seçiliGeçit = null;
    this.seçiliKöy = null;
    for (const b of birimler) this.seçiliBirimler.add(b);
  }

  binaSeç(bina: Bina): void {
    this.sürüm++;
    this.seçiliBirimler.clear();
    this.seçiliKaynak = null;
    this.seçiliHayvan = null;
    this.seçiliGeçit = null;
    this.seçiliKöy = null;
    this.seçiliBina = bina;
  }

  kaynakSeç(karo: KaroKonumu): void {
    this.sürüm++;
    this.seçiliBirimler.clear();
    this.seçiliBina = null;
    this.seçiliHayvan = null;
    this.seçiliGeçit = null;
    this.seçiliKöy = null;
    this.seçiliKaynak = { ...karo };
  }

  hayvanSeç(hayvan: Hayvan): void {
    this.sürüm++;
    this.seçiliBirimler.clear();
    this.seçiliBina = null;
    this.seçiliKaynak = null;
    this.seçiliGeçit = null;
    this.seçiliKöy = null;
    this.seçiliHayvan = hayvan;
  }

  geçitSeç(geçit: Geçit): void {
    this.sürüm++;
    this.seçiliBirimler.clear();
    this.seçiliBina = null;
    this.seçiliKaynak = null;
    this.seçiliHayvan = null;
    this.seçiliKöy = null;
    this.seçiliGeçit = geçit;
  }

  köySeç(köy: Köy): void {
    this.sürüm++;
    this.seçiliBirimler.clear();
    this.seçiliBina = null;
    this.seçiliKaynak = null;
    this.seçiliHayvan = null;
    this.seçiliGeçit = null;
    this.seçiliKöy = köy;
  }

  temizle(): void {
    this.birimleriSeç([]);
  }

  /** Seçimde saldırarak yürüyebilecek (asker) birim var mı? */
  get saldırıYürüyüşüVerilebilirMi(): boolean {
    for (const b of this.seçiliBirimler) if (b.canlı && savaşçıMı(b.tür)) return true;
    return false;
  }

  /** Saldırarak yürü kipi açık mı? Asker seçimden düşünce kendiliğinden kapanır. */
  get saldırıYürüyüşüBekleniyor(): boolean {
    if (this.saldırıYürüyüşü && !this.saldırıYürüyüşüVerilebilirMi) {
      this.saldırıYürüyüşünüAyarla(false);
    }
    return this.saldırıYürüyüşü;
  }

  /** Kipi açar ya da kapatır; açıkken imleç nişangâha döner. */
  saldırıYürüyüşünüAyarla(açık: boolean): void {
    this.saldırıYürüyüşü = açık && this.saldırıYürüyüşüVerilebilirMi;
    this.tuval.classList.toggle("saldırı-imleci", this.saldırıYürüyüşü);
  }

  /**
   * Saldırarak yürü kipinde seçilen yer: düşmana tıklandıysa ona saldırılır,
   * yere tıklandıysa askerler oraya saldırarak yürür. Kip kapanır.
   */
  saldırarakYürüt(ekranX: number, ekranY: number): void {
    this.saldırıYürüyüşünüAyarla(false);
    if (this.ekrandakiDüşmanaSaldırt(ekranX, ekranY)) return;
    const nokta = this.zemindekiNokta(ekranX, ekranY);
    if (!nokta) return;
    const { harita } = this.oyun;
    const karo = harita.karoBul(nokta.x, nokta.z);
    if (!harita.içindeMi(karo.x, karo.z)) return;
    if (this.oyun.saldırarakYürüt([...this.seçiliBirimler], karo) > 0) {
      this.işaret.göster(nokta.x, harita.zeminYüksekliği(nokta.x, nokta.z), nokta.z, SALDIRI_RENGİ);
    }
  }

  private basıldı(o: PointerEvent): void {
    if (o.pointerType === "touch") return;
    if (this.saldırıYürüyüşüBekleniyor && (o.button === 0 || o.button === 2)) {
      // Sol tık yeri seçer, sağ tık kipten vazgeçer.
      if (o.button === 0) this.saldırarakYürüt(o.clientX, o.clientY);
      else this.saldırıYürüyüşünüAyarla(false);
      return;
    }
    if (o.button === 0) {
      this.başlangıç = { x: o.clientX, y: o.clientY };
      this.sürükleniyor = false;
      this.tuval.setPointerCapture(o.pointerId);
    } else if (o.button === 2) {
      this.sağTık(o.clientX, o.clientY);
    }
  }

  private kıpırdadı(o: PointerEvent): void {
    if (o.pointerType === "touch" || !this.başlangıç) return;
    const dx = o.clientX - this.başlangıç.x;
    const dy = o.clientY - this.başlangıç.y;
    if (!this.sürükleniyor && Math.hypot(dx, dy) > SÜRÜKLEME_EŞİĞİ) this.sürükleniyor = true;
    if (this.sürükleniyor) this.kutuyuÇiz(this.başlangıç.x, this.başlangıç.y, o.clientX, o.clientY);
  }

  private bırakıldı(o: PointerEvent): void {
    if (o.pointerType === "touch" || o.button !== 0 || !this.başlangıç) return;
    const ekle = o.shiftKey;
    if (this.sürükleniyor) {
      this.kutuyuSeç(this.başlangıç.x, this.başlangıç.y, o.clientX, o.clientY, ekle);
    } else {
      this.tıkla(o.clientX, o.clientY, ekle);
    }
    this.başlangıç = null;
    this.sürükleniyor = false;
    this.kutuyuGizle();
  }

  dokun(ekranX: number, ekranY: number): void {
    this.tıkla(ekranX, ekranY, false, false);
  }

  private tıkla(ekranX: number, ekranY: number, ekle: boolean, fare = true): void {
    const birim = this.tıklananBirim(ekranX, ekranY);
    const şimdi = performance.now();
    const çiftTık =
      fare &&
      birim !== null &&
      birim === this.sonTıklama.birim &&
      şimdi - this.sonTıklama.zaman < ÇİFT_TIKLAMA_SÜRESİ;
    this.sonTıklama = { zaman: şimdi, birim: fare ? birim : null };

    if (birim) {
      if (çiftTık) {
        // Ekranda görünen aynı türdeki bütün birimler.
        const kutu = this.tuval.getBoundingClientRect();
        const görünenler = this.ekrandakiler(kutu.left, kutu.top, kutu.right, kutu.bottom);
        this.birimleriSeç(
          görünenler.filter((b) => b.tür === birim.tür),
          ekle,
        );
      } else if (ekle && this.seçiliBirimler.has(birim)) {
        // Shift ile seçili birime tıklamak onu seçimden çıkarır.
        this.seçiliBirimler.delete(birim);
      } else {
        this.birimleriSeç([birim], ekle);
      }
      return;
    }

    const hayvan = this.tıklananHayvan(ekranX, ekranY);
    if (hayvan) {
      this.hayvanSeç(hayvan);
      return;
    }
    const bina = this.tıklananBina(ekranX, ekranY);
    if (bina && bina.takım === 0) {
      this.binaSeç(bina);
      return;
    }
    const köy = this.tıklananKöy(ekranX, ekranY);
    if (köy) {
      this.köySeç(köy);
      return;
    }
    const kaynak = this.tıklananKaynak(ekranX, ekranY);
    if (kaynak) {
      this.kaynakSeç(kaynak);
      return;
    }
    const nokta = this.zemindekiNokta(ekranX, ekranY);
    const geçit = nokta ? this.yakındakiGeçit(nokta.x, nokta.z) : null;
    if (geçit) {
      this.geçitSeç(geçit);
      return;
    }
    if (!ekle) this.temizle();
  }

  dokunarakKomutVer(ekranX: number, ekranY: number): boolean {
    if (this.ekrandakiDüşmanaSaldırt(ekranX, ekranY)) return true;
    if (this.ekrandakiHayvanıAvla(ekranX, ekranY)) return true;
    const nokta = this.zemindekiNokta(ekranX, ekranY);
    if (!nokta) return false;
    const { harita } = this.oyun;
    const karo = harita.karoBul(nokta.x, nokta.z);
    if (!harita.içindeMi(karo.x, karo.z)) return false;
    // Görünen kaynak, tepesine dokunulduğunda da hedeflenebilsin.
    const kaynak = harita.binaKimliği(karo.x, karo.z) ? null : this.tıklananKaynak(ekranX, ekranY);
    if (kaynak) this.komutVer(kaynak.x + 0.5, kaynak.z + 0.5);
    else this.komutVer(nokta.x, nokta.z);
    return true;
  }

  private sağTık(ekranX: number, ekranY: number): void {
    if (this.ekrandakiDüşmanaSaldırt(ekranX, ekranY)) return;
    if (this.ekrandakiHayvanıAvla(ekranX, ekranY)) return;
    const nokta = this.zemindekiNokta(ekranX, ekranY);
    if (nokta) this.komutVer(nokta.x, nokta.z);
  }

  /**
   * Dünyadaki bir noktaya sağ tık komutu: seçime ve noktadaki şeye göre
   * yürütür, toplatır, kurdurur, yük bıraktırır ya da toplanma noktası koyar.
   * Küçük haritadaki sağ tık da buradan geçer.
   */
  komutVer(x: number, z: number): void {
    const nokta = { x, z };
    const { harita } = this.oyun;
    const karo = harita.karoBul(nokta.x, nokta.z);
    if (!harita.içindeMi(karo.x, karo.z)) return;
    const y = harita.zeminYüksekliği(nokta.x, nokta.z);

    if (this.seçiliBina) {
      // Toplanma noktası yalnızca köylü üreten bitmiş binada anlamlıdır.
      const b = this.seçiliBina;
      if (b.tamamlandı && b.bilgi.üretim) {
        this.oyun.toplanmaNoktasıKoy(b, karo);
        this.işaret.göster(karo.x + 0.5, y, karo.z + 0.5, İŞ_RENGİ);
      }
      return;
    }
    if (this.seçiliBirimler.size === 0) return;
    const birimler = [...this.seçiliBirimler];

    // Düşman binası ya da birimi: saldır.
    const hedefBina = this.oyun.binaBul(harita.binaKimliği(karo.x, karo.z));
    const hedef =
      hedefBina && hedefBina.takım !== 0 ? hedefBina : this.yakındakiDüşman(nokta.x, nokta.z);
    if (hedef) {
      if (this.oyun.saldırtGönder(birimler, hedef) > 0) {
        this.işaret.göster(nokta.x, y, nokta.z, SALDIRI_RENGİ);
      }
      return;
    }

    const köy = this.oyun.köyBul(harita.binaKimliği(karo.x, karo.z));
    if (köy && this.köyKomutu(birimler, köy)) return;

    // Küçük haritadan komutta hayvan zemin noktasının yakınında aranır.
    const hayvan = this.yakındakiHayvan(nokta.x, nokta.z);
    if (hayvan && this.avla(hayvan)) return;

    const geçit = this.yakındakiGeçit(nokta.x, nokta.z);
    // Rakibin kurduğu ahşap köprü: seçimdeki askerler köprüyü yıkar.
    if (geçit?.yıkılabilir && geçit.takım !== 0) {
      const askerler = birimler.filter((b) => savaşçıMı(b.tür));
      if (askerler.length > 0) {
        if (this.oyun.saldırtGönder(askerler, geçit) > 0) {
          const m = geçit.merkez;
          this.işaret.göster(m.x, harita.zeminYüksekliği(m.x, m.z), m.z, SALDIRI_RENGİ);
        }
        return;
      }
    }

    // Kurulmamış köprü yeri: seçimdeki köylüler köprüyü kurar.
    if (geçit && !geçit.açık && birimler.some((b) => b.tür === "köylü")) {
      const sonuç = this.oyun.köprüKur(birimler, geçit, 0);
      if (sonuç === "tamam") {
        const m = geçit.merkez;
        this.işaret.göster(m.x, harita.zeminYüksekliği(m.x, m.z), m.z, İŞ_RENGİ);
      } else if (sonuç === "kaynakYetersiz" || sonuç === "başkasının") this.köprüUyarısı(sonuç);
      return;
    }

    if (harita.kaynak(karo.x, karo.z) !== null) {
      // Köylüler toplar, askerler toplamadan yıkar.
      const yıkan = this.oyun.kaynağıYıktır(birimler, karo);
      if (this.oyun.toplamayaGönder(birimler, karo) + yıkan > 0) {
        this.işaret.göster(karo.x + 0.5, y, karo.z + 0.5, İŞ_RENGİ);
      }
      return;
    }
    const bina = this.oyun.binaBul(harita.binaKimliği(karo.x, karo.z));
    if (bina && bina.takım === 0) {
      if (!bina.tamamlandı) {
        if (this.oyun.kurmayaGönder(birimler, bina) > 0)
          this.işaret.göster(nokta.x, y, nokta.z, İŞ_RENGİ);
        return;
      }
      // Taşınmak üzere sökülen binaya sağ tık köylüleri sökmeye yollar.
      if (bina.sökülüyor) {
        if (this.oyun.sökmeyeGönder(birimler, bina) > 0) {
          this.işaret.göster(nokta.x, y, nokta.z, İŞ_RENGİ);
        }
        return;
      }
      // Hasarlı binaya sağ tık köylüleri onarmaya yollar.
      if (hasarlıMı(bina) && this.oyun.onarmayaGönder(birimler, bina) > 0) {
        this.işaret.göster(nokta.x, y, nokta.z, İŞ_RENGİ);
        return;
      }
      if (bina.tür === "tarla") {
        if (this.oyun.tarlayaGönder(birimler, bina) > 0)
          this.işaret.göster(nokta.x, y, nokta.z, İŞ_RENGİ);
        return;
      }
      if (bina.bırakmaYeriMi) {
        if (this.oyun.bırakmayaGönder(birimler) > 0)
          this.işaret.göster(nokta.x, y, nokta.z, İŞ_RENGİ);
        return;
      }
    }
    if (this.oyun.yürüt(birimler, karo) > 0) this.işaret.göster(nokta.x, y, nokta.z, YÜRÜ_RENGİ);
  }

  /**
   * Köye sağ tık: askerler kendi tarafının olmayan köye saldırır, köylüler
   * tarafsız köye elçi olarak gider, kervanlar köyle ticarete başlar.
   */
  private köyKomutu(birimler: Birim[], köy: Köy): boolean {
    const { harita } = this.oyun;
    const m = köy.merkez;
    const y = harita.zeminYüksekliği(m.x, m.z);
    let verildi = false;
    if (köy.sahip !== 0 && !köy.teslim) {
      const askerler = birimler.filter((b) => savaşçıMı(b.tür));
      if (askerler.length > 0 && this.oyun.saldırtGönder(askerler, köy) > 0) {
        this.işaret.göster(m.x, y, m.z, SALDIRI_RENGİ);
        verildi = true;
      }
    }
    if (köy.sahip === null && !köy.teslim) {
      const köylüler = birimler.filter((b) => b.tür === "köylü");
      if (köylüler.length > 0 && this.oyun.elçiGönder(köylüler, köy) > 0) {
        if (!verildi) this.işaret.göster(m.x, y, m.z, İŞ_RENGİ);
        verildi = true;
      }
    }
    const kervanlar = birimler.filter((b) => b.tür === "kervan");
    if (kervanlar.length > 0 && this.oyun.kervanGönder(kervanlar, köy) > 0) {
      if (!verildi) this.işaret.göster(m.x, y, m.z, İŞ_RENGİ);
      verildi = true;
    }
    return verildi;
  }

  /**
   * İmlecin altında düşman birimi varsa seçili birimleri ona saldırtır.
   * Ekranda seçmek, zemin noktasından aramaktan daha doğrudur: birimin gövdesi yerden yüksektir.
   */
  private ekrandakiDüşmanaSaldırt(ekranX: number, ekranY: number): boolean {
    if (this.seçiliBirimler.size === 0) return false;
    const düşman = this.tıklananBirim(ekranX, ekranY, false);
    if (!düşman) return false;
    if (this.oyun.saldırtGönder([...this.seçiliBirimler], düşman) > 0) {
      const y = this.oyun.harita.zeminYüksekliği(düşman.x, düşman.z);
      this.işaret.göster(düşman.x, y, düşman.z, SALDIRI_RENGİ);
    }
    return true;
  }

  /** İmlecin altında hayvan ya da leş varsa seçili köylüleri avlamaya yollar. */
  private ekrandakiHayvanıAvla(ekranX: number, ekranY: number): boolean {
    if (this.seçiliBirimler.size === 0) return false;
    const hayvan = this.tıklananHayvan(ekranX, ekranY);
    return hayvan !== null && this.avla(hayvan);
  }

  /** Seçili köylüleri hayvana yollar; köylü yoksa `false` döner ve komut başka yere düşer. */
  private avla(hayvan: Hayvan): boolean {
    const birimler = [...this.seçiliBirimler];
    if (!birimler.some((b) => b.tür === "köylü")) return false;
    if (this.oyun.avlanmayaGönder(birimler, hayvan) > 0) {
      const y = this.oyun.harita.zeminYüksekliği(hayvan.x, hayvan.z);
      this.işaret.göster(hayvan.x, y, hayvan.z, hayvan.canlı ? SALDIRI_RENGİ : İŞ_RENGİ);
    }
    return true;
  }

  private yakındakiHayvan(x: number, z: number): Hayvan | null {
    let enYakın: Hayvan | null = null;
    let enYakınUzaklık = DÜNYA_SEÇİM_YARIÇAPI;
    for (const h of this.oyun.hayvanlar) {
      const u = Math.hypot(h.x - x, h.z - z);
      if (u < enYakınUzaklık) {
        enYakın = h;
        enYakınUzaklık = u;
      }
    }
    return enYakın;
  }

  /**
   * Noktanın altındaki ya da hemen yanındaki geçit. Köprü yeri suyun
   * üstünde olduğu için tıklama payı geçidin bir karo çevresini de kapsar.
   */
  private yakındakiGeçit(x: number, z: number): Geçit | null {
    for (const g of this.oyun.geçitler) {
      const dx = Math.max(g.x0 - x, 0, x - (g.x1 + 1));
      const dz = Math.max(g.z0 - z, 0, z - (g.z1 + 1));
      if (Math.hypot(dx, dz) <= 0.25) return g;
    }
    return null;
  }

  /** Ekranda tıklanan hayvan ya da leş. */
  private tıklananHayvan(ekranX: number, ekranY: number): Hayvan | null {
    const kutu = this.tuval.getBoundingClientRect();
    let enYakın: Hayvan | null = null;
    let enYakınMesafe = TIKLAMA_YARIÇAPI;
    for (const h of this.oyun.hayvanlar) {
      const y = this.oyun.harita.zeminYüksekliği(h.x, h.z) + (h.canlı ? 0.3 : 0.12);
      this.geçici.set(h.x, y, h.z).project(this.kamera);
      if (this.geçici.z > 1) continue;
      const ex = kutu.left + ((this.geçici.x + 1) / 2) * kutu.width;
      const ey = kutu.top + ((1 - this.geçici.y) / 2) * kutu.height;
      const mesafe = Math.hypot(ex - ekranX, ey - ekranY);
      if (mesafe < enYakınMesafe) {
        enYakın = h;
        enYakınMesafe = mesafe;
      }
    }
    return enYakın;
  }

  /** Bir dünya noktasının yakınındaki düşman birimi (küçük haritadan komut için). */
  private yakındakiDüşman(x: number, z: number): Birim | null {
    let enYakın: Birim | null = null;
    let enYakınUzaklık = DÜNYA_SEÇİM_YARIÇAPI;
    for (const b of this.oyun.birimler) {
      if (b.takım === 0 || b.sığınak) continue;
      const u = Math.hypot(b.x - x, b.z - z);
      if (u < enYakınUzaklık) {
        enYakın = b;
        enYakınUzaklık = u;
      }
    }
    return enYakın;
  }

  /** Ekran noktasının altındaki zemin noktası (y = 0 düzlemiyle kesişim). */
  zemindekiNokta(ekranX: number, ekranY: number, hedef = new Vector3()): Vector3 | null {
    const kutu = this.tuval.getBoundingClientRect();
    const ndc = new Vector2(
      ((ekranX - kutu.left) / kutu.width) * 2 - 1,
      -((ekranY - kutu.top) / kutu.height) * 2 + 1,
    );
    this.ışın.setFromCamera(ndc, this.kamera);
    return this.ışın.ray.intersectPlane(this.zemin, hedef);
  }

  /** Bir birimin gövde ortasının ekrandaki konumu (piksel). */
  private ekrandakiKonum(birim: Birim): { x: number; y: number } | null {
    const kutu = this.tuval.getBoundingClientRect();
    const y = this.oyun.harita.zeminYüksekliği(birim.x, birim.z) + 0.3;
    this.geçici.set(birim.x, y, birim.z).project(this.kamera);
    if (this.geçici.z > 1) return null; // Kameranın arkasında.
    return {
      x: kutu.left + ((this.geçici.x + 1) / 2) * kutu.width,
      y: kutu.top + ((1 - this.geçici.y) / 2) * kutu.height,
    };
  }

  private oyuncununBirimleri(): Birim[] {
    return this.oyun.birimler.filter((b) => b.takım === 0 && !b.sığınak);
  }

  /** Ekranda tıklanan oyuncu birimi; `kendi` yanlışsa düşman birimi. */
  private tıklananBirim(ekranX: number, ekranY: number, kendi = true): Birim | null {
    let enYakın: Birim | null = null;
    let enYakınMesafe = TIKLAMA_YARIÇAPI;
    for (const birim of this.oyun.birimler) {
      if ((birim.takım === 0) !== kendi || birim.sığınak) continue;
      const konum = this.ekrandakiKonum(birim);
      if (!konum) continue;
      const mesafe = Math.hypot(konum.x - ekranX, konum.y - ekranY);
      if (mesafe < enYakınMesafe) {
        enYakın = birim;
        enYakınMesafe = mesafe;
      }
    }
    return enYakın;
  }

  /**
   * İmlecin üzerindeki kaynak. Ağaç ve kaya yerden yükseldiği için zemin
   * noktası tek başına yetmez (ağacın tepesine tıklanınca zemin ağacın
   * arkasına düşer): çevredeki kaynakların gövde ortası ekrana yansıtılır
   * ve imlece en yakını seçilir.
   */
  private tıklananKaynak(ekranX: number, ekranY: number): KaroKonumu | null {
    const nokta = this.zemindekiNokta(ekranX, ekranY);
    if (!nokta) return null;
    const { harita } = this.oyun;
    const merkez = harita.karoBul(nokta.x, nokta.z);
    const kutu = this.tuval.getBoundingClientRect();
    let enYakın: KaroKonumu | null = null;
    let enYakınMesafe = KAYNAK_TIKLAMA_YARIÇAPI;
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) {
        const x = merkez.x + dx;
        const z = merkez.z + dz;
        if (harita.kaynak(x, z) === null) continue;
        this.geçici.set(x + 0.5, harita.yükseklik(x, z) + 0.35, z + 0.5).project(this.kamera);
        if (this.geçici.z > 1) continue;
        const ex = kutu.left + ((this.geçici.x + 1) / 2) * kutu.width;
        const ey = kutu.top + ((1 - this.geçici.y) / 2) * kutu.height;
        const mesafe = Math.hypot(ex - ekranX, ey - ekranY);
        if (mesafe < enYakınMesafe) {
          enYakın = { x, z };
          enYakınMesafe = mesafe;
        }
      }
    }
    return enYakın;
  }

  private tıklananBina(ekranX: number, ekranY: number): Bina | null {
    const nokta = this.zemindekiNokta(ekranX, ekranY);
    if (!nokta) return null;
    const karo = this.oyun.harita.karoBul(nokta.x, nokta.z);
    return this.oyun.binaBul(this.oyun.harita.binaKimliği(karo.x, karo.z));
  }

  private tıklananKöy(ekranX: number, ekranY: number): Köy | null {
    const nokta = this.zemindekiNokta(ekranX, ekranY);
    if (!nokta) return null;
    const karo = this.oyun.harita.karoBul(nokta.x, nokta.z);
    return this.oyun.köyBul(this.oyun.harita.binaKimliği(karo.x, karo.z));
  }

  private ekrandakiler(x1: number, y1: number, x2: number, y2: number): Birim[] {
    const sol = Math.min(x1, x2);
    const sağ = Math.max(x1, x2);
    const üst = Math.min(y1, y2);
    const alt = Math.max(y1, y2);
    return this.oyuncununBirimleri().filter((birim) => {
      const k = this.ekrandakiKonum(birim);
      return k !== null && k.x >= sol && k.x <= sağ && k.y >= üst && k.y <= alt;
    });
  }

  kutuyuSeç(x1: number, y1: number, x2: number, y2: number, ekle = false): void {
    this.birimleriSeç(this.ekrandakiler(x1, y1, x2, y2), ekle);
  }

  kutuyuGizle(): void {
    this.kutu.hidden = true;
  }

  kutuyuÇiz(x1: number, y1: number, x2: number, y2: number): void {
    const s = this.kutu.style;
    s.left = `${Math.min(x1, x2)}px`;
    s.top = `${Math.min(y1, y2)}px`;
    s.width = `${Math.abs(x2 - x1)}px`;
    s.height = `${Math.abs(y2 - y1)}px`;
    this.kutu.hidden = false;
  }
}
