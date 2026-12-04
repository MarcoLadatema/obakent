import type { Çevirmen, MetinAnahtarı } from "./çeviri";

/** Gizlenebilen paneller: küçük harita ve alttaki seçim paneli. */
export type GizlenenPanel = "harita" | "seçim";

const SAKLAMA_ANAHTARI = "obakent.gizliPaneller";

/**
 * Panelin köşesindeki küçültme düğmesi. Basınca panel küçülür (seçim paneli
 * yalnızca başlığını gösterir, küçük harita kapanıp yerinde bir düğme kalır);
 * tercih tarayıcıda saklanır.
 */
export class PanelDüğmesi {
  readonly düğme: HTMLButtonElement;
  private gizli: boolean;
  /** Durum değişince çağrılır (ör. uyarının yerini yeniden hesaplamak için). */
  değişince: (() => void) | null = null;

  constructor(
    ad: GizlenenPanel,
    private readonly panel: HTMLElement,
    private readonly çevirmen: Çevirmen,
    private readonly metinler: { gizle: MetinAnahtarı; göster: MetinAnahtarı },
  ) {
    this.gizli = gizliler().has(ad);
    this.düğme = document.createElement("button");
    this.düğme.type = "button";
    this.düğme.className = `panel-düğmesi panel-düğmesi-${ad}`;
    this.düğme.addEventListener("click", (o) => {
      // Tık panelin altındaki oyuna ya da küçük haritaya geçmesin.
      o.stopPropagation();
      this.gizli = !this.gizli;
      gizliYaz(ad, this.gizli);
      this.uygula();
      this.değişince?.();
    });
    this.uygula();
  }

  private uygula(): void {
    const anahtar = this.gizli ? this.metinler.göster : this.metinler.gizle;
    const yazı = this.çevirmen.metin(anahtar);
    this.düğme.title = yazı;
    this.düğme.setAttribute("aria-label", yazı);
    this.düğme.setAttribute("aria-expanded", String(!this.gizli));
    this.panel.classList.toggle("küçültülmüş", this.gizli);
    this.düğme.classList.toggle("kapalı", this.gizli);
  }
}

function gizliler(): Set<GizlenenPanel> {
  try {
    const kayıt: unknown = JSON.parse(localStorage.getItem(SAKLAMA_ANAHTARI) ?? "[]");
    return new Set(
      Array.isArray(kayıt)
        ? kayıt.filter((a): a is GizlenenPanel => a === "harita" || a === "seçim")
        : [],
    );
  } catch {
    return new Set();
  }
}

function gizliYaz(ad: GizlenenPanel, gizli: boolean): void {
  const küme = gizliler();
  if (gizli) küme.add(ad);
  else küme.delete(ad);
  try {
    localStorage.setItem(SAKLAMA_ANAHTARI, JSON.stringify([...küme]));
  } catch {
    // Saklanamazsa tercih yalnızca bu oturumda geçerli kalır.
  }
}
