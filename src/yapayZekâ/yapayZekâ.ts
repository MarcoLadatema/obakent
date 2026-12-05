import { BİNA_BİLGİSİ, type Bina, type BinaTürü } from "../binalar/bina";
import { hasarlıMı, kuranSayısı } from "../binalar/kurma";
import { BEY_YOLLARI, yolunÖzelliği, type BeyYolu } from "../birimler/bey";
import type { Birim, BirimTürü, Takım } from "../birimler/birim";
import { BİRİM_BİLGİSİ, savaşçıMı, type BirimSınıfı } from "../birimler/birimBilgisi";
import { ÇAĞ_ATLAMA, sonrakiÇağ, type Çağ } from "../çağlar/çağ";
import { GELİŞTİRME_BİLGİSİ, GELİŞTİRMELER } from "../çağlar/geliştirme";
import { KÖPRÜ_BEDELİ, type Geçit } from "../dünya/geçit";
import type { KaroKonumu } from "../dünya/harita";
import { KAYNAĞIN_CİNSİ, KAYNAK_CİNSLERİ, type KaynakCinsi, type Maliyet } from "../ekonomi/kaynak";
import { tarladakiKöylü, toplamaGörevi } from "../ekonomi/toplama";
import type { Oyun } from "../oyun/oyun";
import type { Hayvan } from "../doğa/hayvan";
import { ELE_GEÇİRME_YARIÇAPI, TAKAS_CİNSLERİ, type Köy } from "../köyler/köy";
import { alışBedeli, satışGeliri, takasYaparMı } from "../köyler/takas";
import { MİLİS_KAÇMA_ORANI } from "../savaş/savaş";
import { KöprüÖlçümü, type UzaklıkAlanı } from "./köprüÖlçümü";
import { ZORLUK_AYARLARI, type Zorluk, type ZorlukAyarı } from "./zorluk";

/** Çağa göre köylülerin kaynaklara dağılımı (yiyecek, odun, taş, altın). */
const DAĞILIM: Record<Çağ, Record<KaynakCinsi, number>> = {
  0: { yiyecek: 0.5, odun: 0.4, taş: 0.1, altın: 0 },
  1: { yiyecek: 0.5, odun: 0.3, taş: 0.05, altın: 0.15 },
  2: { yiyecek: 0.4, odun: 0.3, taş: 0.1, altın: 0.2 },
  3: { yiyecek: 0.4, odun: 0.25, taş: 0.1, altın: 0.25 },
};
/** Çağ atlamak için gereken köylü sayısı, köylü hedefine oranla. */
const ÇAĞ_EŞİĞİ: Record<Exclude<Çağ, 0>, number> = { 1: 0.5, 2: 0.75, 3: 1 };
/** Kaynak aranacak en uzak yarıçap (karo). */
const ARAMA_YARIÇAPI = 40;
/** Tunç Çağı'ndan sonra obaya bu kadar yakın çalı kalmadıysa tarlaya geçilir (karo). */
const ÇALI_YAKINLIĞI = 12;
/** Taş Devri'nde obaya bu kadar yakın geyikler ve leşler avlanır (karo). */
const AV_YAKINLIĞI = 20;
/** Yiyecek köylülerinin en fazla bu payı avlanır; gerisi çalıya gider. */
const AV_PAYI = 0.5;
/** Kaynağı en yakın bırakma yerinden bu kadar uzak olan köylüler için ambar kurulur (karo). */
const AMBAR_UZAKLIĞI = 10;
const AMBAR_İÇİN_KÖYLÜ = 3;
/**
 * Gönderildiği kaynakta toplamaya başlayamadan boşa çıkan köylünün kaynağı ve
 * çevresi bu süre boyunca seçilmez (saniye); yer kalmamış ya da yolu kapalı olabilir.
 */
const KÖTÜ_KAYNAK_SÜRESİ = 90;
const KÖTÜ_KAYNAK_YARIÇAPI = 2;
/** Gönderilen köylünün kaydı bu süreden sonra unutulur (saniye). */
const GÖNDERİM_SÜRESİ = 60;
/** Bir bina için yer bulunamayınca o tür bu süre boyunca yeniden aranmaz (saniye). */
const YER_ARAMA_BEKLEMESİ = 15;
/** Ulaşılabilir karolar en az bu aralıkla yeniden hesaplanır (saniye); binalar değişince hemen. */
const ERİŞİM_YENİLEME = 10;
/** Hazinede bundan fazla biriken kaynağın toplayıcı payı azaltılır; taş az harcandığından sınırı düşüktür. */
const BİRİKİM_SINIRI: Record<KaynakCinsi, number> = {
  yiyecek: 800,
  odun: 800,
  taş: 300,
  altın: 800,
};
const BİRİKİM_ÇARPANI = 0.3;
/** Çağ atlamak için biriktirilen ve henüz yetmeyen kaynağın toplayıcı payı artırılır. */
const BİRİKTİRME_ÇARPANI = 1.6;
/** Nüfus sınırına bu kadar kalınca çadır kurulur. */
const NÜFUS_PAYI = 3;
/** Bir kararda işe gönderilen en fazla boştaki köylü; kalanlar sonraki karara kalır. */
const İŞE_GÖNDERME_ADEDİ = 8;
/** Bir kararda fazlalıktan eksiğe kaydırılan en fazla köylü. */
const KAYDIRMA_ADEDİ = 2;
/** Binaların sırasında aynı anda tutulan en fazla iş. */
const SIRA_PAYI = 2;
/** Oyuncunun birimi bir binaya bu kadar yaklaşınca savunmaya geçilir (karo). */
const TEHDİT_YARIÇAPI = 12;
/** Bu kadar düşman savaşçısına kadar zil çalınmaz; köylüler topluca karşılar. */
const MİLİS_SINIRI = 2;
/** Topluca saldırmak için tehdidin yakınında gereken en az köylü. */
const MİLİS_EN_AZ = 6;
/** Toplu saldırıya katılan en fazla köylü. */
const MİLİS_EN_ÇOK = 12;
/** Toplu saldırıya çağrılan köylülerin tehdide en fazla uzaklığı (karo). */
const MİLİS_YARIÇAPI = 15;
/** Bu kadar uzaktaki asker "evde" sayılmaz; saldırıdadır (karo). */
const EV_YARIÇAPI = 25;
/** Saldıran asker yolda bu yakınlıkta düşman askeri görürse önce onunla savaşır (karo). */
const YOLDA_SAVAŞ = 5;
/** Hasarlı bina, bu yakınlıkta düşman yoksa onarılır (karo). */
const ONARIM_GÜVENLİĞİ = 8;
/** Saldırı ordusu sınırın bu oranına varınca çıkar. */
const SALDIRI_ORANI = 0.7;
/** Saldırıdaki ordu dalganın bu oranına düşer ve sayıca çok gerideyse çekilir. */
const ÇEKİLME_ORANI = 0.25;
/** Kılıçlı yerine mızraklı üretmek için oyuncunun ordusundaki atlı oranı. */
const ATLI_KAYGISI = 0.3;
/** Karşı birim isteğinin, oyuncunun ordusundaki orana göre artışı. */
const KARŞI_AĞIRLIK = 2;
/** Köylü hedefine varılana kadar ordu, köylü sayısının bu oranıyla sınırlıdır. */
const KÖYLÜ_BAŞINA_ASKER = 0.5;
/** Köprü, odun bu kadarı geçince kurulur. */
const KÖPRÜ_ODUNU = 300;
/** Köprü, ölçülen bir yolu en az bu kadar kısaltırsa kurulur ya da yıkılır (karo). */
const KÖPRÜ_KAZANCI = 15;
/** Bir köprüde aynı anda çalışan köylü. */
const KÖPRÜCÜ_SAYISI = 2;
/** Oyuncunun köprüsünü yıkmaya gönderilen en fazla asker. */
const YIKICI_SAYISI = 4;
/** Oyuncunun ok atan binası geçide bu kadar yakınsa geçit tutulmuş sayılır (karo). */
const TUTULMA_YARIÇAPI = 10;
/** Yayılma yolu ölçülen, nehrin öbür yakasındaki en yakın sahipsiz bölge sayısı. */
const YAYILMA_HEDEFİ = 2;
/** Toplama yolu ölçülen en fazla kaynak öbeği. */
const TOPLAMA_HEDEFİ = 2;
/** Toplama yollarının kaynak noktaları bu boyda hücrelere yuvarlanır (karo). */
const TOPLAMA_HÜCRESİ = 6;
/** Elçi yollamak için hazinede bundan fazlası olmalı. */
const ELÇİ_YİYECEĞİ = 400;
const ELÇİ_ALTINI = 150;
/** Takasta satılmak için kaynak, birikim sınırını bu kadar aşmalı. */
const SATIŞ_FAZLASI = 200;
/** Satış geliri bundan azsa (fiyat çok düşmüşse) satılmaz; alış bedeli bundan çoksa alınmaz. */
const EN_AZ_SATIŞ = 60;
const EN_ÇOK_ALIŞ = 130;
/** Alış için hazinede bedelden bu kadar fazla altın kalmalı. */
const ALIŞ_PAYI = 300;
/** Kendi teslim olmuş köyünü kurtarmaya giden en fazla asker. */
const KÖY_KURTARICI = 6;
/** Kaleden üretilecek en fazla mancınık. */
const MANCINIK_SINIRI = 2;
/** Beyin çevresinde düşman askeri bu kadar yakınsa bey tehlikededir (karo). */
const BEY_TEHLİKESİ = 8;
/** Saldırı dalgası oyuncunun beyini bu kadar yakında görürse ona yüklenir (karo). */
const BEYE_YÜKLENME = 10;

