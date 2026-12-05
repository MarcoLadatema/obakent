import { yeniTohum } from "../çekirdek/rastgele";
import { zorlukAdı, type Zorluk } from "../yapayZekâ/zorluk";

export type MenüSayfası = "ana" | "duraklatma" | "yeniMaç" | "ayarlar" | "nasıl";

const SAYFALAR: readonly MenüSayfası[] = ["ana", "duraklatma", "yeniMaç", "ayarlar", "nasıl"];
const ZORLUK_ANAHTARI = "obakent.zorluk";
const BEY_KURALI_ANAHTARI = "obakent.beyKuralı";
/** Sayfa yenilenince menü yerine maçı doğrudan başlatan tek kullanımlık işaret. */
const BAŞLAT_ANAHTARI = "obakent.başlat";
/** Sayfa yenilenince menünün açılacağı sayfa (başka harita, dil değişimi). */
const SAYFA_ANAHTARI = "obakent.menüSayfası";

export interface MenüEylemleri {
  /** Arkadaki haritada, sayfa yenilenmeden maçı başlatır. */
  maçıBaşlat(zorluk: Zorluk): void;
  /** Maç başladı ve henüz bitmedi mi? */
  maçSürüyor(): boolean;
}

/**
 * Açılışta ne olacağı: adreste `?zorluk=` varsa ya da "Başla" sayfayı yeni bir
 * haritayla yenilediyse maç hemen başlar; değilse menü açılır.
 */
export function açılışKararı():
  { tür: "başlat"; zorluk: Zorluk } | { tür: "menü"; sayfa: MenüSayfası } {
  // İki işaret de tek kullanımlıktır; hangisi kullanılırsa kullanılsın ikisi de silinir.
  const işaret = zorlukAdı(oturumdanAl(BAŞLAT_ANAHTARI));
  const sayfa = oturumdanAl(SAYFA_ANAHTARI);
  const adrestekiZorluk = zorlukAdı(new URL(window.location.href).searchParams.get("zorluk"));
  if (adrestekiZorluk) return { tür: "başlat", zorluk: adrestekiZorluk };
  if (işaret) return { tür: "başlat", zorluk: işaret };
  return { tür: "menü", sayfa: sayfa === "yeniMaç" || sayfa === "ayarlar" ? sayfa : "ana" };
}

/**
 * Ana menü, duraklatma menüsü ve alt sayfaları (yeni maç, ayarlar, nasıl
 * oynanır). Açıkken oyun durur; `main.ts` bunu `açık` ile sorar.
 *
 * Arkadaki harita oynanacak haritadır. Başka bir harita seçilince sayfa o
 * haritanın numarasıyla yenilenir; maç sürerken yeni maç da sayfayı yeniler.
 */
export class Menü {
  private readonly kök = sayfaÖğesi("menü");
  private readonly sayfalar = new Map<MenüSayfası, HTMLElement>();
  private şimdiki: MenüSayfası | null = null;
  /** Alt sayfadan "Geri" ile dönülecek sayfalar. */
  private readonly geçmiş: MenüSayfası[] = [];
  private zorluk: Zorluk = sonZorluk() ?? "normal";
  private readonly zorlukDüğmeleri: HTMLButtonElement[];
  private readonly haritaNumarası = sayfaÖğesi("harita-numarası") as HTMLInputElement;
  private readonly beyKuralıKutusu = sayfaÖğesi("bey-kuralı") as HTMLInputElement;
  private maçBaşladı = false;

