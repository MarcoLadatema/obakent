import en from "./diller/en.json";
import tr from "./diller/tr.json";

export type Dil = "tr" | "en";
export type MetinAnahtarı = keyof typeof tr;

// İngilizce dosyada eksik ya da fazla anahtar varsa derleme burada durur.
const sözlükler: Record<Dil, Record<MetinAnahtarı, string>> = {
  tr,
  en: en satisfies Record<MetinAnahtarı, string>,
};

/**
 * Oyunun dilini belirler. Site oyunu `?dil=tr` ya da `?dil=en` ile açar;
 * parametre yoksa tarayıcının dili kullanılır, o da Türkçe değilse İngilizce.
 */
export function dilBelirle(adres: URL = new URL(window.location.href)): Dil {
  const parametre = adres.searchParams.get("dil");
  if (parametre === "tr" || parametre === "en") return parametre;
  return navigator.language.toLowerCase().startsWith("tr") ? "tr" : "en";
}

export class Çevirmen {
  constructor(readonly dil: Dil) {}

  /** Metni döndürür; `{ad}` biçimindeki yer tutucuları değişkenlerle doldurur. */
  metin(anahtar: MetinAnahtarı, değişkenler: Record<string, string | number> = {}): string {
    return sözlükler[this.dil][anahtar].replace(/\{(\w+)\}/gu, (eşleşme, ad: string) =>
      ad in değişkenler ? String(değişkenler[ad]) : eşleşme,
    );
  }

  /**
   * Sayfadaki `data-metin="anahtar"` taşıyan her öğenin metnini doldurur.
   * Arayüz metinleri HTML'e gömülmez; tek kaynak dil dosyalarıdır.
   */
  sayfayıÇevir(kök: ParentNode = document): void {
    document.documentElement.lang = this.dil;
    document.title = this.metin("sayfaBaşlığı");
    for (const öğe of kök.querySelectorAll<HTMLElement>("[data-metin]")) {
      const anahtar = öğe.dataset["metin"];
      if (anahtar && anahtar in sözlükler[this.dil]) {
        öğe.textContent = this.metin(anahtar as MetinAnahtarı);
      }
    }
  }
}
