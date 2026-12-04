import type { Birim } from "../birimler/birim";
import type { Oyun } from "../oyun/oyun";
import { SES_HALKASI } from "../oyun/oyun";
import süreler from "./varlıklar/süreler.json";
import {
  döngüSınırları,
  EN_FAZLA_SES,
  konumDüzeyi,
  OLAY_SESİ,
  saldırıOlayıMı,
  sağSolPayı,
  SES_ARALIĞI,
  SES_DÜZEYİ,
} from "./sesKuralları";
import { SES_KAYNAKLARI, sesDosyaAdı, type SesAdı, type SesKanalı } from "./sesListesi";

/** Vite, `varlıklar` klasöründeki her MP3'ün yayın adresini verir (`base` dahil). */
const ADRESLER = import.meta.glob<string>("./varlıklar/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
});

/** Oyuncunun ses ayarları; tarayıcıda saklanır. */
export interface SesAyarları {
  efekt: number;
  müzik: number;
  ortam: number;
  kapalı: boolean;
}

const VARSAYILAN_AYARLAR: SesAyarları = { efekt: 0.8, müzik: 0.5, ortam: 0.5, kapalı: false };
const AYAR_ANAHTARI = "obakent.ses";
/** Kanalların ayardan bağımsız üst düzeyi: müzik efektlerin altında kalsın. */
const KANAL_ÇARPANI: Record<SesKanalı, number> = { efekt: 1, müzik: 0.4, ortam: 0.35 };

/** İş sesleri (kesme, kazma, çekiç) bu aralıkla taranır (saniye). */
const İŞ_TARAMA_ARALIĞI = 0.35;
/** Bir işçinin saniyede kaç kez vurduğu; tarama başına çalma olasılığı buradan çıkar. */
const İŞ_VURUŞ_HIZI = 0.9;
/** Müzik parçası en az bu kadar çalar (döngü tekrarlanır), sonra kısılıp susar (saniye). */
const PARÇA_SÜRESİ = 150;
const MÜZİK_KISMA = 4;
/** İki müzik parçası arasındaki sessizlik (saniye). */
const MÜZİK_ARASI = 25;

type İşSesi = "kesme" | "kazma" | "çekiç";

/**
 * Oyunun sesleri. Tarayıcılar sesi ilk kullanıcı dokunuşundan önce başlatmaz;
 * `başlat` ilk tık ya da tuşta çağrılır, dosyalar o zaman yüklenir.
 *
 * Kare döngüsünde (`güncelle`) yeni nesne oluşturulmaz; ses düğümleri yalnızca
 * bir ses gerçekten çalınınca oluşturulur ve bitince bırakılır.
 */
export class SesSistemi {
  private bağlam: AudioContext | null = null;
  private ana: GainNode | null = null;
  private readonly kanallar = new Map<SesKanalı, GainNode>();
  /** Dosya adı (uzantısız) → çözülmüş ses. */
  private readonly tamponlar = new Map<string, AudioBuffer>();
  private readonly sonÇalma = new Map<SesAdı, number>();
  private çalan = 0;
  private okunanOlay = 0;
  private sonSeçim = 0;
  private işSayacı = 0;
  /** Taramada her iş sesi için bulunan işçi sayısı ve seçilen biri. */
  private readonly işSayısı: Record<İşSesi, number> = { kesme: 0, kazma: 0, çekiç: 0 };
  private readonly işçi: Record<İşSesi, Birim | null> = { kesme: null, kazma: null, çekiç: null };
  private müzikKaynağı: AudioBufferSourceNode | null = null;
  private müzikDüzeyi: GainNode | null = null;
  private müzikSırası = 0;
  /** Sonraki müzik olayının bağlam zamanı: çalıyorsa kısma, susuyorsa başlama. */
  private müzikZamanı = 0;
  private ortamBaşladı = false;
  readonly ayarlar: SesAyarları;

  constructor() {
    this.ayarlar = ayarlarıOku();
  }

