/**
 * Oyunun kullandığı dış modeller ve kaynak dosyaları. Hem hazırlama betiği
 * (`araçlar/modelleriHazırla.mjs`) hem oyun bu listeyi okur: betik her modeli
 * buradaki adla tek bir `.glb` dosyasına yazar, oyun da aynı adla bulur.
 *
 * Kaynak: Quaternius, "Ultimate Fantasy RTS" (CC0). Bkz. Documentation/Varlıklar.md.
 *
 * Adlandırma: `tür.dönem` ya da `tür.dönem.çeşit`. Dönem 0 Taş ve Tunç
 * Çağları, dönem 1 Demir ve Orta Çağlar içindir.
 */
export interface ModelKaynağı {
  /** Paketteki dosyanın adı, uzantısız. */
  dosya: string;
  /**
   * Modelin yatayda en geniş kenarı bu kadar karoya sığdırılır. Model
   * ortalanır ve tabanı y = 0'a oturtulur.
   */
  genişlik: number;
  /**
   * Ölçek ve ortalama bu dosyanın sınırlarına göre yapılır. Üst üste
   * oturması gereken iki model (tarlanın toprağı ve ekini) böylece hizalanır.
   */
  sınırDosyası?: string;
}

export const MODEL_KAYNAKLARI = {
  "oba.0": { dosya: "TowerHouse_FirstAge", genişlik: 2.7 },
  "oba.1": { dosya: "TowerHouse_SecondAge", genişlik: 2.7 },
  "çadır.0.0": { dosya: "Houses_FirstAge_1_Level1", genişlik: 1.6 },
  "çadır.0.1": { dosya: "Houses_FirstAge_2_Level1", genişlik: 1.7 },
  "çadır.0.2": { dosya: "Houses_FirstAge_3_Level1", genişlik: 1.6 },
  "çadır.1.0": { dosya: "Houses_SecondAge_1_Level2", genişlik: 1.7 },
  "çadır.1.1": { dosya: "Houses_SecondAge_2_Level1", genişlik: 1.8 },
  "çadır.1.2": { dosya: "Houses_SecondAge_3_Level1", genişlik: 1.7 },
  "ambar.0": { dosya: "Storage_FirstAge_Level1", genişlik: 1.85 },
  "ambar.1": { dosya: "Storage_SecondAge_Level1", genişlik: 1.85 },
  "tarla.toprak": { dosya: "Farm_FirstAge_Level3", genişlik: 2.8 },
  "tarla.ekin": {
    dosya: "Farm_FirstAge_Level3_Wheat",
    genişlik: 2.8,
    sınırDosyası: "Farm_FirstAge_Level3",
  },
  "değirmen.0": { dosya: "Windmill_FirstAge", genişlik: 1.8 },
  "değirmen.1": { dosya: "Windmill_SecondAge", genişlik: 1.8 },
  "demirci.1": { dosya: "Barracks_SecondAge_Level1", genişlik: 1.85 },
  "kışla.0": { dosya: "Barracks_FirstAge_Level3", genişlik: 2.8 },
  "kışla.1": { dosya: "Barracks_SecondAge_Level3", genişlik: 2.8 },
  "atışAlanı.0": { dosya: "Archery_FirstAge_Level1", genişlik: 2.8 },
  "atışAlanı.1": { dosya: "Archery_SecondAge_Level1", genişlik: 2.8 },
  "ahır.0": { dosya: "Farm_SecondAge_Level1", genişlik: 2.8 },
  "ahır.1": { dosya: "Farm_SecondAge_Level3", genişlik: 2.8 },
  "gözcüKulesi.1": { dosya: "WatchTower_SecondAge_Level3", genişlik: 1.0 },
  "kale.1": { dosya: "Wonder_SecondAge_Level3", genişlik: 3.85 },
  "ağaç.0": { dosya: "Resource_Tree1", genişlik: 0.8 },
  "ağaç.1": { dosya: "Resource_Tree2", genişlik: 0.8 },
  "ağaç.2": { dosya: "Resource_PineTree", genişlik: 0.62 },
  "taş.0": { dosya: "Resource_Rock_1", genişlik: 0.8 },
  "taş.1": { dosya: "Resource_Rock_2", genişlik: 0.85 },
  "altın.0": { dosya: "Resource_Gold_1", genişlik: 0.8 },
  "altın.1": { dosya: "Resource_Gold_2", genişlik: 0.85 },
  "köy.ev.0": { dosya: "Houses_FirstAge_1_Level3", genişlik: 1.25 },
  "köy.ev.1": { dosya: "Houses_FirstAge_2_Level3", genişlik: 1.3 },
  "köy.ev.2": { dosya: "Houses_FirstAge_3_Level3", genişlik: 1.25 },
  "köy.kule": { dosya: "WatchTower_FirstAge_Level3", genişlik: 0.8 },
} as const satisfies Record<string, ModelKaynağı>;

export type ModelAdı = keyof typeof MODEL_KAYNAKLARI;

/** Modellerin malzemelerinden takım rengine boyananın adı (çatılar, sancaklar). */
export const TAKIM_MALZEMESİ = "Main";
