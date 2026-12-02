import { Group, Sprite, SpriteMaterial } from "three";
import type { Takım } from "../birimler/birim";

const ÇUBUK_YÜKSEKLİĞİ = 0.07;

const zeminMalzemesi = new SpriteMaterial({
  color: "#2a2a2a",
  transparent: true,
  opacity: 0.75,
  depthTest: false,
});
const dolguMalzemeleri: Record<Takım, SpriteMaterial> = {
  0: new SpriteMaterial({ color: "#5fd45f", depthTest: false }),
  1: new SpriteMaterial({ color: "#e8573f", depthTest: false }),
};

/** Hasar almış ya da seçili birimin, binanın üstündeki can çubuğu; hasar aldığından beri bu kadar görünür (saniye). */
export const ÇUBUK_GÖRÜNME_SÜRESİ = 4;

/**
 * Kameraya dönük iki parçalı can çubuğu. Malzemeler paylaşılır; çubuk
 * kurulduktan sonra yalnızca ölçek ve bağlantı noktası değişir.
 */
export class CanÇubuğu {
  readonly grup = new Group();
  private readonly dolgu: Sprite;
  private sonOran = -1;

  constructor(
    takım: Takım,
    private readonly genişlik: number,
  ) {
    const zemin = new Sprite(zeminMalzemesi);
    zemin.scale.set(genişlik + 0.04, ÇUBUK_YÜKSEKLİĞİ + 0.04, 1);
    zemin.renderOrder = 10;
    this.dolgu = new Sprite(dolguMalzemeleri[takım]);
    this.dolgu.renderOrder = 11;
    this.grup.add(zemin, this.dolgu);
    this.grup.visible = false;
  }

  /** Doluluk oranını yazar; değişmediyse dokunmaz. */
  ayarla(oran: number): void {
    const o = Math.max(0, Math.min(1, oran));
    if (o === this.sonOran) return;
    this.sonOran = o;
    this.dolgu.visible = o > 0;
    if (o === 0) return;
    // Dolgunun sol kenarı zeminin sol kenarına otursun diye bağlantı noktası kaydırılır
    // (ekran düzleminde çalışır, kamera dönse de hizalı kalır).
    this.dolgu.scale.set(this.genişlik * o, ÇUBUK_YÜKSEKLİĞİ, 1);
    this.dolgu.center.set(0.5 / o, 0.5);
  }
}