  /** İlk kullanıcı dokunuşunda çağrılır; sonraki çağrılar bir şey yapmaz. */
  başlat(): void {
    if (this.bağlam) {
      if (this.bağlam.state === "suspended") void this.bağlam.resume();
      return;
    }
    const Bağlam =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Bağlam) return;
    const bağlam = new Bağlam();
    this.bağlam = bağlam;
    this.ana = bağlam.createGain();
    this.ana.connect(bağlam.destination);
    for (const kanal of ["efekt", "müzik", "ortam"] as const) {
      const düğüm = bağlam.createGain();
      düğüm.connect(this.ana);
      this.kanallar.set(kanal, düğüm);
    }
    this.düzeyleriUygula();
    // Sekme arkaya geçince ses durur, öne gelince sürer.
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) void bağlam.suspend();
      else void bağlam.resume();
    });
    void this.yükle();
  }

  /** Ayar değişince çağrılır: düzeyler hemen uygulanır ve saklanır. */
  ayarla(değişiklik: Partial<SesAyarları>): void {
    Object.assign(this.ayarlar, değişiklik);
    this.düzeyleriUygula();
    ayarlarıYaz(this.ayarlar);
  }

  /**
   * Bir sesi çalar: `düzey` 0–1 çarpan, `sağSol` -1 (sol) ile 1 (sağ) arası.
   * Aralığı dolmamışsa, ses yüklenmemişse ya da çok ses çalıyorsa çalınmaz.
   */
  çal(ad: SesAdı, düzey = 1, sağSol = 0, değişken = true): void {
    const bağlam = this.bağlam;
    if (!bağlam || this.ayarlar.kapalı || düzey <= 0.01 || this.çalan >= EN_FAZLA_SES) return;
    const şimdi = bağlam.currentTime;
    const aralık = SES_ARALIĞI[ad] ?? 0.03;
    if (şimdi - (this.sonÇalma.get(ad) ?? -Infinity) < aralık) return;
    const çeşitler = SES_KAYNAKLARI[ad].length;
    const tampon = this.tamponlar.get(sesDosyaAdı(ad, Math.floor(Math.random() * çeşitler)));
    if (!tampon) return;
    this.sonÇalma.set(ad, şimdi);

    const kaynak = bağlam.createBufferSource();
    kaynak.buffer = tampon;
    // Aynı ses art arda yapay duyulmasın diye perdesi biraz oynar.
    if (değişken) kaynak.playbackRate.value = 0.92 + Math.random() * 0.16;
    const kazanç = bağlam.createGain();
    kazanç.gain.value = düzey * SES_DÜZEYİ[ad];
    let son: AudioNode = kazanç;
    kaynak.connect(kazanç);
    if (sağSol !== 0 && bağlam.createStereoPanner) {
      const pay = bağlam.createStereoPanner();
      pay.pan.value = sağSol;
      kazanç.connect(pay);
      son = pay;
    }
    son.connect(this.kanallar.get("efekt")!);
    this.çalan++;
    kaynak.onended = () => {
      this.çalan--;
      kaynak.disconnect();
      kazanç.disconnect();
      if (son !== kazanç) son.disconnect();
    };
    kaynak.start();
  }

  /** Her karede: oyunun ses olaylarını, seçimi ve iş seslerini işler, müziği sürdürür. */
  güncelle(
    dt: number,
    oyun: Oyun,
    odak: Readonly<{ x: number; z: number }>,
    açı: number,
    görüşUzaklığı: number,
    seçimSürümü: number,
    seçimDolu: boolean,
    binaSeçili: boolean,
  ): void {
    if (!this.bağlam || this.ayarlar.kapalı) {
      // Kapalıyken biriken olaylar açılınca bir anda çalmasın.
      this.okunanOlay = oyun.sesOlayıSayısı;
      this.sonSeçim = seçimSürümü;
      return;
    }
    this.olaylarıÇal(oyun, odak, açı, görüşUzaklığı);
    if (seçimSürümü !== this.sonSeçim) {
      this.sonSeçim = seçimSürümü;
      if (seçimDolu) this.çal(binaSeçili ? "seçBina" : "seçBirim");
    }
    this.işSayacı -= dt;
    if (this.işSayacı <= 0) {
      this.işSayacı = İŞ_TARAMA_ARALIĞI;
      this.işSesleri(oyun, odak, açı, görüşUzaklığı);
    }
    this.müziğiSürdür();
  }

  private olaylarıÇal(
    oyun: Oyun,
    odak: Readonly<{ x: number; z: number }>,
    açı: number,
    görüşUzaklığı: number,
  ): void {
    // Geride kalındıysa halkada üstüne yazılmış eski olaylar atlanır.
    if (oyun.sesOlayıSayısı - this.okunanOlay > SES_HALKASI) {
      this.okunanOlay = oyun.sesOlayıSayısı - SES_HALKASI;
    }
    while (this.okunanOlay < oyun.sesOlayıSayısı) {
      const olay = oyun.sesOlayları[this.okunanOlay % SES_HALKASI]!;
      this.okunanOlay++;
      const kural = OLAY_SESİ[olay.tür];
      const dx = olay.x - odak.x;
      const dz = olay.z - odak.z;
      const düzey = konumDüzeyi(dx, dz, görüşUzaklığı);
      // Oyuncunun ekran dışındaki birimine ya da binasına vuruluyorsa uyarı çalar.
      if (olay.takım === 0 && saldırıOlayıMı(olay.tür) && düzey < 0.15) {
        this.çal("saldırıAltında", 1, 0, false);
      }
      if (!kural.ses) continue;
      if (kural.biçim === "bildirim") {
        if (olay.takım === 0) this.çal(kural.ses, 1, 0, false);
        continue;
      }
      if (düzey <= 0) continue;
      // Yakın dövüşte her dört darbeden biri boşa savrulan kılıç gibi duyulur.
      const ad = kural.ses === "kılıç" && Math.random() < 0.25 ? "savurma" : kural.ses;
      this.çal(ad, düzey, sağSolPayı(dx, dz, açı, görüşUzaklığı));
    }
  }

  /** Kameranın duyduğu alandaki işçiler: her iş türünden en fazla bir vuruş çalar. */
  private işSesleri(
    oyun: Oyun,
    odak: Readonly<{ x: number; z: number }>,
    açı: number,
    görüşUzaklığı: number,
  ): void {
    const sayı = this.işSayısı;
    const işçi = this.işçi;
    sayı.kesme = sayı.kazma = sayı.çekiç = 0;
    işçi.kesme = işçi.kazma = işçi.çekiç = null;
    for (const birim of oyun.birimler) {
      const görev = birim.görev;
      if (!görev) continue;
      let iş: İşSesi | null = null;
      if (görev.tür === "kurma" && görev.aşama === "kuruyor") iş = "çekiç";
      else if (
        görev.tür === "toplama" &&
        görev.aşama === "topluyor" &&
        !görev.tarla &&
        !görev.hayvan
      ) {
        if (görev.cins === "odun") iş = "kesme";
        else if (görev.cins === "taş" || görev.cins === "altın") iş = "kazma";
      }
      if (!iş) continue;
      if (konumDüzeyi(birim.x - odak.x, birim.z - odak.z, görüşUzaklığı) <= 0) continue;
      // Rastgele bir işçi seçilir (her işçinin seçilme şansı eşittir).
      sayı[iş]++;
      if (Math.random() * sayı[iş] < 1) işçi[iş] = birim;
    }
    for (const iş of İŞ_SESLERİ) {
      const birim = işçi[iş];
      if (!birim) continue;
      // Çok işçi varsa vuruşlar sıklaşır ama tarama başına bir sesi geçmez.
      if (Math.random() > sayı[iş] * İŞ_VURUŞ_HIZI * İŞ_TARAMA_ARALIĞI) continue;
      const dx = birim.x - odak.x;
      const dz = birim.z - odak.z;
      this.çal(iş, konumDüzeyi(dx, dz, görüşUzaklığı), sağSolPayı(dx, dz, açı, görüşUzaklığı));
    }
  }

  /** Müzik parçaları sırayla çalar; aralarında sessizlik olur. Ortam sesi hep döner. */
  private müziğiSürdür(): void {
    const bağlam = this.bağlam!;
    if (!this.ortamBaşladı) {
      const ortam = this.tamponlar.get("ortam");
      if (ortam) {
        this.ortamBaşladı = true;
        this.döngüBaşlat(ortam, "ortam", "ortam", null);
      }
    }
    const şimdi = bağlam.currentTime;
    if (şimdi < this.müzikZamanı) return;
    if (this.müzikKaynağı) {
      // Parçanın süresi doldu: kısılarak susar, ara başlar.
      const düzey = this.müzikDüzeyi!;
      düzey.gain.setValueAtTime(düzey.gain.value, şimdi);
      düzey.gain.linearRampToValueAtTime(0, şimdi + MÜZİK_KISMA);
      this.müzikKaynağı.stop(şimdi + MÜZİK_KISMA);
      this.müzikKaynağı = null;
      this.müzikDüzeyi = null;
      this.müzikZamanı = şimdi + MÜZİK_KISMA + MÜZİK_ARASI;
      return;
    }
    const parçalar = SES_KAYNAKLARI.müzik.length;
    const ad = sesDosyaAdı("müzik", this.müzikSırası % parçalar);
    const tampon = this.tamponlar.get(ad);
    if (!tampon) return;
    this.müzikSırası++;
    const düzey = bağlam.createGain();
    düzey.gain.setValueAtTime(0, şimdi);
    düzey.gain.linearRampToValueAtTime(1, şimdi + 2);
    this.müzikKaynağı = this.döngüBaşlat(tampon, ad, "müzik", düzey);
    this.müzikDüzeyi = düzey;
    // Kısa döngü birkaç kez tekrarlanır; parça en az PARÇA_SÜRESİ kadar sürer.
    const tekrar = Math.max(1, Math.round(PARÇA_SÜRESİ / tampon.duration));
    this.müzikZamanı = şimdi + tekrar * tampon.duration;
  }

  private döngüBaşlat(
    tampon: AudioBuffer,
    ad: string,
    kanal: SesKanalı,
    düzey: GainNode | null,
  ): AudioBufferSourceNode {
    const bağlam = this.bağlam!;
    const kaynak = bağlam.createBufferSource();
    kaynak.buffer = tampon;
    kaynak.loop = true;
    const gerçek = (süreler as Record<string, number>)[ad] ?? tampon.duration;
    const { baş, son } = döngüSınırları(tampon.duration, gerçek, tampon.sampleRate);
    kaynak.loopStart = baş;
    kaynak.loopEnd = son;
    const hedef = this.kanallar.get(kanal)!;
    if (düzey) {
      kaynak.connect(düzey);
      düzey.connect(hedef);
      kaynak.onended = () => {
        kaynak.disconnect();
        düzey.disconnect();
      };
    } else {
      kaynak.connect(hedef);
    }
    kaynak.start(0, baş);
    return kaynak;
  }

  private düzeyleriUygula(): void {
    if (!this.ana) return;
    this.ana.gain.value = this.ayarlar.kapalı ? 0 : 1;
    for (const [kanal, düğüm] of this.kanallar) {
      düğüm.gain.value = this.ayarlar[kanal] * KANAL_ÇARPANI[kanal];
    }
  }

  /** Bütün sesleri indirip çözer: önce efektlerin hepsi birlikte, sonra müzik ve ortam. */
  private async yükle(): Promise<void> {
    const adlar = Object.keys(SES_KAYNAKLARI) as SesAdı[];
    await Promise.all(adlar.filter((ad) => !uzunMu(ad)).map((ad) => this.sesiYükle(ad)));
    await Promise.all(adlar.filter(uzunMu).map((ad) => this.sesiYükle(ad)));
  }

  private async sesiYükle(ad: SesAdı): Promise<void> {
    await Promise.all(
      SES_KAYNAKLARI[ad].map(async (_, i) => {
        const dosya = sesDosyaAdı(ad, i);
        const adres = ADRESLER[`./varlıklar/${dosya}.mp3`];
        if (!adres) return;
        try {
          const yanıt = await fetch(adres);
          const veri = await yanıt.arrayBuffer();
          this.tamponlar.set(dosya, await this.bağlam!.decodeAudioData(veri));
        } catch {
          // İnmeyen ya da çözülemeyen ses çalınmaz; oyun sessiz sürer.
        }
      }),
    );
  }
}

