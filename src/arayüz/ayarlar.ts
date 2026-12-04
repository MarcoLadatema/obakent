/**
 * Oyuncunun görüntü ve kontrol tercihleri. Ses ayarları ses sisteminde ayrıca
 * saklanır. Tercihler tarayıcıda `obakent.ayarlar` anahtarıyla JSON olarak durur;
 * bozuk ya da eksik kayıt varsayılanlarla tamamlanır.
 */
export interface OyunAyarları {
  /** Klavye ve ekran kenarıyla kaydırma hızının çarpanı. */
  kameraHızı: number;
  /** Arayüz panellerinin büyüklüğü (1 olağan boy). */
  arayüzBoyutu: number;
  /** Güneş gölgeleri; kapatmak zayıf cihazlarda kare hızını artırır. */
  gölgeler: boolean;
}

export const VARSAYILAN_AYARLAR: Readonly<OyunAyarları> = {
  kameraHızı: 1,
  arayüzBoyutu: 1,
  gölgeler: true,
};

export const KAMERA_HIZI_ARALIĞI = { en: 0.5, çok: 2 } as const;
/** Arayüz boyutunun seçenekleri: küçük, olağan, büyük, çok büyük. */
export const ARAYÜZ_BOYUTLARI = [0.85, 1, 1.15, 1.3] as const;

const SAKLAMA_ANAHTARI = "obakent.ayarlar";

/** Saklanan kaydı okunur ayara çevirir; aralık dışı ya da yanlış türdeki değer varsayılana döner. */
export function ayarlarıÇöz(kayıt: string | null): OyunAyarları {
  const ayarlar = { ...VARSAYILAN_AYARLAR };
  if (!kayıt) return ayarlar;
  let veri: unknown;
  try {
    veri = JSON.parse(kayıt);
  } catch {
    return ayarlar;
  }
  if (typeof veri !== "object" || veri === null) return ayarlar;
  const { kameraHızı, arayüzBoyutu, gölgeler } = veri as Record<string, unknown>;
  if (typeof kameraHızı === "number" && Number.isFinite(kameraHızı)) {
    ayarlar.kameraHızı = Math.min(
      KAMERA_HIZI_ARALIĞI.çok,
      Math.max(KAMERA_HIZI_ARALIĞI.en, kameraHızı),
    );
  }
  if (typeof arayüzBoyutu === "number") {
    // Yalnızca seçeneklerden biri kabul edilir; en yakını seçilir.
    let enYakın: number = ARAYÜZ_BOYUTLARI[1];
    for (const boy of ARAYÜZ_BOYUTLARI) {
      if (Math.abs(boy - arayüzBoyutu) < Math.abs(enYakın - arayüzBoyutu)) enYakın = boy;
    }
    ayarlar.arayüzBoyutu = enYakın;
  }
  if (typeof gölgeler === "boolean") ayarlar.gölgeler = gölgeler;
  return ayarlar;
}

export function ayarlarıOku(): OyunAyarları {
  try {
    return ayarlarıÇöz(localStorage.getItem(SAKLAMA_ANAHTARI));
  } catch {
    return { ...VARSAYILAN_AYARLAR };
  }
}

export function ayarlarıYaz(ayarlar: OyunAyarları): void {
  try {
    localStorage.setItem(SAKLAMA_ANAHTARI, JSON.stringify(ayarlar));
  } catch {
    // Gizli pencerede saklama kapalı olabilir; ayar yalnızca bu oturumda geçerli kalır.
  }
}