/** Her karar başında toplanan, kararların okuduğu bilgi. */
interface Durum {
  binalar: Bina[];
  /** Bitmiş obalar; ilki ana obadır. */
  obalar: Bina[];
  köylüler: Birim[];
  askerler: Birim[];
  kervanlar: Birim[];
  /** Kendi beyimiz; askerlere katılmaz, ayrıca yönetilir. */
  bey: Birim | null;
  /** Sırada bekleyen köylü ve asker sayısı. */
  sıradakiKöylü: number;
  sıradakiAsker: number;
  sıradakiKervan: number;
  temeller: number;
  /** Rakip tarafın askerleri ve saldıran köylüleri. */
  düşmanlar: Birim[];
  düşmanBinaları: Bina[];
  /** Binalarımıza tehdit yarıçapından yakın düşmanlar. */
  saldırganlar: Birim[];
  /** Oyuncunun kazanç sağlayan köyleri: saldırı dalgasının hedeflerinden. */
  düşmanKöyleri: Köy[];
}

/**
 * Rakibi oynayan yapay zekâ (belgedeki "Yapay zekâ" bölümü). Oyuncunun
 * komutlarının aynısını kullanır; birkaç saniyede bir durumu okuyup
 * ekonomi, bina, çağ, ordu ve saldırı kararları verir.
 */
export class YapayZekâ {
  readonly ayar: ZorlukAyarı;
  private sayaç = 0;
  private sonrakiSaldırı: number;
  private kurulanObalar = 0;
  /** Saldırıya çıkmış askerler ve dalganın ilk büyüklüğü. */
  private readonly saldıranlar = new Set<Birim>();
  /** Topluca saldırtılan köylüler; tehdit obadan uzaklaşınca işe döner. */
  private readonly milisler = new Set<Birim>();
  private dalgaBoyu = 0;
  /** Son köylü siparişinin oyun zamanı; köylüler arasında `köylüAraSüresi` beklenir. */
  private sonKöylüZamanı = -Infinity;
  /** Saldırı dalgası ölünce bu zamana kadar yeni asker üretilmez. */
  private üretimBeklemesi = 0;
  /** Öncelikli bir iş (çağ atlama) için biriktirilen kaynak; asker ve geliştirme buna dokunmaz. */
  private biriktir: Maliyet = {};
  /** Kolay seviyede askerî binalar sırayla üretir. */
  private sıra = 0;
  /**
   * Obalardan yürüyerek ulaşılabilen karolar (1). Kapalı bir öbekteki kaynağa
   * köylü gönderilmesin diye kaynak seçimi buna bakar.
   */
  private erişim = new Uint8Array(0);
  private erişimKuyruğu = new Int32Array(0);
  private erişimZamanı = -Infinity;
  /** Kaynağa gönderilen köylüler: hangi karoya, ne zaman. */
  private readonly gönderilenler = new Map<Birim, { kaynak: KaroKonumu; zaman: number }>();
  /** Yeri bulunamayan aramalar (tür, çevresi ve uzaklığı) ve yeniden denenebilecekleri zaman. */
  private readonly yerYok = new Map<string, number>();
  /** Bir süre seçilmeyecek kaynak karoları (harita indeksi → bitiş zamanı). */
  private readonly kötüKaynaklar = new Map<number, number>();
  private erişimSürümü = -1;
  private erişimGeçitSürümü = -1;
  /** Köprü kararları için yürüme yolu ölçümü. */
  private readonly ölçüm: KöprüÖlçümü;
  /** Zor'un yandan saldırı için seçtiği bitmiş köprü; dalga önce oradan karşıya geçer. */
  private yanGeçit: Geçit | null = null;
  /** Her çağda özelliği alınan yol; haritanın numarasından seçilir. */
  readonly beyYolu: BeyYolu;

  constructor(
    private readonly oyun: Oyun,
    private readonly takım: Takım,
    readonly zorluk: Zorluk,
  ) {
    this.ayar = ZORLUK_AYARLARI[zorluk];
    this.ölçüm = new KöprüÖlçümü(oyun.harita);
    this.sonrakiSaldırı = this.ayar.ilkSaldırıDakikası * 60;
    this.beyYolu = BEY_YOLLARI[oyun.harita.tohum % BEY_YOLLARI.length]!;
  }

  güncelle(dt: number): void {
    this.sayaç += dt;
    if (this.sayaç < this.ayar.kararAralığı || this.oyun.kazanan !== null) return;
    this.sayaç = 0;
    const d = this.durumuTopla();
    this.biriktir = {};
    this.erişimiGüncelle(d);
    this.savun(d);
    this.beyiYönet(d);
    this.çağAtla(d);
    this.köylüÜret(d);
    this.köylüleriDağıt(d);
    this.binaKur(d);
    this.geliştir(d);
    this.orduÜret(d);
    this.saldır(d);
    this.onar(d);
    this.köprüleriYönet(d);
    this.köyleriYönet(d);
  }

  private durumuTopla(): Durum {
    const { oyun, takım } = this;
    const d: Durum = {
      binalar: [],
      obalar: [],
      köylüler: [],
      askerler: [],
      kervanlar: [],
      bey: null,
      sıradakiKöylü: 0,
      sıradakiAsker: 0,
      sıradakiKervan: 0,
      temeller: 0,
      düşmanlar: [],
      düşmanBinaları: [],
      saldırganlar: [],
      düşmanKöyleri: [],
    };
    if (this.ayar.köyleİlgilenir) {
      for (const k of oyun.köyler) if (k.işliyor && k.sahip !== takım) d.düşmanKöyleri.push(k);
    }
    for (const b of oyun.binalar) {
      if (b.takım !== takım) {
        d.düşmanBinaları.push(b);
        continue;
      }
      d.binalar.push(b);
      if (!b.tamamlandı) d.temeller++;
      else if (b.tür === "oba") d.obalar.push(b);
      for (const ü of b.kuyruk) {
        if (ü.tür === "köylü") d.sıradakiKöylü++;
        else if (ü.tür === "kervan") d.sıradakiKervan++;
        else if (ü.tür in BİRİM_BİLGİSİ) d.sıradakiAsker++;
      }
    }
    d.obalar.sort((a, b) => a.kimlik - b.kimlik);
    for (const b of oyun.birimler) {
      if (b.takım === takım) {
        if (b.tür === "köylü") d.köylüler.push(b);
        else if (b.tür === "kervan") d.kervanlar.push(b);
        else if (b.tür === "bey") d.bey = b;
        else d.askerler.push(b);
        continue;
      }
      if (b.sığınak) continue;
      if (savaşçıMı(b.tür) || b.görev?.tür === "saldırı") d.düşmanlar.push(b);
    }
    const köylerimiz = oyun.köyler.filter((k) => k.sahip === takım && !k.teslim);
    for (const düşman of d.düşmanlar) {
      if (
        d.binalar.some((b) => b.uzaklık(düşman) <= TEHDİT_YARIÇAPI) ||
        köylerimiz.some((k) => k.uzaklık(düşman) <= TEHDİT_YARIÇAPI)
      ) {
        d.saldırganlar.push(düşman);
      }
    }
    const dalga = this.saldıranlar.size;
    for (const b of this.saldıranlar) if (!b.canlı) this.saldıranlar.delete(b);
    // Saldırı dalgası tümüyle öldü: ordu bir süre yeniden kurulmaz.
    if (dalga > 0 && this.saldıranlar.size === 0) {
      this.üretimBeklemesi = oyun.zaman + this.ayar.dalgaSonrasıBekleme;
    }
    return d;
  }

  // ---------------------------------------------------------------- ekonomi

  private köylüÜret(d: Durum): void {
    const { oyun } = this;
    let adet = d.köylüler.length + d.sıradakiKöylü;
    for (const oba of d.obalar) {
      if (adet >= this.ayar.köylüHedefi) return;
      if (oyun.zaman - this.sonKöylüZamanı < this.ayar.köylüAraSüresi) return;
      if (oba.kuyruk.length >= SIRA_PAYI || this.nüfusDolu(d)) continue;
      // Taş Devri'nde yiyecek az olduğundan Tunç için biriktirilen yiyeceğe dokunulmaz;
      // sonraki çağlarda köylü üretimi biriktirmeye takılmaz, ekonomi büyümeyi sürdürür.
      const çağ = oyun.çağ(this.takım);
      if (çağ === 0 && !this.karşılar(BİRİM_BİLGİSİ.köylü.maliyet)) return;
      if (oyun.üretimeEkle(oba, "köylü") === "tamam") {
        adet++;
        this.sonKöylüZamanı = oyun.zaman;
      }
    }
  }

  /** Boştaki köylüleri oranın gerisinde kalan kaynağa gönderir, fazlalığı eksiğe kaydırır. */
  private köylüleriDağıt(d: Durum): void {
    const { oyun, takım } = this;
    const hazine = oyun.hazine(takım);
    const boştakiler = oyun.boştakiKöylüler(takım).filter((k) => !k.kaçış);
    this.gönderimleriDenetle(boştakiler);
    const sayılar: Record<KaynakCinsi, number> = { yiyecek: 0, odun: 0, taş: 0, altın: 0 };
    for (const k of d.köylüler) {
      const g = toplamaGörevi(k);
      if (!g) continue;
      sayılar[g.cins]++;
    }

    // Hazinede biriken kaynağın payı azalır; böylece köylüler eksik kaynağa kayar.
    const temel = DAĞILIM[oyun.çağ(takım)];
    const oran = { ...temel };
    let pay = 0;
    for (const c of KAYNAK_CİNSLERİ) {
      if (hazine.miktar(c) > BİRİKİM_SINIRI[c]) oran[c] *= BİRİKİM_ÇARPANI;
      else if (hazine.miktar(c) < (this.biriktir[c] ?? 0)) oran[c] *= BİRİKTİRME_ÇARPANI;
      pay += oran[c];
    }
    for (const c of KAYNAK_CİNSLERİ) oran[c] /= pay;

    const toplam = d.köylüler.length;
    const açık = (c: KaynakCinsi) => oran[c] * toplam - sayılar[c];
    const olmayan = new Set<KaynakCinsi>();
    const sıralı = () =>
      KAYNAK_CİNSLERİ.filter((c) => oran[c] > 0 && !olmayan.has(c)).sort(
        (a, b) => açık(b) - açık(a),
      );

    for (const köylü of boştakiler.slice(0, İŞE_GÖNDERME_ADEDİ)) {
      for (const cins of sıralı()) {
        if (this.toplamayaYolla(d, köylü, cins)) {
          sayılar[cins]++;
          break;
        }
        olmayan.add(cins);
      }
    }

    for (let i = 0; i < KAYDIRMA_ADEDİ; i++) {
      const cinsler = sıralı();
      const eksik = cinsler[0];
      const fazla = cinsler.at(-1);
      if (!eksik || !fazla || açık(eksik) < 1.5 || açık(fazla) > -1.5) break;
      const köylü = d.köylüler.find((k) => toplamaGörevi(k)?.cins === fazla && !k.kaçış);
      if (!köylü) break;
      if (this.toplamayaYolla(d, köylü, eksik)) {
        sayılar[eksik]++;
        sayılar[fazla]--;
      } else olmayan.add(eksik);
    }
    this.ambarGerekirseKur(d);
  }

