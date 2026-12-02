import type { Birim } from "../birimler/birim";
import { yeniTohum } from "../çekirdek/rastgele";
import type { Çevirmen } from "./çeviri";

/** Ekranın üstündeki oyun bilgisi katmanı (HUD): seçim, yardım, harita bilgisi. */
export class Hud {
  private readonly seçimBilgisi: HTMLElement;

  constructor(
    private readonly çevirmen: Çevirmen,
    tohum: number,
  ) {
    this.seçimBilgisi = öğe("seçim-bilgisi");
    öğe("harita-etiketi").textContent = çevirmen.metin("harita.etiket", { tohum });

    öğe("yeni-harita").addEventListener("click", () => {
      const adres = new URL(window.location.href);
      adres.searchParams.set("tohum", String(yeniTohum()));
      window.location.assign(adres);
    });

    // Yardım paneli: açık/kapalı tercihi bu tarayıcıda hatırlanır.
    const yardım = öğe("yardım");
    const düğme = öğe("yardım-düğmesi");
    const durumuUygula = (açık: boolean) => {
      yardım.classList.toggle("kapalı", !açık);
      düğme.textContent = çevirmen.metin(açık ? "yardım.gizle" : "yardım.göster");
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

    this.seçimGüncelle(new Set());
  }

  seçimGüncelle(seçililer: ReadonlySet<Birim>): void {
    const adet = seçililer.size;
    this.seçimBilgisi.textContent =
      adet === 0
        ? this.çevirmen.metin("seçim.yok")
        : adet === 1
          ? this.çevirmen.metin("seçim.tekKöylü")
          : this.çevirmen.metin("seçim.köylü", { adet });
    this.seçimBilgisi.classList.toggle("boş", adet === 0);
  }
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
