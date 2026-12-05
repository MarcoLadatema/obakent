import type { Bina } from "../binalar/bina";
import { BİRİM_YARIÇAPI, type Birim, type DünyaNoktası } from "../birimler/birim";
import { hasarHesapla, savaşçıMı } from "../birimler/birimBilgisi";
import { Geçit } from "../dünya/geçit";
import type { Harita } from "../dünya/harita";
import { Köy } from "../köyler/köy";
import { okEkHasarı, okSayısı } from "../oyun/sığınma";
import {
  yolBul,
  yolBulEnYakına,
  yolBütçesiVarMı,
  yoldakiDuvar,
  type YolHedefi,
} from "../yolBulma/aYıldız";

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
/**
 * Bir birime aynı anda en fazla bu kadar yakın dövüşçü saldırır. Fazlası
 * yakındaki başka bir düşmanı seçer; kalabalık tek kişinin çevresine yığılıp
 * ona ulaşamadan beklemez, savaş birebir dağılır. Okçular sınıra girmez.
 */
export const BİREBİR_SINIRI = 3;
/** Saldır emrinde tıklanan düşmanın çevresinde grup sayılan alan (karo). */
export const GRUP_YARIÇAPI = 5;
/** Savaşa giren askerin boştaki dostlarını yardıma çağırdığı yarıçap (karo). */
export const YARDIM_YARIÇAPI = 8;
/** Aynı asker dostlarını en sık bu aralıkla çağırır (saniye). */
const YARDIM_ARALIĞI = 1;
/** Sınırı dolmuş hedefin puanına eklenen ceza; başka hedef yoksa yine seçilebilir. */
const DOLU_CEZASI = 1000;

/** Vuran taraf: asker, ok atan bina ya da köyün kulesi. */
export type Saldıran = Birim | Bina | Köy;
/**
 * Saldırılabilen şey: düşman birimi, düşman binası, rakibin kurduğu ahşap
 * köprü ya da kendi tarafının olmayan köy.
 */
export type SaldırıHedefi = Birim | Bina | Geçit | Köy;

/**
 * Emirle saldıran köylü canı bu oranın altına inene kadar vurulunca kaçmaz;
 * yapay zekânın toplu saldırısı da bu oranın altındaki köylüyü çağırmaz.
 */
export const MİLİS_KAÇMA_ORANI = 0.25;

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
  /**
   * Yolu duvarla kesilen birimin asıl hedefi: birim önce yoldaki duvarı
   * yıkar (`hedef`), sonra buna döner.
   */
  asılHedef: SaldırıHedefi | null;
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
  /** Kimliği verilen bina; yoksa `null`. Duvar kırma, yolu kesen parçayı bununla bulur. */
  binaBul(kimlik: number): Bina | null;
  /** Görünüm için bir ok ya da mancınık taşı uçuşu. */
  atışEkle(x1: number, z1: number, x2: number, z2: number, taş: boolean): void;
}

export function birimMi(hedef: SaldırıHedefi): hedef is Birim {
  return "canlı" in hedef;
}

export function hedefAyaktaMı(hedef: SaldırıHedefi): boolean {
  if (birimMi(hedef)) return hedef.canlı && hedef.sığınak === null;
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
  // Birebir sınırı için sayaçlar hemen güncellenir: aynı karede verilen
  // emirler birbirinin seçimini görür. Kare başında yeniden sayılır.
  if (yakınDövüşçüMü(birim)) {
    if (önceki && birimMi(önceki.hedef) && önceki.hedef.yakınSaldırgan > 0) {
      önceki.hedef.yakınSaldırgan--;
    }
    if (birimMi(hedef)) hedef.yakınSaldırgan++;
  }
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
    asılHedef: null,
  };
  birim.yerindeBekle = false;
  return true;
}

/** Yakın dövüşçü mü? Birebir sınırı yalnızca bunlar için geçerlidir. */
export function yakınDövüşçüMü(birim: Birim): boolean {
  return birim.bilgi.saldırıTürü === "yakın";
}

