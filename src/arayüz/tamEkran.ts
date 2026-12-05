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
/** Klavye kilidi (Keyboard Lock): yalnızca Chrome ve Edge'de var. */
interface KlavyeKilidi {
  keyboard?: { lock?: (tuşlar: string[]) => Promise<void>; unlock?: () => void };
}

/**
 * Tam ekranda Esc'i oyuna bırakır. Tarayıcı normalde Esc'e basılınca tam
 * ekrandan çıkar; kilit açıkken kısa basış oyuna gider (iptal, duraklatma),
 * tam ekrandan çıkmak için Esc basılı tutulur. Kilit tam ekran dışında
 * çalışmaz; desteklenmeyen tarayıcıda Esc eskisi gibi tam ekrandan çıkarır.
 */
function escKilidiniGüncelle(): void {
  const klavye = (navigator as Navigator & KlavyeKilidi).keyboard;
  if (tamEkrandaMı()) klavye?.lock?.(["Escape"]).catch(() => undefined);
  else klavye?.unlock?.();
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
  const değişti = () => {
    yaz();
    escKilidiniGüncelle();
  };
  document.addEventListener("fullscreenchange", değişti);
  document.addEventListener("webkitfullscreenchange", değişti);
  yaz();
}
