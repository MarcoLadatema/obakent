import en from "./diller/en.json";
import tr from "./diller/tr.json";

export type Dil = "tr" | "en";
export type MetinAnahtarı = keyof typeof tr;

// İngilizce dosyada eksik ya da fazla anahtar varsa derleme burada durur.
const sözlükler: Record<Dil, Record<MetinAnahtarı, string>> = {
  tr,
  en: en satisfies Record<MetinAnahtarı, string>,
};

const DİL_ANAHTARI = "obakent.dil";

function dilMi(değer: string | null): değer is Dil {
  return değer === "tr" || değer === "en";
}

/**
 * Oyunun dilini belirler. Site oyunu `?dil=tr` ya da `?dil=en` ile açar ve
 * parametre önce gelir; yoksa oyuncunun ayarlardan seçtiği dil, o da yoksa
 * tarayıcının dili kullanılır (Türkçe değilse İngilizce).
 */
export function dilBelirle(
  adres: URL = new URL(window.location.href),
  kayıtlı: string | null = kayıtlıDil(),
  tarayıcıDili: string = navigator.language,
): Dil {
  const parametre = adres.searchParams.get("dil");
  if (dilMi(parametre)) return parametre;
  if (dilMi(kayıtlı)) return kayıtlı;
  return tarayıcıDili.toLowerCase().startsWith("tr") ? "tr" : "en";
}

function kayıtlıDil(): string | null {
  try {
    return localStorage.getItem(DİL_ANAHTARI);
  } catch {
    return null;
  }
}

/** Ayarlardan seçilen dili saklar ve adresteki parametreyi de ona çevirir. */
export function diliKaydet(dil: Dil): void {
  try {
    localStorage.setItem(DİL_ANAHTARI, dil);
  } catch {
    // Saklanamazsa adresteki parametre yine de dili taşır.
  }
  const adres = new URL(window.location.href);
  adres.searchParams.set("dil", dil);
  history.replaceState(null, "", adres);
}

export class Çevirmen {
  constructor(readonly dil: Dil) {}

  /** Metni döndürür; `{ad}` biçimindeki yer tutucuları değişkenlerle doldurur. */
  metin(anahtar: MetinAnahtarı, değişkenler: Record<string, string | number> = {}): string {
    return sözlükler[this.dil][anahtar].replace(/\{([\p{L}\p{N}_]+)\}/gu, (eşleşme, ad: string) =>
      ad in değişkenler ? String(değişkenler[ad]) : eşleşme,
    );
  }

  /**
   * `metin` gibi, ama ilk harfi büyütür. Yer tutucu cümle başına düştüğünde
   * küçük harfli kaynak adı ("odun topluyor") doğru yazılsın diye.
   */
  cümle(anahtar: MetinAnahtarı, değişkenler: Record<string, string | number> = {}): string {
    const yazı = this.metin(anahtar, değişkenler);
    return yazı.charAt(0).toLocaleUpperCase(this.dil) + yazı.slice(1);
  }

  /** Sayıyı dilin biçimiyle yazar. */
  sayı(değer: number): string {
    return Math.floor(değer).toLocaleString(this.dil);
  }

  /**
   * Sayfadaki `data-metin="anahtar"` taşıyan her öğenin metnini, `data-ipucu`
   * taşıyanın da ipucunu doldurur. Arayüz metinleri HTML'e gömülmez.
   */
  sayfayıÇevir(kök: ParentNode = document): void {
    document.documentElement.lang = this.dil;
    document.title = this.metin("sayfaBaşlığı");
    for (const öğe of kök.querySelectorAll<HTMLElement>("[data-metin]")) {
      const anahtar = öğe.dataset["metin"];
      if (this.anahtarMı(anahtar)) öğe.textContent = this.metin(anahtar);
    }
    for (const öğe of kök.querySelectorAll<HTMLElement>("[data-ipucu]")) {
      const anahtar = öğe.dataset["ipucu"];
      if (!this.anahtarMı(anahtar)) continue;
      öğe.title = this.metin(anahtar);
      öğe.setAttribute("aria-label", this.metin(anahtar));
    }
  }

  private anahtarMı(anahtar: string | undefined): anahtar is MetinAnahtarı {
    return anahtar !== undefined && anahtar in sözlükler[this.dil];
  }
}
