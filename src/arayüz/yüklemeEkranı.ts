/**
 * Açılıştaki yükleme ekranı. İlk hâli `index.html`'dedir ve paket inmeden görünür;
 * metni `sayfayıÇevir` dil dosyasından yazar. Bu sınıf yalnızca çubuğu ilerletir ve
 * ekranı kısa bir geçişle kaldırır.
 */
import type { Çevirmen } from "./çeviri";

export class YüklemeEkranı {
  private readonly kök = document.getElementById("yükleme");
  private readonly dolgu = document.getElementById("yükleme-dolgu");
  private readonly yüzde = document.getElementById("yükleme-yüzde");
  private sonYüzde = -1;

  constructor(private readonly çevirmen: Çevirmen) {}

  /** `oran` 0 ile 1 arasıdır; yalnızca görünen yüzde değişince DOM'a yazılır. */
  ilerle(oran: number): void {
    const yüzde = Math.round(Math.min(1, Math.max(0, oran)) * 100);
    if (yüzde === this.sonYüzde) return;
    this.sonYüzde = yüzde;
    if (this.dolgu) this.dolgu.style.width = `${yüzde}%`;
    if (this.yüzde) this.yüzde.textContent = this.çevirmen.metin("açılış.yüzde", { yüzde });
    this.kök?.setAttribute("aria-valuenow", String(yüzde));
  }

  /** Çubuğu doldurur, ekranı soldurup kaldırır. */
  kapat(): void {
    this.ilerle(1);
    const kök = this.kök;
    if (!kök) return;
    kök.classList.add("bitti");
    const kaldır = () => kök.remove();
    kök.addEventListener("transitionend", kaldır, { once: true });
    // Geçiş çalışmazsa (sekme arkadaysa) ekran yine de kalkar.
    setTimeout(kaldır, 600);
  }

  /** Hata durumunda ekranı hemen kaldırır. */
  static kaldır(): void {
    document.getElementById("yükleme")?.remove();
  }
}
