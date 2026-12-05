import {
  BİNA_BİLGİSİ,
  duvarMı,
  EKİM_BEDELİ,
  KURULABİLİR_BİNALAR,
  ÜRETİM_SIRASI_SINIRI,
  type Bina,
  type BinaTürü,
} from "../binalar/bina";
import { hasarlıMı, kuranSayısı, sökenSayısı } from "../binalar/kurma";
import { köprüKuranSayısı } from "../binalar/köprüKurma";
import { KÖPRÜ_BEDELİ, KÖPRÜ_CANI, type Geçit } from "../dünya/geçit";
import type { İşTürü, Üretim } from "../binalar/bina";
import { ÇAĞ_ANAHTARLARI, ÇAĞ_ATLAMA, sonrakiÇağ, type Çağ } from "../çağlar/çağ";
import { GELİŞTİRMELER, GELİŞTİRME_BİLGİSİ, type GeliştirmeAdı } from "../çağlar/geliştirme";
import {
  BEY_ÖZELLİKLERİ,
  BEY_ÖZELLİK_ADLARI,
  çağınÖzellikleri,
  type BeyÖzelliği,
} from "../birimler/bey";
import type { Birim, BirimTürü, Takım } from "../birimler/birim";
import {
  BİRİM_BİLGİSİ,
  BİRİM_TÜRLERİ,
  binanınBirimleri,
  savaşçıMı,
} from "../birimler/birimBilgisi";
import { KAYNAK_MİKTARI, type KaroKonumu } from "../dünya/harita";
import { KAYNAĞIN_CİNSİ, KAYNAK_CİNSLERİ, type KaynakCinsi, type Maliyet } from "../ekonomi/kaynak";
import { tarladakiKöylü } from "../ekonomi/toplama";
import type { Hayvan } from "../doğa/hayvan";
import { elçiSayısı } from "../köyler/elçi";
import {
  ELE_GEÇİRME_SÜRESİ,
  ELE_GEÇİRME_YARIÇAPI,
  GELİR_ARALIĞI,
  HEDİYE_BEDELİ,
  KÖY_DİRENİŞİ,
  KÖY_GELİRİ,
  KÖY_NÜFUSU,
  TAKAS_CİNSLERİ,
  type Köy,
  type TakasCinsi,
} from "../köyler/köy";
import { alışBedeli, satışGeliri, TAKAS_MİKTARI, takasYaparMı } from "../köyler/takas";
import type { Seçim } from "../girdi/seçimDenetleyici";
import { okEkHasarı, okSayısı, sığınakYeri } from "../oyun/sığınma";
import type { Oyun } from "../oyun/oyun";
import type { Zorluk } from "../yapayZekâ/zorluk";
import { PanelDüğmesi } from "./panelGizleme";
import type { Çevirmen, MetinAnahtarı } from "./çeviri";
import {
  BİNA_SİMGELERİ,
  BİRİM_SİMGELERİ,
  BÖLGE_SİMGESİ,
  ÇAĞ_SİMGESİ,
  GELİŞTİRME_SİMGELERİ,
  KAYNAK_SİMGELERİ,
  KÖYLÜ_SİMGESİ,
  KÖPRÜ_SİMGESİ,
  KÖY_SİMGESİ,
  NÜFUS_SİMGESİ,
} from "./simgeler";

/** Arayüzün oyuna verdirebileceği komutlar. */
export interface HudEylemleri {
  boştakiniSeç(): void;
  birimÜret(bina: Bina, tür: BirimTürü): void;
  üretimiİptalEt(bina: Bina, sıra: number): void;
  /** Hayaleti imlecin altına getirir; yeri oyuncu tıklayarak seçer. */
  yerleştirmeyeBaşla(tür: BinaTürü): void;
  temeliİptalEt(bina: Bina): void;
  /** Bitmiş binayı yıkar; onay için ikinci basış gerekir. */
  binayıYık(bina: Bina, kaynak: "tuş" | "düğme"): void;
  /** Binanın yeni yerini seçme kipini açar. */
  taşımayaBaşla(bina: Bina): void;
  taşımayıİptalEt(bina: Bina): void;
  /** Obada bir sonraki çağa geçişi başlatır. */
  çağAtla(oba: Bina): void;
  geliştir(bina: Bina, ad: GeliştirmeAdı): void;
  /** Yiyeceği biten tarlanın ekim bedelini öder. */
  tarlayıEk(bina: Bina): void;
  /** Tarlanın otomatik ekimini açar ya da kapatır. */
  otomatikEkDeğiştir(bina: Bina): void;
  /** Köye 100 kaynak satar ya da köyden alır. */
  takasYap(köy: Köy, cins: TakasCinsi, yön: "sat" | "al"): void;
  /** Seçili askerler için saldırarak yürüme yerini seçme kipini açar. */
  saldırarakYürü(): void;
  /** Obanın zilini çalar ya da susturur. */
  zil(oba: Bina): void;
  /** Seçili köylüleri ve beyi en yakın sığınağa yollar. */
  sığın(): void;
  /** Sığınaktaki birimi çıkarır. */
  sığınaktanÇıkar(birim: Birim): void;
  /** Beyi seçer; bey zaten seçiliyse kamerayı ona götürür. */
  beyiSeç(): void;
  beyÖzelliğiSeç(özellik: BeyÖzelliği): void;
  /** Bitmiş duvarı kapıya çevirir. */
  kapıYap(bina: Bina): void;
  /** Bitmiş duvarı kule temeline çevirir; en yakın köylü kurar. */
  kuleyeÇevir(bina: Bina): void;
}

/** Kurma menüsündeki kısayollar; harfin değil klavyedeki yerin karşılığıdır. */
export const KURMA_TUŞLARI: Record<BinaTürü, { kod: string; yazı: string }> = {
  çadır: { kod: "KeyZ", yazı: "Z" },
  ambar: { kod: "KeyX", yazı: "X" },
  oba: { kod: "KeyC", yazı: "C" },
  tarla: { kod: "KeyV", yazı: "V" },
  değirmen: { kod: "KeyB", yazı: "B" },
  demirci: { kod: "KeyN", yazı: "N" },
  kışla: { kod: "KeyR", yazı: "R" },
  atışAlanı: { kod: "KeyF", yazı: "F" },
  ahır: { kod: "KeyG", yazı: "G" },
  gözcüKulesi: { kod: "KeyY", yazı: "Y" },
  kale: { kod: "KeyU", yazı: "U" },
  duvar: { kod: "KeyI", yazı: "I" },
  // Kapı ve kule duvardan çevrilir; menüde yer almazlar, tuşları duvar panelindedir.
  kapı: { kod: "", yazı: "" },
  kule: { kod: "", yazı: "" },
};

/** Kurma menüsünün grupları; her bina tam bir gruptadır (testi var). */
export const KURMA_GRUPLARI: readonly [KurmaGrubu, readonly BinaTürü[]][] = [
  ["ekonomi", ["çadır", "ambar", "oba", "tarla", "değirmen", "demirci"]],
  ["askerî", ["kışla", "atışAlanı", "ahır"]],
  ["savunma", ["gözcüKulesi", "kale", "duvar"]],
];
type KurmaGrubu = "ekonomi" | "askerî" | "savunma";

/** Seçili binada sıradaki birimleri üreten tuşlar: ilk birim K, ikinci L. */
export const ÜRETİM_TUŞLARI = [
  { kod: "KeyK", yazı: "K" },
  { kod: "KeyL", yazı: "L" },
] as const;

/** Kontroller panelindeki satırlar: tuş (çevrilir ya da olduğu gibi yazılır) ve eylem. */
const KISAYOLLAR: readonly [MetinAnahtarı | { sabit: string }, MetinAnahtarı][] = [
  ["tuş.solTık", "eylem.seç"],
  ["tuş.sürükle", "eylem.kutu"],
  ["tuş.çiftTık", "eylem.çiftTık"],
  ["tuş.shift", "eylem.ekle"],
  ["tuş.sağTık", "eylem.sağTık"],
  [{ sabit: "K, L" }, "eylem.birimÜret"],
  [{ sabit: "Z X C V B N R F G Y U I" }, "eylem.kur"],
  [{ sabit: "T" }, "eylem.çağAtla"],
  [{ sabit: "Delete" }, "eylem.temeliİptal"],
  [{ sabit: "M" }, "eylem.taşı"],
  [{ sabit: "J" }, "eylem.saldırarakYürü"],
  [{ sabit: "P" }, "eylem.sığın"],
  [{ sabit: "H" }, "eylem.obaSeç"],
  [{ sabit: "." }, "eylem.boştaki"],
  ["tuş.esc", "eylem.menü"],
  ["tuş.wasd", "eylem.kaydır"],
  ["tuş.qe", "eylem.döndür"],
  ["tuş.tekerlek", "eylem.yakınlaş"],
];

const UYARI_SÜRESİ = 2200;
/** Seçim değişmediğinde panelin içeriğinin denetlenme aralığı (ms). */
const PANEL_DENETİM_ARALIĞI = 100;

type KöylüDurumu =
  | "boşta"
  | "yürüyor"
  | "gidiyor"
  | "topluyor"
  | "taşıyor"
  | "temeleGidiyor"
  | "kuruyor"
  | "alanaGidiyor"
  | "tarlada"
  | "ekiyor"
  | "saldırıyor"
  | "avlanıyor"
  | "kaçıyor"
  | "onarmayaGidiyor"
  | "sökmeyeGidiyor"
  | "söküyor"
  | "onarıyor"
  | "köprüyeGidiyor"
  | "köprüKuruyor"
  | "elçi"
  | "sığınmayaGidiyor"
  | "sığınakta";

type SayaçAdı = KaynakCinsi | "nüfus" | "bölge";

/** Ekranın üstündeki oyun bilgisi katmanı (HUD): kaynaklar, seçim, üretim, kısayollar. */
export class Hud {
  private readonly sayaçlar = new Map<SayaçAdı, { değer: HTMLElement; son: string }>();
  private readonly boştakiDüğmesi: HTMLButtonElement;
  private readonly panel: HTMLElement;
  private readonly uyarı: HTMLElement;
  private panelİmzası = "";
  private ilerlemeÇubuğu: HTMLElement | null = null;
  private yüzdeYazısı: HTMLElement | null = null;
  private sonİlerleme = -1;
  private uyarıZamanlayıcısı = 0;
  /** Sayaçlara en son yazılan değerler; değişmeyen sayaç yeniden yazılmaz. */
  private readonly sonSayılar = new Map<SayaçAdı, number>();
  private readonly boştakiDeğeri: HTMLElement;
  private readonly beyDüğmesi: HTMLButtonElement;
  private readonly beyDeğeri: HTMLElement;
  private readonly beySeçimDüğmesi: HTMLButtonElement;
  private readonly beyKartları: HTMLElement;
  /** Bey düğmesine en son yazılan durum: can, sığınak ve ölüm tek sayıda. */
  private sonBeyDurumu = Number.NaN;
  private sonSeçilecekÇağ: Çağ | null = null;
  private sonBoştaki = -1;
  private readonly çağYazısı: HTMLElement;
  private readonly duyuruÖğesi: HTMLElement;
  private maçSonuGösterildi = false;
  /** Maçın zorluğu; seçilince yazılır, maç sonunda görünür. */
  zorluk: Zorluk | null = null;
  private sonÇağ: Çağ = 0;
  /** Panelin içeriği en son ne zaman denetlendi; seçim değişmedikçe saniyede 10 kez yeter. */
  private sonPanelDenetimi = 0;
  private readonly küçültme: PanelDüğmesi;
  /** Yerleştirilen bina taşınan bir bina mı (bedeli yok)? */
  private taşımaYerleştirmesi = false;
  private sonSeçimİzi: {
    bina: Bina | null;
    kaynak: KaroKonumu | null;
    hayvan: Hayvan | null;
    geçit: Geçit | null;
    köy: Köy | null;
    boyut: number;
    yer: BinaTürü | null;
  } = { bina: null, kaynak: null, hayvan: null, geçit: null, köy: null, boyut: -1, yer: null };

