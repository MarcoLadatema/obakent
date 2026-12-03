import type { Bina } from "../binalar/bina";
import { BİRİM_YARIÇAPI, type Birim, type DünyaNoktası } from "../birimler/birim";
import { hasarHesapla, savaşçıMı } from "../birimler/birimBilgisi";
import { Geçit } from "../dünya/geçit";
import type { Harita } from "../dünya/harita";
import { Köy } from "../köyler/köy";
import { yolBul, yolBulEnYakına, yolBütçesiVarMı } from "../yolBulma/aYıldız";

/** Boştaki askerin ve hedefi ölen birimin düşman aradığı yarıçap (karo). */
export const GÖRÜŞ = 6;
/** Kendiliğinden başlayan kovalamanın başlangıç noktasından en fazla uzaklığı (karo). */
export const KOVALAMA_SINIRI = 10;
/** Boştaki asker bu aralıkla çevresine bakar (saniye). */
const TARAMA_ARALIĞI = 0.5;
/** Hareket eden hedefe yol en sık bu aralıkla yeniden aranır (saniye). */
const YOL_YENİLEME = 0.6;
/** Hedef, yolun gittiği karodan bu kadar uzaklaşınca yol yeniden aranır (karo). */
const HEDEF_KAYMASI = 1.5;

/** Vuran taraf: asker, ok atan bina ya da köyün kulesi. */
export type Saldıran = Birim | Bina | Köy;
/**
 * Saldırılabilen şey: düşman birimi, düşman binası, rakibin kurduğu ahşap
 * köprü ya da kendi tarafının olmayan köy.
 */
export type SaldırıHedefi = Birim | Bina | Geçit | Köy;

export interface SaldırıGörevi {
  tür: "saldırı";
  hedef: SaldırıHedefi;
  aşama: "yaklaşıyor" | "vuruyor";
  /** Saldırı oyuncunun komutuyla değil, düşman görülünce kendiliğinden başladı. */
  kendiliğinden: boolean;
  /** Kendiliğinden saldırıda kovalamanın başladığı yer; birim buraya döner. */
  başlangıç: DünyaNoktası;
  /** Yolun en son arandığı hedef konumu. */
  yolHedefi: DünyaNoktası | null;
  yenileme: number;
  /** Toplama ve kurmadaki duruş yeriyle aynı alan; saldırıda kullanılmaz. */
  yer: null;
}

/** Savaş mantığının oyundan ihtiyaç duyduğu her şey. Hasarın sonucunu oyun uygular. */
export interface SavaşOrtamı {
  readonly harita: Harita;
  readonly birimler: readonly Birim[];
  readonly binalar: readonly Bina[];
  birimeHasar(saldıran: Saldıran, hedef: Birim, miktar: number): void;
  binayaHasar(saldıran: Birim, hedef: Bina, miktar: number): void;
  köprüyeHasar(saldıran: Birim, hedef: Geçit, miktar: number): void;
  köyeHasar(saldıran: Birim, hedef: Köy, miktar: number): void;
  /** Görünüm için bir ok ya da mancınık taşı uçuşu. */
  atışEkle(x1: number, z1: number, x2: number, z2: number, taş: boolean): void;
}

export function birimMi(hedef: SaldırıHedefi): hedef is Birim {
  return "canlı" in hedef;
}

export function hedefAyaktaMı(hedef: SaldırıHedefi): boolean {
  if (birimMi(hedef)) return hedef.canlı;
  if (hedef instanceof Köy) return !hedef.teslim;
  return hedef instanceof Geçit ? hedef.yıkılabilir : !hedef.kaldırıldı;
}

/** Birimden hedefe, gövdeler arası boşluk (karo). */
export function hedefeUzaklık(birim: Birim, hedef: SaldırıHedefi): number {
  if (birimMi(hedef)) {
    return Math.hypot(hedef.x - birim.x, hedef.z - birim.z) - 2 * BİRİM_YARIÇAPI;
  }
  return hedef.uzaklık(birim) - BİRİM_YARIÇAPI;
}

/**
 * Birimi bir düşmana saldırtır. Hedef kendi tarafındansa ya da ayakta değilse
 * `false` döner. Köprüye ve köye yalnızca askerler saldırır.
 */
