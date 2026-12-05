import { SON_KALE_OK_ÇARPANI } from "../birimler/bey";
import type { Bina } from "../binalar/bina";
import type { Birim, Görev } from "../birimler/birim";
import { savaşçıMı } from "../birimler/birimBilgisi";
import type { Harita } from "../dünya/harita";
import { hedefleriDağıt, yolBulEnYakına, yolBütçesiVarMı } from "../yolBulma/aYıldız";

/** Obaya aynı anda sığınabilecek en fazla birim (köylüler ve bey). */
export const OBA_SIĞINAK_YERİ = 20;
/** Kaleye yalnızca bey sığınır. */
export const KALE_SIĞINAK_YERİ = 1;
/** Darbe alan köylü bu yarıçap içindeki kendi obasına sığınır (karo). */
export const SIĞINMA_YARIÇAPI = 20;
/** Zilde obaya sığmayan köylü bu yarıçap içindeki başka bir obaya gider (karo). */
export const ZİL_TAŞMA_YARIÇAPI = 30;
/** Obanın bölgesi dışında bu kadar yakındaki düşman askeri de tehlike sayılır (karo). */
export const TEHLİKE_YARIÇAPI = 12;
/** Tehlike geçtikten bu kadar sonra içeridekiler kendiliğinden çıkar (saniye). */
export const GÜVENLİ_SÜRE = 5;
/** Sığınaktaki köylünün ve beyin saniyede kazandığı can. */
export const KÖYLÜ_İYİLEŞMESİ = 2;
export const BEY_İYİLEŞMESİ = 4;
/** Obadaki her bu kadar köylü bir ok daha ve her oka bu kadar hasar ekler. */
export const OK_BAŞINA_KÖYLÜ = 5;
export const KÖYLÜ_OK_HASARI = 2;
/** Tehlike taraması bu aralıkla yapılır (saniye). */
const TARAMA_ARALIĞI = 0.5;
/** Birim binaya bu kadar yaklaşınca içeri girer (karo). */
const GİRİŞ_PAYI = 0.75;
/** Yol bulunamazsa yeniden denemeden önce beklenen süre (saniye). */
const YENİDEN_DENEME = 0.8;

/** Bir sığınağa giden ya da içinde bekleyen birimin görevi. */
export interface SığınmaGörevi {
  tür: "sığınma";
  bina: Bina;
  aşama: "gidiyor" | "içeride";
  /** Sığınmadan önceki iş; çıkınca birim buna döner. */
  önceki: Görev | null;
  yenileme: number;
  /** Toplama ve kurmadaki duruş yeriyle aynı alan; sığınmada kullanılmaz. */
  yer: null;
}

/** Sığınma mantığının oyundan ihtiyaç duyduğu her şey. */
export interface SığınmaOrtamı {
  readonly harita: Harita;
  readonly birimler: readonly Birim[];
  readonly binalar: readonly Bina[];
  binanınBölgesi(bina: Bina): number | null;
}

/** Bu bina bu birime sığınak olabilir mi? Yere bakmaz. */
export function sığınakMı(bina: Bina, birim: Birim): boolean {
  if (!bina.tamamlandı || bina.kaldırıldı || bina.takım !== birim.takım) return false;
  if (bina.tür === "oba") return birim.tür === "köylü" || birim.tür === "bey";
  if (bina.tür === "kale") return birim.tür === "bey";
  return false;
}

export function sığınakYeri(bina: Bina): number {
  if (bina.tür === "oba") return OBA_SIĞINAK_YERİ;
  if (bina.tür === "kale") return KALE_SIĞINAK_YERİ;
  return 0;
}

/** İçeridekiler ve yoldakiler; yer hesabında ikisi de sayılır. */
export function sığınakDoluluğu(ortam: SığınmaOrtamı, bina: Bina): number {
  let adet = 0;
  for (const b of ortam.birimler) {
    if (b.görev?.tür === "sığınma" && b.görev.bina === bina) adet++;
  }
  return adet;
}

/** Bu sığınağa doğru yolda olan birim var mı? */
function yoldaGelenVarMı(ortam: SığınmaOrtamı, bina: Bina): boolean {
  for (const b of ortam.birimler) {
    if (b.görev?.tür === "sığınma" && b.görev.bina === bina) return true;
  }
  return false;
}