  /**
   * Gönderildiği kaynakta toplamaya başlayan köylünün kaydı silinir; başlayamadan
   * boşa çıkanın kaynağı bir süre seçilmez.
   */
  private gönderimleriDenetle(boştakiler: readonly Birim[]): void {
    const { oyun } = this;
    for (const [köylü, kayıt] of this.gönderilenler) {
      const g = toplamaGörevi(köylü);
      if (!köylü.canlı || g?.aşama === "topluyor" || oyun.zaman - kayıt.zaman > GÖNDERİM_SÜRESİ) {
        this.gönderilenler.delete(köylü);
      } else if (boştakiler.includes(köylü)) {
        this.kötüİşaretle(kayıt.kaynak);
        this.gönderilenler.delete(köylü);
      }
    }
    for (const [i, bitiş] of this.kötüKaynaklar)
      if (bitiş <= oyun.zaman) this.kötüKaynaklar.delete(i);
  }

  private kötüİşaretle(karo: KaroKonumu): void {
    const { harita, zaman } = this.oyun;
    const r = KÖTÜ_KAYNAK_YARIÇAPI;
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        if (!harita.içindeMi(karo.x + dx, karo.z + dz)) continue;
        this.kötüKaynaklar.set(harita.indeks(karo.x + dx, karo.z + dz), zaman + KÖTÜ_KAYNAK_SÜRESİ);
      }
    }
  }

  /** Obaların (obası yoksa köylülerin) çevresinden taşma aramasıyla ulaşılabilir karoları bulur. */
  private erişimiGüncelle(d: Durum): void {
    const { oyun } = this;
    const { harita } = oyun;
    if (
      oyun.binaSürümü === this.erişimSürümü &&
      harita.geçitSürümü === this.erişimGeçitSürümü &&
      oyun.zaman - this.erişimZamanı < ERİŞİM_YENİLEME
    ) {
      return;
    }
    this.erişimSürümü = oyun.binaSürümü;
    this.erişimGeçitSürümü = harita.geçitSürümü;
    this.erişimZamanı = oyun.zaman;
    const boyut = harita.genişlik * harita.derinlik;
    if (this.erişim.length !== boyut) {
      this.erişim = new Uint8Array(boyut);
      this.erişimKuyruğu = new Int32Array(boyut);
    }
    const erişim = this.erişim;
    const kuyruk = this.erişimKuyruğu;
    erişim.fill(0);
    let son = 0;
    const ekle = (x: number, z: number) => {
      if (!harita.içindeMi(x, z) || !harita.geçilebilirMi(x, z)) return;
      const i = harita.indeks(x, z);
      if (erişim[i]) return;
      erişim[i] = 1;
      kuyruk[son++] = i;
    };
    for (const oba of d.obalar)
      for (const k of oba.çevreKaroları(harita, oba.merkez)) ekle(k.x, k.z);
    if (son === 0) for (const k of d.köylüler) ekle(k.karo.x, k.karo.z);
    for (let baş = 0; baş < son; baş++) {
      const i = kuyruk[baş]!;
      const x = i % harita.genişlik;
      const z = (i - x) / harita.genişlik;
      ekle(x + 1, z);
      ekle(x - 1, z);
      ekle(x, z + 1);
      ekle(x, z - 1);
    }
  }

  /** Kaynak karosunun yanında ulaşılabilir bir karo var mı? */
  private erişilebilirMi(x: number, z: number): boolean {
    const { harita } = this.oyun;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (harita.içindeMi(x + dx, z + dz) && this.erişim[harita.indeks(x + dx, z + dz)])
          return true;
      }
    }
    return false;
  }

  /** Noktaya en yakın, bu cinsten ve obalardan yürüyerek ulaşılabilen kaynak karosu. */
  private kaynakAra(merkez: KaroKonumu, cins: KaynakCinsi, yarıçap: number): KaroKonumu | null {
    const { harita } = this.oyun;
    let enİyi: KaroKonumu | null = null;
    let enİyiUzaklık = yarıçap * yarıçap;
    // Halka halka içten dışa bakılır; bulunan en yakından uzak halkalara geçilmez.
    for (let r = 0; r <= yarıçap && r * r <= enİyiUzaklık; r++) {
      for (let dz = -r; dz <= r; dz++) {
        const kenar = dz === -r || dz === r;
        for (let dx = -r; dx <= r; dx += kenar ? 1 : 2 * r) {
          const u = dx * dx + dz * dz;
          if (u > enİyiUzaklık) continue;
          const x = merkez.x + dx;
          const z = merkez.z + dz;
          if (!harita.içindeMi(x, z)) continue;
          const tür = harita.kaynak(x, z);
          if (tür === null || KAYNAĞIN_CİNSİ[tür] !== cins) continue;
          if (this.kötüKaynaklar.has(harita.indeks(x, z)) || !this.erişilebilirMi(x, z)) continue;
          enİyi = { x, z };
          enİyiUzaklık = u;
        }
      }
    }
    return enİyi;
  }

  /** Köylüyü bu cins kaynağa gönderir; yiyecek için gerekirse tarla kullanır ya da kurar. */
  private toplamayaYolla(d: Durum, köylü: Birim, cins: KaynakCinsi): boolean {
    const { oyun } = this;
    const oba = d.obalar[0];
    if (cins === "yiyecek" && oyun.çağ(this.takım) === 0 && oba && this.avcıGerekliMi(d)) {
      const av = this.avBul(oba);
      if (av && oyun.avlanmayaGönder([köylü], av) > 0) return true;
    }
    if (cins === "yiyecek" && oyun.çağ(this.takım) >= 1 && oba) {
      const çalı = this.kaynakAra(merkezKaro(oba), "yiyecek", ÇALI_YAKINLIĞI);
      if (çalı) return this.kaynağaGönder(köylü, çalı);
      if (this.tarlayaYolla(d, köylü)) return true;
    }
    const kaynak = this.kaynakAra(köylü.karo, cins, ARAMA_YARIÇAPI);
    return kaynak !== null && this.kaynağaGönder(köylü, kaynak);
  }

  /** Yiyecek köylülerinin avlananları payın altında mı? */
  private avcıGerekliMi(d: Durum): boolean {
    let yiyecek = 0;
    let avcı = 0;
    for (const k of d.köylüler) {
      const g = toplamaGörevi(k);
      if (g?.cins !== "yiyecek") continue;
      yiyecek++;
      if (g.hayvan) avcı++;
    }
    return avcı < Math.max(1, Math.ceil((yiyecek + 1) * AV_PAYI));
  }

  /**
   * Obaya yakın, yürüyerek varılabilen av: önce yiyeceği kalan bir leş, yoksa
   * bir geyik. Domuz avlanmaz.
   */
  private avBul(oba: Bina): Hayvan | null {
    const { harita } = this.oyun;
    const merkez = oba.merkez;
    let enİyi: Hayvan | null = null;
    let enİyiPuan = Infinity;
    for (const h of this.oyun.hayvanlar) {
      if (h.kaldırıldı) continue;
      if (h.canlı ? h.tür !== "geyik" : h.kalanYiyecek <= 0) continue;
      const u = Math.hypot(h.x - merkez.x, h.z - merkez.z);
      if (u > AV_YAKINLIĞI) continue;
      const karo = h.karo;
      if (!harita.içindeMi(karo.x, karo.z) || !this.erişim[harita.indeks(karo.x, karo.z)]) continue;
      // Leş öne alınır: yarım kalan av bitirilir.
      const puan = h.canlı ? u + AV_YAKINLIĞI : u;
      if (puan < enİyiPuan) {
        enİyi = h;
        enİyiPuan = puan;
      }
    }
    return enİyi;
  }

  private kaynağaGönder(köylü: Birim, kaynak: KaroKonumu): boolean {
    if (this.oyun.toplamayaGönder([köylü], kaynak) === 0) return false;
    this.gönderilenler.set(köylü, { kaynak, zaman: this.oyun.zaman });
    return true;
  }

  /** Boş tarla varsa köylüyü oraya, kimsenin kurmadığı tarla temeli varsa ona yollar; yoksa tarla kurar. */
  private tarlayaYolla(d: Durum, köylü: Birim): boolean {
    const { oyun } = this;
    for (const b of d.binalar) {
      if (b.tür !== "tarla") continue;
      if (b.tamamlandı) {
        if (!tarladakiKöylü(oyun, b) && oyun.tarlayaGönder([köylü], b) > 0) return true;
      } else if (kuranSayısı(oyun.birimler, b) === 0) {
        return oyun.kurmayaGönder([köylü], b) > 0;
      }
    }
    // Tarla, yiyecek bırakılan binaların hemen çevresine kurulur ki yük yolu kısa olsun;
    // yakında yer kalmadıysa obadan biraz uzağa.
    const bırakmaYerleri = d.binalar
      .filter((b) => b.tamamlandı && (b.tür === "oba" || b.tür === "değirmen"))
      .sort((a, b) => a.uzaklık(köylü) - b.uzaklık(köylü));
    for (const yanı of bırakmaYerleri) {
      if (this.temelKoy(d, "tarla", yanı, 3, 5, [köylü])) return true;
    }
    const oba = d.obalar[0];
    return oba !== undefined && this.temelKoy(d, "tarla", oba, 6, 10, [köylü]);
  }

  /** Uzaktaki kaynakta çalışan köylüler çoğalınca kaynağın yanına ambar kurar. */
  private ambarGerekirseKur(d: Durum): void {
    if (d.binalar.some((b) => b.tür === "ambar" && !b.tamamlandı)) return;
    for (const cins of ["odun", "altın", "taş"] as const) {
      const uzaktakiler: Birim[] = [];
      for (const k of d.köylüler) {
        const g = toplamaGörevi(k);
        if (g?.cins !== cins || g.tarla) continue;
        const nokta = { x: g.kaynak.x + 0.5, z: g.kaynak.z + 0.5 };
        const yakın = d.binalar.some(
          (b) => b.bilgi.bırakılan.includes(cins) && b.uzaklık(nokta) <= AMBAR_UZAKLIĞI,
        );
        if (!yakın) uzaktakiler.push(k);
      }
      if (uzaktakiler.length < AMBAR_İÇİN_KÖYLÜ) continue;
      const g = toplamaGörevi(uzaktakiler[0]!)!;
      if (this.temelKoy(d, "ambar", g.kaynak, 2, 6, uzaktakiler.slice(0, 2))) return;
    }
  }

  // ---------------------------------------------------------------- gelişme

  private çağAtla(d: Durum): void {
    const { oyun, takım } = this;
    const çağ = oyun.çağ(takım);
    const hedef = sonrakiÇağ(çağ);
    const oba = d.obalar[0];
    if (hedef === null || hedef > this.ayar.enİleriÇağ || !oba) return;
    if (oyun.zaman < this.ayar.çağDakikası[hedef - 1]! * 60) return;
    if (d.köylüler.length < Math.floor(this.ayar.köylüHedefi * ÇAĞ_EŞİĞİ[hedef])) return;
    if (oyun.çağAtlamaDurumu(takım) !== "uygun") return;
    if (oyun.çağAtla(oba) === "kaynakYetersiz") this.biriktir = ÇAĞ_ATLAMA[hedef].maliyet;
  }

  /** Sıradaki gerekli binanın temelini koyar; kimsenin kurmadığı temellere köylü yollar. */
  private binaKur(d: Durum): void {
    const { oyun, takım } = this;
    for (const b of d.binalar) {
      if (b.tamamlandı || b.tür === "tarla" || kuranSayısı(oyun.birimler, b) > 0) continue;
      // Çevresi kapanan (ör. ağaçlar ve binalar arasında kalan) temel bırakılır.
      if (!this.alanErişilebilirMi(b.x, b.z, b.boyut)) {
        oyun.temeliİptalEt(b);
        continue;
      }
      const kuranlar = this.yakınKöylüler(d, b.merkez, 2);
      if (kuranlar.length > 0) oyun.kurmayaGönder(kuranlar, b);
    }

    const oba = d.obalar[0];
    if (!oba) {
      // Obası kalmayan taraf önce yeniden oba kurar.
      if (!d.binalar.some((b) => b.tür === "oba")) this.obaKur(d);
      return;
    }
    if (d.temeller >= this.ayar.temelSınırı) return;

    const sınır = oyun.nüfusSınırı(takım);
    const nüfus = d.köylüler.length + d.askerler.length;
    const çadırTemeli = d.binalar.some((b) => b.tür === "çadır" && !b.tamamlandı);
    if (sınır < 100 && !çadırTemeli && sınır - nüfus <= NÜFUS_PAYI) {
      if (this.temelKoy(d, "çadır", oba, 3, 12)) return;
    }

    const çağ = oyun.çağ(takım);
    const adet = (tür: BinaTürü) => d.binalar.filter((b) => b.tür === tür).length;
    const istenen: BinaTürü[] = [];
    if (oyun.zaman >= this.ayar.kışlaDakikası * 60) istenen.push("kışla");
    if (çağ >= 1) istenen.push("değirmen", "atışAlanı", "ahır");
    if (çağ >= 2) istenen.push("demirci", "gözcüKulesi");
    if (çağ >= 3) istenen.push("kale");
    for (const tür of istenen) {
      if (adet(tür) > 0) continue;
      if (!this.karşılar(BİNA_BİLGİSİ[tür].maliyet)) return;
      const [enAz, enÇok] = tür === "gözcüKulesi" ? [3, 7] : [4, 12];
      this.temelKoy(d, tür, oba, enAz, enÇok);
      return;
    }

    if (
      çağ >= 1 &&
      this.kurulanObalar < this.ayar.yeniObaSayısı &&
      d.köylüler.length >= this.ayar.köylüHedefi * 0.75 &&
      this.karşılar(BİNA_BİLGİSİ.oba.maliyet) &&
      this.obaKur(d)
    ) {
      this.kurulanObalar++;
    }
  }

  /** Ana obaya (yoksa köylülere) en yakın, düşmana yakın olmayan sahipsiz bölgeye oba temeli koyar. */
  private obaKur(d: Durum): boolean {
    const { oyun } = this;
    const { harita } = oyun;
    const çıkış = d.obalar[0]?.merkez ?? d.köylüler[0];
    if (!çıkış || !this.karşılar(BİNA_BİLGİSİ.oba.maliyet)) return false;
    const sahipler = oyun.bölgeSahipleri();
    let enİyi: { x: number; z: number } | null = null;
    let enİyiUzaklık = Infinity;
    harita.bölgeMerkezleri.forEach((m, bölge) => {
      if (sahipler[bölge] !== null) return;
      const uzaklık = Math.hypot(m.x - çıkış.x, m.z - çıkış.z);
      const düşmanaYakın = d.düşmanBinaları.some((b) => b.uzaklık(m) < uzaklık);
      if (düşmanaYakın || uzaklık >= enİyiUzaklık) return;
      const temelVar = d.binalar.some((b) => b.tür === "oba" && oyun.binanınBölgesi(b) === bölge);
      if (temelVar) return;
      enİyi = m;
      enİyiUzaklık = uzaklık;
    });
    if (!enİyi) return false;
    const merkez = enİyi as { x: number; z: number };
    return this.temelKoy(d, "oba", merkez, 0, 8, undefined, 3);
  }

  private geliştir(d: Durum): void {
    const { oyun, takım } = this;
    const hazine = oyun.hazine(takım);
    for (const ad of GELİŞTİRMELER) {
      const bilgi = GELİŞTİRME_BİLGİSİ[ad];
      if (bilgi.çağ > this.ayar.geliştirmeÇağı) continue;
      if (oyun.geliştirmeDurumu(takım, ad) !== "uygun") continue;
      const zengin = KAYNAK_CİNSLERİ.every(
        (c) => hazine.miktar(c) >= 2 * (bilgi.maliyet[c] ?? 0) + (this.biriktir[c] ?? 0),
      );
      if (!zengin) continue;
      const bina = d.binalar.find(
        (b) => b.tür === bilgi.bina && b.tamamlandı && b.kuyruk.length < SIRA_PAYI,
      );
      if (bina && oyun.geliştir(bina, ad) === "tamam") return;
    }
  }

  // ---------------------------------------------------------------- ordu

  /**
   * Ordunun şu anki sınırı: dakikayla büyür. Köylü hedefine varılana kadar
   * köylü sayısıyla da sınırlıdır ki askerler ekonomiyi aç bırakmasın.
   */
  private orduSınırı(d: Durum): number {
    const { ayar } = this;
    const dakika = this.oyun.zaman / 60;
    let sınır = Math.min(
      ayar.orduSınırı,
      Math.floor(ayar.orduBaşlangıcı + dakika * ayar.dakikadaAsker),
    );
    if (d.köylüler.length < ayar.köylüHedefi) {
      sınır = Math.min(
        sınır,
        Math.max(ayar.orduBaşlangıcı, Math.floor(d.köylüler.length * KÖYLÜ_BAŞINA_ASKER)),
      );
    }
    return sınır;
  }

  private orduÜret(d: Durum): void {
    const { oyun } = this;
    let adet = d.askerler.length + d.sıradakiAsker;
    if (adet >= this.orduSınırı(d) || this.nüfusDolu(d)) return;
    // Dalga öldükten sonra ordu bir süre yeniden kurulmaz; üsse saldırı varsa savunma için kurulur.
    if (oyun.zaman < this.üretimBeklemesi && d.saldırganlar.length === 0) return;
    // Sayıca geride kalınan bir saldırıda biriktirilen kaynak da askere harcanır.
    const sıkışık = d.saldırganlar.length > d.askerler.length;

    const binalar = d.binalar.filter(
      (b) => b.tamamlandı && b.tür !== "oba" && b.bilgi.üretim && b.kuyruk.length < SIRA_PAYI,
    );
    if (binalar.length === 0) return;
    const istek = this.karşıİstek(d);
    const mevcut = sınıfSayıları(d.askerler);
    const toplam = Math.max(1, d.askerler.length);
    const öncelik = (b: Bina) => {
      const sınıf = BİNA_SINIFI[b.tür];
      return sınıf ? istek[sınıf] - mevcut[sınıf] / toplam : 0;
    };
    if (this.ayar.akıllıOrdu) binalar.sort((a, b) => öncelik(b) - öncelik(a));
    else {
      // Kolay: binalar sırayla üretir.
      const kaydırma = this.sıra++ % binalar.length;
      binalar.push(...binalar.splice(0, kaydırma));
    }

    for (const bina of binalar) {
      if (adet >= this.orduSınırı(d)) return;
      const tür = this.birimSeç(d, bina);
      if (!tür) continue;
      if (!sıkışık && !this.karşılar(BİRİM_BİLGİSİ[tür].maliyet)) continue;
      if (oyun.üretimeEkle(bina, tür) === "tamam") adet++;
    }
  }

  /**
   * Her sınıfın ordudaki istenen payı. Akıllı ordu oyuncunun ordusuna
   * üstün geleni öne alır: piyadeye okçu, okçuya atlı, atlıya mızraklı.
   */
  private karşıİstek(d: Durum): Record<"piyade" | "okçu" | "atlı", number> {
    const istek = { piyade: 1, okçu: 1, atlı: 1 };
    const oyuncu = sınıfSayıları(d.düşmanlar);
    const toplam = oyuncu.piyade + oyuncu.okçu + oyuncu.atlı;
    if (this.ayar.akıllıOrdu && toplam > 0) {
      istek.okçu += (KARŞI_AĞIRLIK * oyuncu.piyade) / toplam;
      istek.atlı += (KARŞI_AĞIRLIK * oyuncu.okçu) / toplam;
      istek.piyade += (KARŞI_AĞIRLIK * oyuncu.atlı) / toplam;
    }
    const pay = istek.piyade + istek.okçu + istek.atlı;
    istek.piyade /= pay;
    istek.okçu /= pay;
    istek.atlı /= pay;
    return istek;
  }

  private birimSeç(d: Durum, bina: Bina): BirimTürü | null {
    const çağ = this.oyun.çağ(this.takım);
    switch (bina.tür) {
      case "kışla": {
        if (çağ < 2) return "mızraklı";
        const oyuncu = sınıfSayıları(d.düşmanlar);
        const atlıOranı = oyuncu.atlı / Math.max(1, oyuncu.piyade + oyuncu.okçu + oyuncu.atlı);
        return this.ayar.akıllıOrdu && atlıOranı >= ATLI_KAYGISI ? "mızraklı" : "kılıçlı";
      }
      case "atışAlanı":
        return "okçu";
      case "ahır":
        return çağ >= 3 ? "şövalye" : "atlı";
      case "kale": {
        const mancınık = d.askerler.filter((b) => b.tür === "mancınık").length;
        return mancınık < MANCINIK_SINIRI ? "mancınık" : null;
      }
      default:
        return null;
    }
  }

  /** Binalara yaklaşan düşmana evdeki bütün askerleri saldırtır. */
  private savun(d: Durum): void {
    this.milisleriBırak(d);
    if (d.saldırganlar.length === 0) return;
    this.obalarıKoru(d);
    for (const asker of d.askerler) {
      if (this.saldıranlar.has(asker) || !this.evdeMi(d, asker)) continue;
      const görev = asker.görev;
      if (görev?.tür === "saldırı" && "canlı" in görev.hedef && görev.hedef.canlı) continue;
      const hedef = enYakın(d.saldırganlar, asker);
      if (hedef) this.oyun.saldırtGönder([asker], hedef);
    }
  }

  /**
   * Bölgesine ya da yakınına düşman savaşçısı giren her oba için: tehdit
   * `MİLİS_SINIRI`'ndan büyükse ve gücü evdeki askerlerimizinkini aşıyorsa
   * zil çalınır (Normal ve Zor). Tehdit küçükse ve askerlerimiz onu
   * karşılayamıyorsa yakındaki köylüler topluca saldırır. Böylece tek bir
   * bey obayı kilitleyemez.
   */
  private obalarıKoru(d: Durum): void {
    const { oyun } = this;
    let evdekiGüç = 0;
    for (const a of d.askerler)
      if (!this.saldıranlar.has(a) && this.evdeMi(d, a)) evdekiGüç += güç(a);
    for (const oba of d.obalar) {
      const bölge = oyun.binanınBölgesi(oba);
      const tehditler = d.saldırganlar.filter((b) => this.obayıTehditEder(oba, bölge, b));
      if (tehditler.length === 0) continue;
      let tehditGücü = 0;
      for (const t of tehditler) tehditGücü += güç(t);
      if (tehditGücü <= evdekiGüç) continue;
      if (tehditler.length > MİLİS_SINIRI) {
        if (this.ayar.zilÇalar && !oba.zilÇalıyor) oyun.zilÇal(oba);
        continue;
      }
      if (!oba.zilÇalıyor) this.köylüleriSaldırt(d, tehditler);
    }
  }

  /** Düşman savaşçısı obanın bölgesinde ya da yakınında mı? */
  private obayıTehditEder(oba: Bina, bölge: number | null, b: Birim): boolean {
    return (
      savaşçıMı(b.tür) &&
      (oba.uzaklık(b) <= TEHDİT_YARIÇAPI ||
        this.oyun.harita.bölge(Math.floor(b.x), Math.floor(b.z)) === bölge)
    );
  }

  /**
   * Hedefi ölen ya da obaların bölgesinden çıkan köylüyü kovalamaktan
   * vazgeçirir; boşta kalan köylüyü iş dağıtımı yeniden işe yollar. Böylece
   * kaçan bir atlı köylüleri haritanın öbür ucuna sürükleyemez.
   */
  private milisleriBırak(d: Durum): void {
    for (const k of this.milisler) {
      const görev = k.görev;
      if (!k.canlı || görev?.tür !== "saldırı" || !("canlı" in görev.hedef)) {
        this.milisler.delete(k);
        continue;
      }
      const hedef = görev.hedef;
      let içeride = false;
      if (hedef.canlı) {
        for (const oba of d.obalar) {
          if (this.obayıTehditEder(oba, this.oyun.binanınBölgesi(oba), hedef)) {
            içeride = true;
            break;
          }
        }
      }
      if (içeride) continue;
      k.dur();
      k.görev = null;
      this.milisler.delete(k);
    }
  }

  /** Tehdidin yakınındaki köylülerden yeterince varsa onları en yakın düşmana saldırtır. */
  private köylüleriSaldırt(d: Durum, tehditler: readonly Birim[]): void {
    const adaylar: { köylü: Birim; uzaklık: number }[] = [];
    let saldıranVar = 0;
    for (const k of d.köylüler) {
      if (k.sığınak || k.kaçış || k.görev?.tür === "sığınma") continue;
      if (k.can < k.bilgi.can * MİLİS_KAÇMA_ORANI) continue;
      const hedef = enYakın(tehditler, k);
      if (!hedef) continue;
      const uzaklık = Math.hypot(hedef.x - k.x, hedef.z - k.z);
      if (uzaklık > MİLİS_YARIÇAPI) continue;
      const görev = k.görev;
      if (görev?.tür === "saldırı" && "canlı" in görev.hedef && görev.hedef.canlı) {
        saldıranVar++;
        continue;
      }
      adaylar.push({ köylü: k, uzaklık });
    }
    const gereken = MİLİS_EN_ÇOK - saldıranVar;
    if (gereken <= 0 || saldıranVar + adaylar.length < MİLİS_EN_AZ) return;
    adaylar.sort((a, b) => a.uzaklık - b.uzaklık);
    for (const { köylü } of adaylar.slice(0, gereken)) {
      const hedef = enYakın(tehditler, köylü);
      if (!hedef) continue;
      this.oyun.saldırtGönder([köylü], hedef);
      this.milisler.add(köylü);
    }
  }

  /**
   * Bey: yolun özelliğini seçer, tehlikedeyse sığındırır, saldırıda canı
   * yarıya inen beyi eve döndürür.
   */
  private beyiYönet(d: Durum): void {
    const { oyun, takım } = this;
    const çağ = oyun.seçilecekÇağ(takım);
    if (çağ !== null && çağ > 0) {
      oyun.beyÖzelliğiSeç(takım, yolunÖzelliği(this.beyYolu, çağ as Exclude<Çağ, 0>));
    }
    const bey = d.bey;
    if (!bey || bey.sığınak || bey.görev?.tür === "sığınma") return;
    const yarıCan = bey.can < bey.bilgi.can / 2;
    if (this.saldıranlar.has(bey)) {
      if (!yarıCan) return;
      this.saldıranlar.delete(bey);
      const oba = d.obalar[0];
      if (oba) oyun.yürüt([bey], merkezKaro(oba));
      return;
    }
    if (!this.ayar.beyiSığındırır) return;
    let düşman = 0;
    for (const b of d.düşmanlar) {
      if (savaşçıMı(b.tür) && Math.hypot(b.x - bey.x, b.z - bey.z) <= BEY_TEHLİKESİ) düşman++;
    }
    if (düşman === 0) return;
    let dost = 0;
    for (const a of d.askerler) if (Math.hypot(a.x - bey.x, a.z - bey.z) <= BEY_TEHLİKESİ) dost++;
    if (!yarıCan && !(this.ayar.beyiKollar && düşman > dost)) return;
    if (oyun.sığınmayaGönder([bey]) === 0) return;
    // Tehlike görülmüş sayılır: düşman gidince bey kendiliğinden çıkar.
    const görev = bey.görev as Birim["görev"];
    if (görev?.tür === "sığınma") görev.bina.tehlikeGörüldü = true;
  }

  /** Zor ve saldırı yolu: Demir Çağı'ndan sonra canı yerinde olan bey dalgaya katılır. */
  private beyDalgayaKatılır(d: Durum): boolean {
    const bey = d.bey;
    return (
      bey !== null &&
      this.ayar.beyiSaldırtır &&
      this.beyYolu === "saldırı" &&
      this.oyun.çağ(this.takım) >= 2 &&
      bey.dışarıda &&
      bey.görev?.tür !== "sığınma" &&
      bey.can >= bey.bilgi.can * 0.8
    );
  }

  private saldır(d: Durum): void {
    const { oyun } = this;
    const evdekiler = d.askerler.filter((b) => !this.saldıranlar.has(b));
    const yeterli = Math.max(this.ayar.enAzSaldırı, Math.ceil(this.orduSınırı(d) * SALDIRI_ORANI));
    if (
      oyun.zaman >= this.sonrakiSaldırı &&
      d.saldırganlar.length === 0 &&
      evdekiler.length >= yeterli
    ) {
      this.sonrakiSaldırı = oyun.zaman + this.ayar.saldırıAralığı;
      for (const b of evdekiler) this.saldıranlar.add(b);
      if (this.beyDalgayaKatılır(d)) this.saldıranlar.add(d.bey!);
      this.dalgaBoyu = this.saldıranlar.size;
    }
    if (this.saldıranlar.size === 0) return;
    const ordu = [...this.saldıranlar];

    if (this.ayar.akıllıOrdu && this.çekilmeli(d, ordu)) {
      const oba = d.obalar[0];
      if (oba) oyun.yürüt(ordu, merkezKaro(oba));
      this.saldıranlar.clear();
      return;
    }

    // Zor: oyuncu ortayı tutuyorsa dalga önce yan köprüden karşı yakaya geçer.
    const yan = this.yanGeçit?.açık ? this.yanGeçit : null;
    const evYakası = d.obalar[0] ? this.ölçüm.yaka(d.obalar[0].merkez) : -1;
    const geçecekler: Birim[] = [];
    const düşmanBeyi = this.ayar.beyeYüklenir ? oyun.beyler[this.takım === 0 ? 1 : 0] : null;
    for (const asker of ordu) {
      const görev = asker.görev;
      // Yakında görülen oyuncu beyine yüklenilir: onu öldürmek maçı bitirir.
      if (
        düşmanBeyi?.dışarıda &&
        Math.hypot(düşmanBeyi.x - asker.x, düşmanBeyi.z - asker.z) <= BEYE_YÜKLENME &&
        !(görev?.tür === "saldırı" && görev.hedef === düşmanBeyi)
      ) {
        oyun.saldırtGönder([asker], düşmanBeyi);
        continue;
      }
      const birimeSaldırıyor = görev?.tür === "saldırı" && "canlı" in görev.hedef;
      if (birimeSaldırıyor) continue;
      // Yolda ya da bina yıkarken yakına gelen düşman askeriyle önce savaşılır.
      const yakın = enYakın(d.düşmanlar, asker, YOLDA_SAVAŞ);
      if (yakın) {
        oyun.saldırtGönder([asker], yakın);
        continue;
      }
      if (görev?.tür === "saldırı" || asker.hareketEdiyorMu) continue;
      // Teslim olmuş köyün yanındaki asker, köy alınana kadar orada kalır.
      if (this.alınacakKöyYakınında(asker)) continue;
      if (yan && this.ölçüm.yaka(asker) === evYakası) {
        geçecekler.push(asker);
        continue;
      }
      const bina = enYakın(d.düşmanBinaları, asker);
      const köy = enYakın(d.düşmanKöyleri, asker);
      const köyYakın = köy && (!bina || köy.uzaklık(asker) < bina.uzaklık(asker));
      const hedef = (köyYakın ? köy : bina) ?? enYakın(d.düşmanlar, asker);
      const birimHedef = hedef ?? enYakınBirim(oyun.birimler, asker, this.takım);
      if (birimHedef) oyun.saldırtGönder([asker], birimHedef);
    }
    if (yan && geçecekler.length > 0) {
      const karşı = this.karşıUç(yan, evYakası);
      if (karşı) oyun.yürüt(geçecekler, karşı);
    }
  }

  // ---------------------------------------------------------------- köyler

  /**
   * Normal ve Zor: Tunç Çağı'ndan sonra, kaynak bolsa kendi yakasındaki
   * tarafsız bir köye elçi yollar; teslim olmuş kendi köyüne evdeki askerleri
   * gönderir.
   */
  private köyleriYönet(d: Durum): void {
    this.köyÇekişmesi(d);
    if (!this.ayar.köyleİlgilenir) return;
    this.köyüKurtar(d);
    this.ticaret(d);
    this.elçiYolla(d);
  }

  /** Tunç Çağı'ndan sonra, kaynak bolsa kendi yakasındaki tarafsız bir köye tek elçi yollar. */
  private elçiYolla(d: Durum): void {
    const { oyun, takım } = this;
    const ana = d.obalar[0];
    if (!ana || oyun.çağ(takım) < 1) return;
    if (d.köylüler.some((k) => k.görev?.tür === "elçi")) return;
    const hazine = oyun.hazine(takım);
    if (hazine.miktar("yiyecek") < ELÇİ_YİYECEĞİ || hazine.miktar("altın") < ELÇİ_ALTINI) return;
    const yaka = this.ölçüm.yaka(ana.merkez);
    let hedef: Köy | null = null;
    let enAz = Infinity;
    for (const k of oyun.köyler) {
      if (k.sahip !== null || k.teslim || this.ölçüm.yaka(k.merkez) !== yaka) continue;
      const u = k.uzaklık(ana.merkez);
      if (u < enAz) {
        hedef = k;
        enAz = u;
      }
    }
    if (!hedef) return;
    const [elçi] = this.yakınKöylüler(d, hedef.merkez, 1);
    if (elçi) oyun.elçiGönder([elçi], hedef);
  }

  /**
   * Kervan üretir ve boştaki kervanları ticarete yollar; birikmiş kaynağı
   * altına çevirir, biriktirilen kaynak eksikse altınla alır. Her kararda en
   * fazla bir takas.
   */
  private ticaret(d: Durum): void {
    const { oyun, takım } = this;
    const ana = d.obalar[0];
    if (!ana || oyun.çağ(takım) < 1 || this.ayar.kervanHedefi === 0) return;
    const köy = this.ticaretKöyü(ana);
    if (!köy) return;

    for (const k of d.kervanlar) {
      if (k.görev === null && !k.kaçış && !k.hareketEdiyorMu) oyun.kervanGönder([k], köy);
    }
    if (
      d.kervanlar.length + d.sıradakiKervan < this.ayar.kervanHedefi &&
      d.köylüler.length >= this.ayar.köylüHedefi / 2 &&
      ana.kuyruk.length < SIRA_PAYI &&
      !this.nüfusDolu(d) &&
      this.karşılar(BİRİM_BİLGİSİ.kervan.maliyet)
    ) {
      oyun.üretimeEkle(ana, "kervan");
    }

    const hazine = oyun.hazine(takım);
    for (const cins of TAKAS_CİNSLERİ) {
      const fazla = hazine.miktar(cins) - BİRİKİM_SINIRI[cins] - (this.biriktir[cins] ?? 0);
      if (
        fazla >= SATIŞ_FAZLASI &&
        hazine.miktar("altın") < BİRİKİM_SINIRI.altın &&
        satışGeliri(köy, takım, cins) >= EN_AZ_SATIŞ
      ) {
        oyun.takasYap(köy, takım, cins, "sat");
        return;
      }
    }
    for (const cins of TAKAS_CİNSLERİ) {
      const bedel = alışBedeli(köy, cins);
      if (
        hazine.miktar(cins) < (this.biriktir[cins] ?? 0) &&
        bedel <= EN_ÇOK_ALIŞ &&
        hazine.miktar("altın") - (this.biriktir.altın ?? 0) >= bedel + ALIŞ_PAYI
      ) {
        oyun.takasYap(köy, takım, cins, "al");
        return;
      }
    }
  }

  /** Ticaret yapılacak köy: ana obaya en yakın kendi köyü, yoksa kendi yakasındaki tarafsız köy. */
  private ticaretKöyü(ana: Bina): Köy | null {
    const { oyun, takım } = this;
    const yaka = this.ölçüm.yaka(ana.merkez);
    let kendi: Köy | null = null;
    let tarafsız: Köy | null = null;
    for (const k of oyun.köyler) {
      if (!takasYaparMı(k, takım)) continue;
      if (k.sahip === takım) {
        if (!kendi || k.uzaklık(ana.merkez) < kendi.uzaklık(ana.merkez)) kendi = k;
      } else if (this.ölçüm.yaka(k.merkez) === yaka) {
        if (!tarafsız || k.uzaklık(ana.merkez) < tarafsız.uzaklık(ana.merkez)) tarafsız = k;
      }
    }
    return kendi ?? tarafsız;
  }

  /** Teslim olmuş kendi köyünü rakip almadan önce evdeki askerlerle geri alır. */
  private köyüKurtar(d: Durum): void {
    const { oyun, takım } = this;
    for (const k of oyun.köyler) {
      if (!k.teslim || k.öncekiSahip !== takım || k.eleGeçiren === takım) continue;
      let giden = 0;
      for (const a of d.askerler) if (k.uzaklık(a) <= ELE_GEÇİRME_YARIÇAPI) giden++;
      const evdekiler = d.askerler
        .filter((a) => !this.saldıranlar.has(a) && a.görev === null && this.evdeMi(d, a))
        .sort((a, b) => k.uzaklık(a) - k.uzaklık(b))
        .slice(0, Math.max(0, KÖY_KURTARICI - giden));
      if (evdekiler.length === 0) continue;
      const [yer] = k.çevreKaroları(oyun.harita, evdekiler[0]!);
      if (yer) oyun.yürüt(evdekiler, yer);
    }
  }

  /**
   * Teslim olmuş köyün çevresinde iki tarafın askeri varsa ele geçirme durur.
   * Köyün öbür yanındaki düşman görüş mesafesinin dışında kalabildiği için
   * oradaki boştaki askerlerimiz çevredeki en yakın düşman askerine saldırır.
   */
  private köyÇekişmesi(d: Durum): void {
    for (const k of this.oyun.köyler) {
      if (!k.teslim) continue;
      let düşman: Birim | null = null;
      let enYakın = Infinity;
      for (const b of d.düşmanlar) {
        if (!savaşçıMı(b.tür)) continue;
        const u = k.uzaklık(b);
        if (u <= ELE_GEÇİRME_YARIÇAPI && u < enYakın) {
          düşman = b;
          enYakın = u;
        }
      }
      if (!düşman) continue;
      for (const a of d.askerler) {
        if (a.görev !== null || a.hareketEdiyorMu) continue;
        if (k.uzaklık(a) > ELE_GEÇİRME_YARIÇAPI) continue;
        this.oyun.saldırtGönder([a], düşman);
      }
    }
  }

  /** Asker, alınmayı bekleyen (bizim almadığımız) teslim olmuş bir köyün yanında mı? */
  private alınacakKöyYakınında(asker: Birim): boolean {
    for (const k of this.oyun.köyler) {
      if (k.teslim && k.uzaklık(asker) <= ELE_GEÇİRME_YARIÇAPI) return true;
    }
    return false;
  }

  /** Geçidin, verilen yakanın karşısında kalan ucundaki, yürünebilir ve ortaya en yakın karo. */
  private karşıUç(geçit: Geçit, yaka: number): KaroKonumu | null {
    const { harita } = this.oyun;
    const m = geçit.merkez;
    let enİyi: KaroKonumu | null = null;
    let enİyiUzaklık = Infinity;
    for (const k of geçit.uçKaroları()) {
      if (!harita.içindeMi(k.x, k.z) || !harita.geçilebilirMi(k.x, k.z)) continue;
      if (harita.yakalar[harita.indeks(k.x, k.z)] === yaka) continue;
      const u = Math.hypot(k.x + 0.5 - m.x, k.z + 0.5 - m.z);
      if (u < enİyiUzaklık) {
        enİyi = k;
        enİyiUzaklık = u;
      }
    }
    return enİyi;
  }

  /** Saldırı ordusu çok eridi ve çevresindeki düşman askeri çok fazlaysa çekilir. */
  private çekilmeli(d: Durum, ordu: Birim[]): boolean {
    if (ordu.length > Math.max(2, this.dalgaBoyu * ÇEKİLME_ORANI)) return false;
    const ortaX = ordu.reduce((t, b) => t + b.x, 0) / ordu.length;
    const ortaZ = ordu.reduce((t, b) => t + b.z, 0) / ordu.length;
    let yakındaki = 0;
    for (const b of d.düşmanlar) {
      if (savaşçıMı(b.tür) && Math.hypot(b.x - ortaX, b.z - ortaZ) <= 10) yakındaki++;
    }
    return yakındaki > ordu.length * 2;
  }

  /** Hasarlı bitmiş binayı, yakında düşman yoksa köylülerle onarır. */
  private onar(d: Durum): void {
    const { oyun } = this;
    for (const bina of d.binalar) {
      if (!hasarlıMı(bina)) continue;
      if (d.düşmanlar.some((b) => bina.uzaklık(b) <= ONARIM_GÜVENLİĞİ)) continue;
      const gereken = (bina.tür === "oba" ? 3 : 2) - kuranSayısı(oyun.birimler, bina);
      if (gereken <= 0) continue;
      const köylüler = this.yakınKöylüler(d, bina.merkez, gereken);
      if (köylüler.length > 0) oyun.onarmayaGönder(köylüler, bina);
      return;
    }
  }

  /**
   * Köprü kararları (belgedeki "Köprü", "Köprü yıkma" ve "Yandan saldırı"
   * kuralları). Saldırı, yayılma ve toplama yollarını gerçek yürüme yoluyla
   * ölçer; yolu belirgin kısaltan köprüyü kurar, oyuncunun üssüne açılan
   * köprüsünü yıkar. Zor, tutulan geçidin yanından geçecek köprüyü seçer.
   */
  private köprüleriYönet(d: Durum): void {
    const { oyun, takım } = this;
    const ana = d.obalar[0];
    this.yanGeçit = null;
    if (!this.ayar.köprüKurar || oyun.çağ(takım) < 1 || !ana) return;
    this.ölçüm.kararBaşı(oyun.zaman);
    const yollar = this.ölçülecekYollar(d, ana);

    this.köprüYık(d, yollar);
    const yanKöprü = this.yanKöprüSeç(d, yollar);

    // Yarım köprüsü varsa önce onu bitirir.
    for (const g of oyun.geçitler) {
      if (g.durum !== "kuruluyor" || g.takım !== takım) continue;
      let çalışan = 0;
      for (const k of d.köylüler) if (k.görev?.tür === "köprü" && k.görev.geçit === g) çalışan++;
      if (çalışan < KÖPRÜCÜ_SAYISI) {
        const köylüler = this.yakınKöylüler(d, g.merkez, KÖPRÜCÜ_SAYISI - çalışan);
        if (köylüler.length > 0) oyun.köprüKur(köylüler, g, takım);
      }
      return;
    }
    if (!this.karşılar({ odun: Math.max(KÖPRÜ_ODUNU, KÖPRÜ_BEDELİ) })) return;

    let aday = yanKöprü?.durum === "boş" ? yanKöprü : null;
    if (!aday) {
      let enİyiKazanç = KÖPRÜ_KAZANCI;
      for (const g of oyun.geçitler) {
        if (g.durum !== "boş") continue;
        for (const yol of yollar) {
          const şimdi = this.ölçüm.enKısaYol(oyun.geçitler, yol.a, yol.b);
          const kazanç =
            (Math.min(şimdi, 1e6) - this.ölçüm.geçittenYol(g, yol.a, yol.b)) * yol.ağırlık;
          if (kazanç >= enİyiKazanç) {
            enİyiKazanç = kazanç;
            aday = g;
          }
        }
      }
    }
    if (!aday) return;
    const { harita } = oyun;
    const varılır = aday
      .uçKaroları()
      .some((k) => harita.içindeMi(k.x, k.z) && this.erişim[harita.indeks(k.x, k.z)]);
    if (!varılır) return;
    const köylüler = this.yakınKöylüler(d, aday.merkez, KÖPRÜCÜ_SAYISI);
    if (köylüler.length > 0) oyun.köprüKur(köylüler, aday, takım);
  }

  /**
   * Köprünün kısaltabileceği yollar: obalardan en yakın oyuncu obasına
   * (saldırı), nehrin öbür yakasındaki sahipsiz bölgelere (yayılma) ve öbür
   * yakadaki kaynaklardan ana obaya (toplama). Uzaklık haritası henüz
   * hesaplanmamış yollar sonraki kararlara kalır.
   */
  private ölçülecekYollar(d: Durum, ana: Bina): ÖlçülenYol[] {
    const { oyun, ölçüm } = this;
    const yollar: ÖlçülenYol[] = [];
    const evYakası = ölçüm.yaka(ana.merkez);
    const ekle = (
      a: { x: number; z: number },
      b: { x: number; z: number },
      tür: ÖlçülenYol["tür"],
      ağırlık: number,
    ) => {
      if (ölçüm.yaka(a) === ölçüm.yaka(b)) return;
      const alanA = ölçüm.alan(a, oyun.zaman);
      const alanB = ölçüm.alan(b, oyun.zaman);
      if (alanA && alanB) yollar.push({ a: alanA, b: alanB, tür, ağırlık });
    };

    const düşmanObaları = d.düşmanBinaları.filter((b) => b.tür === "oba" && b.tamamlandı);
    const hedefler = düşmanObaları.length > 0 ? düşmanObaları : d.düşmanBinaları;
    for (const oba of d.obalar) {
      const hedef = enYakın(hedefler, oba.merkez);
      if (hedef) ekle(oba.merkez, hedef.merkez, "saldırı", 1);
    }

    if (this.kurulanObalar < this.ayar.yeniObaSayısı) {
      const sahipler = oyun.bölgeSahipleri();
      const m = ana.merkez;
      const bölgeler = oyun.harita.bölgeMerkezleri
        .filter((b, i) => sahipler[i] === null && ölçüm.yaka(b) !== evYakası)
        .sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))
        .slice(0, YAYILMA_HEDEFİ);
      for (const b of bölgeler) ekle(m, b, "yayılma", 1);
    }

    const hücreler = new Set<string>();
    for (const { kaynak } of this.gönderilenler.values()) {
      if (hücreler.size >= TOPLAMA_HEDEFİ) break;
      const hx = Math.floor(kaynak.x / TOPLAMA_HÜCRESİ);
      const hz = Math.floor(kaynak.z / TOPLAMA_HÜCRESİ);
      // Aynı öbekteki kaynaklar tek yol sayılır.
      if (ölçüm.yaka(kaynak) === evYakası || hücreler.has(`${hx},${hz}`)) continue;
      hücreler.add(`${hx},${hz}`);
      // Gidip gelindiği için toplama yolundaki kazanç iki kat sayılır.
      ekle({ x: kaynak.x + 0.5, z: kaynak.z + 0.5 }, ana.merkez, "toplama", 2);
    }
    return yollar;
  }

  /**
   * Oyuncunun kurduğu, oyuncunun obasından bizim obamıza giden yolu öbür açık
   * geçitlere göre belirgin kısaltan köprüye evdeki boştaki askerleri yollar.
   */
  private köprüYık(d: Durum, yollar: readonly ÖlçülenYol[]): void {
    const { oyun, ölçüm, takım } = this;
    for (const g of oyun.geçitler) {
      if (!g.yıkılabilir || g.takım === takım) continue;
      let tehdit = 0;
      for (const yol of yollar) {
        if (yol.tür !== "saldırı") continue;
        const başka = Math.min(ölçüm.enKısaYol(oyun.geçitler, yol.a, yol.b, g), 1e6);
        tehdit = Math.max(tehdit, başka - ölçüm.geçittenYol(g, yol.a, yol.b));
      }
      if (tehdit < KÖPRÜ_KAZANCI) continue;
      let yıkan = 0;
      for (const a of d.askerler) if (a.görev?.tür === "saldırı" && a.görev.hedef === g) yıkan++;
      const boştakiler = d.askerler
        .filter(
          (a) =>
            !this.saldıranlar.has(a) && a.görev === null && !a.hareketEdiyorMu && this.evdeMi(d, a),
        )
        .sort((a, b) => g.uzaklık(a) - g.uzaklık(b))
        .slice(0, YIKICI_SAYISI - yıkan);
      if (boştakiler.length > 0) oyun.saldırtGönder(boştakiler, g);
      return;
    }
  }

  /**
   * Zor: ana obadan oyuncuya giden en kısa yolun geçtiği geçit oyuncunun
   * kulesiyle tutuluyorsa, tutulmamış köprü yerlerinden yolu en kısa olanı
   * seçer. Köprü bitmişse saldırı dalgası oradan geçer; boşsa kurulur.
   */
  private yanKöprüSeç(d: Durum, yollar: readonly ÖlçülenYol[]): Geçit | null {
    if (!this.ayar.yandanSaldırır) return null;
    const { oyun, ölçüm, takım } = this;
    const yol = yollar.find((y) => y.tür === "saldırı");
    if (!yol) return null;
    let ortadaki: Geçit | null = null;
    let enKısa = Infinity;
    for (const g of oyun.geçitler) {
      if (!g.açık) continue;
      const uzunluk = ölçüm.geçittenYol(g, yol.a, yol.b);
      if (uzunluk < enKısa) {
        enKısa = uzunluk;
        ortadaki = g;
      }
    }
    if (!ortadaki || !this.tutulmuşMu(d, ortadaki)) return null;
    let seçilen: Geçit | null = null;
    let seçilenYol = Infinity;
    for (const g of oyun.geçitler) {
      if (g.tür !== "köprüYeri" || g === ortadaki || this.tutulmuşMu(d, g)) continue;
      if (g.durum === "kuruluyor" && g.takım !== takım) continue;
      const uzunluk = ölçüm.geçittenYol(g, yol.a, yol.b);
      if (uzunluk < seçilenYol) {
        seçilenYol = uzunluk;
        seçilen = g;
      }
    }
    if (seçilen?.açık) this.yanGeçit = seçilen;
    return seçilen;
  }

  /** Geçidin yakınında oyuncunun bitmiş, ok atan bir binası var mı? */
  private tutulmuşMu(d: Durum, geçit: Geçit): boolean {
    const m = geçit.merkez;
    return d.düşmanBinaları.some(
      (b) => b.tamamlandı && b.bilgi.ok !== undefined && b.uzaklık(m) <= TUTULMA_YARIÇAPI,
    );
  }

  // ---------------------------------------------------------------- yardımcılar

  /**
   * `yanı` noktasının çevresinde, merkezi `enAz`–`enÇok` karo uzakta olan ilk
   * uygun yere temel koyar. Binanın çevresinde bir karoluk açık halka kalır ki yollar kapanmasın.
   */
  private temelKoy(
    d: Durum,
    tür: BinaTürü,
    yanı: Bina | { x: number; z: number },
    enAz: number,
    enÇok: number,
    kuranlar?: Birim[],
    işçiSayısı = 2,
  ): boolean {
    const { oyun, takım } = this;
    if (!oyun.hazine(takım).karşılarMı(BİNA_BİLGİSİ[tür].maliyet)) return false;
    const merkez = "merkez" in yanı ? yanı.merkez : { x: yanı.x + 0.5, z: yanı.z + 0.5 };
    const boyut = BİNA_BİLGİSİ[tür].boyut;
    const yarı = Math.floor(boyut / 2);
    const mx = Math.floor(merkez.x);
    const mz = Math.floor(merkez.z);
    const arama = `${tür}:${mx},${mz}:${enAz}-${enÇok}`;
    if ((this.yerYok.get(arama) ?? -Infinity) > oyun.zaman) return false;
    for (let r = enAz; r <= enÇok; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const x = mx + dx - yarı;
          const z = mz + dz - yarı;
          if (!this.çevresiAçıkMı(x, z, boyut) || !this.alanErişilebilirMi(x, z, boyut)) continue;
          if (oyun.yerleşimDenetle(tür, takım, x, z) !== "uygun") continue;
          const işçiler =
            kuranlar ?? this.yakınKöylüler(d, { x: x + boyut / 2, z: z + boyut / 2 }, işçiSayısı);
          return oyun.temelKoy(tür, takım, x, z, işçiler) === "uygun";
        }
      }
    }
    this.yerYok.set(arama, oyun.zaman + YER_ARAMA_BEKLEMESİ);
    return false;
  }

  /** Alanın çevresindeki halkada obalardan ulaşılabilen bir karo var mı? */
  private alanErişilebilirMi(x: number, z: number, boyut: number): boolean {
    const { harita } = this.oyun;
    for (let dz = -1; dz <= boyut; dz++) {
      for (let dx = -1; dx <= boyut; dx++) {
        const kx = x + dx;
        const kz = z + dz;
        if (harita.içindeMi(kx, kz) && this.erişim[harita.indeks(kx, kz)]) return true;
      }
    }
    return false;
  }

  /**
   * Bina alanının çevresindeki bir karoluk halka baştan sona yürünebilir mi
   * (su, kaynak, bina yok)? Halka açıksa bina hiçbir geçidi kapatamaz: binanın
   * üstünden geçecek her yol halkadan dolanabilir.
   */
  private çevresiAçıkMı(x: number, z: number, boyut: number): boolean {
    const { harita } = this.oyun;
    for (let dz = -1; dz <= boyut; dz++) {
      for (let dx = -1; dx <= boyut; dx++) {
        if (dx >= 0 && dx < boyut && dz >= 0 && dz < boyut) continue;
        if (!harita.içindeMi(x + dx, z + dz) || !harita.geçilebilirMi(x + dx, z + dz)) return false;
      }
    }
    return true;
  }

  /** Noktaya en yakın, kurmayan ve kaçmayan köylüler. */
  private yakınKöylüler(d: Durum, nokta: { x: number; z: number }, adet: number): Birim[] {
    return d.köylüler
      .filter(
        (k) =>
          !k.kaçış &&
          !k.sığınak &&
          k.görev?.tür !== "kurma" &&
          k.görev?.tür !== "köprü" &&
          k.görev?.tür !== "sığınma",
      )
      .sort(
        (a, b) =>
          Math.hypot(a.x - nokta.x, a.z - nokta.z) - Math.hypot(b.x - nokta.x, b.z - nokta.z),
      )
      .slice(0, adet);
  }

  /** Hazine, biriktirilen kaynağa dokunmadan bu bedeli karşılar mı? */
  private karşılar(maliyet: Maliyet): boolean {
    const hazine = this.oyun.hazine(this.takım);
    return KAYNAK_CİNSLERİ.every((c) => {
      const gereken = maliyet[c] ?? 0;
      return gereken === 0 || hazine.miktar(c) - (this.biriktir[c] ?? 0) >= gereken;
    });
  }

  private nüfusDolu(d: Durum): boolean {
    const bey = d.bey ? 1 : 0;
    return d.köylüler.length + d.askerler.length + bey >= this.oyun.nüfusSınırı(this.takım);
  }

  private evdeMi(d: Durum, asker: Birim): boolean {
    return d.binalar.some((b) => b.uzaklık(asker) <= EV_YARIÇAPI);
  }
}

