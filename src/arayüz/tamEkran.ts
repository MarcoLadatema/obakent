import type { Çevirmen } from "./çeviri";

/** Eski Safari sürümleri tam ekranı `webkit` önekiyle sunar. */
interface WebkitBelge {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}
interface WebkitÖğe {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

/** Tarayıcı sayfayı tam ekrana alabiliyor mu? iPhone'daki Safari alamaz. */
export function tamEkranDesteklenirMi(): boolean {
  const belge = document as Document & WebkitBelge;
  return Boolean(document.fullscreenEnabled || belge.webkitFullscreenEnabled);
}

function tamEkrandaMı(): boolean {
  const belge = document as Document & WebkitBelge;
  return Boolean(document.fullscreenElement ?? belge.webkitFullscreenElement);
}

async function değiştir(): Promise<void> {
  const belge = document as Document & WebkitBelge;
  const kök = document.documentElement as HTMLElement & WebkitÖğe;
  if (tamEkrandaMı()) {
    if (document.exitFullscreen) await document.exitFullscreen();
    else await belge.webkitExitFullscreen?.();
    return;
  }
  if (kök.requestFullscreen) await kök.requestFullscreen({ navigationUI: "hide" });
  else await kök.webkitRequestFullscreen?.();
}

/**
 * Menülerdeki tam ekran düğmeleri: basınca oyun tam ekrana geçer, yeniden
 * basınca çıkar. Yazı tam ekranın durumunu izler (Esc ya da tarayıcının kendi
 * düğmesiyle çıkılınca da güncellenir). Tarayıcı desteklemiyorsa düğmeler gizlenir.
 */
export function tamEkranDüğmeleriniKur(çevirmen: Çevirmen): void {
  const düğmeler = [...document.querySelectorAll<HTMLButtonElement>(".tam-ekran-düğmesi")];
  if (!tamEkranDesteklenirMi()) {
    for (const düğme of düğmeler) düğme.hidden = true;
    return;
  }
  const yaz = () => {
    const açık = tamEkrandaMı();
    for (const düğme of düğmeler) {
      düğme.textContent = çevirmen.metin(açık ? "menü.tamEkrandanÇık" : "menü.tamEkran");
      düğme.setAttribute("aria-pressed", String(açık));
    }
  };
  for (const düğme of düğmeler) {
    düğme.addEventListener("click", () => {
      // Tarayıcı izin vermezse (ör. çerçevede izin yoksa) oyun olduğu gibi kalır.
      değiştir().catch(() => undefined);
    });
  }
  document.addEventListener("fullscreenchange", yaz);
  document.addEventListener("webkitfullscreenchange", yaz);
  yaz();
}