  constructor(
    private readonly haritaTohumu: number,
    private readonly eylemler: MenüEylemleri,
  ) {
    for (const sayfa of SAYFALAR) {
      this.sayfalar.set(sayfa, this.kök.querySelector<HTMLElement>(`[data-sayfa="${sayfa}"]`)!);
    }
    this.kök.addEventListener("click", (o) => {
      const düğme = o.target instanceof Element ? o.target.closest("button") : null;
      if (!düğme) return;
      const git = düğme.dataset["git"];
      if (git) this.git(git as MenüSayfası);
      else if (düğme.dataset["eylem"] === "geri") this.geri();
      else if (düğme.dataset["eylem"] === "devam") this.kapat();
    });

    this.zorlukDüğmeleri = [...this.kök.querySelectorAll<HTMLButtonElement>("[data-zorluk]")];
    for (const düğme of this.zorlukDüğmeleri) {
      düğme.addEventListener("click", () => {
        this.zorluk = zorlukAdı(düğme.dataset["zorluk"] ?? null) ?? "normal";
        this.zorluklarıYaz();
      });
      // Çift tık seçip hemen başlatır.
      düğme.addEventListener("dblclick", () => this.başlat());
    }
    this.zorluklarıYaz();

    this.beyKuralıKutusu.checked = beyKuralı();
    this.beyKuralıKutusu.addEventListener("change", () => {
      saklamayaYaz(BEY_KURALI_ANAHTARI, this.beyKuralıKutusu.checked ? "1" : "0");
    });

    this.haritaNumarası.addEventListener("input", () => {
      this.haritaNumarası.value = this.haritaNumarası.value.replace(/\D/gu, "");
    });
    this.haritaNumarası.addEventListener("keydown", (o) => {
      if (o.key === "Enter") this.başlat();
    });
    sayfaÖğesi("başka-harita").addEventListener("click", () => {
      // Yeni harita arkada görünsün diye sayfa yenilenir ve bu sayfaya dönülür.
      oturumaYaz(SAYFA_ANAHTARI, "yeniMaç");
      haritayıAç(yeniTohum());
    });
    sayfaÖğesi("maçı-başlat").addEventListener("click", () => this.başlat());
    this.anaMenüSınıfı();
  }

  /** Maç başlamadan oyunun panelleri gizlidir; arkada yalnızca harita görünür. */
  private anaMenüSınıfı(): void {
    document.documentElement.classList.toggle("ana-menüde", !this.maçBaşladı);
  }

  get açık(): boolean {
    return this.şimdiki !== null;
  }

  /** Menüyü bir sayfada açar; geçmiş temizlenir. */
  aç(sayfa: MenüSayfası): void {
    this.geçmiş.length = 0;
    this.göster(sayfa);
  }

  /**
   * Esc ve Geri: alt sayfadan bir önceki sayfaya döner. Geçmiş boşsa maç
   * sürüyorken oyuna, maç başlamadıysa ana menüye döner (sayfa yenilenip
   * doğrudan bir alt sayfada açıldığında geçmiş boştur). Ana menüde bir şey yapmaz.
   */
  geri(): void {
    const önceki = this.geçmiş.pop();
    if (önceki) this.göster(önceki);
    else if (this.maçBaşladı) this.kapat();
    else if (this.şimdiki !== "ana") this.göster("ana");
  }