/** Köprünün kısaltabileceği, iki yakadaki iki nokta arasındaki yol. */
interface ÖlçülenYol {
  a: UzaklıkAlanı;
  b: UzaklıkAlanı;
  tür: "saldırı" | "yayılma" | "toplama";
  /** Kazancın çarpanı; gidip gelinen toplama yolunda 2. */
  ağırlık: number;
}

/** Askerî binanın ürettiği sınıf (karışım hesabı için). */
const BİNA_SINIFI: Partial<Record<BinaTürü, "piyade" | "okçu" | "atlı">> = {
  kışla: "piyade",
  atışAlanı: "okçu",
  ahır: "atlı",
};

function sınıfSayıları(birimler: readonly Birim[]): Record<"piyade" | "okçu" | "atlı", number> {
  const sayılar = { piyade: 0, okçu: 0, atlı: 0 };
  for (const b of birimler) {
    const sınıf: BirimSınıfı = b.bilgi.sınıf;
    if (sınıf === "piyade" || sınıf === "okçu" || sınıf === "atlı") sayılar[sınıf]++;
  }
  return sayılar;
}

function merkezKaro(bina: Bina): KaroKonumu {
  const m = bina.merkez;
  return { x: Math.floor(m.x), z: Math.floor(m.z) };
}

/** Listeden noktaya en yakın olanı; `yarıçap` verilirse yalnızca onun içinde. */
function enYakın<T extends Birim | Bina | Köy>(
  liste: readonly T[],
  nokta: { x: number; z: number },
  yarıçap = Infinity,
): T | null {
  let enİyi: T | null = null;
  let enİyiUzaklık = yarıçap;
  for (const öğe of liste) {
    const u = "canlı" in öğe ? Math.hypot(öğe.x - nokta.x, öğe.z - nokta.z) : öğe.uzaklık(nokta);
    if (u <= enİyiUzaklık) {
      enİyi = öğe;
      enİyiUzaklık = u;
    }
  }
  return enİyi;
}

/** Oyuncunun binası kalmadıysa avlanacak en yakın birim (köylüler dahil). */
function enYakınBirim(birimler: readonly Birim[], nokta: Birim, takım: Takım): Birim | null {
  return enYakın(
    birimler.filter((b) => b.takım !== takım && !b.sığınak),
    nokta,
  );
}

/** Birimin kaba savaş gücü: canı ile saniyedeki hasarının çarpımı. */
function güç(b: Birim): number {
  return (b.can * b.bilgi.saldırı) / b.bilgi.aralık;
}
