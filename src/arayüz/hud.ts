import { ÜRETİM_SIRASI_SINIRI, type Bina } from "../binalar/bina";
import type { Birim, Takım } from "../birimler/birim";
import { BİRİM_BİLGİSİ } from "../birimler/birimBilgisi";
import { yeniTohum } from "../çekirdek/rastgele";
import { KAYNAK_MİKTARI, type KaroKonumu } from "../dünya/harita";
import { KAYNAĞIN_CİNSİ, KAYNAK_CİNSLERİ, type KaynakCinsi } from "../ekonomi/kaynak";
import { TAŞIMA_KAPASİTESİ } from "../ekonomi/toplama";
import type { Seçim } from "../girdi/seçimDenetleyici";
import type { Oyun } from "../oyun/oyun";
import type { Çevirmen, MetinAnahtarı } from "./çeviri";
import { KAYNAK_SİMGELERİ, KÖYLÜ_SİMGESİ, NÜFUS_SİMGESİ } from "./simgeler";

/** Arayüzün oyuna verdirebileceği komutlar. */
export interface HudEylemleri {
  boştakiniSeç(): void;
  köylüÜret(bina: Bina): void;
  üretimiİptalEt(bina: Bina, sıra: number): void;
}

/** Kontroller panelindeki satırlar: tuş (çevrilir ya da olduğu gibi yazılır) ve eylem. */
const KISAYOLLAR: readonly [MetinAnahtarı | { sabit: string }, MetinAnahtarı][] = [
  ["tuş.solTık", "eylem.seç"],
  ["tuş.sürükle", "eylem.kutu"],
  ["tuş.çiftTık", "eylem.çiftTık"],
  ["tuş.shift", "eylem.ekle"],
  ["tuş.sağTık", "eylem.sağTık"],
  [{ sabit: "K" }, "eylem.köylüÜret"],
  [{ sabit: "H" }, "eylem.obaSeç"],
  [{ sabit: "." }, "eylem.boştaki"],
  ["tuş.wasd", "eylem.kaydır"],
  ["tuş.qe", "eylem.döndür"],
  ["tuş.tekerlek", "eylem.yakınlaş"],
];

const UYARI_SÜRESİ = 2200;

type KöylüDurumu = "boşta" | "yürüyor" | "gidiyor" | "topluyor" | "taşıyor";

/** Ekranın üstündeki oyun bilgisi katmanı (HUD): kaynaklar, seçim, üretim, yardım. */
export class Hud {
  private readonly sayaçlar = new Map<KaynakCinsi | "nüfus", { değer: HTMLElement; son: string }>();
  private readonly boştakiDüğmesi: HTMLButtonElement;
  private readonly panel: HTMLElement;
  private readonly uyarı: HTMLElement;
  private panelİmzası = "";
  private ilerlemeÇubuğu: HTMLElement | null = null;
  private uyarıZamanlayıcısı = 0;
  private öncekiMiktarlar: Partial<Record<KaynakCinsi, number>> = {};

