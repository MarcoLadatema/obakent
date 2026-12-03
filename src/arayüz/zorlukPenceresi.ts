import { zorlukAdı, type Zorluk } from "../yapayZekâ/zorluk";

const SAKLAMA_ANAHTARI = "obakent.zorluk";

/**
 * Maç başında zorluğu sorar. Adreste `?zorluk=` varsa pencere açılmaz.
 * Son seçim tarayıcıda hatırlanır ve pencerede seçili gelir.
 */
export function zorlukSor(): Promise<Zorluk> {
  const adrestekiZorluk = zorlukAdı(new URL(window.location.href).searchParams.get("zorluk"));
  if (adrestekiZorluk) return Promise.resolve(adrestekiZorluk);

  const pencere = document.getElementById("zorluk-penceresi");
  if (!pencere) return Promise.resolve("normal");
  const son = sonSeçim() ?? "normal";
  const düğmeler = [...pencere.querySelectorAll<HTMLButtonElement>("[data-zorluk]")];
  pencere.hidden = false;
  düğmeler.find((d) => d.dataset["zorluk"] === son)?.focus();

  return new Promise((çöz) => {
    for (const düğme of düğmeler) {
      düğme.classList.toggle("seçili", düğme.dataset["zorluk"] === son);
      düğme.addEventListener("click", () => {
        const zorluk = zorlukAdı(düğme.dataset["zorluk"] ?? null) ?? "normal";
        saklamayaYaz(zorluk);
        pencere.hidden = true;
        çöz(zorluk);
      });
    }
  });
}

function sonSeçim(): Zorluk | null {
  try {
    return zorlukAdı(localStorage.getItem(SAKLAMA_ANAHTARI));
  } catch {
    return null;
  }
}

function saklamayaYaz(zorluk: Zorluk): void {
  try {
    localStorage.setItem(SAKLAMA_ANAHTARI, zorluk);
  } catch {
    // Gizli pencerede saklama kapalı olabilir; seçim yalnızca bu maç için geçerli kalır.
  }
}
