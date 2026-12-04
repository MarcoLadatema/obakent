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
  /** Düğmelerin en son yazılan yeri; piksel değişmedikçe DOM'a dokunulmaz. */
  private düğmeX = NaN;
  private düğmeY = NaN;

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
    kurulabilir: boolean,
  ): void {
    if (this.oynama.hidden !== yerleştiriliyor) this.oynama.hidden = yerleştiriliyor;
    if (!yerleştiriliyor && !this.yerleştirme.hidden) this.yerleştirme.hidden = true;
    if (this.temizle.disabled === seçimVar) this.temizle.disabled = !seçimVar;
    if (this.emir.disabled === emirVerilebilir) this.emir.disabled = !emirVerilebilir;
    if (this.kur.disabled === kurulabilir) this.kur.disabled = !kurulabilir;
    if (this.öncekiKip !== emirBekleniyor) {
      this.öncekiKip = emirBekleniyor;
      this.emir.setAttribute("aria-pressed", String(emirBekleniyor));
    }
  }

  /**
   * Kur ve vazgeç düğmelerini hayaletin sağına, ekran noktası (x, y)'ye koyar;
   * `null` gelirse gizler. Her karede çağrılır, yalnızca yer değişince yazar.
   */
  düğmeleriKonumla(x: number | null, y: number): void {
    if (x === null) {
      if (!this.yerleştirme.hidden) this.yerleştirme.hidden = true;
      return;
    }
    if (this.yerleştirme.hidden) this.yerleştirme.hidden = false;
    const kutuX = Math.round(x);
    const kutuY = Math.round(y);
    if (kutuX === this.düğmeX && kutuY === this.düğmeY) return;
    this.düğmeX = kutuX;
    this.düğmeY = kutuY;
    this.yerleştirme.style.transform = `translate(${kutuX}px, ${kutuY}px)`;
  }
}