  constructor(
    private readonly çevirmen: Çevirmen,
    private readonly oyun: Oyun,
    private readonly eylemler: HudEylemleri,
  ) {
    this.panel = öğe("seçim-paneli");
    this.uyarı = öğe("uyarı");
    this.boştakiDüğmesi = öğe("boştakiler") as HTMLButtonElement;
    this.boştakiDüğmesi.addEventListener("click", () => eylemler.boştakiniSeç());

    for (const li of document.querySelectorAll<HTMLElement>(".sayaç")) {
      const cins = li.dataset["cins"] as KaynakCinsi | "nüfus";
      li.innerHTML = cins === "nüfus" ? NÜFUS_SİMGESİ : KAYNAK_SİMGELERİ[cins];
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

  /** Her karede çağrılır; yalnızca değişen yerlere dokunur. */
  güncelle(seçim: Seçim): void {
    const hazine = this.oyun.hazine(0);
    for (const cins of KAYNAK_CİNSLERİ) {
      const miktar = hazine.miktar(cins);
      const önceki = this.öncekiMiktarlar[cins];
      this.sayaçYaz(cins, this.çevirmen.sayı(miktar), önceki !== undefined && miktar > önceki);
      this.öncekiMiktarlar[cins] = miktar;
    }
    this.sayaçYaz("nüfus", `${this.oyun.nüfus(0)}/${this.oyun.nüfusSınırı(0)}`, false);

    const boştaki = this.oyun.boştakiKöylüler(0).length;
    const boştakiDeğeri = this.boştakiDüğmesi.querySelector(".değer")!;
    if (boştakiDeğeri.textContent !== String(boştaki)) boştakiDeğeri.textContent = String(boştaki);
    this.boştakiDüğmesi.classList.toggle("yok", boştaki === 0);

    this.paneliGüncelle(seçim);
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

  private sayaçYaz(cins: KaynakCinsi | "nüfus", yazı: string, arttı: boolean): void {
    const sayaç = this.sayaçlar.get(cins);
    if (!sayaç || sayaç.son === yazı) return;
    sayaç.değer.textContent = yazı;
    sayaç.son = yazı;
    if (arttı) sayaç.değer.classList.add("arttı");
  }

  private paneliGüncelle(seçim: Seçim): void {
    const imza = this.imza(seçim);
    if (imza !== this.panelİmzası) {
      this.panelİmzası = imza;
      this.ilerlemeÇubuğu = null;
      this.panel.replaceChildren(...this.panelİçeriği(seçim));
    }
    // İlerleme çubuğu her karede akar; paneli yeniden kurmaya gerek yok.
    const üretim = seçim.bina?.kuyruk[0];
    if (this.ilerlemeÇubuğu && üretim) {
      const oran = 1 - üretim.kalanSüre / üretim.toplamSüre;
      this.ilerlemeÇubuğu.style.transform = `scaleX(${oran.toFixed(3)})`;
    }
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
      const karşılar = this.oyun.hazine(0).karşılarMı(BİRİM_BİLGİSİ.köylü.maliyet);
      return `bina:${b.kimlik}:${b.kuyruk.length}:${b.bekliyor}:${karşılar}:${b.toplanmaNoktası !== null}`;
    }
    const birimler = [...seçim.birimler];
    if (birimler.length === 0) return "boş";
    if (birimler.length === 1) {
      const b = birimler[0]!;
      return `tek:${b.kimlik}:${köylüDurumu(b)}:${b.görev?.cins}:${b.taşınan?.cins}:${b.taşınan?.miktar}`;
    }
    return `çok:${birimler.length}:${JSON.stringify(this.işDağılımı(birimler))}`;
  }

  private panelİçeriği(seçim: Seçim): Node[] {
    if (seçim.kaynak) return this.kaynakPaneli(seçim.kaynak);
    if (seçim.bina) return this.obaPaneli(seçim.bina);
    const birimler = [...seçim.birimler];
    if (birimler.length === 0) return [yap("p", "panel-ipucu", this.çevirmen.metin("seçim.yok"))];
    if (birimler.length === 1) return this.tekKöylüPaneli(birimler[0]!);
    return this.köylüGrubuPaneli(birimler);
  }

  private tekKöylüPaneli(birim: Birim): Node[] {
    const durum = köylüDurumu(birim);
    const kaynak = birim.görev ? this.çevirmen.metin(`kaynakAdı.${birim.görev.cins}`) : "";
    const metinler: Record<KöylüDurumu, MetinAnahtarı> = {
      boşta: "durum.boşta",
      yürüyor: "durum.yürüyor",
      gidiyor: "durum.gidiyor",
      topluyor: "durum.topluyor",
      taşıyor: "durum.taşıyor",
    };
    const satır = yap("div", "panel-satır");
    satır.append(yap("span", "panel-durum", this.çevirmen.cümle(metinler[durum], { kaynak })));
    if (birim.taşınan && birim.taşınan.miktar > 0) {
      satır.append(
        this.rozet(
          KAYNAK_SİMGELERİ[birim.taşınan.cins],
          `${birim.taşınan.miktar}/${TAŞIMA_KAPASİTESİ}`,
        ),
      );
    }
    return [this.başlık(KÖYLÜ_SİMGESİ, this.çevirmen.metin("birim.köylü")), satır];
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
    if (dağılım.yürüyor)
      satır.append(this.rozet("", `${this.çevirmen.metin("durum.yürüyor")} ${dağılım.yürüyor}`));
    return [
      this.başlık(
        KÖYLÜ_SİMGESİ,
        this.çevirmen.metin("birim.köylüSayısı", { adet: birimler.length }),
      ),
      satır,
    ];
  }

  private işDağılımı(birimler: Birim[]): Record<KaynakCinsi | "boşta" | "yürüyor", number> {
    const dağılım = { yiyecek: 0, odun: 0, taş: 0, boşta: 0, yürüyor: 0 };
    for (const b of birimler) {
      if (b.görev) dağılım[b.görev.cins]++;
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
    return this.oyun.birimler.filter(
      (b) => b.takım === takım && b.görev?.kaynak.x === karo.x && b.görev.kaynak.z === karo.z,
    ).length;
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
    const karşılar = this.oyun.hazine(0).karşılarMı(bilgi.maliyet);

    const düğme = yap("button", "üret-düğmesi") as HTMLButtonElement;
    düğme.type = "button";
    düğme.classList.toggle("yetersiz", !karşılar);
    düğme.innerHTML = KÖYLÜ_SİMGESİ;
    düğme.append(yap("span", "üret-adı", this.çevirmen.metin("üret.köylü")));
    const bedel = yap("span", "bedel");
    bedel.innerHTML = KAYNAK_SİMGELERİ.yiyecek;
    bedel.append(String(bilgi.maliyet.yiyecek ?? 0));
    düğme.append(bedel, yap("kbd", "", "K"));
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
    return [this.başlık("", this.çevirmen.metin("bina.oba")), satır, not];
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
  if (b.görev) {
    if (b.görev.aşama === "topluyor") return "topluyor";
    if (b.görev.aşama === "bırakmayaGidiyor") return "taşıyor";
    return "gidiyor";
  }
  return b.hareketEdiyorMu ? "yürüyor" : "boşta";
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