  kapat(): void {
    if (!this.maçBaşladı) return;
    this.şimdiki = null;
    this.kök.hidden = true;
    // Gizlenen düğmede odak kalmasın; klavye yeniden oyuna gider.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  /** Menü dışından (adres parametresiyle) başlayan maç için. */
  maçBaşlatıldı(): void {
    this.maçBaşladı = true;
    this.anaMenüSınıfı();
  }

  private git(sayfa: MenüSayfası): void {
    if (this.şimdiki) this.geçmiş.push(this.şimdiki);
    this.göster(sayfa);
  }

  private göster(sayfa: MenüSayfası): void {
    this.şimdiki = sayfa;
    for (const [ad, öğe] of this.sayfalar) öğe.hidden = ad !== sayfa;
    this.kök.hidden = false;
    if (sayfa === "yeniMaç") this.yeniMaçıHazırla();
    // Klavyeyle gezilebilsin: sayfanın ana düğmesi odaklanır.
    const hedef =
      this.sayfalar.get(sayfa)!.querySelector<HTMLElement>("button.birincil") ??
      this.sayfalar.get(sayfa)!.querySelector<HTMLElement>("button");
    hedef?.focus({ preventScroll: true });
  }

  private yeniMaçıHazırla(): void {
    // Maç başlamadıysa arkadaki harita oynanır; başladıysa varsayılan yeni bir haritadır.
    this.haritaNumarası.value = String(this.maçBaşladı ? yeniTohum() : this.haritaTohumu);
    sayfaÖğesi("harita-notu").hidden = this.maçBaşladı;
    sayfaÖğesi("maç-biter-notu").hidden = !this.eylemler.maçSürüyor();
  }

  private zorluklarıYaz(): void {
    for (const düğme of this.zorlukDüğmeleri) {
      const seçili = düğme.dataset["zorluk"] === this.zorluk;
      düğme.classList.toggle("seçili", seçili);
      düğme.setAttribute("aria-pressed", String(seçili));
    }
  }

  private başlat(): void {
    saklamayaYaz(ZORLUK_ANAHTARI, this.zorluk);
    const yazılan = this.haritaNumarası.value;
    const tohum = /^\d{1,9}$/u.test(yazılan) ? Number(yazılan) : yeniTohum();
    if (!this.maçBaşladı && tohum === this.haritaTohumu) {
      this.maçBaşladı = true;
      this.anaMenüSınıfı();
      this.kapat();
      this.eylemler.maçıBaşlat(this.zorluk);
      return;
    }
    // Başka harita ya da maç sürerken yeni maç: sayfa yenilenir, maç hemen başlar.
    oturumaYaz(BAŞLAT_ANAHTARI, this.zorluk);
    haritayıAç(tohum);
  }
}

/** Sayfa yenilenince menünün aynı sayfada açılması için (dil değişimi). */
export function yenilenenSayfayıAyarla(sayfa: MenüSayfası): void {
  oturumaYaz(SAYFA_ANAHTARI, sayfa);
}

/** Aynı sayfayı verilen harita numarasıyla yeniden açar. */
function haritayıAç(tohum: number): void {
  const adres = new URL(window.location.href);
  adres.searchParams.set("tohum", String(tohum));
  adres.searchParams.delete("zorluk");
  window.location.assign(adres);
}

function sayfaÖğesi(kimlik: string): HTMLElement {
  const öğe = document.getElementById(kimlik);
  if (!öğe) throw new Error(`#${kimlik} öğesi sayfada yok.`);
  return öğe;
}

/** "Bey ölürse kaybet" seçeneği; son seçim tarayıcıda hatırlanır, varsayılan açıktır. */
export function beyKuralı(): boolean {
  try {
    return localStorage.getItem(BEY_KURALI_ANAHTARI) !== "0";
  } catch {
    return true;
  }
}

function sonZorluk(): Zorluk | null {
  try {
    return zorlukAdı(localStorage.getItem(ZORLUK_ANAHTARI));
  } catch {
    return null;
  }
}

function saklamayaYaz(anahtar: string, değer: string): void {
  try {
    localStorage.setItem(anahtar, değer);
  } catch {
    // Gizli pencerede saklama kapalı olabilir; seçim yalnızca bu maç için geçerli kalır.
  }
}

/** Oturum deposundaki tek kullanımlık değeri okur ve siler. */
function oturumdanAl(anahtar: string): string | null {
  try {
    const değer = sessionStorage.getItem(anahtar);
    sessionStorage.removeItem(anahtar);
    return değer;
  } catch {
    return null;
  }
}

function oturumaYaz(anahtar: string, değer: string): void {
  try {
    sessionStorage.setItem(anahtar, değer);
  } catch {
    // Saklanamazsa sayfa yenilenince ana menü açılır; oyuncu yeniden seçer.
  }
}