  constructor(
    private readonly çevirmen: Çevirmen,
    private readonly oyun: Oyun,
    private readonly eylemler: HudEylemleri,
  ) {
    this.panel = öğe("seçim-paneli");
    // Panel küçültülünce yalnızca başlığı görünür; düğme her yeniden kurulumda sona eklenir.
    this.küçültme = new PanelDüğmesi("seçim", this.panel, çevirmen, {
      gizle: "panel.küçült",
      göster: "panel.aç",
    });
    this.küçültme.değişince = () => this.panelBoyunuYaz();
    this.uyarı = öğe("uyarı");
    this.boştakiDüğmesi = öğe("boştakiler") as HTMLButtonElement;
    this.boştakiDüğmesi.addEventListener("click", () => eylemler.boştakiniSeç());
    this.boştakiDeğeri = this.boştakiDüğmesi.querySelector(".değer")!;
    this.beyDüğmesi = öğe("bey-düğmesi") as HTMLButtonElement;
    this.beyDüğmesi.querySelector(".bey-simgesi")!.innerHTML = BİRİM_SİMGELERİ.bey;
    this.beyDeğeri = this.beyDüğmesi.querySelector(".değer")!;
    this.beyDüğmesi.addEventListener("click", () => eylemler.beyiSeç());
    this.beySeçimDüğmesi = öğe("bey-seçimi") as HTMLButtonElement;
    this.beySeçimDüğmesi.addEventListener("click", () => this.beyKartlarınıAç());
    this.beyKartları = öğe("bey-kartları");
    öğe("bey-sonra").addEventListener("click", () => (this.beyKartları.hidden = true));
    this.çağYazısı = öğe("çağ");
    this.duyuruÖğesi = öğe("duyuru");
    this.duyuruÖğesi.addEventListener("animationend", () => (this.duyuruÖğesi.hidden = true));
    öğe("haritaya-bak").addEventListener("click", () => (öğe("maç-sonu").hidden = true));

    for (const li of document.querySelectorAll<HTMLElement>(".sayaç")) {
      const cins = li.dataset["cins"] as SayaçAdı;
      li.innerHTML =
        cins === "nüfus"
          ? NÜFUS_SİMGESİ
          : cins === "bölge"
            ? BÖLGE_SİMGESİ
            : KAYNAK_SİMGELERİ[cins];
      const değer = document.createElement("span");
      değer.className = "değer";
      li.append(değer);
      değer.addEventListener("animationend", () => değer.classList.remove("arttı"));
      this.sayaçlar.set(cins, { değer, son: "" });
    }

    this.kısayollarıKur();
  }

  /**
   * Her karede çağrılır; yalnızca değişen yerlere dokunur. `yerleştirilen`
   * doluysa oyuncu o binanın yerini seçiyordur ve panel bunu anlatır.
   */
  güncelle(seçim: Seçim, yerleştirilen: BinaTürü | null = null, taşıma = false): void {
    // Sayaçlar her karede okunur ama yazı yalnızca sayı değişince yeniden
    // oluşturulur; değişmeyen değer için metin biçimlenmez, DOM'a dokunulmaz.
    const hazine = this.oyun.hazine(0);
    for (const cins of KAYNAK_CİNSLERİ) {
      const miktar = Math.floor(hazine.miktar(cins));
      const önceki = this.sonSayılar.get(cins);
      if (önceki === miktar) continue;
      this.sayaçYaz(cins, this.çevirmen.sayı(miktar), önceki !== undefined && miktar > önceki);
      this.sonSayılar.set(cins, miktar);
    }
    const nüfus = this.oyun.nüfus(0);
    const sınır = this.oyun.nüfusSınırı(0);
    if (this.sonSayılar.get("nüfus") !== nüfus * 1000 + sınır) {
      this.sonSayılar.set("nüfus", nüfus * 1000 + sınır);
      this.sayaçYaz("nüfus", `${nüfus}/${sınır}`, false);
    }
    if (this.sonSayılar.get("bölge") !== this.oyun.binaSürümü) {
      this.sonSayılar.set("bölge", this.oyun.binaSürümü);
      this.sayaçYaz("bölge", `${this.oyun.bölgeSayısı(0)}/${this.oyun.harita.bölgeSayısı}`, false);
    }

    const boştaki = this.oyun.boştakiSayısı(0);
    if (boştaki !== this.sonBoştaki) {
      this.sonBoştaki = boştaki;
      this.boştakiDeğeri.textContent = String(boştaki);
      this.boştakiDüğmesi.classList.toggle("yok", boştaki === 0);
    }

    const çağ = this.oyun.çağ(0);
    if (çağ !== this.sonÇağ) {
      this.sonÇağ = çağ;
      const ad = this.çağAdı(çağ);
      this.çağYazısı.textContent = ad;
      // İlk karede (Taş Devri) duyuru yapılmaz.
      if (çağ > 0) this.büyükDuyuru(this.çevirmen.metin("duyuru.çağ", { çağ: ad }));
      // Çağ atlayınca beyin özellik kartları açılır; oyun durmaz.
      if (çağ > 0 && this.oyun.seçilecekÇağ(0) !== null) this.beyKartlarınıAç();
    }
    this.beyiYaz();

    if (this.oyun.kazanan !== null && !this.maçSonuGösterildi) this.maçSonunuGöster();

    this.taşımaYerleştirmesi = taşıma;
    this.paneliGüncelle(seçim, yerleştirilen);
  }

  /** Bey düğmesi ve bekleyen özellik seçimi; yalnızca değişince yazılır. */
  private beyiYaz(): void {
    const bey = this.oyun.beyler[0];
    const durum = bey ? Math.ceil(bey.can) * 2 + (bey.sığınak ? 1 : 0) : -1;
    if (durum !== this.sonBeyDurumu) {
      this.sonBeyDurumu = durum;
      this.beyDüğmesi.classList.toggle("öldü", !bey);
      this.beyDüğmesi.classList.toggle("sığınakta", !!bey?.sığınak);
      this.beyDüğmesi.disabled = !bey;
      this.beyDeğeri.textContent = bey
        ? String(Math.ceil(bey.can))
        : this.çevirmen.metin("bey.öldü");
      const oran = bey ? Math.max(0, bey.can / bey.bilgi.can) : 0;
      this.beyDüğmesi.style.setProperty("--can", `${Math.round(oran * 100)}%`);
      this.beyDüğmesi.title = this.çevirmen.metin(bey?.sığınak ? "bey.sığınakta" : "bey.ipucu");
    }
    const seçilecek = this.oyun.seçilecekÇağ(0);
    if (seçilecek !== this.sonSeçilecekÇağ) {
      this.sonSeçilecekÇağ = seçilecek;
      this.beySeçimDüğmesi.hidden = seçilecek === null;
      if (seçilecek === null) this.beyKartları.hidden = true;
    }
  }

  /** Özelliği seçilmemiş en eski çağın üç kartını açar. */
  private beyKartlarınıAç(): void {
    const çağ = this.oyun.seçilecekÇağ(0);
    if (çağ === null) {
      this.beyKartları.hidden = true;
      return;
    }
    öğe("bey-kartları-başlık").textContent = this.çevirmen.metin("bey.kartBaşlığı", {
      çağ: this.çağAdı(çağ),
    });
    const dizi = this.beyKartları.querySelector(".bey-kartları-dizisi")!;
    dizi.replaceChildren(
      ...çağınÖzellikleri(çağ).map((özellik) => {
        const kart = yap("button", "bey-kartı") as HTMLButtonElement;
        kart.type = "button";
        kart.dataset["yol"] = BEY_ÖZELLİKLERİ[özellik].yol;
        kart.append(
          yap(
            "span",
            "bey-kartı-yolu",
            this.çevirmen.metin(`beyYolu.${BEY_ÖZELLİKLERİ[özellik].yol}`),
          ),
          yap("strong", "", this.çevirmen.metin(`beyÖzelliği.${özellik}`)),
          yap(
            "span",
            "bey-kartı-açıklaması",
            this.çevirmen.metin(`beyÖzelliğiAçıklaması.${özellik}`),
          ),
        );
        kart.addEventListener("click", () => {
          this.eylemler.beyÖzelliğiSeç(özellik);
          // Birden çok çağ beklediyse sıradakinin kartları açılır.
          this.beyKartlarınıAç();
        });
        return kart;
      }),
    );
    this.beyKartları.hidden = false;
  }

  private maçSonunuGöster(): void {
    this.maçSonuGösterildi = true;
    öğe("maç-sonu-başlık").textContent = this.çevirmen.metin(
      this.oyun.kazanan === 0 ? "zafer.kazandın" : "zafer.kaybettin",
    );
    const kazandı = this.oyun.kazanan === 0;
    öğe("maç-sonu-neden").textContent = this.çevirmen.metin(
      this.oyun.zaferNedeni === "bey"
        ? kazandı
          ? "zafer.rakipBeyiÖldü"
          : "zafer.beyinÖldü"
        : kazandı
          ? "zafer.rakipYokOldu"
          : "zafer.yokOldun",
    );
    const saniye = Math.floor(this.oyun.zaman);
    const süre = `${Math.floor(saniye / 60)}:${String(saniye % 60).padStart(2, "0")}`;
    öğe("maç-sonu-süre").textContent = this.çevirmen.metin("zafer.süre", { süre });
    öğe("maç-sonu-zorluk").textContent = this.zorluk
      ? this.çevirmen.metin("zafer.zorluk", {
          zorluk: this.çevirmen.metin(`zorluk.${this.zorluk}`),
        })
      : "";
    öğe("maç-sonu").hidden = false;
  }

  /** Üst şeridin altında birkaç saniye görünen duyuru; animasyon bitince gizlenir. */
  private büyükDuyuru(yazı: string): void {
    const duyuru = this.duyuruÖğesi;
    duyuru.textContent = yazı;
    duyuru.hidden = false;
    duyuru.style.animation = "none";
    void duyuru.offsetWidth;
    duyuru.style.animation = "";
  }

  private çağAdı(çağ: Çağ): string {
    return this.çevirmen.metin(`çağ.${ÇAĞ_ANAHTARLARI[çağ]}`);
  }

  /** Uyarı gösterilince çağrılır; uyarı sesi buradan çalar. */
  uyarılınca: (() => void) | null = null;

  /** Kısa süreli bir bilgi gösterir ("Yeterli yiyecek yok"). */
  uyar(anahtar: MetinAnahtarı): void {
    this.duyur(this.çevirmen.metin(anahtar));
    this.uyarılınca?.();
  }

  private duyur(yazı: string): void {
    this.uyarı.textContent = yazı;
    this.uyarı.hidden = false;
    // Aynı uyarı art arda gelirse sallanma yeniden oynasın.
    this.uyarı.classList.remove("titre");
    void this.uyarı.offsetWidth;
    this.uyarı.classList.add("titre");
    window.clearTimeout(this.uyarıZamanlayıcısı);
    this.uyarıZamanlayıcısı = window.setTimeout(() => (this.uyarı.hidden = true), UYARI_SÜRESİ);
  }

