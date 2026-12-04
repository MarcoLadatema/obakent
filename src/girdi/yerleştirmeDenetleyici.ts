import { BİNA_BİLGİSİ, type Bina, type BinaTürü } from "../binalar/bina";
import type { KurmaSonucu, Oyun, TaşımaSonucu } from "../oyun/oyun";
import type { YerleştirmeHayaleti } from "../sahne/yerleştirmeHayaleti";
import type { SeçimDenetleyici } from "./seçimDenetleyici";

/** Binanın sol alt karosu. */
interface Alan {
  x: number;
  z: number;
}

/**
 * Bina yerleştirme kipi. Hayalet her zaman ızgaraya oturur.
 *
 * Fare: hayalet imleci izler. İlk sol tık hayaleti o yere sabitler; sabit
 * hayaletin üstüne bir kez daha tıklamak temeli koyar, başka bir yere tıklamak
 * hayaleti oraya taşır. Shift ile tık beklemeden kurar ve kip açık kalır.
 * Sağ tık ya da Escape vazgeçer. Fare olayları seçimden önce yakalanır.
 *
 * Dokunmatik: kip açılınca hayalet ekranın ortasına sabitlenir. Hayaleti
 * parmakla sürüklemek onu taşır, başka bir yere dokunmak onu oraya koyar.
 * Temeli hayaletin yanındaki "Kur" düğmesi koyar.
 *
 * Taşıma: `taşımayaBaşla` aynı kipi taşınan binanın türüyle açar. Köylü
 * seçimi gerekmez; kurulunca temel yerine `Oyun.taşı` çağrılır.
 *
 * Kurulamayan yerde nedeni `bildir` ile söylenir.
 */
export class YerleştirmeDenetleyici {
  private tür: BinaTürü | null = null;
  /** Taşınan bina; boşsa yeni bina kuruluyordur. */
  private taşınanBina: Bina | null = null;
  private fare: { x: number; y: number } | null = null;
  /** Sabitlenen yer; boşsa hayalet imleci izler. */
  private sabit: Alan | null = null;
  /** İmleci izleyen hayaletin yeri; her karede yeni nesne oluşturmadan yeniden yazılır. */
  private readonly geçiciAlan: Alan = { x: 0, z: 0 };

  constructor(
    private readonly tuval: HTMLCanvasElement,
    private readonly oyun: Oyun,
    private readonly seçim: SeçimDenetleyici,
    private readonly hayalet: YerleştirmeHayaleti,
    private readonly bildir: (sonuç: Exclude<KurmaSonucu | TaşımaSonucu, "uygun">) => void,
    private readonly dokunmatikMi: () => boolean,
  ) {
    // Yakalama evresinde dinlenir ki seçim denetleyicisinden önce çalışsın.
    tuval.addEventListener("pointerdown", (o) => this.basıldı(o), { capture: true });
    tuval.addEventListener("pointermove", (o) => {
      if (o.pointerType === "touch") return;
      this.fare = { x: o.clientX, y: o.clientY };
    });
    tuval.addEventListener("pointerleave", (o) => {
      if (o.pointerType !== "touch") this.fare = null;
    });
  }

  /** Yerleştirilen bina; kip kapalıysa `null`. */
  get yerleştirilen(): BinaTürü | null {
    return this.tür;
  }

  /** Hayaletin sabitlendiği alan; dokunmatik düğmeler bunun yanında durur. */
  get sabitAlan(): Readonly<Alan> | null {
    return this.sabit;
  }

  /** Taşınan bina; kip kapalıysa ya da yeni bina kuruluyorsa `null`. */
  get taşınan(): Bina | null {
    return this.taşınanBina;
  }

  başla(tür: BinaTürü): void {
    this.tür = tür;
    this.taşınanBina = null;
    this.sabit = null;
    // Dokunmatikte imleç yoktur: hayalet ekranın ortasındaki karoya konur.
    if (this.dokunmatikMi()) {
      const kutu = this.tuval.getBoundingClientRect();
      this.sabit = this.alan(kutu.left + kutu.width / 2, kutu.top + kutu.height / 2);
    }
  }

  /** Bitmiş binanın yeni yerini seçme kipini açar. */
  taşımayaBaşla(bina: Bina): void {
    this.başla(bina.tür);
    this.taşınanBina = bina;
  }

  vazgeç(): void {
    this.tür = null;
    this.taşınanBina = null;
    this.sabit = null;
    this.hayalet.gizle();
  }

  /** Dokunuş: hayaleti oraya taşır, kurmaz. */
  dokunulanYereTaşı(x: number, y: number): void {
    if (!this.tür) return;
    const alan = this.alan(x, y);
    if (!alan) return;
    this.sabit = alan;
    const sonuç = this.oyun.yerleşimDenetle(this.tür, 0, alan.x, alan.z);
    if (sonuç !== "uygun") this.bildir(sonuç);
  }

  /** Parmak hayaletin üstünde mi? Öyleyse sürükleme hayaleti taşır, kamerayı değil. */
  hayaletinÜstündeMi(x: number, y: number): boolean {
    if (!this.tür || !this.sabit) return false;
    const nokta = this.seçim.zemindekiNokta(x, y);
    if (!nokta) return false;
    const boyut = BİNA_BİLGİSİ[this.tür].boyut;
    // Parmak kalın olduğu için hayaletin çevresinde bir karoluk pay tanınır.
    const pay = 1;
    return (
      nokta.x >= this.sabit.x - pay &&
      nokta.z >= this.sabit.z - pay &&
      nokta.x <= this.sabit.x + boyut + pay &&
      nokta.z <= this.sabit.z + boyut + pay
    );
  }