const İŞ_SESLERİ: readonly İşSesi[] = ["kesme", "kazma", "çekiç"];

function uzunMu(ad: SesAdı): boolean {
  return ad === "müzik" || ad === "ortam";
}

function ayarlarıOku(): SesAyarları {
  const ayarlar = { ...VARSAYILAN_AYARLAR };
  try {
    const kayıt = JSON.parse(window.localStorage.getItem(AYAR_ANAHTARI) ?? "null") as unknown;
    if (kayıt && typeof kayıt === "object") {
      for (const anahtar of ["efekt", "müzik", "ortam"] as const) {
        const değer = (kayıt as Record<string, unknown>)[anahtar];
        if (typeof değer === "number" && değer >= 0 && değer <= 1) ayarlar[anahtar] = değer;
      }
      const kapalı = (kayıt as Record<string, unknown>)["kapalı"];
      if (typeof kapalı === "boolean") ayarlar.kapalı = kapalı;
    }
  } catch {
    // Saklama kapalıysa varsayılanlar kullanılır.
  }
  return ayarlar;
}

function ayarlarıYaz(ayarlar: SesAyarları): void {
  try {
    window.localStorage.setItem(AYAR_ANAHTARI, JSON.stringify(ayarlar));
  } catch {
    // Saklanamazsa ayar yalnızca bu oturumda geçerlidir.
  }
}