  private sayaçYaz(cins: SayaçAdı, yazı: string, arttı: boolean): void {
    const sayaç = this.sayaçlar.get(cins);
    if (!sayaç || sayaç.son === yazı) return;
    sayaç.değer.textContent = yazı;
    sayaç.son = yazı;
    if (arttı) sayaç.değer.classList.add("arttı");
  }

  private paneliGüncelle(seçim: Seçim, yerleştirilen: BinaTürü | null): void {
    // Seçim değişince panel hemen denetlenir; değişmezse saniyede 10 kez yeter.
    // Böylece panel imzası (bir metin) her karede yeniden oluşturulmaz.
    const iz = this.sonSeçimİzi;
    const seçimDeğişti =
      iz.bina !== seçim.bina ||
      iz.kaynak !== seçim.kaynak ||
      iz.hayvan !== seçim.hayvan ||
      iz.geçit !== seçim.geçit ||
      iz.köy !== seçim.köy ||
      iz.boyut !== seçim.birimler.size ||
      iz.yer !== yerleştirilen;
    const şimdi = performance.now();
    if (seçimDeğişti || şimdi - this.sonPanelDenetimi > PANEL_DENETİM_ARALIĞI) {
      iz.bina = seçim.bina;
      iz.kaynak = seçim.kaynak;
      iz.hayvan = seçim.hayvan;
      iz.geçit = seçim.geçit;
      iz.köy = seçim.köy;
      iz.boyut = seçim.birimler.size;
      iz.yer = yerleştirilen;
      this.sonPanelDenetimi = şimdi;
      this.paneliDenetle(seçim, yerleştirilen);
    }
    this.ilerlemeyiYaz(seçim);
  }

  private paneliDenetle(seçim: Seçim, yerleştirilen: BinaTürü | null): void {
    const imza = yerleştirilen
      ? `yerleştirme:${yerleştirilen}:${this.taşımaYerleştirmesi || this.karşılarMı(this.oyun.binaBedeli(yerleştirilen, 0))}`
      : this.imza(seçim);
    if (imza !== this.panelİmzası) {
      this.panelİmzası = imza;
      this.ilerlemeÇubuğu = null;
      this.yüzdeYazısı = null;
      this.sonİlerleme = -1;
      this.panel.replaceChildren(
        ...(yerleştirilen ? this.yerleştirmePaneli(yerleştirilen) : this.panelİçeriği(seçim)),
        this.küçültme.düğme,
      );
      this.panelBoyunuYaz();
    }
  }

  /** Uyarı yazısı panelin hemen üstünde durur; panel uzayınca o da yukarı kayar. */
  private panelBoyunuYaz(): void {
    document.documentElement.style.setProperty("--panel-boyu", `${this.panel.offsetHeight}px`);
  }

  /** İlerleme çubuğu her karede akar; paneli yeniden kurmaya gerek yok. */
  private ilerlemeyiYaz(seçim: Seçim): void {
    const bina = seçim.bina;
    if (!this.ilerlemeÇubuğu) return;
    if (seçim.geçit) {
      this.oranıYaz(seçim.geçit.ilerleme);
      return;
    }
    if (seçim.köy) {
      this.oranıYaz(seçim.köy.eleGeçirme);
      return;
    }
    if (!bina) return;
    const üretim = bina.kuyruk[0];
    let oran: number;
    if (bina.sökülüyor) oran = bina.sökümİlerlemesi;
    else if (bina.tür === "tarla" && bina.tamamlandı) {
      oran = bina.ekimBekliyor
        ? bina.ekimİlerlemesi
        : bina.kalanYiyecek / (bina.bilgi.tarlaYiyeceği ?? 1);
    } else if (!bina.tamamlandı) oran = bina.ilerleme;
    else if (üretim) oran = 1 - üretim.kalanSüre / üretim.toplamSüre;
    else return;
    this.oranıYaz(oran);
  }

  private oranıYaz(oran: number): void {
    if (!this.ilerlemeÇubuğu) return;
    // Binde bir adımla yazılır; değişmeyen değer için yeni metin oluşturulmaz.
    const binde = Math.round(oran * 1000);
    if (binde === this.sonİlerleme) return;
    this.sonİlerleme = binde;
    this.ilerlemeÇubuğu.style.transform = `scaleX(${binde / 1000})`;
    if (this.yüzdeYazısı) this.yüzdeYazısı.textContent = `%${Math.floor(binde / 10)}`;
  }

  private karşılarMı(maliyet: Maliyet): boolean {
    return this.oyun.hazine(0).karşılarMı(maliyet);
  }

  /** Kurma düğmelerinin görünüşünü belirleyen şey: hangi binalar açık, hangisine kaynak yetiyor. */
  private kurmaİmzası(): string {
    let imza = "";
    for (const t of KURULABİLİR_BİNALAR) {
      if (!this.oyun.binaAçıkMı(t, 0)) imza += "-";
      else imza += this.karşılarMı(this.oyun.binaBedeli(t, 0)) ? "1" : "0";
    }
    return imza;
  }

  /** Bu binada yapılabilecek geliştirmeler (açılmış, yapılmamış, sırada olmayan). */
  private geliştirmeler(bina: Bina): GeliştirmeAdı[] {
    return GELİŞTİRMELER.filter(
      (ad) =>
        GELİŞTİRME_BİLGİSİ[ad].bina === bina.tür &&
        this.oyun.geliştirmeDurumu(bina.takım, ad) === "uygun",
    );
  }

  /** Bu binada hiç geliştirme yapılabilir mi (çağı ne olursa olsun)? */
  private geliştirmeBinasıMı(bina: Bina): boolean {
    return GELİŞTİRMELER.some((ad) => GELİŞTİRME_BİLGİSİ[ad].bina === bina.tür);
  }

  /** Panelin görünen içeriğini belirleyen her şey; değişmedikçe panel yeniden kurulmaz. */
  private imza(seçim: Seçim): string {
    if (seçim.köy) {
      const k = seçim.köy;
      const elçi = elçiSayısı(this.oyun.birimler, k, 0);
      const bağlılık = `${Math.round(k.bağlılık[0] * 100)},${Math.round(k.bağlılık[1] * 100)}`;
      return `köy:${k.kimlik}:${k.sahip}:${k.teslim}:${Math.ceil(k.direniş)}:${bağlılık}:${k.eleGeçiren}:${this.köyÇekişmeliMi(k)}:${elçi}:${this.elçiKaynakYok(k)}:${this.karşılarMı(HEDİYE_BEDELİ)}:${this.kervanSayısı(k)}:${this.takasİmzası(k)}`;
    }
    if (seçim.geçit) {
      const g = seçim.geçit;
      const kuran = köprüKuranSayısı(this.oyun.birimler, g);
      const can = g.yıkılabilir ? Math.ceil(g.can) : 0;
      return `geçit:${g.kimlik}:${g.durum}:${g.takım}:${kuran}:${can}:${this.oyun.hazine(0).karşılarMı({ odun: KÖPRÜ_BEDELİ })}`;
    }
    if (seçim.hayvan) {
      const h = seçim.hayvan;
      return `hayvan:${h.kimlik}:${h.durum}:${Math.ceil(h.can)}:${h.kalanYiyecek}:${this.avlayanSayısı(h, 0)}:${this.avlayanSayısı(h, 1)}`;
    }
    if (seçim.kaynak) {
      const k = seçim.kaynak;
      const kalan = this.oyun.harita.kaynakMiktarı(k.x, k.z);
      return `kaynak:${k.x},${k.z}:${kalan}:${this.toplayanSayısı(k, 0)}:${this.toplayanSayısı(k, 1)}`;
    }
    if (seçim.bina) {
      const b = seçim.bina;
      if (!b.tamamlandı) {
        return `temel:${b.kimlik}:${kuranSayısı(this.oyun.birimler, b)}:${Math.ceil(b.can)}:${b.taşınan !== null}`;
      }
      if (b.sökülüyor) {
        return `söküm:${b.kimlik}:${sökenSayısı(this.oyun.birimler, b)}:${Math.ceil(b.can)}`;
      }
      if (b.tür === "tarla") {
        const ekim = `${b.ekimBekliyor}:${b.ekimÖdendi}:${b.ekimİlerlemesi > 0}:${b.otomatikEk}:${this.karşılarMı(EKİM_BEDELİ)}`;
        return `tarla:${b.kimlik}:${Math.ceil(b.kalanYiyecek)}:${tarladakiKöylü(this.oyun, b) !== null}:${Math.ceil(b.can)}:${this.onarımİmzası(b)}:${ekim}`;
      }
      const karşılar = this.açıkBirimler(b)
        .map((t) => (this.karşılarMı(BİRİM_BİLGİSİ[t].maliyet) ? 1 : 0))
        .join("");
      const işler = b.kuyruk.map((ü) => ü.tür).join(",");
      const geliştirmeler = this.geliştirmeler(b)
        .map((ad) => `${ad}${this.karşılarMı(this.oyun.geliştirmeBedeli(ad, 0)) ? 1 : 0}`)
        .join(",");
      const çağ = b.tür === "oba" ? this.çağAtlamaİmzası() : "";
      const sığınak = `${b.sığınanlar.length}:${b.zilÇalıyor}`;
      if (duvarMı(b.tür)) {
        const kule = `${this.oyun.binaAçıkMı("kule", 0)}:${this.karşılarMı(this.oyun.binaBedeli("kule", 0))}`;
        return `duvar:${b.kimlik}:${b.tür}:${b.taşMı}:${Math.ceil(b.can)}:${this.onarımİmzası(b)}:${kule}`;
      }
      return `bina:${b.kimlik}:${Math.ceil(b.can)}:${this.onarımİmzası(b)}:${işler}:${b.bekliyor}:${karşılar}:${b.toplanmaNoktası !== null}:${geliştirmeler}:${çağ}:${sığınak}`;
    }
    const birimler = [...seçim.birimler];
    if (birimler.length === 0) return "boş";
    const kurma = this.kurmaİmzası();
    if (birimler.length === 1) {
      const b = birimler[0]!;
      return `tek:${b.kimlik}:${köylüDurumu(b)}:${görevAdı(b)}:${b.taşınan?.cins}:${b.taşınan?.miktar}:${Math.ceil(b.can)}:${kurma}`;
    }
    const türler = BİRİM_TÜRLERİ.map((t) => birimler.filter((b) => b.tür === t).length).join(",");
    return `çok:${birimler.length}:${türler}:${JSON.stringify(this.işDağılımı(birimler))}:${kurma}`;
  }

  private panelİçeriği(seçim: Seçim): Node[] {
    if (seçim.geçit) return this.geçitPaneli(seçim.geçit);
    if (seçim.köy) return this.köyPaneli(seçim.köy);
    if (seçim.hayvan) return this.hayvanPaneli(seçim.hayvan);
    if (seçim.kaynak) return this.kaynakPaneli(seçim.kaynak);
    if (seçim.bina) {
      const b = seçim.bina;
      if (!b.tamamlandı) return this.temelPaneli(b);
      if (b.sökülüyor) return this.sökümPaneli(b);
      if (b.tür === "tarla") return this.tarlaPaneli(b);
      if (duvarMı(b.tür) && !b.bilgi.ok) return this.duvarPaneli(b);
      return b.bilgi.üretim || this.geliştirmeBinasıMı(b)
        ? this.işPaneli(b)
        : this.binaBilgiPaneli(b);
    }
    const birimler = [...seçim.birimler];
    if (birimler.length === 0) return [yap("p", "panel-ipucu", this.çevirmen.metin("seçim.yok"))];
    const hepsiKöylü = birimler.every((b) => b.tür === "köylü");
    if (birimler.length === 1) {
      const tek = birimler[0]!;
      if (tek.tür === "kervan") return this.kervanPaneli(tek);
      return hepsiKöylü ? this.tekKöylüPaneli(tek) : this.askerPaneli(tek);
    }
    return hepsiKöylü ? this.köylüGrubuPaneli(birimler) : this.karışıkGrupPaneli(birimler);
  }