/** Her birime saldıran yakın dövüşçüleri baştan sayar; karenin başında bir kez çağrılır. */
export function saldırganlarıSay(birimler: readonly Birim[]): void {
  for (const b of birimler) b.yakınSaldırgan = 0;
  for (const b of birimler) {
    const görev = b.görev;
    if (görev?.tür === "saldırı" && birimMi(görev.hedef) && yakınDövüşçüMü(b)) {
      görev.hedef.yakınSaldırgan++;
    }
  }
}

/**
 * Bir askerin saldıracağı düşman birimi: (mx, mz) çevresinde `yarıçap`
 * içindeki düşmanlardan askere en yakını. Yakın dövüşçü, birebir sınırı
 * dolmuş düşmanı ancak başka seçenek kalmazsa seçer. Yoksa `null`.
 */
export function hedefSeç(
  ortam: SavaşOrtamı,
  birim: Birim,
  mx: number,
  mz: number,
  yarıçap: number,
): Birim | null {
  const yakın = yakınDövüşçüMü(birim);
  const r2 = yarıçap * yarıçap;
  let enİyi: Birim | null = null;
  let enİyiPuan = Infinity;
  for (const b of ortam.birimler) {
    if (b.takım === birim.takım || b.can <= 0 || b.sığınak) continue;
    const dx = b.x - mx;
    const dz = b.z - mz;
    if (dx * dx + dz * dz > r2) continue;
    let puan = Math.hypot(b.x - birim.x, b.z - birim.z);
    if (yakın && b.yakınSaldırgan >= BİREBİR_SINIRI) puan += DOLU_CEZASI;
    if (puan < enİyiPuan) {
      enİyi = b;
      enİyiPuan = puan;
    }
  }
  return enİyi;
}

/**
 * Oyuncunun saldır emri. Okçular tıklanan düşmana ateş eder; yakın
 * dövüşçüler önce tıklanana, onun birebir sınırı dolunca grubundaki en yakın
 * boş düşmana dağılır. Hedefe yakın olan önce seçer. Başlayan sayısını döndürür.
 */
export function grubaSaldırt(ortam: SavaşOrtamı, birimler: readonly Birim[], hedef: Birim): number {
  const sıralı = [...birimler].sort(
    (a, b) => Math.hypot(a.x - hedef.x, a.z - hedef.z) - Math.hypot(b.x - hedef.x, b.z - hedef.z),
  );
  let başlayan = 0;
  for (const b of sıralı) {
    let seçilen: Birim = hedef;
    if (yakınDövüşçüMü(b) && hedef.yakınSaldırgan >= BİREBİR_SINIRI) {
      seçilen = hedefSeç(ortam, b, hedef.x, hedef.z, GRUP_YARIÇAPI) ?? hedef;
    }
    if (saldırıyaBaşlat(b, seçilen)) başlayan++;
  }
  return başlayan;
}

/**
 * Savaşa giren askerin çevresindeki boştaki dost askerler de düşman grubuna
 * saldırır. Ordunun bir kısmı savaşırken geri kalanı seyretmesin diye.
 * Aynı asker saniyede en çok bir kez çağırır; çağrılanlar zincirleme çağırmaz.
 */
export function yardımÇağır(ortam: SavaşOrtamı, çağıran: Birim, düşman: Birim): void {
  if (çağıran.yardımSayacı > 0 || !düşman.canlı) return;
  çağıran.yardımSayacı = YARDIM_ARALIĞI;
  const r2 = YARDIM_YARIÇAPI * YARDIM_YARIÇAPI;
  for (const b of ortam.birimler) {
    if (b.takım !== çağıran.takım || b === çağıran || !savaşçıMı(b.tür)) continue;
    if (b.görev !== null || (b.hareketEdiyorMu && b.yürüyüş?.saldırarak !== true)) continue;
    const dx = b.x - çağıran.x;
    const dz = b.z - çağıran.z;
    if (dx * dx + dz * dz > r2) continue;
    const hedef = hedefSeç(ortam, b, düşman.x, düşman.z, GRUP_YARIÇAPI) ?? düşman;
    saldırıyaBaşlat(b, hedef, true);
  }
}

/**
 * Kendiliğinden savaşan asker, kendisine vuran düşman o an kovaladığından
 * yakınsa ona döner. Yakın dövüşçü, sınırı dolmuş bir düşmana dönmez.
 */
