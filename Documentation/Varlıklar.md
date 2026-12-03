# Dış varlıklar

Oyuna giren her model, doku, ses ve müzik dosyası buraya kaynağı ve lisansıyla yazılır. CC0 atıf istemez; liste yine de tutulur ki bir varlığın nereden geldiği hiçbir zaman belirsiz kalmasın.

Yalnızca **CC0** ya da açıkça ticari ve türev kullanıma izin veren lisanslar kabul edilir. Başka bir oyundan alınmış ya da başka bir oyunu taklit eden varlık kullanılmaz.

| Varlık                            | Kaynak                                                                                               | Lisans | Nerede kullanılıyor                                        |
| --------------------------------- | ---------------------------------------------------------------------------------------------------- | ------ | ---------------------------------------------------------- |
| Ultimate Fantasy RTS (Quaternius) | [quaternius.com/packs/ultimatefantasyrts.html](https://quaternius.com/packs/ultimatefantasyrts.html) | CC0    | Binalar, köy evleri ve kulesi, ağaç, taş ve altın karoları |

Çalılar, birimler ve hayvanlar hâlâ kodla üretilen basit şekillerdir (`src/sahne/`).

## Modellerin hazırlanması

Paket depoya girmez; yalnızca hazırlanmış çıktısı girer: `src/sahne/varlıklar/modeller.glb`. Hangi dosyanın hangi adla ve hangi genişlikte alınacağı `src/sahne/modelListesi.ts` içindedir. Paketin glTF klasörü indirilip şu komut çalıştırılır:

```bash
node araçlar/modelleriHazırla.mjs <paketin glTF klasörü>
```

Betik her modeli ortalar, tabanını yere oturtur, listedeki genişliğe ölçekler ve hepsini tek dosyada adlarıyla toplar. Oyun düz gölgelendirme kullandığı için normaller atılır; köşe verisi meshopt ile sıkıştırılır.

Kullanılan dosyalar: `TowerHouse_FirstAge`, `TowerHouse_SecondAge`, `Houses_FirstAge_{1,2,3}_Level1`, `Houses_FirstAge_{1,2,3}_Level3`, `Houses_SecondAge_1_Level2`, `Houses_SecondAge_{2,3}_Level1`, `Storage_{FirstAge,SecondAge}_Level1`, `Farm_FirstAge_Level3`, `Farm_FirstAge_Level3_Wheat`, `Farm_SecondAge_Level{1,3}`, `Windmill_{FirstAge,SecondAge}`, `Barracks_FirstAge_Level3`, `Barracks_SecondAge_Level{1,3}`, `Archery_{FirstAge,SecondAge}_Level1`, `WatchTower_FirstAge_Level3`, `WatchTower_SecondAge_Level3`, `Wonder_SecondAge_Level3`, `Resource_Tree1`, `Resource_Tree2`, `Resource_PineTree`, `Resource_Rock_{1,2}`, `Resource_Gold_{1,2}`.