  /** Binanın şu an üretebildiği birimler (çağı gelmiş olanlar). */
  private açıkBirimler(bina: Bina): BirimTürü[] {
    const çağ = this.oyun.çağ(bina.takım);
    return binanınBirimleri(bina.tür).filter((t) => BİRİM_BİLGİSİ[t].çağ <= çağ);
  }

  private onarımİmzası(bina: Bina): string {
    return hasarlıMı(bina) ? `${kuranSayısı(this.oyun.birimler, bina)}${bina.onarımBekliyor}` : "";
  }

  /** Hasarlı bitmiş binanın onarım durumu; hasar yoksa `null`. */
  private onarımNotu(bina: Bina): HTMLElement | null {
    if (!hasarlıMı(bina)) return null;
    const onaran = kuranSayısı(this.oyun.birimler, bina);
    if (onaran === 0) return yap("p", "panel-not uyarı-notu", this.çevirmen.metin("onarım.ipucu"));
    if (bina.onarımBekliyor) {
      return yap("p", "panel-not uyarı-notu", this.çevirmen.metin("onarım.kaynakYok"));
    }
    return yap("p", "panel-not", this.çevirmen.metin("onarım.onaran", { adet: onaran }));
  }

  private canRozeti(can: number, enYüksek: number): HTMLElement {
    const rozet = this.rozet(
      "",
      `${this.çevirmen.metin("değer.can")} ${Math.ceil(can)}/${Math.ceil(enYüksek)}`,
    );
    rozet.classList.add("can-rozeti");
    rozet.classList.toggle("az", can < enYüksek * 0.35);
    return rozet;
  }

  /** Tek kervan: ne yaptığı, taşıdığı altın ve canı. */
  private kervanPaneli(birim: Birim): Node[] {
    const görev = birim.görev;
    const durum =
      görev?.tür === "kervan"
        ? görev.aşama === "köyeGidiyor"
          ? this.çevirmen.metin("durum.kervanKöyeGidiyor")
          : this.çevirmen.metin("durum.kervanDönüyor", { altın: görev.yük })
        : this.çevirmen.metin(birim.hareketEdiyorMu ? "durum.yürüyor" : "durum.boşta");
    const satır = yap("div", "panel-satır");
    satır.append(yap("span", "panel-durum", durum), this.canRozeti(birim.can, birim.bilgi.can));
    return [
      this.başlık(BİRİM_SİMGELERİ.kervan, this.çevirmen.metin("birim.kervan")),
      satır,
      yap(
        "p",
        "panel-not",
        görev?.tür === "kervan"
          ? this.çevirmen.metin("birimAçıklaması.kervan")
          : this.çevirmen.metin("köy.kervanNotu"),
      ),
    ];
  }

  /** Tek asker: durumu, canı ve savaş değerleri. */
  private askerPaneli(birim: Birim): Node[] {
    const bilgi = birim.bilgi;
    const durum = köylüDurumu(birim);
    const durumAnahtarı: MetinAnahtarı =
      durum === "saldırıyor"
        ? "durum.saldırıyor"
        : durum === "yürüyor"
          ? "durum.yürüyor"
          : "durum.bekliyor";
    const satır = yap("div", "panel-satır");
    satır.append(
      yap("span", "panel-durum", this.çevirmen.metin(durumAnahtarı)),
      this.canRozeti(birim.can, bilgi.can),
      this.rozet("", `${this.çevirmen.metin("değer.saldırı")} ${bilgi.saldırı}`),
      this.rozet("", `${this.çevirmen.metin("değer.zırh")} ${bilgi.zırh.yakın}/${bilgi.zırh.ok}`),
    );
    if (bilgi.menzil > 1) {
      satır.append(this.rozet("", `${this.çevirmen.metin("değer.menzil")} ${bilgi.menzil}`));
    }
    return [
      this.başlık(BİRİM_SİMGELERİ[birim.tür], this.çevirmen.metin(`birim.${birim.tür}`)),
      satır,
      yap("p", "panel-not", this.çevirmen.metin(`birimAçıklaması.${birim.tür}`)),
      ...this.beySatırları(birim),
      this.saldırıYürüyüşüDüğmesi(),
    ];
  }

  /** Beyin seçilen özellikleri ve sığın düğmesi; bey değilse boş. */
  private beySatırları(birim: Birim): Node[] {
    if (birim.tür !== "bey") return [];
    const düğümler: Node[] = [];
    const özellikler = birim.beyÖzellikleri;
    if (özellikler && özellikler.size > 0) {
      const satır = yap("div", "panel-satır");
      for (const ö of BEY_ÖZELLİK_ADLARI) {
        if (!özellikler.has(ö)) continue;
        satır.append(
          this.rozet(
            "",
            this.çevirmen.metin(`beyÖzelliği.${ö}`),
            this.çevirmen.metin(`beyÖzelliğiAçıklaması.${ö}`),
          ),
        );
      }
      düğümler.push(satır);
    }
    if (birim.takım === 0) düğümler.push(this.sığınDüğmesi());
    return düğümler;
  }

  /** Köylüler ya da bey seçiliyken: en yakın sığınağa koş. */
  private sığınDüğmesi(): HTMLElement {
    const düğme = yap("button", "üret-düğmesi sığın-düğmesi") as HTMLButtonElement;
    düğme.type = "button";
    düğme.title = this.çevirmen.metin("sığınak.sığınİpucu");
    düğme.append(
      yap("span", "üret-adı", this.çevirmen.metin("sığınak.sığın")),
      yap("kbd", "", "P"),
    );
    düğme.addEventListener("click", () => this.eylemler.sığın());
    return düğme;
  }

  /** Oba ya da kale: içeridekiler, okların gücü, zil ve beyi çıkarma. */
  private sığınakSatırları(bina: Bina): Node[] {
    const yer = sığınakYeri(bina);
    if (yer === 0) return [];
    const düğümler: Node[] = [];
    const satır = yap("div", "panel-satır");
    satır.append(
      this.rozet("", this.çevirmen.metin("sığınak.içeride", { adet: bina.sığınanlar.length, yer })),
    );
    if (bina.tür === "oba") {
      const ok = bina.bilgi.ok;
      if (ok) {
        satır.append(
          this.rozet(
            "",
            this.çevirmen.metin("sığınak.oklar", {
              ok: okSayısı(bina),
              hasar: ok.saldırı + okEkHasarı(bina),
            }),
          ),
        );
      }
      if (bina.takım === 0) {
        const çalıyor = bina.zilÇalıyor || bina.sığınanlar.length > 0;
        const düğme = yap("button", "üret-düğmesi zil-düğmesi") as HTMLButtonElement;
        düğme.type = "button";
        düğme.classList.toggle("çalıyor", çalıyor);
        düğme.title = this.çevirmen.metin(
          çalıyor ? "sığınak.zilSusturİpucu" : "sığınak.zilÇalİpucu",
        );
        düğme.append(
          yap(
            "span",
            "üret-adı",
            this.çevirmen.metin(çalıyor ? "sığınak.zilSustur" : "sığınak.zilÇal"),
          ),
          yap("kbd", "", "P"),
        );
        düğme.addEventListener("click", () => this.eylemler.zil(bina));
        satır.append(düğme);
      }
    }
    düğümler.push(satır);
    const bey = bina.sığınanlar.find((b) => b.tür === "bey");
    if (bey && bina.takım === 0) {
      const düğme = yap("button", "üret-düğmesi") as HTMLButtonElement;
      düğme.type = "button";
      düğme.append(yap("span", "üret-adı", this.çevirmen.metin("sığınak.beyiÇıkar")));
      düğme.addEventListener("click", () => this.eylemler.sığınaktanÇıkar(bey));
      düğümler.push(düğme);
    }
    if (bina.zilÇalıyor && bina.takım === 0) {
      düğümler.push(yap("p", "panel-not", this.çevirmen.metin("sığınak.zilÇalıyor")));
    }
    return düğümler;
  }

  /** Askerler seçiliyken: bir yere yürü, yolda gördüğün düşmanla savaş. */
  private saldırıYürüyüşüDüğmesi(): HTMLElement {
    const düğme = yap("button", "üret-düğmesi saldırı-yürüyüşü-düğmesi") as HTMLButtonElement;
    düğme.type = "button";
    düğme.title = this.çevirmen.metin("birim.saldırarakYürüİpucu");
    düğme.append(
      yap("span", "üret-adı", this.çevirmen.metin("birim.saldırarakYürü")),
      yap("kbd", "", "J"),
    );
    düğme.addEventListener("click", () => this.eylemler.saldırarakYürü());
    return düğme;
  }

  /** Askerler (ve belki köylüler) birlikte seçili: türlere göre sayılar. */
  private karışıkGrupPaneli(birimler: Birim[]): Node[] {
    const satır = yap("div", "panel-satır");
    for (const tür of BİRİM_TÜRLERİ) {
      const adet = birimler.filter((b) => b.tür === tür).length;
      if (adet) {
        satır.append(
          this.rozet(BİRİM_SİMGELERİ[tür], String(adet), this.çevirmen.metin(`birim.${tür}`)),
        );
      }
    }
    const savaşan = this.işDağılımı(birimler).saldırı;
    if (savaşan) {
      satır.append(this.rozet("", `${this.çevirmen.metin("durum.savaşta")} ${savaşan}`));
    }
    const düğümler: Node[] = [
      this.başlık("", this.çevirmen.metin("birim.sayı", { adet: birimler.length })),
      satır,
    ];
    if (birimler.some((b) => savaşçıMı(b.tür))) düğümler.push(this.saldırıYürüyüşüDüğmesi());
    if (birimler.some((b) => b.tür === "köylü")) düğümler.push(this.kurmaSatırı());
    return düğümler;
  }

  private tekKöylüPaneli(birim: Birim): Node[] {
    const durum = köylüDurumu(birim);
    const görev = birim.görev;
    const kapasite = this.oyun.gelişim(birim.takım).taşımaKapasitesi;
    const değişkenler: Record<string, string> =
      görev?.tür === "toplama"
        ? { kaynak: this.çevirmen.metin(`kaynakAdı.${görev.cins}`) }
        : görev?.tür === "kurma"
          ? { bina: this.çevirmen.metin(`binaAdı.${görev.bina.tür}`) }
          : {};
    const metinler: Record<KöylüDurumu, MetinAnahtarı> = {
      boşta: "durum.boşta",
      yürüyor: "durum.yürüyor",
      gidiyor: "durum.gidiyor",
      topluyor: "durum.topluyor",
      taşıyor: "durum.taşıyor",
      temeleGidiyor: "durum.temeleGidiyor",
      kuruyor: "durum.kuruyor",
      alanaGidiyor: "durum.alanaGidiyor",
      tarlada: "durum.tarlada",
      ekiyor: "durum.ekiyor",
      saldırıyor: "durum.saldırıyor",
      kaçıyor: "durum.kaçıyor",
      avlanıyor: "durum.avlanıyor",
      onarmayaGidiyor: "durum.onarmayaGidiyor",
      sökmeyeGidiyor: "durum.sökmeyeGidiyor",
      söküyor: "durum.söküyor",
      onarıyor: "durum.onarıyor",
      köprüyeGidiyor: "durum.köprüyeGidiyor",
      köprüKuruyor: "durum.köprüKuruyor",
      elçi: "durum.elçi",
      sığınmayaGidiyor: "durum.sığınmayaGidiyor",
      sığınakta: "durum.sığınakta",
    };
    const satır = yap("div", "panel-satır");
    satır.append(yap("span", "panel-durum", this.çevirmen.cümle(metinler[durum], değişkenler)));
    if (birim.taşınan && birim.taşınan.miktar > 0) {
      satır.append(
        this.rozet(KAYNAK_SİMGELERİ[birim.taşınan.cins], `${birim.taşınan.miktar}/${kapasite}`),
      );
    }
    satır.append(this.canRozeti(birim.can, birim.bilgi.can));
    return [
      this.başlık(KÖYLÜ_SİMGESİ, this.çevirmen.metin("birim.köylü")),
      satır,
      this.sığınDüğmesi(),
      this.kurmaSatırı(),
    ];
  }

