interface MobilEylemler {
  obayaDön(): void;
  seçimTemizle(): void;
  emirKipiniDeğiştir(): void;
  yerleştirmeyiİptalEt(): void;
  kur(): void;
}

export class MobilKontroller {
  private readonly oynama = document.getElementById("mobil-oynama")!;
  private readonly yerleştirme = document.getElementById("mobil-yerleştirme")!;
  private readonly temizle = document.querySelector<HTMLButtonElement>("#mobil-temizle")!;
  private readonly emir = document.querySelector<HTMLButtonElement>("#mobil-emir")!;
  private readonly kur = document.querySelector<HTMLButtonElement>("#mobil-kur")!;
  private öncekiKip = false;

  constructor(eylemler: MobilEylemler) {
    this.temizle.addEventListener("click", eylemler.seçimTemizle);
    this.emir.addEventListener("click", eylemler.emirKipiniDeğiştir);
    this.kur.addEventListener("click", eylemler.kur);
    document.getElementById("mobil-oba")!.addEventListener("click", eylemler.obayaDön);
    document
      .getElementById("mobil-yerleştirme-iptal")!
      .addEventListener("click", eylemler.yerleştirmeyiİptalEt);

    const kök = document.documentElement;
    const dokunmatik = window.matchMedia("(hover: none) and (pointer: coarse)");
    if (dokunmatik.matches) kök.classList.add("dokunmatik");
    // Karma cihazlarda ilk parmak dokunuşuyla kontroller açılır.
    window.addEventListener(
      "pointerdown",
      (o) => {
        if (o.pointerType === "touch" && !kök.classList.contains("dokunmatik")) {
          kök.classList.add("dokunmatik");
        }
      },
      { capture: true },
    );
  }

  güncelle(
    seçimVar: boolean,
    emirVerilebilir: boolean,
    emirBekleniyor: boolean,
    yerleştiriliyor: boolean,
    yerSeçildi: boolean,
  ): void {
    if (this.oynama.hidden !== yerleştiriliyor) this.oynama.hidden = yerleştiriliyor;
    if (this.yerleştirme.hidden === yerleştiriliyor) this.yerleştirme.hidden = !yerleştiriliyor;
    if (this.temizle.disabled === seçimVar) this.temizle.disabled = !seçimVar;
    if (this.emir.disabled === emirVerilebilir) this.emir.disabled = !emirVerilebilir;
    if (this.kur.disabled === yerSeçildi) this.kur.disabled = !yerSeçildi;
    if (this.öncekiKip !== emirBekleniyor) {
      this.öncekiKip = emirBekleniyor;
      this.emir.setAttribute("aria-pressed", String(emirBekleniyor));
    }
  }
}