export function enYakınTehdideGeç(birim: Birim, saldıran: Birim): void {
  const görev = birim.görev;
  if (görev?.tür !== "saldırı" || !görev.kendiliğinden || görev.hedef === saldıran) return;
  if (yakınDövüşçüMü(birim) && saldıran.yakınSaldırgan >= BİREBİR_SINIRI) return;
  const yakınMı =
    görev.aşama === "yaklaşıyor" ||
    hedefeUzaklık(birim, saldıran) + 0.5 < hedefeUzaklık(birim, görev.hedef);
  if (yakınMı) saldırıyaBaşlat(birim, saldıran, true);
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
    if (b.takım === birim.takım || b.sığınak) continue;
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
  if (birim.yardımSayacı > 0) birim.yardımSayacı -= dt;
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
      if (birim.yürüyüş) yürüyüşeDön(ortam, birim);
      else yerineDön(ortam, birim, görev.başlangıç);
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
    const yol = yolBul(harita, birim.karo, hedef.karo, birim.takım);
    if (yol === null) {
      if (!duvaraYönel(ortam, birim, görev, [{ karo: hedef.karo }])) birim.görev = null;
      return;
    }
    görev.yolHedefi = { x: hedef.x, z: hedef.z };
    birim.yolAta(harita, yol, { x: hedef.x, z: hedef.z });
    return;
  }
  const hedefler = hedef.çevreKaroları(harita, birim).map((karo) => ({ karo }));
  const bulunan = yolBulEnYakına(harita, birim.karo, hedefler, birim.takım);
  if (!bulunan) {
    if (!duvaraYönel(ortam, birim, görev, hedefler)) birim.görev = null;
    return;
  }
  görev.yolHedefi = hedef.merkez;
  birim.yolAta(harita, bulunan.yol);
}

/**
 * Hedefe yol yok: düşman duvarları bedelle geçilebilir sayılarak yeniden
 * aranır ve yoldaki ilk duvar parçası hedef olur. Duvar yıkılınca birim
 * asıl hedefine döner. Yolda duvar da yoksa `false`.
 */
function duvaraYönel(
  ortam: SavaşOrtamı,
  birim: Birim,
  görev: SaldırıGörevi,
  hedefler: readonly YolHedefi[],
): boolean {
  if (!yolBütçesiVarMı()) return true;
  const karo = yoldakiDuvar(ortam.harita, birim.karo, hedefler, birim.takım);
  if (!karo) return false;
  const duvar = ortam.binaBul(ortam.harita.binaKimliği(karo.x, karo.z));
  if (!duvar) return false;
  görev.asılHedef ??= görev.hedef;
  görev.hedef = duvar;
  görev.aşama = "yaklaşıyor";
  görev.yolHedefi = null;
  görev.yenileme = 0;
  return true;
}

/**
 * Hedef öldü ya da yıkıldı: yolu açmak için yıkılan duvarsa asıl hedefe
 * dön; değilse yakındaki bir düşmana geç, yoksa yarıda kalan yürüyüşü
 * sürdür, yerine dön ya da dur.
 */