  /**
   * Köylü seçiliyken görünen kurma menüsü: binalar ekonomi, askerî ve savunma
   * diye gruplanır. Henüz açılmamış binalar soluk görünür ve açılacağı çağı yazar.
   */
  private kurmaSatırı(): HTMLElement {
    const menü = yap("div", "kurma-menüsü");
    for (const [grup, türler] of KURMA_GRUPLARI) {
      const satır = yap("div", "kurma-grubu");
      satır.append(yap("span", "satır-etiketi", this.çevirmen.metin(`kur.${grup}`)));
      const düğmeler = yap("div", "kurma-düğmeleri");
      for (const tür of türler) {
        const bilgi = BİNA_BİLGİSİ[tür];
        const açık = this.oyun.binaAçıkMı(tür, 0);
        const düğme = yap("button", "üret-düğmesi") as HTMLButtonElement;
        düğme.type = "button";
        düğme.innerHTML = BİNA_SİMGELERİ[tür];
        düğme.append(yap("span", "üret-adı", this.çevirmen.metin(`bina.${tür}`)));
        if (açık) {
          düğme.title = this.çevirmen.metin(`binaAçıklaması.${tür}`);
          const bedel = this.oyun.binaBedeli(tür, 0);
          düğme.classList.toggle("yetersiz", !this.karşılarMı(bedel));
          düğme.append(this.bedel(bedel));
          düğme.addEventListener("click", () => this.eylemler.yerleştirmeyeBaşla(tür));
        } else {
          const çağ = this.çağAdı(bilgi.çağ);
          düğme.classList.add("kilitli");
          düğme.disabled = true;
          düğme.title = this.çevirmen.metin("kur.kilitli", { çağ });
          düğme.append(yap("span", "kilit-çağı", çağ));
        }
        düğme.append(yap("kbd", "", KURMA_TUŞLARI[tür].yazı));
        düğmeler.append(düğme);
      }
      satır.append(düğmeler);
      menü.append(satır);
    }
    return menü;
  }

  /** Bir bedelin simgeli yazımı: her cins kendi simgesiyle. */
  private bedel(maliyet: Maliyet): HTMLElement {
    const kap = yap("span", "bedeller");
    for (const cins of KAYNAK_CİNSLERİ) {
      const miktar = maliyet[cins];
      if (!miktar) continue;
      const bedel = yap("span", "bedel");
      bedel.innerHTML = KAYNAK_SİMGELERİ[cins];
      bedel.append(String(miktar));
      kap.append(bedel);
    }
    return kap;
  }

  /** Oyuncu binanın yerini seçerken: hangi bina, bedeli ve nasıl kurulacağı. */
  private yerleştirmePaneli(tür: BinaTürü): Node[] {
    const duvarKipi = tür === "duvar" && !this.taşımaYerleştirmesi;
    const satır = yap("div", "panel-satır");
    if (this.taşımaYerleştirmesi) {
      satır.append(yap("span", "panel-durum", this.çevirmen.metin("taşıma.yerleştirme")));
    } else {
      satır.append(this.bedel(this.oyun.binaBedeli(tür, 0)));
      satır.append(yap("span", "panel-durum", this.çevirmen.metin(`binaAçıklaması.${tür}`)));
    }
    return [
      this.başlık(BİNA_SİMGELERİ[tür], this.çevirmen.metin(`bina.${tür}`)),
      satır,
      yap(
        "p",
        "panel-not yerleştirme-fare-ipucu",
        this.çevirmen.metin(duvarKipi ? "duvar.çizNotu" : "yerleştirme.ipucu"),
      ),
      yap(
        "p",
        "panel-not yerleştirme-mobil-ipucu",
        this.çevirmen.metin(duvarKipi ? "duvar.dokunNotu" : "mobil.yerleştirme"),
      ),
    ];
  }

  /** Yapımı süren temel: ilerleme, kuran sayısı ve iptal. */
  private temelPaneli(bina: Bina): Node[] {
    const kuran = kuranSayısı(this.oyun.birimler, bina);
    const çubukKabı = yap("span", "temel-ilerleme");
    const çubuk = yap("span", "ilerleme");
    çubukKabı.append(çubuk);
    this.ilerlemeÇubuğu = çubuk;
    const yüzde = yap("span", "yüzde", `%${Math.floor(bina.ilerleme * 100)}`);
    this.yüzdeYazısı = yüzde;

    if (bina.taşınan) {
      // Taşıma temeli: eski bina sökülene kadar kurulamaz.
      const satır = yap("div", "panel-satır");
      satır.append(
        yap("span", "panel-durum", this.çevirmen.metin("taşıma.bekliyor")),
        this.taşımaİptalDüğmesi(bina),
      );
      return [
        this.başlık(BİNA_SİMGELERİ[bina.tür], this.çevirmen.metin(`bina.${bina.tür}`)),
        satır,
        yap("p", "panel-not", this.çevirmen.metin("taşıma.bekliyorNotu")),
      ];
    }
    const iptal = yap("button", "üret-düğmesi iptal-düğmesi") as HTMLButtonElement;
    iptal.type = "button";
    iptal.append(
      yap("span", "üret-adı", this.çevirmen.metin("temel.iptal")),
      yap("kbd", "", "Delete"),
    );
    iptal.addEventListener("click", () => this.eylemler.temeliİptalEt(bina));

    const satır = yap("div", "panel-satır");
    satır.append(
      yap("span", "panel-durum", this.çevirmen.metin("temel.kuruluyor")),
      çubukKabı,
      yüzde,
      iptal,
    );
    const not =
      kuran > 0
        ? yap("p", "panel-not", this.çevirmen.metin("temel.kuran", { adet: kuran }))
        : yap("p", "panel-not uyarı-notu", this.çevirmen.metin("temel.kuranYok"));
    return [
      this.başlık(BİNA_SİMGELERİ[bina.tür], this.çevirmen.metin(`bina.${bina.tür}`)),
      satır,
      not,
    ];
  }

  /** Üretim yapmayan bitmiş bina: ne işe yaradığı. */
  private binaBilgiPaneli(bina: Bina): Node[] {
    const satır = yap("div", "panel-satır");
    satır.append(
      yap("span", "panel-durum", this.çevirmen.metin(`binaAçıklaması.${bina.tür}`)),
      this.canRozeti(bina.can, bina.enYüksekCan),
      ...this.binaDüğmeleri(bina),
    );
    const not = this.onarımNotu(bina);
    const başlık = this.başlık(BİNA_SİMGELERİ[bina.tür], this.çevirmen.metin(`bina.${bina.tür}`));
    return not ? [başlık, satır, not] : [başlık, satır];
  }

  /** Duvar ya da kapı: malzemesi, canı; kendi duvarında kapı ve kule düğmeleri. */
  private duvarPaneli(bina: Bina): Node[] {
    const satır = yap("div", "panel-satır");
    satır.append(
      yap("span", "panel-durum", this.çevirmen.metin(`binaAçıklaması.${bina.tür}`)),
      yap("span", "duvar-malzemesi", this.çevirmen.metin(bina.taşMı ? "duvar.taş" : "duvar.tahta")),
      this.canRozeti(bina.can, bina.enYüksekCan),
    );
    const düğmeler = yap("div", "panel-satır");
    if (bina.takım === 0 && bina.tür === "duvar") {
      const kapı = yap("button", "üret-düğmesi") as HTMLButtonElement;
      kapı.type = "button";
      kapı.title = this.çevirmen.metin("duvar.kapıYapİpucu");
      kapı.append(
        yap("span", "üret-adı", this.çevirmen.metin("duvar.kapıYap")),
        yap("kbd", "", "K"),
      );
      kapı.addEventListener("click", () => this.eylemler.kapıYap(bina));

      const kule = yap("button", "üret-düğmesi") as HTMLButtonElement;
      kule.type = "button";
      const açık = this.oyun.binaAçıkMı("kule", 0);
      const bedel = this.oyun.binaBedeli("kule", 0);
      kule.title = this.çevirmen.metin(açık ? "duvar.kuleyeÇevirİpucu" : "duvar.kuleKilitli");
      kule.classList.toggle("yetersiz", !açık || !this.karşılarMı(bedel));
      kule.append(
        yap("span", "üret-adı", this.çevirmen.metin("duvar.kuleyeÇevir")),
        this.bedel(bedel),
        yap("kbd", "", "L"),
      );
      kule.addEventListener("click", () => this.eylemler.kuleyeÇevir(bina));
      düğmeler.append(kapı, kule);
    }
    düğmeler.append(this.yıkDüğmesi(bina));
    const not = this.onarımNotu(bina);
    const başlık = this.başlık(BİNA_SİMGELERİ[bina.tür], this.çevirmen.metin(`bina.${bina.tür}`));
    return not ? [başlık, satır, düğmeler, not] : [başlık, satır, düğmeler];
  }

  /** Bitmiş kendi binasının başlığındaki düğmeler: taşı (oba ve duvar dışında) ve yık. */
  private binaDüğmeleri(bina: Bina): HTMLElement[] {
    if (bina.takım !== 0 || bina.tür === "oba" || duvarMı(bina.tür)) return [this.yıkDüğmesi(bina)];
    return [this.taşıDüğmesi(bina), this.yıkDüğmesi(bina)];
  }

  /** Taşı: canı tam ve üretim sırası boşsa yeni yer seçme kipini açar; değilse nedenini söyler. */
  private taşıDüğmesi(bina: Bina): HTMLElement {
    const düğme = yap("button", "üret-düğmesi taşı-düğmesi") as HTMLButtonElement;
    düğme.type = "button";
    const engel: MetinAnahtarı | null =
      bina.can < bina.bilgi.can - 0.01
        ? "bina.taşıCanEksik"
        : bina.kuyruk.length > 0
          ? "bina.taşıÜretimVar"
          : null;
    düğme.title = this.çevirmen.metin(engel ?? "bina.taşıİpucu");
    düğme.classList.toggle("yetersiz", engel !== null);
    düğme.append(yap("span", "üret-adı", this.çevirmen.metin("bina.taşı")), yap("kbd", "", "M"));
    düğme.addEventListener("click", () => {
      if (engel) this.uyar(engel === "bina.taşıCanEksik" ? "uyarı.canEksik" : "uyarı.üretimVar");
      else this.eylemler.taşımayaBaşla(bina);
    });
    return düğme;
  }

