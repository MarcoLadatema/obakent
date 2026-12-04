import { ARAYÜZ_BOYUTLARI, ayarlarıOku, ayarlarıYaz, type OyunAyarları } from "./ayarlar";
import { diliKaydet, type Çevirmen, type Dil } from "./çeviri";

/**
 * Ayarlar sayfasının görüntü, kamera ve dil bölümleri (ses bölümü
 * `SesAyarlarıPaneli`'ndedir). Her değişiklik hemen uygulanır ve saklanır.
 */
export class AyarlarPaneli {
  readonly ayarlar: OyunAyarları = ayarlarıOku();
  private readonly gölgeler = seçenekler("ayar-gölgeler");
  private readonly boyutlar = seçenekler("ayar-arayüz-boyutu");
  private readonly diller = seçenekler("ayar-dil");
  private readonly kameraHızı = document.getElementById("ayar-kamera-hızı") as HTMLInputElement;

  /**
   * @param uygula Ayarları oyuna uygular; açılışta ve her değişiklikte çağrılır.
   * @param dilDeğişti Dil seçilince çağrılır; `true` dönerse not gösterilmez (sayfa yenileniyordur).
   */
  constructor(
    private readonly çevirmen: Çevirmen,
    private readonly uygula: (ayarlar: OyunAyarları) => void,
    private readonly dilDeğişti: (dil: Dil) => boolean,
  ) {
    this.gölgeler.addEventListener("click", (o) => {
      const değer = seçilenDeğer(o);
      if (değer) this.değiştir({ gölgeler: değer === "açık" });
    });
    this.boyutlar.addEventListener("click", (o) => {
      const değer = seçilenDeğer(o);
      const boy = ARAYÜZ_BOYUTLARI[Number(değer)];
      if (boy !== undefined) this.değiştir({ arayüzBoyutu: boy });
    });
    this.kameraHızı.setAttribute("aria-label", çevirmen.metin("ayarlar.kaydırmaHızı"));
    this.kameraHızı.addEventListener("input", () =>
      this.değiştir({ kameraHızı: Number(this.kameraHızı.value) / 100 }),
    );
    this.diller.addEventListener("click", (o) => {
      const değer = seçilenDeğer(o);
      if ((değer !== "tr" && değer !== "en") || değer === this.çevirmen.dil) return;
      diliKaydet(değer);
      const yenileniyor = this.dilDeğişti(değer);
      document.getElementById("dil-notu")!.hidden = yenileniyor;
      seçiliYap(this.diller, değer);
    });
    this.yaz();
    this.uygula(this.ayarlar);
  }

  private değiştir(değişiklik: Partial<OyunAyarları>): void {
    Object.assign(this.ayarlar, değişiklik);
    ayarlarıYaz(this.ayarlar);
    this.yaz();
    this.uygula(this.ayarlar);
  }

  private yaz(): void {
    seçiliYap(this.gölgeler, this.ayarlar.gölgeler ? "açık" : "kapalı");
    seçiliYap(
      this.boyutlar,
      String(
        ARAYÜZ_BOYUTLARI.indexOf(this.ayarlar.arayüzBoyutu as (typeof ARAYÜZ_BOYUTLARI)[number]),
      ),
    );
    this.kameraHızı.value = String(Math.round(this.ayarlar.kameraHızı * 100));
    seçiliYap(this.diller, this.çevirmen.dil);
  }
}

function seçenekler(kimlik: string): HTMLElement {
  return document.getElementById(kimlik)!;
}

function seçilenDeğer(o: Event): string | undefined {
  const düğme = o.target instanceof Element ? o.target.closest("button") : null;
  return düğme?.dataset["değer"];
}

/** Seçenek grubunda yalnızca değeri eşleşen düğme basılı görünür. */
function seçiliYap(grup: HTMLElement, değer: string): void {
  for (const düğme of grup.querySelectorAll<HTMLButtonElement>("button")) {
    düğme.setAttribute("aria-pressed", String(düğme.dataset["değer"] === değer));
  }
}