/** İçerideki köylü sayısı; okları bu belirler. */
export function içerideKöylü(bina: Bina): number {
  let adet = 0;
  for (const b of bina.sığınanlar) if (b.tür === "köylü") adet++;
  return adet;
}

/** Sığınaktaki köylülere göre obanın her atışta attığı ok sayısı. */
export function okSayısı(bina: Bina): number {
  const adet = 1 + Math.floor(içerideKöylü(bina) / OK_BAŞINA_KÖYLÜ);
  return sonKaleMi(bina) ? adet * SON_KALE_OK_ÇARPANI : adet;
}

/** Son kale: içinde son kale özelliği olan bey var; bina 2 kat ok atar, yarı hasar alır. */
export function sonKaleMi(bina: Bina): boolean {
  for (const b of bina.sığınanlar)
    if (b.tür === "bey" && b.beyÖzellikleri?.has("sonKale")) return true;
  return false;
}

/** Sığınaktaki köylülere göre her okun ek hasarı. */
export function okEkHasarı(bina: Bina): number {
  return Math.floor(içerideKöylü(bina) / OK_BAŞINA_KÖYLÜ) * KÖYLÜ_OK_HASARI;
}

/** Birime `yarıçap` içinde yeri olan en yakın sığınak; `hariç` atlanır. */
export function enYakınSığınak(
  ortam: SığınmaOrtamı,
  birim: Birim,
  yarıçap: number,
  hariç: Bina | null = null,
): Bina | null {
  let seçilen: Bina | null = null;
  let enYakın = yarıçap;
  for (const bina of ortam.binalar) {
    if (bina === hariç || !sığınakMı(bina, birim)) continue;
    const u = bina.uzaklık(birim);
    if (u > enYakın) continue;
    // Zaten bu sığınağa gidiyorsa kendi yeri sayılmaz.
    const kendisi = birim.görev?.tür === "sığınma" && birim.görev.bina === bina ? 1 : 0;
    if (sığınakDoluluğu(ortam, bina) - kendisi >= sığınakYeri(bina)) continue;
    seçilen = bina;
    enYakın = u;
  }
  return seçilen;
}

/**
 * Birimi bir sığınağa yollar. Yer yoksa ya da bina ona sığınak olamıyorsa
 * `false` döner. Kaçış ve yarıda kalan iş saklanır; çıkınca birim ona döner.
 */
export function sığınmayaGönder(ortam: SığınmaOrtamı, birim: Birim, bina: Bina): boolean {
  if (birim.sığınak || !sığınakMı(bina, birim)) return false;
  const önceki = birim.görev?.tür === "sığınma" ? birim.görev : null;
  if (önceki?.bina === bina) return true;
  if (sığınakDoluluğu(ortam, bina) >= sığınakYeri(bina)) return false;
  const iş = önceki ? önceki.önceki : (birim.kaçış?.önceki ?? birim.görev);
  birim.kaçış = null;
  birim.yürüyüş = null;
  birim.dur();
  birim.yerindeBekle = false;
  birim.görev = {
    tür: "sığınma",
    bina,
    aşama: "gidiyor",
    önceki: iş?.tür === "bekleme" ? null : iş,
    yenileme: 0,
    yer: null,
  };
  return true;
}