  /** Taşınmak üzere sökülen bina: söküm ilerlemesi, söken sayısı ve iptal. */
  private sökümPaneli(bina: Bina): Node[] {
    const söken = sökenSayısı(this.oyun.birimler, bina);
    const çubukKabı = yap("span", "temel-ilerleme");
    const çubuk = yap("span", "ilerleme");
    çubukKabı.append(çubuk);
    this.ilerlemeÇubuğu = çubuk;
    const yüzde = yap("span", "yüzde", `%${Math.floor(bina.sökümİlerlemesi * 100)}`);
    this.yüzdeYazısı = yüzde;
    const satır = yap("div", "panel-satır");
    satır.append(
      yap("span", "panel-durum", this.çevirmen.metin("taşıma.sökülüyor")),
      çubukKabı,
      yüzde,
      this.taşımaİptalDüğmesi(bina),
    );
    const not =
      söken > 0
        ? yap("p", "panel-not", this.çevirmen.metin("taşıma.söken", { adet: söken }))
        : yap("p", "panel-not uyarı-notu", this.çevirmen.metin("taşıma.sökenYok"));
    return [
      this.başlık(BİNA_SİMGELERİ[bina.tür], this.çevirmen.metin(`bina.${bina.tür}`)),
      satır,
      not,
    ];
  }

  private taşımaİptalDüğmesi(bina: Bina): HTMLElement {
    const düğme = yap("button", "üret-düğmesi iptal-düğmesi") as HTMLButtonElement;
    düğme.type = "button";
    düğme.append(yap("span", "üret-adı", this.çevirmen.metin("taşıma.iptal")));
    düğme.addEventListener("click", () => this.eylemler.taşımayıİptalEt(bina));
    return düğme;
  }

  private yıkDüğmesi(bina: Bina): HTMLElement {
    const düğme = yap("button", "üret-düğmesi iptal-düğmesi yık-düğmesi") as HTMLButtonElement;
    düğme.type = "button";
    düğme.title = this.çevirmen.metin("bina.yıkİpucu");
    düğme.append(
      yap("span", "üret-adı", this.çevirmen.metin("bina.yık")),
      yap("kbd", "", "Delete"),
    );
    düğme.addEventListener("click", () => this.eylemler.binayıYık(bina, "düğme"));
    return düğme;
  }

  private köylüGrubuPaneli(birimler: Birim[]): Node[] {
    const dağılım = this.işDağılımı(birimler);
    const satır = yap("div", "panel-satır");
    for (const cins of KAYNAK_CİNSLERİ) {
      const adet = dağılım[cins];
      if (adet)
        satır.append(
          this.rozet(KAYNAK_SİMGELERİ[cins], String(adet), this.çevirmen.metin(`kaynak.${cins}`)),
        );
    }
    if (dağılım.boşta)
      satır.append(this.rozet("", `${this.çevirmen.metin("durum.boşta")} ${dağılım.boşta}`));
    if (dağılım.kurma)
      satır.append(this.rozet("", `${this.çevirmen.metin("durum.kurmada")} ${dağılım.kurma}`));
    if (dağılım.yürüyor)
      satır.append(this.rozet("", `${this.çevirmen.metin("durum.yürüyor")} ${dağılım.yürüyor}`));
    return [
      this.başlık(
        KÖYLÜ_SİMGESİ,
        this.çevirmen.metin("birim.köylüSayısı", { adet: birimler.length }),
      ),
      satır,
      this.sığınDüğmesi(),
      this.kurmaSatırı(),
    ];
  }

  private işDağılımı(
    birimler: Birim[],
  ): Record<KaynakCinsi | "kurma" | "boşta" | "yürüyor" | "saldırı", number> {
    const dağılım = {
      yiyecek: 0,
      odun: 0,
      taş: 0,
      altın: 0,
      kurma: 0,
      boşta: 0,
      yürüyor: 0,
      saldırı: 0,
    };
    for (const b of birimler) {
      if (b.görev?.tür === "saldırı") dağılım.saldırı++;
      else if (b.görev?.tür === "toplama") dağılım[b.görev.cins]++;
      else if (b.görev?.tür === "kurma" || b.görev?.tür === "köprü") dağılım.kurma++;
      else if (b.görev?.tür === "bekleme") dağılım.boşta++;
      else if (b.hareketEdiyorMu) dağılım.yürüyor++;
      else dağılım.boşta++;
    }
    return dağılım;
  }

  /** Seçilen kaynak: türü, kalan miktarı ve onu toplayan köylü sayısı. */
  private kaynakPaneli(karo: KaroKonumu): Node[] {
    const { harita } = this.oyun;
    const tür = harita.kaynak(karo.x, karo.z);
    if (tür === null) return [];
    const cins = KAYNAĞIN_CİNSİ[tür];
    const toplayan = this.toplayanSayısı(karo, 0);
    const rakipToplayan = this.toplayanSayısı(karo, 1);

    const satır = yap("div", "panel-satır");
    satır.append(
      this.rozet(
        KAYNAK_SİMGELERİ[cins],
        this.çevirmen.metin("kaynakPaneli.kalan", {
          kalan: harita.kaynakMiktarı(karo.x, karo.z),
          toplam: KAYNAK_MİKTARI[tür],
        }),
        this.çevirmen.metin(`kaynak.${cins}`),
      ),
      yap("span", "panel-durum", this.toplayanYazısı(toplayan, rakipToplayan)),
    );
    return [
      this.başlık(KAYNAK_SİMGELERİ[cins], this.çevirmen.metin(`kaynakTürü.${tür}`)),
      satır,
      yap("p", "panel-not", this.çevirmen.metin("kaynakPaneli.ipucu")),
    ];
  }

  /**
   * Seçilen geçit: ne olduğu; köprü yeriyse bedeli, kurulma ilerlemesi ve
   * kuranlar; ahşap köprüyse canı ve kimin kurduğu.
   */
  private geçitPaneli(g: Geçit): Node[] {
    const başlık = this.başlık(KÖPRÜ_SİMGESİ, this.çevirmen.metin(`geçit.${g.tür}`));
    const satır = yap("div", "panel-satır");
    if (g.tür !== "köprüYeri") {
      const açıklama = g.tür === "sığ" ? "geçit.sığNotu" : "geçit.köprüNotu";
      satır.append(yap("span", "panel-durum", this.çevirmen.metin(açıklama)));
      return [başlık, satır];
    }
    if (g.durum === "bitti") {
      // Ahşap köprü: kimin kurduğu ve canı; rakibin köprüsü askerle yıkılabilir.
      satır.append(
        this.rozet(
          "",
          this.çevirmen.metin("geçit.can", { can: Math.ceil(g.can), toplam: KÖPRÜ_CANI }),
        ),
        yap("span", "panel-durum", this.çevirmen.metin("geçit.ahşapNotu")),
      );
      const kimin = g.takım === 0 ? "geçit.seninKöprün" : "geçit.rakibinKöprüsü";
      return [
        this.başlık(KÖPRÜ_SİMGESİ, this.çevirmen.metin("geçit.ahşapKöprü")),
        satır,
        yap("p", "panel-not", this.çevirmen.metin(kimin)),
      ];
    }
    if (g.durum === "boş") {
      satır.append(
        yap("span", "panel-durum", this.çevirmen.metin("geçit.boş")),
        this.rozet(KAYNAK_SİMGELERİ.odun, String(KÖPRÜ_BEDELİ), this.çevirmen.metin("kaynak.odun")),
      );
      return [başlık, satır, yap("p", "panel-not", this.çevirmen.metin("geçit.kurmaNotu"))];
    }
    const çubukKabı = yap("span", "temel-ilerleme");
    const çubuk = yap("span", "ilerleme");
    çubukKabı.append(çubuk);
    this.ilerlemeÇubuğu = çubuk;
    const yüzde = yap("span", "yüzde", `%${Math.floor(g.ilerleme * 100)}`);
    this.yüzdeYazısı = yüzde;
    satır.append(
      yap("span", "panel-durum", this.çevirmen.metin("temel.kuruluyor")),
      çubukKabı,
      yüzde,
    );
    const kuran = köprüKuranSayısı(this.oyun.birimler, g);
    const not =
      g.takım !== 0
        ? yap("p", "panel-not", this.çevirmen.metin("geçit.rakipKuruyor"))
        : kuran > 0
          ? yap("p", "panel-not", this.çevirmen.metin("temel.kuran", { adet: kuran }))
          : yap("p", "panel-not uyarı-notu", this.çevirmen.metin("geçit.kuranYok"));
    return [başlık, satır, not];
  }

  /**
   * Seçilen köy: kimin olduğu, direnişi, hediyelerle kazanılan bağlılık,
   * teslim olmuşsa ele geçirme ilerlemesi ve ne kazandırdığı.
   */
  private köyPaneli(k: Köy): Node[] {
    const m = (anahtar: MetinAnahtarı, değişkenler?: Record<string, string | number>) =>
      this.çevirmen.metin(anahtar, değişkenler);
    const ad = k.sahip === null ? "köy.tarafsız" : k.sahip === 0 ? "köy.senin" : "köy.rakibin";
    const başlık = this.başlık(KÖY_SİMGESİ, m(ad));
    const satır = yap("div", "panel-satır");
    const kazanç = yap(
      "p",
      "panel-not",
      m("köy.kazançNotu", {
        süre: GELİR_ARALIĞI,
        yiyecek: KÖY_GELİRİ.yiyecek ?? 0,
        altın: KÖY_GELİRİ.altın ?? 0,
        nüfus: KÖY_NÜFUSU,
      }),
    );

    if (k.teslim) {
      const çubukKabı = yap("span", "temel-ilerleme");
      const çubuk = yap("span", "ilerleme");
      çubukKabı.append(çubuk);
      this.ilerlemeÇubuğu = çubuk;
      const yüzde = yap("span", "yüzde", `%${Math.floor(k.eleGeçirme * 100)}`);
      this.yüzdeYazısı = yüzde;
      const durum = this.köyÇekişmeliMi(k)
        ? "köy.çekişmeli"
        : k.eleGeçiren === 0
          ? "köy.eleGeçiriyorsun"
          : k.eleGeçiren === 1
            ? "köy.rakipEleGeçiriyor"
            : "köy.teslim";
      satır.append(yap("span", "panel-durum", m(durum)), çubukKabı, yüzde);
      return [
        başlık,
        satır,
        yap("p", "panel-not", m("köy.teslimNotu", { süre: ELE_GEÇİRME_SÜRESİ })),
      ];
    }

    satır.append(
      this.rozet("", m("köy.direniş", { can: Math.ceil(k.direniş), toplam: KÖY_DİRENİŞİ })),
    );
    if (k.sahip !== null) {
      const not = k.sahip === 1 ? [yap("p", "panel-not", m("köy.rakibinNotu"))] : [];
      return [başlık, satır, ...this.takasDüğümleri(k), kazanç, ...not];
    }

    satır.append(this.rozet("", m("köy.bağlılık", { oran: Math.round(k.bağlılık[0] * 100) })));
    if (k.bağlılık[1] > 0) {
      satır.append(
        this.rozet("", m("köy.rakipBağlılığı", { oran: Math.round(k.bağlılık[1] * 100) })),
      );
    }
    const hediye = yap("div", "panel-satır");
    hediye.append(yap("span", "panel-durum", m("köy.hediye")));
    for (const cins of KAYNAK_CİNSLERİ) {
      const miktar = HEDİYE_BEDELİ[cins];
      if (miktar) {
        hediye.append(this.rozet(KAYNAK_SİMGELERİ[cins], String(miktar), m(`kaynak.${cins}`)));
      }
    }
    const elçi = elçiSayısı(this.oyun.birimler, k, 0);
    const notlar: Node[] = [];
    if (elçi > 0) {
      notlar.push(
        this.elçiKaynakYok(k)
          ? yap("p", "panel-not uyarı-notu", m("köy.kaynakYok"))
          : yap("p", "panel-not", m("köy.elçi", { adet: elçi })),
      );
    } else notlar.push(yap("p", "panel-not", m("köy.tarafsızNotu")));
    return [başlık, satır, hediye, ...notlar, ...this.takasDüğümleri(k), kazanç];
  }

