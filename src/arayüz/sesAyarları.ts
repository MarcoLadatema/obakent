import type { SesKanalı } from "../ses/sesListesi";
import type { SesSistemi } from "../ses/sesSistemi";
import type { Çevirmen } from "./çeviri";

/**
 * Kontroller panelindeki ses ayarları: efekt, müzik ve ortam sesi düzeyi ile
 * sesi kapatma düğmesi. Değişiklik hemen duyulur ve tarayıcıda saklanır.
 */
export class SesAyarlarıPaneli {
  private readonly kutu = document.querySelector<HTMLElement>(".ses-ayarları")!;
  private readonly kapat = document.querySelector<HTMLButtonElement>("#ses-kapat")!;

  constructor(
    private readonly çevirmen: Çevirmen,
    private readonly ses: SesSistemi,
  ) {
    for (const kanal of ["efekt", "müzik", "ortam"] as const) {
      const sürgü = document.querySelector<HTMLInputElement>(`#ses-${kanal}`)!;
      sürgü.value = String(Math.round(ses.ayarlar[kanal] * 100));
      sürgü.setAttribute("aria-label", çevirmen.metin(`ses.${kanal}`));
      sürgü.addEventListener("input", () => this.düzeyDeğişti(kanal, sürgü));
    }
    this.kapat.addEventListener("click", () => {
      this.ses.ayarla({ kapalı: !this.ses.ayarlar.kapalı });
      this.yaz();
    });
    this.yaz();
  }

  private düzeyDeğişti(kanal: SesKanalı, sürgü: HTMLInputElement): void {
    this.ses.ayarla({ [kanal]: Number(sürgü.value) / 100 });
    // Efekt düzeyi değişince nasıl duyulacağı hemen çalınır.
    if (kanal === "efekt") this.ses.çal("tık", 1, 0, false);
  }

  private yaz(): void {
    const kapalı = this.ses.ayarlar.kapalı;
    this.kapat.textContent = this.çevirmen.metin(kapalı ? "ses.aç" : "ses.kapat");
    this.kapat.setAttribute("aria-pressed", String(kapalı));
    this.kutu.classList.toggle("sessiz", kapalı);
  }
}