function hedefBitti(ortam: SavaşOrtamı, birim: Birim, görev: SaldırıGörevi): void {
  const asıl = görev.asılHedef;
  if (asıl) {
    görev.asılHedef = null;
    if (hedefAyaktaMı(asıl) && asıl.takım !== birim.takım) {
      görev.hedef = asıl;
      görev.aşama = "yaklaşıyor";
      görev.yolHedefi = null;
      görev.yenileme = 0;
      return;
    }
  }
  const yeni = hedefSeç(ortam, birim, birim.x, birim.z, GÖRÜŞ);
  if (yeni) {
    saldırıyaBaşlat(birim, yeni, görev.kendiliğinden);
    return;
  }
  if (birim.yürüyüş) {
    yürüyüşeDön(ortam, birim);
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
  const yol = yolBul(ortam.harita, birim.karo, karo, birim.takım);
  if (yol) birim.yolAta(ortam.harita, yol, yer);
}

/** Savaş bitti: yarıda kalan yürüyüşün varış noktasına yürümeyi sürdürür. */
function yürüyüşeDön(ortam: SavaşOrtamı, birim: Birim): void {
  const yürüyüş = birim.yürüyüş!;
  birim.dur();
  birim.görev = null;
  birim.yerindeBekle = true;
  birim.taramaSayacı = TARAMA_ARALIĞI;
  const yol = yolBul(
    ortam.harita,
    birim.karo,
    ortam.harita.karoBul(yürüyüş.x, yürüyüş.z),
    birim.takım,
  );
  if (yol) birim.yolAta(ortam.harita, yol, { x: yürüyüş.x, z: yürüyüş.z });
  else birim.yürüyüş = null;
}

/**
 * Boştaki asker çevresinde düşman görürse kendiliğinden saldırır ve yakındaki
 * dostlarını yardıma çağırır. Saldırarak yürüyen asker yürürken de bakar.
 * Köylüler bakmaz.
 */
export function nöbetGüncelle(ortam: SavaşOrtamı, birim: Birim, dt: number): void {
  if (!savaşçıMı(birim.tür) || birim.görev !== null) return;
  if (birim.yürüyüş && !birim.hareketEdiyorMu) birim.yürüyüş = null; // Vardı.
  if (birim.hareketEdiyorMu && birim.yürüyüş?.saldırarak !== true) return;
  birim.taramaSayacı -= dt;
  if (birim.taramaSayacı > 0) return;
  birim.taramaSayacı = TARAMA_ARALIĞI;
  const düşman = hedefSeç(ortam, birim, birim.x, birim.z, GÖRÜŞ);
  if (!düşman) return;
  saldırıyaBaşlat(birim, düşman, true);
  yardımÇağır(ortam, birim, düşman);
}

/** Bir atışta seçilen hedefler; her atışta yeni dizi açılmasın diye yeniden yazılır. */
const atışHedefleri: Birim[] = [];

/**
 * Ok atan bitmiş bina menzildeki düşman birimlerine ok atar. Sığınağında
 * köylü olan oba birden çok ok atar: oklar en yakından başlayarak ayrı
 * düşmanlara gider, düşman azsa birine birden çok ok düşer.
 */
export function binaAtışı(ortam: SavaşOrtamı, bina: Bina, dt: number): void {
  const ok = bina.bilgi.ok;
  if (!ok || !bina.tamamlandı) return;
  if (bina.atışSayacı > 0) {
    bina.atışSayacı -= dt;
    return;
  }
  const merkez = bina.merkez;
  const menzil = ok.menzil + bina.boyut / 2;
  const adet = okSayısı(bina);
  atışHedefleri.length = 0;
  for (let i = 0; i < adet; i++) {
    const hedef = seçilmemişEnYakın(ortam, merkez.x, merkez.z, bina.takım, menzil);
    if (!hedef) break;
    atışHedefleri.push(hedef);
  }
  if (atışHedefleri.length === 0) return;
  bina.atışSayacı = ok.aralık;
  const saldırı = ok.saldırı + okEkHasarı(bina);
  for (let i = 0; i < adet; i++) {
    const hedef = atışHedefleri[i % atışHedefleri.length]!;
    if (!hedef.canlı) continue;
    ortam.atışEkle(merkez.x, merkez.z, hedef.x, hedef.z, false);
    ortam.birimeHasar(bina, hedef, Math.max(1, saldırı - hedef.bilgi.zırh.ok));
  }
  atışHedefleri.length = 0;
}

/** Menzildeki, bu atışta henüz seçilmemiş en yakın düşman birimi. */
function seçilmemişEnYakın(
  ortam: SavaşOrtamı,
  x: number,
  z: number,
  takım: number,
  menzil: number,
): Birim | null {
  let enYakın: Birim | null = null;
  let enYakınUzaklık = menzil * menzil;
  for (const b of ortam.birimler) {
    if (b.takım === takım || b.sığınak || atışHedefleri.includes(b)) continue;
    const dx = b.x - x;
    const dz = b.z - z;
    const u = dx * dx + dz * dz;
    if (u <= enYakınUzaklık) {
      enYakın = b;
      enYakınUzaklık = u;
    }
  }
  return enYakın;
}