  /** Köy oyuncuyla takas yapıyorsa: sat ve al düğmeleri, kervan notu. */
  private takasDüğümleri(k: Köy): Node[] {
    if (!takasYaparMı(k, 0)) return [];
    const m = (anahtar: MetinAnahtarı, değişkenler?: Record<string, string | number>) =>
      this.çevirmen.metin(anahtar, değişkenler);
    // Her kaynak bir satır: satınca gelen ve alınca ödenen altın yan yana.
    const tablo = yap("table", "takas-tablosu");
    const baş = yap("tr");
    baş.append(
      yap("th", "", m("takas.kaynak")),
      yap("th", "", m("takas.sat")),
      yap("th", "", m("takas.al")),
    );
    tablo.append(baş);
    for (const cins of TAKAS_CİNSLERİ) {
      const kaynak = m(`kaynakAdı.${cins}`);
      const gelir = satışGeliri(k, 0, cins);
      const bedel = alışBedeli(k, cins);
      const satır = yap("tr");
      const ad = yap("td", "takas-kaynağı");
      ad.innerHTML = KAYNAK_SİMGELERİ[cins];
      ad.append(m(`kaynak.${cins}`));
      satır.append(
        ad,
        this.takasHücresi(
          `+${gelir}`,
          this.karşılarMı({ [cins]: TAKAS_MİKTARI }),
          m("köy.satİpucu", { kaynak, altın: gelir }),
          () => this.eylemler.takasYap(k, cins, "sat"),
        ),
        this.takasHücresi(
          `\u2212${bedel}`,
          this.karşılarMı({ altın: bedel }),
          m("köy.alİpucu", { kaynak, altın: bedel }),
          () => this.eylemler.takasYap(k, cins, "al"),
          "al",
        ),
      );
      tablo.append(satır);
    }
    const kervan = this.kervanSayısı(k);
    const not =
      kervan > 0
        ? yap("p", "panel-not", m("köy.kervanSayısı", { adet: kervan }))
        : yap("p", "panel-not", m("köy.kervanNotu"));
    return [yap("p", "panel-not", m("köy.takas")), tablo, not];
  }

  /** Takas tablosunun bir düğmesi: altın simgesi ve miktar; kaynak yetmezse soluk. */
  private takasHücresi(
    yazı: string,
    yeter: boolean,
    ipucu: string,
    eylem: () => void,
    sınıf = "",
  ): HTMLElement {
    const hücre = yap("td");
    const düğme = yap("button", `takas-düğmesi ${sınıf}`) as HTMLButtonElement;
    düğme.type = "button";
    düğme.title = ipucu;
    düğme.setAttribute("aria-label", ipucu);
    düğme.classList.toggle("yetersiz", !yeter);
    düğme.innerHTML = KAYNAK_SİMGELERİ.altın;
    düğme.append(yazı);
    düğme.addEventListener("click", eylem);
    hücre.append(düğme);
    return hücre;
  }

  /** Takas düğmelerinin görünüşü: fiyatlar ve hangisine kaynak yettiği. */
  private takasİmzası(k: Köy): string {
    if (!takasYaparMı(k, 0)) return "-";
    let imza = "";
    for (const c of TAKAS_CİNSLERİ) {
      const bedel = alışBedeli(k, c);
      imza += `${satışGeliri(k, 0, c)},${bedel},${this.karşılarMı({ [c]: TAKAS_MİKTARI })},${this.karşılarMı({ altın: bedel })};`;
    }
    return imza;
  }

  /** Oyuncunun bu köyle ticaret yapan kervan sayısı. */
  private kervanSayısı(k: Köy): number {
    let adet = 0;
    for (const b of this.oyun.birimler) {
      if (b.takım === 0 && b.görev?.tür === "kervan" && b.görev.köy === k) adet++;
    }
    return adet;
  }

  /** Teslim olmuş köyün çevresinde iki tarafın da askeri var mı? */
  private köyÇekişmeliMi(k: Köy): boolean {
    if (!k.teslim) return false;
    let birinci = false;
    let ikinci = false;
    for (const b of this.oyun.birimler) {
      if (!savaşçıMı(b.tür) || k.uzaklık(b) > ELE_GEÇİRME_YARIÇAPI) continue;
      if (b.takım === 0) birinci = true;
      else ikinci = true;
    }
    return birinci && ikinci;
  }

  /** Oyuncunun bu köydeki elçilerinden biri hazine yetmediği için bekliyor mu? */
  private elçiKaynakYok(k: Köy): boolean {
    for (const b of this.oyun.birimler) {
      if (b.takım === 0 && b.görev?.tür === "elçi" && b.görev.köy === k && b.görev.kaynakYok) {
        return true;
      }
    }
    return false;
  }

  /** Seçilen hayvan: canı ya da leşte kalan yiyecek ve onu avlayan köylü sayısı. */
  private hayvanPaneli(h: Hayvan): Node[] {
    const ad = this.çevirmen.metin(`hayvanAdı.${h.tür}`);
    const satır = yap("div", "panel-satır");
    const simge = KAYNAK_SİMGELERİ.yiyecek;
    if (h.canlı) {
      satır.append(
        this.rozet(
          "",
          this.çevirmen.metin("hayvanPaneli.can", { can: Math.ceil(h.can), toplam: h.bilgi.can }),
        ),
        this.rozet(simge, String(h.bilgi.yiyecek), this.çevirmen.metin("kaynak.yiyecek")),
      );
    } else {
      satır.append(
        this.rozet(
          simge,
          this.çevirmen.metin("kaynakPaneli.kalan", {
            kalan: h.kalanYiyecek,
            toplam: h.bilgi.yiyecek,
          }),
          this.çevirmen.metin("kaynak.yiyecek"),
        ),
      );
    }
    const avlayan = this.avlayanSayısı(h, 0);
    const rakip = this.avlayanSayısı(h, 1);
    if (h.canlı && avlayan > 0 && rakip === 0) {
      satır.append(
        yap("span", "panel-durum", this.çevirmen.metin("hayvanPaneli.avlayan", { adet: avlayan })),
      );
    } else if (!h.canlı || avlayan > 0 || rakip > 0) {
      satır.append(yap("span", "panel-durum", this.toplayanYazısı(avlayan, rakip)));
    }
    const not: MetinAnahtarı = !h.canlı
      ? "hayvanPaneli.leşNotu"
      : h.tür === "geyik"
        ? "hayvanPaneli.geyikNotu"
        : "hayvanPaneli.domuzNotu";
    return [
      this.başlık(simge, h.canlı ? ad : this.çevirmen.metin("hayvanPaneli.leş", { hayvan: ad })),
      satır,
      yap("p", "panel-not", this.çevirmen.metin(not)),
    ];
  }

  /** Bir takımın bu hayvanı avlayan ya da leşinden toplayan köylüleri. */
  private avlayanSayısı(h: Hayvan, takım: Takım): number {
    let adet = 0;
    for (const b of this.oyun.birimler) {
      if (b.takım === takım && b.görev?.tür === "toplama" && b.görev.hayvan === h) adet++;
    }
    return adet;
  }

  /** Bir takımın bu kaynak üzerinde çalışan köylüleri. */
  private toplayanSayısı(karo: KaroKonumu, takım: Takım): number {
    return this.oyun.birimler.filter((b) => {
      const görev = b.görev;
      return (
        b.takım === takım &&
        görev?.tür === "toplama" &&
        görev.hayvan === null &&
        görev.kaynak.x === karo.x &&
        görev.kaynak.z === karo.z
      );
    }).length;
  }

  /** "2 köylün topluyor, 1 rakip köylü topluyor" ya da "Burada toplayan yok". */
  private toplayanYazısı(toplayan: number, rakipToplayan: number): string {
    const parçalar: string[] = [];
    if (toplayan > 0)
      parçalar.push(this.çevirmen.metin("kaynakPaneli.toplayan", { adet: toplayan }));
    if (rakipToplayan > 0) {
      parçalar.push(this.çevirmen.metin("kaynakPaneli.rakipToplayan", { adet: rakipToplayan }));
    }
    return parçalar.length > 0 ? parçalar.join(", ") : this.çevirmen.metin("kaynakPaneli.kimseYok");
  }

  /** Çağ atlama düğmesinin görünüşünü belirleyen şey. */
  private çağAtlamaİmzası(): string {
    const hedef = sonrakiÇağ(this.oyun.çağ(0));
    const durum = this.oyun.çağAtlamaDurumu(0);
    const karşılar = hedef !== null && this.karşılarMı(ÇAĞ_ATLAMA[hedef].maliyet);
    const binalar = hedef !== null ? this.oyun.çağBinaSayısı(0, (hedef - 1) as Çağ) : 0;
    return `${hedef}:${durum}:${karşılar}:${binalar}`;
  }

  /** Bir iş düğmesi: simge, ad, bedel ve varsa kısayol. */
  private işDüğmesi(
    simge: string,
    ad: string,
    maliyet: Maliyet,
    ipucu: string,
    tuş: string | null,
    tık: () => void,
  ): HTMLButtonElement {
    const düğme = yap("button", "üret-düğmesi") as HTMLButtonElement;
    düğme.type = "button";
    düğme.title = ipucu;
    düğme.classList.toggle("yetersiz", !this.karşılarMı(maliyet));
    düğme.innerHTML = simge;
    düğme.append(yap("span", "üret-adı", ad), this.bedel(maliyet));
    if (tuş) düğme.append(yap("kbd", "", tuş));
    düğme.addEventListener("click", tık);
    return düğme;
  }

  private işSimgesi(tür: İşTürü): string {
    if (tür === "çağAtla") return ÇAĞ_SİMGESİ;
    if (tür in BİRİM_BİLGİSİ) return BİRİM_SİMGELERİ[tür as BirimTürü];
    return GELİŞTİRME_SİMGELERİ[tür as GeliştirmeAdı];
  }

  private işAdı(üretim: Üretim): string {
    const tür = üretim.tür;
    if (tür in BİRİM_BİLGİSİ) return this.çevirmen.metin(`birim.${tür as BirimTürü}`);
    if (üretim.tür === "çağAtla") return this.çevirmen.metin("üret.çağAtla");
    return this.çevirmen.metin(`geliştirme.${tür as GeliştirmeAdı}`);
  }