/** Sığınmaya giden ya da içerideki birimi bir kare ilerletir. */
export function sığınmaGüncelle(ortam: SığınmaOrtamı, birim: Birim, dt: number): void {
  const görev = birim.görev;
  if (görev?.tür !== "sığınma") return;
  const bina = görev.bina;
  if (görev.aşama === "içeride") {
    const hız = birim.tür === "bey" ? BEY_İYİLEŞMESİ : KÖYLÜ_İYİLEŞMESİ;
    birim.can = Math.min(birim.bilgi.can, birim.can + hız * dt);
    return;
  }
  if (görev.yenileme > 0) görev.yenileme -= dt;
  if (!sığınakMı(bina, birim)) {
    işeDön(birim, görev);
    return;
  }
  // Ölümcül yara almış birim temizlenmeyi bekler; içeri alınırsa listede kalır.
  if (birim.can <= 0) return;
  if (bina.uzaklık(birim) <= GİRİŞ_PAYI) {
    içeriGir(birim, görev);
    return;
  }
  if (birim.hareketEdiyorMu || görev.yenileme > 0 || !yolBütçesiVarMı()) return;
  görev.yenileme = YENİDEN_DENEME;
  const { harita } = ortam;
  const adaylar = bina.çevreKaroları(harita, birim).map((karo) => ({ karo }));
  const bulunan = yolBulEnYakına(harita, birim.karo, adaylar, birim.takım);
  if (!bulunan) {
    işeDön(birim, görev);
    return;
  }
  birim.yolAta(harita, bulunan.yol);
}

function içeriGir(birim: Birim, görev: SığınmaGörevi): void {
  const bina = görev.bina;
  birim.dur();
  görev.aşama = "içeride";
  birim.sığınak = bina;
  bina.sığınanlar.push(birim);
  const m = bina.merkez;
  birim.x = m.x;
  birim.z = m.z;
}

/** Yoldaki birim sığınmaktan vazgeçer ve eski işine döner. */
function işeDön(birim: Birim, görev: SığınmaGörevi): void {
  birim.dur();
  birim.görev = görev.önceki;
  birim.yerindeBekle = false;
}

/**
 * Birimi sığınaktan çıkarır (ya da yoldaysa sığınmaktan vazgeçirir) ve
 * eski işine döndürür. Çıkan birim binanın çevresindeki boş bir karoya konur.
 */
export function sığınaktanÇıkar(ortam: SığınmaOrtamı, birim: Birim): void {
  const görev = birim.görev;
  const bina = birim.sığınak;
  if (bina) {
    birim.sığınak = null;
    const i = bina.sığınanlar.indexOf(birim);
    if (i >= 0) bina.sığınanlar.splice(i, 1);
    yereKoy(ortam, birim, bina);
  }
  if (görev?.tür === "sığınma") işeDön(birim, görev);
}

/** Binanın içindekileri ve ona gidenleri çıkarır. */
export function herkesiÇıkar(ortam: SığınmaOrtamı, bina: Bina): void {
  for (const b of ortam.birimler) {
    if (b.görev?.tür === "sığınma" && b.görev.bina === bina) sığınaktanÇıkar(ortam, b);
  }
  bina.tehlikeGörüldü = false;
  bina.güvenliSüre = 0;
}

/**
 * Yıkılan sığınaktakileri dışarı çıkarır; köylüler yakındaki başka bir
 * sığınağa koşar, öbürleri eski işine döner. Bina haritadan kalkmış olmalı.
 */
export function yıkılanSığınağıBoşalt(ortam: SığınmaOrtamı, bina: Bina): void {
  const çıkanlar: Birim[] = [];
  for (const b of ortam.birimler) {
    if (b.görev?.tür === "sığınma" && b.görev.bina === bina) çıkanlar.push(b);
  }
  for (const b of çıkanlar) {
    sığınaktanÇıkar(ortam, b);
    const başka = enYakınSığınak(ortam, b, ZİL_TAŞMA_YARIÇAPI);
    if (başka) sığınmayaGönder(ortam, b, başka);
  }
  bina.sığınanlar.length = 0;
  bina.zilÇalıyor = false;
}

/** Çıkan birimi binanın çevresinde başkalarının durmadığı bir karoya koyar. */
function yereKoy(ortam: SığınmaOrtamı, birim: Birim, bina: Bina): void {
  const { harita } = ortam;
  const çevre = bina.çevreKaroları(harita, birim);
  const dolu = new Set<string>();
  for (const b of ortam.birimler) {
    if (b !== birim && !b.sığınak) dolu.add(`${Math.floor(b.x)},${Math.floor(b.z)}`);
  }
  const boş = çevre.find((k) => !dolu.has(`${k.x},${k.z}`));
  const başlangıç = boş ?? çevre[0] ?? harita.karoBul(bina.merkez.x, bina.merkez.z);
  const [karo] = boş ? [boş] : hedefleriDağıt(harita, başlangıç, 1, dolu);
  if (!karo) return;
  birim.x = karo.x + 0.5;
  birim.z = karo.z + 0.5;
}

