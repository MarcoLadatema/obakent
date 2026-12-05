import type { Birim, Takım } from "../birimler/birim";
import { savaşçıMı } from "../birimler/birimBilgisi";
import type { Hazine } from "../ekonomi/kaynak";
import { fiyatGüncelle } from "./takas";
import {
  ELE_GEÇİRME_SÜRESİ,
  ELE_GEÇİRME_YARIÇAPI,
  GELİR_ARALIĞI,
  HEDİYE_BAĞLILIĞI,
  HEDİYE_BEDELİ,
  KÖY_DİRENİŞİ,
  KÖY_GELİRİ,
  KÖY_OKU,
  TESLİM_SÜRESİ,
  type Köy,
} from "./köy";

/** Köylerin oyundan istediği. */
export interface KöyOrtamı {
  readonly birimler: readonly Birim[];
  hazine(takım: Takım): Hazine;
  birimeHasar(saldıran: Köy, hedef: Birim, miktar: number): void;
  atışEkle(x1: number, z1: number, x2: number, z2: number, taş: boolean): void;
}

/** Köyü bir kare ilerletir: gelir, kule ve teslim olmuşsa ele geçirme. */
export function köyGüncelle(ortam: KöyOrtamı, köy: Köy, dt: number): void {
  fiyatGüncelle(köy, dt);
  if (köy.işliyor) {
    köy.gelirSayacı += dt;
    if (köy.gelirSayacı >= GELİR_ARALIĞI) {
      köy.gelirSayacı -= GELİR_ARALIĞI;
      ortam.hazine(köy.sahip!).iadeEt(KÖY_GELİRİ);
    }
  }
  if (köy.teslim) eleGeçirmeGüncelle(ortam, köy, dt);
  else köyAtışı(ortam, köy, dt);
}

/** Köyün direnişine hasar verir; biten köy teslim olur. */
export function köyeHasar(köy: Köy, miktar: number, zaman: number): void {
  if (köy.teslim) return;
  köy.direniş -= miktar;
  köy.sonHasar = zaman;
  if (köy.direniş > 0) return;
  köy.direniş = 0;
  köy.teslim = true;
  köy.öncekiSahip = köy.sahip;
  köy.eleGeçiren = null;
  köy.eleGeçirme = 0;
  köy.boşBekleme = 0;
  köy.gelirSayacı = 0;
}

/** Köy bu tarafın olur: direniş dolar, bağlılıklar sıfırlanır. */
export function köyüKazan(köy: Köy, takım: Takım): void {
  köy.sahip = takım;
  köy.öncekiSahip = takım;
  köy.teslim = false;
  köy.direniş = KÖY_DİRENİŞİ;
  köy.bağlılık[0] = 0;
  köy.bağlılık[1] = 0;
  köy.eleGeçiren = null;
  köy.eleGeçirme = 0;
  köy.boşBekleme = 0;
  köy.gelirSayacı = 0;
  köy.atışSayacı = 0;
}

/**
 * Tarafsız köye bir hediye: bedeli hazineden düşer ve tarafın bağlılığı
 * artar; bağlılık dolarsa köy o tarafa katılır. Hazine yetmezse `false`.
 */
export function hediyeVer(köy: Köy, takım: Takım, hazine: Hazine): boolean {
  if (köy.sahip !== null || köy.teslim) return false;
  if (!hazine.harca(HEDİYE_BEDELİ)) return false;
  köy.bağlılık[takım] = Math.min(1, köy.bağlılık[takım] + HEDİYE_BAĞLILIĞI);
  if (köy.bağlılık[takım] >= 1 - 1e-9) köyüKazan(köy, takım);
  return true;
}

/**
 * Teslim olmuş köyün çevresinde yalnızca bir tarafın askeri varsa köy o
 * tarafa geçer; iki taraf varsa ele geçirme durur, kimse yoksa geriler ve
 * köy bir süre sonra kendini toparlar.
 */
function eleGeçirmeGüncelle(ortam: KöyOrtamı, köy: Köy, dt: number): void {
  let birinci = false;
  let ikinci = false;
  for (const b of ortam.birimler) {
    if (!savaşçıMı(b.tür) || b.sığınak || köy.uzaklık(b) > ELE_GEÇİRME_YARIÇAPI) continue;
    if (b.takım === 0) birinci = true;
    else ikinci = true;
  }
  if (birinci !== ikinci) {
    const takım: Takım = birinci ? 0 : 1;
    if (köy.eleGeçiren !== takım) {
      köy.eleGeçiren = takım;
      köy.eleGeçirme = 0;
    }
    köy.boşBekleme = 0;
    köy.eleGeçirme += dt / ELE_GEÇİRME_SÜRESİ;
    if (köy.eleGeçirme >= 1) köyüKazan(köy, takım);
    return;
  }
  if (birinci && ikinci) {
    köy.boşBekleme = 0;
    return;
  }
  köy.eleGeçirme = Math.max(0, köy.eleGeçirme - dt / ELE_GEÇİRME_SÜRESİ);
  if (köy.eleGeçirme > 0) return;
  köy.eleGeçiren = null;
  köy.boşBekleme += dt;
  if (köy.boşBekleme < TESLİM_SÜRESİ) return;
  // Kimse almadı: köy toparlanır ve eski sahibine döner.
  const eski = köy.öncekiSahip;
  if (eski === null) {
    köyüKazan(köy, 0);
    köy.sahip = null;
    köy.öncekiSahip = null;
  } else {
    köyüKazan(köy, eski);
  }
}

/**
 * Köyün kulesi ok atar. Sahibi olan köy menzildeki en yakın düşman birimine;
 * tarafsız köy yalnızca köye saldıran askerlere.
 */
function köyAtışı(ortam: KöyOrtamı, köy: Köy, dt: number): void {
  if (köy.atışSayacı > 0) {
    köy.atışSayacı -= dt;
    return;
  }
  const mx = köy.x + köy.boyut / 2;
  const mz = köy.z + köy.boyut / 2;
  const menzil = KÖY_OKU.menzil + köy.boyut / 2;
  let hedef: Birim | null = null;
  let enYakın = menzil * menzil;
  for (const b of ortam.birimler) {
    if (b.sığınak) continue;
    if (köy.sahip !== null) {
      if (b.takım === köy.sahip) continue;
    } else if (b.görev?.tür !== "saldırı" || b.görev.hedef !== köy) {
      continue;
    }
    const dx = b.x - mx;
    const dz = b.z - mz;
    const u = dx * dx + dz * dz;
    if (u <= enYakın) {
      hedef = b;
      enYakın = u;
    }
  }
  if (!hedef) return;
  köy.atışSayacı = KÖY_OKU.aralık;
  ortam.atışEkle(mx, mz, hedef.x, hedef.z, false);
  ortam.birimeHasar(köy, hedef, Math.max(1, KÖY_OKU.saldırı - hedef.bilgi.zırh.ok));
}