  /**
   * Sırası olan bina (oba, değirmen, demirci): köylü üretimi, çağ atlama,
   * geliştirmeler ve sıradaki işler.
   */
  private işPaneli(bina: Bina): Node[] {
    const düğmeler = yap("div", "panel-satır iş-düğmeleri");
    const notlar: HTMLElement[] = [];

    const birimler = binanınBirimleri(bina.tür);
    birimler.forEach((tür, i) => {
      const bilgi = BİRİM_BİLGİSİ[tür];
      if (bilgi.çağ > this.oyun.çağ(bina.takım)) return;
      const tuş = ÜRETİM_TUŞLARI[i]?.yazı ?? null;
      const ad = this.çevirmen.metin(`birim.${tür}`);
      düğmeler.append(
        this.işDüğmesi(
          BİRİM_SİMGELERİ[tür],
          tür === "köylü" ? this.çevirmen.metin("üret.köylü") : ad,
          bilgi.maliyet,
          `${this.çevirmen.metin("üret.ipucu", { ad, tuş: tuş ?? "" })} ${this.çevirmen.metin(`birimAçıklaması.${tür}`)}`,
          tuş,
          () => this.eylemler.birimÜret(bina, tür),
        ),
      );
    });

    if (bina.tür === "oba") {
      const hedef = sonrakiÇağ(this.oyun.çağ(bina.takım));
      const durum = this.oyun.çağAtlamaDurumu(bina.takım);
      if (hedef !== null && durum !== "sürüyor") {
        const bilgi = ÇAĞ_ATLAMA[hedef];
        const ad = this.çağAdı(hedef);
        const düğme = this.işDüğmesi(
          ÇAĞ_SİMGESİ,
          this.çevirmen.metin("çağAtla.düğme", { çağ: ad }),
          bilgi.maliyet,
          this.çevirmen.metin("çağAtla.ipucu"),
          "T",
          () => this.eylemler.çağAtla(bina),
        );
        düğme.classList.add("çağ-düğmesi");
        if (durum === "binaEksik") {
          düğme.classList.add("yetersiz");
          notlar.push(
            yap(
              "p",
              "panel-not uyarı-notu",
              this.çevirmen.metin("çağAtla.binaEksik", {
                çağ: ad,
                önceki: this.çağAdı((hedef - 1) as Çağ),
                gereken: bilgi.gerekenBina,
                var: this.oyun.çağBinaSayısı(bina.takım, (hedef - 1) as Çağ),
              }),
            ),
          );
        }
        düğmeler.append(düğme);
      } else if (hedef !== null) {
        notlar.push(
          yap(
            "p",
            "panel-not",
            this.çevirmen.metin("çağAtla.sürüyor", { çağ: this.çağAdı(hedef) }),
          ),
        );
      }
    }

    for (const ad of this.geliştirmeler(bina)) {
      düğmeler.append(
        this.işDüğmesi(
          GELİŞTİRME_SİMGELERİ[ad],
          this.çevirmen.metin(`geliştirme.${ad}`),
          this.oyun.geliştirmeBedeli(ad, 0),
          this.çevirmen.metin(`geliştirmeAçıklaması.${ad}`),
          null,
          () => this.eylemler.geliştir(bina, ad),
        ),
      );
    }
    if (!bina.bilgi.üretim && düğmeler.childElementCount === 0) {
      notlar.push(yap("p", "panel-not", this.çevirmen.metin("geliştirme.yok")));
    }

    const kuyruk = yap("ol", "kuyruk");
    for (let i = 0; i < ÜRETİM_SIRASI_SINIRI; i++) {
      const li = yap("li");
      const üretim = bina.kuyruk[i];
      if (üretim) {
        const iptal = yap("button", "kuyruk-öğesi") as HTMLButtonElement;
        iptal.type = "button";
        const ipucu = `${this.işAdı(üretim)}. ${this.çevirmen.metin("üret.iptal")}`;
        iptal.title = ipucu;
        iptal.setAttribute("aria-label", ipucu);
        iptal.innerHTML = this.işSimgesi(üretim.tür);
        if (i === 0) {
          const çubuk = yap("span", "ilerleme");
          iptal.append(çubuk);
          this.ilerlemeÇubuğu = çubuk;
        }
        iptal.addEventListener("click", () => this.eylemler.üretimiİptalEt(bina, i));
        li.append(iptal);
      } else {
        li.className = "boş";
      }
      kuyruk.append(li);
    }
    const kuyrukSatırı = yap("div", "panel-satır");
    kuyrukSatırı.append(kuyruk);

    if (bina.bekliyor) {
      notlar.push(yap("p", "panel-not uyarı-notu", this.çevirmen.metin("üret.nüfusDolu")));
    } else if (bina.bilgi.üretim) {
      notlar.push(yap("p", "panel-not", this.çevirmen.metin("üret.toplanmaİpucu")));
    } else {
      notlar.push(yap("p", "panel-not", this.çevirmen.metin(`binaAçıklaması.${bina.tür}`)));
    }

    const başlık = this.başlık(BİNA_SİMGELERİ[bina.tür], this.çevirmen.metin(`bina.${bina.tür}`));
    başlık.append(this.canRozeti(bina.can, bina.enYüksekCan), ...this.binaDüğmeleri(bina));
    const onarım = this.onarımNotu(bina);
    if (onarım) notlar.unshift(onarım);
    return [başlık, düğmeler, kuyrukSatırı, ...this.sığınakSatırları(bina), ...notlar];
  }

  /** Tarla: kalan yiyecek ve çalışan köylü. */
  private tarlaPaneli(bina: Bina): Node[] {
    const toplam = bina.bilgi.tarlaYiyeceği ?? 0;
    const çubukKabı = yap("span", "temel-ilerleme");
    const çubuk = yap("span", "ilerleme");
    çubukKabı.append(çubuk);
    this.ilerlemeÇubuğu = çubuk;
    const kalan = bina.ekimBekliyor
      ? this.çevirmen.metin(bina.ekimİlerlemesi > 0 ? "tarla.ekiliyor" : "tarla.ekimBekliyor")
      : this.çevirmen.metin("tarla.kalan", { kalan: Math.ceil(bina.kalanYiyecek), toplam });
    const kalanYazısı = this.rozet(KAYNAK_SİMGELERİ.yiyecek, kalan);
    const satır = yap("div", "panel-satır");
    satır.append(
      kalanYazısı,
      çubukKabı,
      this.canRozeti(bina.can, bina.enYüksekCan),
      ...this.binaDüğmeleri(bina),
    );
    // Ekim: elle ekme düğmesi (bedel ödenmediyse) ve otomatik ekim anahtarı.
    const ekimSatırı = yap("div", "panel-satır iş-düğmeleri");
    if (bina.ekimBekliyor && !bina.ekimÖdendi) {
      ekimSatırı.append(
        this.işDüğmesi(
          BİNA_SİMGELERİ.tarla,
          this.çevirmen.metin("tarla.ek"),
          EKİM_BEDELİ,
          this.çevirmen.metin("tarla.ekİpucu"),
          null,
          () => this.eylemler.tarlayıEk(bina),
        ),
      );
    }
    const anahtar = yap("button", "üret-düğmesi otomatik-ek") as HTMLButtonElement;
    anahtar.type = "button";
    anahtar.title = this.çevirmen.metin("tarla.otomatikİpucu");
    anahtar.setAttribute("aria-pressed", String(bina.otomatikEk));
    anahtar.append(
      yap("span", "üret-adı", this.çevirmen.metin("tarla.otomatik")),
      yap(
        "span",
        "anahtar-durumu",
        this.çevirmen.metin(bina.otomatikEk ? "tarla.açık" : "tarla.kapalı"),
      ),
    );
    anahtar.addEventListener("click", () => this.eylemler.otomatikEkDeğiştir(bina));
    ekimSatırı.append(anahtar);

    const çalışan = tarladakiKöylü(this.oyun, bina) !== null;
    let not: HTMLElement;
    if (bina.ekimBekliyor && !bina.ekimÖdendi && !çalışan) {
      not = yap("p", "panel-not uyarı-notu", this.çevirmen.metin("tarla.ekimNotu"));
    } else if (bina.ekimBekliyor && !çalışan) {
      not = yap("p", "panel-not uyarı-notu", this.çevirmen.metin("tarla.ödendiNotu"));
    } else if (çalışan) {
      not = yap("p", "panel-not", this.çevirmen.metin("tarla.çalışan"));
    } else {
      not = yap("p", "panel-not uyarı-notu", this.çevirmen.metin("tarla.boş"));
    }
    const onarım = this.onarımNotu(bina);
    const başlık = this.başlık(BİNA_SİMGELERİ.tarla, this.çevirmen.metin("bina.tarla"));
    return onarım ? [başlık, satır, ekimSatırı, onarım, not] : [başlık, satır, ekimSatırı, not];
  }

  private başlık(simge: string, yazı: string): HTMLElement {
    const başlık = yap("div", "panel-başlık");
    başlık.innerHTML = simge;
    başlık.append(yap("strong", "", yazı));
    return başlık;
  }

  private rozet(simge: string, yazı: string, ipucu?: string): HTMLElement {
    const rozet = yap("span", "rozet");
    rozet.innerHTML = simge;
    rozet.append(yazı);
    if (ipucu) rozet.title = ipucu;
    return rozet;
  }

  private kısayollarıKur(): void {
    const liste = öğe("kısayollar");
    for (const [tuş, eylem] of KISAYOLLAR) {
      const dt = yap("dt");
      dt.append(yap("kbd", "", typeof tuş === "string" ? this.çevirmen.metin(tuş) : tuş.sabit));
      liste.append(dt, yap("dd", "", this.çevirmen.metin(eylem)));
    }
  }
}

function köylüDurumu(b: Birim): KöylüDurumu {
  if (b.kaçış) return "kaçıyor";
  if (b.görev?.tür === "sığınma") {
    return b.görev.aşama === "içeride" ? "sığınakta" : "sığınmayaGidiyor";
  }
  if (b.görev?.tür === "saldırı") return "saldırıyor";
  if (b.görev?.tür === "toplama" && b.görev.tarla && b.görev.aşama === "topluyor") {
    return b.görev.tarla.ekimBekliyor ? "ekiyor" : "tarlada";
  }
  if (b.görev?.tür === "toplama" && b.görev.hayvan?.canlı && b.görev.aşama === "kaynağaGidiyor") {
    return "avlanıyor";
  }
  if (b.görev?.tür === "kurma") {
    if (b.görev.söküm) return b.görev.aşama === "kuruyor" ? "söküyor" : "sökmeyeGidiyor";
    if (b.görev.onarım) return b.görev.aşama === "kuruyor" ? "onarıyor" : "onarmayaGidiyor";
    return b.görev.aşama === "kuruyor" ? "kuruyor" : "temeleGidiyor";
  }
  if (b.görev?.tür === "bekleme") {
    return b.görev.aşama === "bekliyor" ? "boşta" : "alanaGidiyor";
  }
  if (b.görev?.tür === "köprü") {
    return b.görev.aşama === "kuruyor" ? "köprüKuruyor" : "köprüyeGidiyor";
  }
  if (b.görev?.tür === "elçi") return "elçi";
  if (b.görev) {
    if (b.görev.aşama === "topluyor") return "topluyor";
    if (b.görev.aşama === "bırakmayaGidiyor") return "taşıyor";
    return "gidiyor";
  }
  return b.hareketEdiyorMu ? "yürüyor" : "boşta";
}

/** Panel imzası için köylünün işinin konusu: kaynak cinsi ya da bina kimliği. */
function görevAdı(b: Birim): string {
  if (b.görev?.tür === "toplama") return b.görev.cins;
  if (b.görev?.tür === "kurma") return `${b.görev.bina.tür}${b.görev.bina.kimlik}`;
  if (b.görev?.tür === "köprü") return `köprü${b.görev.geçit.kimlik}`;
  if (b.görev?.tür === "elçi") return `köy${b.görev.köy.kimlik}`;
  if (b.görev?.tür === "kervan") return `kervan${b.görev.aşama}${b.görev.yük}`;
  if (b.görev?.tür === "saldırı") return b.görev.aşama;
  return b.görev?.tür ?? "";
}

function yap(etiket: string, sınıf = "", yazı?: string): HTMLElement {
  const e = document.createElement(etiket);
  if (sınıf) e.className = sınıf;
  if (yazı !== undefined) e.textContent = yazı;
  return e;
}

function öğe(kimlik: string): HTMLElement {
  const bulunan = document.getElementById(kimlik);
  if (!bulunan) throw new Error(`#${kimlik} öğesi sayfada yok.`);
  return bulunan;
}