export function saldırıyaBaşlat(
  birim: Birim,
  hedef: SaldırıHedefi,
  kendiliğinden = false,
): boolean {
  if (hedef.takım === birim.takım || !hedefAyaktaMı(hedef) || hedef === birim) return false;
  if (birim.bilgi.saldırmaz) return false;
  if ((hedef instanceof Geçit || hedef instanceof Köy) && birim.tür === "köylü") return false;
  const önceki = birim.görev?.tür === "saldırı" ? birim.görev : null;
  birim.dur();
  birim.görev = {
    tür: "saldırı",
    hedef,
    aşama: "yaklaşıyor",
    kendiliğinden,
    // Kovalama sürerken hedef değişirse başlangıç noktası korunur.
    başlangıç: önceki?.kendiliğinden ? önceki.başlangıç : { x: birim.x, z: birim.z },
    yolHedefi: null,
    yenileme: 0,
    yer: null,
  };
  birim.yerindeBekle = false;
  return true;
}

/** Birimin çevresindeki en yakın düşman birimi; yoksa `null`. */
export function düşmanAra(
  ortam: SavaşOrtamı,
  birim: { x: number; z: number; takım: number },
  yarıçap: number,
): Birim | null {
  let enYakın: Birim | null = null;
  let enYakınUzaklık = yarıçap * yarıçap;
  for (const b of ortam.birimler) {
    if (b.takım === birim.takım) continue;
    const dx = b.x - birim.x;
    const dz = b.z - birim.z;
    const u = dx * dx + dz * dz;
    if (u <= enYakınUzaklık) {
      enYakın = b;
      enYakınUzaklık = u;
    }
  }
  return enYakın;
}

/** Bir birimin saldırı işini bir kare ilerletir. */
export function saldırıGüncelle(ortam: SavaşOrtamı, birim: Birim, dt: number): void {
  if (birim.saldırıSayacı > 0) birim.saldırıSayacı -= dt;
  const görev = birim.görev;
  if (görev?.tür !== "saldırı") return;
  if (görev.yenileme > 0) görev.yenileme -= dt;

  // Köy saldırı sürerken (ör. hediyeyle) birimin tarafına geçebilir.
  if (!hedefAyaktaMı(görev.hedef) || görev.hedef.takım === birim.takım) {
    hedefBitti(ortam, birim, görev);
    return;
  }
  if (görev.kendiliğinden) {
    const uzaklık = Math.hypot(birim.x - görev.başlangıç.x, birim.z - görev.başlangıç.z);
    if (uzaklık > KOVALAMA_SINIRI) {
      yerineDön(ortam, birim, görev.başlangıç);
      return;
    }
  }

  const bilgi = birim.bilgi;
  const hedef = görev.hedef;
  if (hedefeUzaklık(birim, hedef) <= bilgi.menzil) {
    if (görev.aşama !== "vuruyor") {
      birim.dur();
      görev.aşama = "vuruyor";
    }
    const merkezX = birimMi(hedef) ? hedef.x : hedef.merkez.x;
    const merkezZ = birimMi(hedef) ? hedef.z : hedef.merkez.z;
    birim.yön = Math.atan2(merkezX - birim.x, merkezZ - birim.z);
    if (birim.saldırıSayacı > 0) return;
    birim.saldırıSayacı = bilgi.aralık;
    if (bilgi.saldırıTürü === "ok") {
      ortam.atışEkle(birim.x, birim.z, merkezX, merkezZ, birim.tür === "mancınık");
    }
    if (birimMi(hedef)) ortam.birimeHasar(birim, hedef, hasarHesapla(bilgi, hedef.bilgi));
    else if (hedef instanceof Geçit) ortam.köprüyeHasar(birim, hedef, bilgi.binaya);
    else if (hedef instanceof Köy) ortam.köyeHasar(birim, hedef, bilgi.binaya);
    else ortam.binayaHasar(birim, hedef, bilgi.binaya);
    return;
  }

  görev.aşama = "yaklaşıyor";
  hedefeYürü(ortam, birim, görev);
}