/**
 * Obanın zili: bölgesindeki bütün kendi köylüleri obaya çağırır. Sığmayanlar
 * yakındaki başka bir obaya gider; o da yoksa işine devam eder. Çağrılan
 * köylü sayısını döndürür.
 */
export function zilÇal(ortam: SığınmaOrtamı, oba: Bina): number {
  if (oba.tür !== "oba" || !oba.tamamlandı || oba.kaldırıldı) return 0;
  oba.zilÇalıyor = true;
  const bölge = ortam.binanınBölgesi(oba);
  const köylüler: Birim[] = [];
  for (const b of ortam.birimler) {
    if (b.takım !== oba.takım || b.tür !== "köylü" || b.sığınak) continue;
    if (b.görev?.tür === "sığınma") continue;
    if (ortam.harita.bölge(Math.floor(b.x), Math.floor(b.z)) !== bölge) continue;
    köylüler.push(b);
  }
  köylüler.sort((a, b) => oba.uzaklık(a) - oba.uzaklık(b));
  let çağrılan = 0;
  for (const k of köylüler) {
    const hedef =
      sığınakDoluluğu(ortam, oba) < sığınakYeri(oba)
        ? oba
        : enYakınSığınak(ortam, k, ZİL_TAŞMA_YARIÇAPI, oba);
    if (hedef && sığınmayaGönder(ortam, k, hedef)) çağrılan++;
  }
  return çağrılan;
}

/** Zili susturur: içeridekiler ve yoldakiler son işlerine döner. */
export function zilSustur(ortam: SığınmaOrtamı, oba: Bina): void {
  oba.zilÇalıyor = false;
  herkesiÇıkar(ortam, oba);
}

/**
 * Sığınağın tehlike gözcülüğü: bölgede ya da yakında düşman askeri görüldükten
 * sonra `GÜVENLİ_SÜRE` boyunca hiç düşman askeri kalmazsa içeridekiler çıkar
 * ve zil susar. İçerisi boşsa ve zil çalmıyorsa bir şey yapmaz.
 */
export function sığınakGüncelle(ortam: SığınmaOrtamı, bina: Bina, dt: number): void {
  // Yolda gelen varsa tehlike bilgisi korunur; yoksa saldırgan gidince içeri
  // giren birim hiç çıkamaz.
  if (
    bina.sığınanlar.length === 0 &&
    !bina.zilÇalıyor &&
    (!bina.tehlikeGörüldü || !yoldaGelenVarMı(ortam, bina))
  ) {
    bina.tehlikeGörüldü = false;
    bina.güvenliSüre = 0;
    return;
  }
  bina.tehlikeSayacı -= dt;
  if (bina.tehlikeSayacı > 0) {
    if (bina.tehlikeGörüldü) bina.güvenliSüre += dt;
  } else {
    bina.tehlikeSayacı = TARAMA_ARALIĞI;
    if (tehlikeVarMı(ortam, bina)) {
      bina.tehlikeGörüldü = true;
      bina.güvenliSüre = 0;
    } else if (bina.tehlikeGörüldü) bina.güvenliSüre += dt;
  }
  if (bina.tehlikeGörüldü && bina.güvenliSüre >= GÜVENLİ_SÜRE) {
    bina.zilÇalıyor = false;
    herkesiÇıkar(ortam, bina);
  }
}

/** Binanın bölgesinde ya da yakınında dışarıda bir düşman askeri var mı? */
function tehlikeVarMı(ortam: SığınmaOrtamı, bina: Bina): boolean {
  const bölge = ortam.binanınBölgesi(bina);
  const { harita } = ortam;
  for (const b of ortam.birimler) {
    if (b.takım === bina.takım || b.sığınak || !savaşçıMı(b.tür)) continue;
    if (bina.uzaklık(b) <= TEHLİKE_YARIÇAPI) return true;
    if (bölge !== null && harita.bölge(Math.floor(b.x), Math.floor(b.z)) === bölge) return true;
  }
  return false;
}
