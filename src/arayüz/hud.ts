import {
  BİNA_BİLGİSİ,
  KURULABİLİR_BİNALAR,
  ÜRETİM_SIRASI_SINIRI,
  type Bina,
  type BinaTürü,
} from "../binalar/bina";
import { kuranSayısı } from "../binalar/kurma";
import type { Birim, Takım } from "../birimler/birim";
import { BİRİM_BİLGİSİ } from "../birimler/birimBilgisi";
import { yeniTohum } from "../çekirdek/rastgele";
import { KAYNAK_MİKTARI, type KaroKonumu } from "../dünya/harita";
import { KAYNAĞIN_CİNSİ, KAYNAK_CİNSLERİ, type KaynakCinsi, type Maliyet } from "../ekonomi/kaynak";
import { TAŞIMA_KAPASİTESİ } from "../ekonomi/toplama";
import type { Seçim } from "../girdi/seçimDenetleyici";
import type { Oyun } from "../oyun/oyun";
import type { Çevirmen, MetinAnahtarı } from "./çeviri";
import {
  BİNA_SİMGELERİ,
  BÖLGE_SİMGESİ,
  KAYNAK_SİMGELERİ,
  KÖYLÜ_SİMGESİ,
  NÜFUS_SİMGESİ,
} from "./simgeler";

/** Arayüzün oyuna verdirebileceği komutlar. */
export interface HudEylemleri {
  boştakiniSeç(): void;
  köylüÜret(bina: Bina): void;
  üretimiİptalEt(bina: Bina, sıra: number): void;
  /** Hayaleti imlecin altına getirir; yeri oyuncu tıklayarak seçer. */
  yerleştirmeyeBaşla(tür: BinaTürü): void;
  temeliİptalEt(bina: Bina): void;
  /** Bitmiş binayı yıkar; onay için ikinci basış gerekir. */
  binayıYık(bina: Bina, kaynak: "tuş" | "düğme"): void;
}

/** Kurma menüsündeki kısayollar; harfin değil klavyedeki yerin karşılığıdır. */
export const KURMA_TUŞLARI: Record<BinaTürü, { kod: string; yazı: string }> = {
  çadır: { kod: "KeyZ", yazı: "Z" },
  ambar: { kod: "KeyX", yazı: "X" },
  oba: { kod: "KeyC", yazı: "C" },
};