/** Menzil dışındaki hedefe yol arar; hedef yerinden çok kaymadıkça yolu yenilemez. */
function hedefeYürü(ortam: SavaşOrtamı, birim: Birim, görev: SaldırıGörevi): void {
  const { harita } = ortam;
  const hedef = görev.hedef;
  if (birim.hareketEdiyorMu) {
    if (!birimMi(hedef) || görev.yenileme > 0 || !görev.yolHedefi) return;
    const kayma = Math.hypot(hedef.x - görev.yolHedefi.x, hedef.z - görev.yolHedefi.z);
    if (kayma < HEDEF_KAYMASI) return;
  }
  if (görev.yenileme > 0 || !yolBütçesiVarMı()) return;
  görev.yenileme = YOL_YENİLEME;

  if (birimMi(hedef)) {
    const yol = yolBul(harita, birim.karo, hedef.karo);
    if (yol === null) {
      birim.görev = null;
      return;
    }
    görev.yolHedefi = { x: hedef.x, z: hedef.z };
    birim.yolAta(harita, yol, { x: hedef.x, z: hedef.z });
    return;
  }
  const hedefler = hedef.çevreKaroları(harita, birim).map((karo) => ({ karo }));
  const bulunan = yolBulEnYakına(harita, birim.karo, hedefler);
  if (!bulunan) {
    birim.görev = null;
    return;
  }
  görev.yolHedefi = hedef.merkez;
  birim.yolAta(harita, bulunan.yol);
}

/** Hedef öldü ya da yıkıldı: yakındaki bir düşmana geç, yoksa dur ya da yerine dön. */
function hedefBitti(ortam: SavaşOrtamı, birim: Birim, görev: SaldırıGörevi): void {
  const yeni = düşmanAra(ortam, birim, GÖRÜŞ);
  if (yeni) {
    saldırıyaBaşlat(birim, yeni, görev.kendiliğinden);
    return;
  }
  if (görev.kendiliğinden) {
    yerineDön(ortam, birim, görev.başlangıç);
    return;
  }
  birim.dur();
  birim.görev = null;
}

/** Kovalamayı bırakıp başladığı yere yürür; orada bekler. */
function yerineDön(ortam: SavaşOrtamı, birim: Birim, yer: DünyaNoktası): void {
  birim.dur();
  birim.görev = null;
  birim.yerindeBekle = true;
  birim.taramaSayacı = TARAMA_ARALIĞI * 2;
  const karo = ortam.harita.karoBul(yer.x, yer.z);
  const yol = yolBul(ortam.harita, birim.karo, karo);
  if (yol) birim.yolAta(ortam.harita, yol, yer);
}

/** Boştaki asker çevresinde düşman görürse kendiliğinden saldırır. Köylüler bakmaz. */
export function nöbetGüncelle(ortam: SavaşOrtamı, birim: Birim, dt: number): void {
  if (!savaşçıMı(birim.tür) || birim.görev !== null || birim.hareketEdiyorMu) return;
  birim.taramaSayacı -= dt;
  if (birim.taramaSayacı > 0) return;
  birim.taramaSayacı = TARAMA_ARALIĞI;
  const düşman = düşmanAra(ortam, birim, GÖRÜŞ);
  if (düşman) saldırıyaBaşlat(birim, düşman, true);
}

/** Ok atan bitmiş bina, menzildeki en yakın düşman birimine ok atar. */
export function binaAtışı(ortam: SavaşOrtamı, bina: Bina, dt: number): void {
  const ok = bina.bilgi.ok;
  if (!ok || !bina.tamamlandı) return;
  if (bina.atışSayacı > 0) {
    bina.atışSayacı -= dt;
    return;
  }
  const merkez = bina.merkez;
  const hedef = düşmanAra(
    ortam,
    { x: merkez.x, z: merkez.z, takım: bina.takım },
    ok.menzil + bina.boyut / 2,
  );
  if (!hedef) return;
  bina.atışSayacı = ok.aralık;
  ortam.atışEkle(merkez.x, merkez.z, hedef.x, hedef.z, false);
  ortam.birimeHasar(bina, hedef, Math.max(1, ok.saldırı - hedef.bilgi.zırh.ok));
}