  /** Parmakla sürüklenen hayaleti ızgarada taşır; uyarı vermez. */
  sürükleyerekTaşı(x: number, y: number): void {
    if (!this.tür) return;
    const alan = this.alan(x, y);
    if (alan) this.sabit = alan;
  }

  /** Dokunmatik "Kur" düğmesi: sabit yere temeli koyar. */
  sabitYereKur(): void {
    if (this.sabit) this.kur(this.sabit, false);
  }

  /** Her karede hayaleti yerine koyar ve rengini yerin uygunluğuna göre ayarlar. */
  güncelle(): void {
    if (!this.tür) return;
    // Köylüler başka bir şeyle değiştirildiyse kip kapanır; taşımada taşınan
    // bina yıkıldıysa ya da artık seçili değilse.
    if (!this.sürdürülebilirMi()) {
      this.vazgeç();
      return;
    }
    const alan = this.sabit ?? (this.fare && this.alan(this.fare.x, this.fare.y, this.geçiciAlan));
    if (!alan) {
      this.hayalet.gizle();
      return;
    }
    const uygun = this.oyun.yerleşimDenetle(this.tür, 0, alan.x, alan.z) === "uygun";
    this.hayalet.göster(this.tür, alan.x, alan.z, uygun, this.sabit !== null);
  }

  private basıldı(o: PointerEvent): void {
    // Orta tuş kameraya kalır: yerleştirirken de harita sürüklenerek kaydırılır.
    if (!this.tür || o.pointerType === "touch" || o.button === 1) return;
    o.stopImmediatePropagation();
    o.preventDefault();
    if (o.button === 2) {
      this.vazgeç();
      return;
    }
    if (o.button !== 0) return;
    this.fare = { x: o.clientX, y: o.clientY };
    const alan = this.alan(o.clientX, o.clientY);
    if (!alan) return;
    if (o.shiftKey) {
      this.kur(alan, true);
      return;
    }
    // Sabit hayaletin üstüne ikinci tık onaydır; başka yere tık hayaleti taşır.
    if (this.sabit && this.hayaletinÜstündeMiNokta(o.clientX, o.clientY)) {
      this.kur(this.sabit, false);
      return;
    }
    this.sabit = alan;
    const sonuç = this.oyun.yerleşimDenetle(this.tür, 0, alan.x, alan.z);
    if (sonuç !== "uygun") this.bildir(sonuç);
  }

  /** Fare için pay tanınmaz: tık sabit binanın kapladığı karolardan birine düşmeli. */
  private hayaletinÜstündeMiNokta(x: number, y: number): boolean {
    if (!this.tür || !this.sabit) return false;
    const nokta = this.seçim.zemindekiNokta(x, y);
    if (!nokta) return false;
    const boyut = BİNA_BİLGİSİ[this.tür].boyut;
    return (
      nokta.x >= this.sabit.x &&
      nokta.z >= this.sabit.z &&
      nokta.x < this.sabit.x + boyut &&
      nokta.z < this.sabit.z + boyut
    );
  }

  private sürdürülebilirMi(): boolean {
    const taşınan = this.taşınanBina;
    if (!taşınan) return this.köylüVarMı();
    return !taşınan.kaldırıldı && !taşınan.sökülüyor && this.seçim.seçim.bina === taşınan;
  }

  private kur(alan: Alan, sürdür: boolean): void {
    if (!this.tür || !this.sürdürülebilirMi()) return;
    if (this.taşınanBina) {
      const sonuç = this.oyun.taşı(this.taşınanBina, alan.x, alan.z);
      if (sonuç === "uygun") this.vazgeç();
      else this.bildir(sonuç);
      return;
    }
    const sonuç = this.oyun.temelKoy(this.tür, 0, alan.x, alan.z, this.köylüler());
    if (sonuç !== "uygun") {
      this.bildir(sonuç);
      return;
    }
    if (sürdür) this.sabit = null;
    else this.vazgeç();
  }

  /**
   * İmlecin altına ortalanmış binanın ızgaradaki sol alt karosu. `hedef`
   * verilirse yeni nesne oluşturmadan ona yazılır (her karede çağrılır).
   */
  private alan(x: number, y: number, hedef?: Alan): Alan | null {
    if (!this.tür) return null;
    const nokta = this.seçim.zemindekiNokta(x, y);
    if (!nokta) return null;
    const boyut = BİNA_BİLGİSİ[this.tür].boyut;
    const { genişlik, derinlik } = this.oyun.harita;
    // Hayalet harita kenarında içeride tutulur; dışarı taşmaz.
    const sınırla = (değer: number, üst: number) => Math.min(Math.max(değer, 0), üst);
    const sonuç = hedef ?? { x: 0, z: 0 };
    sonuç.x = sınırla(Math.floor(nokta.x - boyut / 2 + 0.5), genişlik - boyut);
    sonuç.z = sınırla(Math.floor(nokta.z - boyut / 2 + 0.5), derinlik - boyut);
    return sonuç;
  }

  /** Her karede çağrılır; liste açmadan bakar. */
  private köylüVarMı(): boolean {
    for (const b of this.seçim.seçim.birimler) if (b.tür === "köylü" && b.takım === 0) return true;
    return false;
  }

  private köylüler() {
    return [...this.seçim.seçim.birimler].filter((b) => b.tür === "köylü" && b.takım === 0);
  }
}
