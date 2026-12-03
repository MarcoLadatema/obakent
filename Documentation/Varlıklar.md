# Dış varlıklar

Oyuna giren her model, doku, ses ve müzik dosyası buraya kaynağı ve lisansıyla yazılır. CC0 atıf istemez; liste yine de tutulur ki bir varlığın nereden geldiği hiçbir zaman belirsiz kalmasın.

Yalnızca **CC0** ya da açıkça ticari ve türev kullanıma izin veren lisanslar kabul edilir. Başka bir oyundan alınmış ya da başka bir oyunu taklit eden varlık kullanılmaz.

| Varlık                                     | Kaynak                                                                                                         | Lisans | Nerede kullanılıyor                                            |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | ------ | -------------------------------------------------------------- |
| Ultimate Fantasy RTS (Quaternius)          | [quaternius.com/packs/ultimatefantasyrts.html](https://quaternius.com/packs/ultimatefantasyrts.html)           | CC0    | Binalar, köy evleri ve kulesi, ağaç, taş ve altın karoları     |
| RPG Character Pack (Quaternius)            | [quaternius.com/packs/rpgcharacters.html](https://quaternius.com/packs/rpgcharacters.html)                     | CC0    | Köylü, mızraklı, okçu, kılıçlı, atlının ve şövalyenin binicisi |
| Ultimate Animated Animal Pack (Quaternius) | [quaternius.com/packs/ultimateanimatedanimals.html](https://quaternius.com/packs/ultimateanimatedanimals.html) | CC0    | Atlının ve şövalyenin atı, kervanın eşeği, geyik               |
| Castle Kit (Kenney)                        | [kenney.nl/assets/castle-kit](https://kenney.nl/assets/castle-kit)                                             | CC0    | Mancınık                                                       |

Çalılar ve yaban domuzu hâlâ kodla üretilen basit şekillerdir (`src/sahne/`); paketlerde domuz yok. Kervanın arabası da kodla kurulur.

## Modellerin hazırlanması

Paketler depoya girmez; yalnızca hazırlanmış çıktıları girer: `src/sahne/varlıklar/modeller.glb`. Hangi dosyanın hangi adla, hangi boyda ve hangi animasyonlarla alınacağı `src/sahne/modelListesi.ts` içindedir. Paketler indirilip tek bir klasörde şu alt klasörlere açılır, sonra komut çalıştırılır:

| Alt klasör | İçerik                                                            |
| ---------- | ----------------------------------------------------------------- |
| `rts`      | Ultimate Fantasy RTS, glTF klasörü                                |
| `karakter` | RPG Character Pack, glTF dosyaları                                |
| `hayvan`   | Ultimate Animated Animal Pack, glTF dosyaları                     |
| `kale`     | Castle Kit, `Models/GLB format` klasörü (`Textures` ile birlikte) |

```bash
node araçlar/modelleriHazırla.mjs <paketler klasörü>
```

**Sabit modeller** (binalar, kaynaklar, mancınık) ortalanır, tabanı yere oturtulur, listedeki genişliğe ölçeklenir. Oyun düz gölgelendirme kullandığı için normaller atılır. Kenney'nin dokulu modelinde her üçgen dokudaki rengine göre ayrı bir malzemeye düşer; mavi parçalar takım rengine boyanır.

**Canlı modeller** (karakterler, hayvanlar) iskeleti ve animasyonlarıyla alınır:

- Kemiğe bağlı ayrı parçalar (silah, yüz, kemer) derili ağa o kemiğe tam ağırlıkla katılır. Her canlı tek ağ, tek malzemedir; sahnede tek çizim çağrısı tutar.
- Doku köşe rengine çevrilip atılır. Karakter paketi ışıksız çizilmek üzere boyandığı için renkleri listedeki `parlaklık` çarpanıyla açılır.
- Yalnızca listede adı geçen animasyonlar `ad:klip` adıyla kalır. Kemiği dinlenme duruşundan hiç ayırmayan izler atılır.

Köşe verisi ve animasyonlar meshopt ile sıkıştırılır.

Kullanılan dosyalar:

- **rts:** `TowerHouse_FirstAge`, `TowerHouse_SecondAge`, `Houses_FirstAge_{1,2,3}_Level1`, `Houses_FirstAge_{1,2,3}_Level3`, `Houses_SecondAge_1_Level2`, `Houses_SecondAge_{2,3}_Level1`, `Storage_{FirstAge,SecondAge}_Level1`, `Farm_FirstAge_Level3`, `Farm_FirstAge_Level3_Wheat`, `Farm_SecondAge_Level{1,3}`, `Windmill_{FirstAge,SecondAge}`, `Barracks_FirstAge_Level3`, `Barracks_SecondAge_Level{1,3}`, `Archery_{FirstAge,SecondAge}_Level1`, `WatchTower_FirstAge_Level3`, `WatchTower_SecondAge_Level3`, `Wonder_SecondAge_Level3`, `Resource_Tree1`, `Resource_Tree2`, `Resource_PineTree`, `Resource_Rock_{1,2}`, `Resource_Gold_{1,2}`
- **karakter:** `Monk` (köylü), `Cleric` (mızraklı), `Ranger` (okçu), `Warrior` (kılıçlı, şövalyenin binicisi), `Rogue` (atlının binicisi)
- **hayvan:** `Horse`, `Horse_White`, `Donkey`, `Deer`
- **kale:** `siege-catapult`