/** Kontroller panelindeki satırlar: tuş (çevrilir ya da olduğu gibi yazılır) ve eylem. */
const KISAYOLLAR: readonly [MetinAnahtarı | { sabit: string }, MetinAnahtarı][] = [
  ["tuş.solTık", "eylem.seç"],
  ["tuş.sürükle", "eylem.kutu"],
  ["tuş.çiftTık", "eylem.çiftTık"],
  ["tuş.shift", "eylem.ekle"],
  ["tuş.sağTık", "eylem.sağTık"],
  [{ sabit: "K" }, "eylem.köylüÜret"],
  [{ sabit: "Z, X, C" }, "eylem.kur"],
  [{ sabit: "Delete" }, "eylem.temeliİptal"],
  [{ sabit: "H" }, "eylem.obaSeç"],
  [{ sabit: "." }, "eylem.boştaki"],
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
  | "alanaGidiyor";

type SayaçAdı = KaynakCinsi | "nüfus" | "bölge";

/** Ekranın üstündeki oyun bilgisi katmanı (HUD): kaynaklar, seçim, üretim, yardım. */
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
  private sonBoştaki = -1;
  /** Panelin içeriği en son ne zaman denetlendi; seçim değişmedikçe saniyede 10 kez yeter. */
  private sonPanelDenetimi = 0;
  private sonSeçimİzi: {
    bina: Bina | null;
    kaynak: KaroKonumu | null;
    boyut: number;
    yer: BinaTürü | null;
  } = { bina: null, kaynak: null, boyut: -1, yer: null };

  constructor(
    private readonly çevirmen: Çevirmen,
    private readonly oyun: Oyun,
    private readonly eylemler: HudEylemleri,
  ) {
    this.panel = öğe("seçim-paneli");
    this.uyarı = öğe("uyarı");
    this.boştakiDüğmesi = öğe("boştakiler") as HTMLButtonElement;
    this.boştakiDüğmesi.addEventListener("click", () => eylemler.boştakiniSeç());
    this.boştakiDeğeri = this.boştakiDüğmesi.querySelector(".değer")!;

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

    öğe("harita-etiketi").textContent = çevirmen.metin("harita.etiket", {
      tohum: oyun.harita.tohum,
    });
    öğe("yeni-harita").addEventListener("click", () => {
      const adres = new URL(window.location.href);
      adres.searchParams.set("tohum", String(yeniTohum()));
      window.location.assign(adres);
    });

    this.kısayollarıKur();
    this.yardımPaneliniKur();
  }

  /**
   * Her karede çağrılır; yalnızca değişen yerlere dokunur. `yerleştirilen`
   * doluysa oyuncu o binanın yerini seçiyordur ve panel bunu anlatır.
   */
  güncelle(seçim: Seçim, yerleştirilen: BinaTürü | null = null): void {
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

    this.paneliGüncelle(seçim, yerleştirilen);
  }

  /** Kısa süreli bir bilgi gösterir ("Yeterli yiyecek yok"). */
  uyar(anahtar: MetinAnahtarı): void {
    this.uyarı.textContent = this.çevirmen.metin(anahtar);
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
      iz.boyut !== seçim.birimler.size ||
      iz.yer !== yerleştirilen;
    const şimdi = performance.now();
    if (seçimDeğişti || şimdi - this.sonPanelDenetimi > PANEL_DENETİM_ARALIĞI) {
      iz.bina = seçim.bina;
      iz.kaynak = seçim.kaynak;
      iz.boyut = seçim.birimler.size;
      iz.yer = yerleştirilen;
      this.sonPanelDenetimi = şimdi;
      this.paneliDenetle(seçim, yerleştirilen);
    }
    this.ilerlemeyiYaz(seçim);
  }

  private paneliDenetle(seçim: Seçim, yerleştirilen: BinaTürü | null): void {
    const imza = yerleştirilen
      ? `yerleştirme:${yerleştirilen}:${this.karşılarMı(BİNA_BİLGİSİ[yerleştirilen].maliyet)}`
      : this.imza(seçim);
    if (imza !== this.panelİmzası) {
      this.panelİmzası = imza;
      this.ilerlemeÇubuğu = null;
      this.yüzdeYazısı = null;
      this.sonİlerleme = -1;
      this.panel.replaceChildren(
        ...(yerleştirilen ? this.yerleştirmePaneli(yerleştirilen) : this.panelİçeriği(seçim)),
      );
    }
  }

  /** İlerleme çubuğu her karede akar; paneli yeniden kurmaya gerek yok. */
  private ilerlemeyiYaz(seçim: Seçim): void {
    const bina = seçim.bina;
    if (!this.ilerlemeÇubuğu || !bina) return;
    const üretim = bina.kuyruk[0];
    let oran: number;
    if (!bina.tamamlandı) oran = bina.ilerleme;
    else if (üretim) oran = 1 - üretim.kalanSüre / üretim.toplamSüre;
    else return;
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

  /** Kurma düğmelerinin görünüşünü belirleyen şey: hangi binalara kaynak yetiyor. */
  private kurmaİmzası(): string {
    return KURULABİLİR_BİNALAR.map((t) => (this.karşılarMı(BİNA_BİLGİSİ[t].maliyet) ? 1 : 0)).join(
      "",
    );
  }

  /** Panelin görünen içeriğini belirleyen her şey; değişmedikçe panel yeniden kurulmaz. */
  private imza(seçim: Seçim): string {
    if (seçim.kaynak) {
      const k = seçim.kaynak;
      const kalan = this.oyun.harita.kaynakMiktarı(k.x, k.z);
      return `kaynak:${k.x},${k.z}:${kalan}:${this.toplayanSayısı(k, 0)}:${this.toplayanSayısı(k, 1)}`;
    }
    if (seçim.bina) {
      const b = seçim.bina;
      if (!b.tamamlandı) return `temel:${b.kimlik}:${kuranSayısı(this.oyun.birimler, b)}`;
      const karşılar = this.karşılarMı(BİRİM_BİLGİSİ.köylü.maliyet);
      return `bina:${b.kimlik}:${b.kuyruk.length}:${b.bekliyor}:${karşılar}:${b.toplanmaNoktası !== null}`;
    }
    const birimler = [...seçim.birimler];
    if (birimler.length === 0) return "boş";
    const kurma = this.kurmaİmzası();
    if (birimler.length === 1) {
      const b = birimler[0]!;
      return `tek:${b.kimlik}:${köylüDurumu(b)}:${görevAdı(b)}:${b.taşınan?.cins}:${b.taşınan?.miktar}:${kurma}`;
    }
    return `çok:${birimler.length}:${JSON.stringify(this.işDağılımı(birimler))}:${kurma}`;
  }

  private panelİçeriği(seçim: Seçim): Node[] {
    if (seçim.kaynak) return this.kaynakPaneli(seçim.kaynak);
    if (seçim.bina) {
      const b = seçim.bina;
      if (!b.tamamlandı) return this.temelPaneli(b);
      return b.bilgi.üretim ? this.obaPaneli(b) : this.binaBilgiPaneli(b);
    }
    const birimler = [...seçim.birimler];
    if (birimler.length === 0) return [yap("p", "panel-ipucu", this.çevirmen.metin("seçim.yok"))];
    if (birimler.length === 1) return this.tekKöylüPaneli(birimler[0]!);
    return this.köylüGrubuPaneli(birimler);
  }

  private tekKöylüPaneli(birim: Birim): Node[] {
    const durum = köylüDurumu(birim);
    const görev = birim.görev;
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
    };
    const satır = yap("div", "panel-satır");
    satır.append(yap("span", "panel-durum", this.çevirmen.cümle(metinler[durum], değişkenler)));
    if (birim.taşınan && birim.taşınan.miktar > 0) {
      satır.append(
        this.rozet(
          KAYNAK_SİMGELERİ[birim.taşınan.cins],
          `${birim.taşınan.miktar}/${TAŞIMA_KAPASİTESİ}`,
        ),
      );
    }
    return [
      this.başlık(KÖYLÜ_SİMGESİ, this.çevirmen.metin("birim.köylü")),
      satır,
      this.kurmaSatırı(),
    ];
  }

  /** Köylü seçiliyken görünen kurma düğmeleri. */
  private kurmaSatırı(): HTMLElement {
    const satır = yap("div", "panel-satır kurma-satırı");
    satır.append(yap("span", "satır-etiketi", this.çevirmen.metin("kur.başlık")));
    for (const tür of KURULABİLİR_BİNALAR) {
      const bilgi = BİNA_BİLGİSİ[tür];
      const düğme = yap("button", "üret-düğmesi") as HTMLButtonElement;
      düğme.type = "button";
      düğme.title = this.çevirmen.metin(`binaAçıklaması.${tür}`);
      düğme.classList.toggle("yetersiz", !this.karşılarMı(bilgi.maliyet));
      düğme.innerHTML = BİNA_SİMGELERİ[tür];
      düğme.append(yap("span", "üret-adı", this.çevirmen.metin(`bina.${tür}`)));
      düğme.append(this.bedel(bilgi.maliyet), yap("kbd", "", KURMA_TUŞLARI[tür].yazı));
      düğme.addEventListener("click", () => this.eylemler.yerleştirmeyeBaşla(tür));
      satır.append(düğme);
    }
    return satır;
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
    const satır = yap("div", "panel-satır");
    satır.append(this.bedel(BİNA_BİLGİSİ[tür].maliyet));
    satır.append(yap("span", "panel-durum", this.çevirmen.metin(`binaAçıklaması.${tür}`)));
    return [
      this.başlık(BİNA_SİMGELERİ[tür], this.çevirmen.metin(`bina.${tür}`)),
      satır,
      yap("p", "panel-not", this.çevirmen.metin("yerleştirme.ipucu")),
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
      this.yıkDüğmesi(bina),
    );
    return [this.başlık(BİNA_SİMGELERİ[bina.tür], this.çevirmen.metin(`bina.${bina.tür}`)), satır];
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
      this.kurmaSatırı(),
    ];
  }

  private işDağılımı(
    birimler: Birim[],
  ): Record<KaynakCinsi | "kurma" | "boşta" | "yürüyor", number> {
    const dağılım = { yiyecek: 0, odun: 0, taş: 0, altın: 0, kurma: 0, boşta: 0, yürüyor: 0 };
    for (const b of birimler) {
      if (b.görev?.tür === "toplama") dağılım[b.görev.cins]++;
      else if (b.görev?.tür === "kurma") dağılım.kurma++;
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

  /** Bir takımın bu kaynak üzerinde çalışan köylüleri. */
  private toplayanSayısı(karo: KaroKonumu, takım: Takım): number {
    return this.oyun.birimler.filter((b) => {
      const görev = b.görev;
      return (
        b.takım === takım &&
        görev?.tür === "toplama" &&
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

  private obaPaneli(bina: Bina): Node[] {
    const bilgi = BİRİM_BİLGİSİ.köylü;
    const karşılar = this.karşılarMı(bilgi.maliyet);

    const düğme = yap("button", "üret-düğmesi") as HTMLButtonElement;
    düğme.type = "button";
    düğme.classList.toggle("yetersiz", !karşılar);
    düğme.innerHTML = KÖYLÜ_SİMGESİ;
    düğme.append(yap("span", "üret-adı", this.çevirmen.metin("üret.köylü")));
    düğme.append(this.bedel(bilgi.maliyet), yap("kbd", "", "K"));
    düğme.addEventListener("click", () => this.eylemler.köylüÜret(bina));

    const kuyruk = yap("ol", "kuyruk");
    for (let i = 0; i < ÜRETİM_SIRASI_SINIRI; i++) {
      const li = yap("li");
      const üretim = bina.kuyruk[i];
      if (üretim) {
        const iptal = yap("button", "kuyruk-öğesi") as HTMLButtonElement;
        iptal.type = "button";
        iptal.title = this.çevirmen.metin("üret.iptal");
        iptal.setAttribute("aria-label", this.çevirmen.metin("üret.iptal"));
        iptal.innerHTML = KÖYLÜ_SİMGESİ;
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

    const not = bina.bekliyor
      ? yap("p", "panel-not uyarı-notu", this.çevirmen.metin("üret.nüfusDolu"))
      : yap("p", "panel-not", this.çevirmen.metin("üret.toplanmaİpucu"));

    const satır = yap("div", "panel-satır");
    satır.append(düğme, kuyruk);
    const başlık = this.başlık(BİNA_SİMGELERİ.oba, this.çevirmen.metin("bina.oba"));
    başlık.append(this.yıkDüğmesi(bina));
    return [başlık, satır, not];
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

  /** Yardım paneli: açık/kapalı tercihi bu tarayıcıda hatırlanır. */
  private yardımPaneliniKur(): void {
    const yardım = öğe("yardım");
    const düğme = öğe("yardım-düğmesi");
    const durumuUygula = (açık: boolean) => {
      yardım.classList.toggle("kapalı", !açık);
      düğme.textContent = this.çevirmen.metin(açık ? "yardım.gizle" : "yardım.göster");
      düğme.setAttribute("aria-expanded", String(açık));
    };
    // Dokunmatik cihazda klavye/fare kontrolleri anlamsız; panel kapalı başlar.
    const kayıtlı = tercihOku("obakent.yardımAçık");
    durumuUygula(kayıtlı === null ? !dokunmatikMi() : kayıtlı === "evet");
    düğme.addEventListener("click", () => {
      const açık = yardım.classList.contains("kapalı");
      durumuUygula(açık);
      tercihYaz("obakent.yardımAçık", açık ? "evet" : "hayır");
    });
  }
}

function köylüDurumu(b: Birim): KöylüDurumu {
  if (b.görev?.tür === "kurma") {
    return b.görev.aşama === "kuruyor" ? "kuruyor" : "temeleGidiyor";
  }
  if (b.görev?.tür === "bekleme") {
    return b.görev.aşama === "bekliyor" ? "boşta" : "alanaGidiyor";
  }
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
  return b.görev?.tür ?? "";
}

/**
 * Dokunmatik cihazlarda, kontroller hazır olana kadar bir bilgilendirme
 * gösterir. "Yine de bak" ile kapatılabilir; oyun arkada çalışmaya devam eder.
 */
export function mobilUyarısınıKur(): void {
  if (!dokunmatikMi()) return;
  const uyarı = öğe("mobil-uyarı");
  uyarı.hidden = false;
  öğe("mobil-yine-de").addEventListener("click", () => (uyarı.hidden = true));
}

/** Fareyle değil parmakla kullanılan bir cihaz mı? */
function dokunmatikMi(): boolean {
  return window.matchMedia("(hover: none) and (pointer: coarse)").matches;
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

// Tarayıcı depolaması gizli pencerede ya da kapalı çerezlerde hata atabilir;
// tercih kaybolursa oyun varsayılanla açılır.
function tercihOku(anahtar: string): string | null {
  try {
    return localStorage.getItem(anahtar);
  } catch {
    return null;
  }
}

function tercihYaz(anahtar: string, değer: string): void {
  try {
    localStorage.setItem(anahtar, değer);
  } catch {
    /* Tercih kaydedilemedi; önemli değil. */
  }
}
