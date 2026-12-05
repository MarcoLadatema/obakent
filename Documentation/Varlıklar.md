# Dış varlıklar

Oyuna giren her model, doku, ses, müzik ve yazı tipi dosyası buraya kaynağı ve lisansıyla yazılır. CC0 atıf istemez; liste yine de tutulur ki bir varlığın nereden geldiği hiçbir zaman belirsiz kalmasın.

Yalnızca **CC0** ya da açıkça ticari ve türev kullanıma izin veren lisanslar kabul edilir. Başka bir oyundan alınmış ya da başka bir oyunu taklit eden varlık kullanılmaz.

| Varlık                                                               | Kaynak                                                                                                                                                      | Lisans                                                       | Nerede kullanılıyor                                                                     |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| Ultimate Fantasy RTS (Quaternius)                                    | [quaternius.com/packs/ultimatefantasyrts.html](https://quaternius.com/packs/ultimatefantasyrts.html)                                                        | CC0                                                          | Binalar, duvar, kapı ve kuleler, köy evleri ve kulesi, ağaç, taş ve altın karoları      |
| RPG Character Pack (Quaternius)                                      | [quaternius.com/packs/rpgcharacters.html](https://quaternius.com/packs/rpgcharacters.html)                                                                  | CC0                                                          | Köylü, mızraklı, okçu, kılıçlı, atlının ve şövalyenin binicisi                          |
| Ultimate Animated Animal Pack (Quaternius)                           | [quaternius.com/packs/ultimateanimatedanimals.html](https://quaternius.com/packs/ultimateanimatedanimals.html)                                              | CC0                                                          | Atlının ve şövalyenin atı, kervanın eşeği, geyik                                        |
| Castle Kit (Kenney)                                                  | [kenney.nl/assets/castle-kit](https://kenney.nl/assets/castle-kit)                                                                                          | CC0                                                          | Mancınık                                                                                |
| RPG Audio (Kenney)                                                   | [kenney.nl/assets/rpg-audio](https://kenney.nl/assets/rpg-audio)                                                                                            | CC0                                                          | Odun kesme, birim seçme, komut, birim hazır, ölüm, takas                                |
| UI Audio (Kenney)                                                    | [kenney.nl/assets/ui-audio](https://kenney.nl/assets/ui-audio)                                                                                              | CC0                                                          | Düğme tıkı, uyarı                                                                       |
| 100 CC0 metal and wood SFX                                           | [opengameart.org/content/100-cc0-metal-and-wood-sfx](https://opengameart.org/content/100-cc0-metal-and-wood-sfx)                                            | CC0                                                          | Çekiç, kazma, temel, bina seçme, binaya vuruş, yıkım, saldırı uyarısı                   |
| 68 Workshop Sounds                                                   | [opengameart.org/content/68-workshop-sounds](https://opengameart.org/content/68-workshop-sounds)                                                            | CC0 (yapan isim belirtilmesini rica ediyor)                  | Bina bitti, çağ atlama                                                                  |
| 20 Sword Sound Effects (StarNinjas)                                  | [opengameart.org/content/20-sword-sound-effects-attacks-and-clashes](https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes)            | CC0                                                          | Kılıç çarpışması ve savurma                                                             |
| Medieval sound effects: Weapon Textures (Ben Jaszczak, Brian Nelson) | [opengameart.org/content/medieval-sound-effects-weapon-textures](https://opengameart.org/content/medieval-sound-effects-weapon-textures)                    | CC0                                                          | Ok ve mancınık atışı                                                                    |
| Medieval: The Old Tower Inn, The Bard's Tale (RandomMind)            | [The Old Tower Inn](https://opengameart.org/content/medieval-the-old-tower-inn), [The Bard's Tale](https://opengameart.org/content/medieval-the-bards-tale) | CC0                                                          | Müzik (döngü sürümleri)                                                                 |
| Medieval fair loop (Woli34)                                          | [opengameart.org/content/medieval-fair-loop](https://opengameart.org/content/medieval-fair-loop)                                                            | CC0                                                          | Müzik                                                                                   |
| Forest Ambience (TinyWorlds)                                         | [opengameart.org/content/forest-ambience](https://opengameart.org/content/forest-ambience)                                                                  | CC0                                                          | Ortam sesi                                                                              |
| Alegreya yazı tipi (Juan Pablo del Peral, Huerta Tipográfica)        | [npm: @fontsource/alegreya](https://www.npmjs.com/package/@fontsource/alegreya), [Google Fonts](https://fonts.google.com/specimen/Alegreya)                 | SIL Open Font License 1.1 (ticari kullanım ve gömme serbest) | Bütün arayüz yazısı (8b); yalnızca Latin ve Latin genişletilmiş alt kümeleri paketlenir |

Çalılar ve yaban domuzu hâlâ kodla üretilen basit şekillerdir (`src/sahne/`); paketlerde domuz yok. Kervanın arabası da kodla kurulur.

## Seslerin hazırlanması

Ham ses paketleri `paketler/sesler`, `paketler/müzik` ve `paketler/ortam` altında arşiv olarak durur; oyun yalnızca hazırlanmış çıktıları kullanır: `src/ses/varlıklar/*.mp3` ve `süreler.json`. Hangi dosyanın hangi adla, nasıl kesilerek alınacağı `src/ses/sesListesi.ts` içindedir. Paketler tek bir klasörde şu alt klasörlere açılır, sonra komut çalıştırılır (ffmpeg gerekir):

| Alt klasör      | İçerik                                                                            |
| --------------- | --------------------------------------------------------------------------------- |
| `kenneyRpg`     | RPG Audio, `Audio` klasöründeki OGG dosyaları                                     |
| `kenneyArayüz`  | UI Audio, `Audio` klasöründeki OGG dosyaları                                      |
| `kılıç`         | 20 Sword Sound Effects, `sword - StarNinjas` klasörü                              |
| `kılıçÇarpışma` | 20 Sword Sound Effects, `sword_clash` dosyaları                                   |
| `ahşapMetal`    | 100 CC0 metal and wood SFX                                                        |
| `atölye`        | 68 Workshop Sounds, `workshop` klasörü                                            |
| `ortaçağSilah`  | Weapon Textures, iki 7z arşivinin içeriği                                         |
| `müzik`         | `Loop_The_Old_Tower_Inn.wav`, `Loop_The_Bards_Tale.wav`, `Medieval_fair_loop.ogg` |
| `ortam`         | `Forest_Ambience.mp3`                                                             |

```bash
node araçlar/sesleriHazırla.mjs <paketler klasörü>
```

Her ses gerekiyorsa baştaki sessizliğinden ayıklanır, listedeki en uzun süreye kesilip sonu yumuşakça kısılır, tepe düzeyi -1 dB'ye getirilir ve MP3'e çevrilir: efektler tek kanal 96 kbps, müzik çift kanal 128 kbps, ortam çift kanal 96 kbps. MP3 kodlayıcısı başa ve sona sessizlik ekleyebildiği için her dosyanın gerçek süresi `süreler.json`'a yazılır; oyun döngüleri bu süreye göre kurar ki müzik ve ortam sesi kesintisiz dönsün.

## Modellerin hazırlanması

Ham model paketleri `paketler/modeller` altında arşiv olarak durur; oyun yalnızca hazırlanmış çıktıyı kullanır: `src/sahne/varlıklar/modeller.glb`. Hangi dosyanın hangi adla, hangi boyda ve hangi animasyonlarla alınacağı `src/sahne/modelListesi.ts` içindedir. Paketler indirilip tek bir klasörde şu alt klasörlere açılır, sonra komut çalıştırılır:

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

- **rts:** `TowerHouse_FirstAge`, `TowerHouse_SecondAge`, `Houses_FirstAge_{1,2,3}_Level1`, `Houses_FirstAge_{1,2,3}_Level3`, `Houses_SecondAge_1_Level2`, `Houses_SecondAge_{2,3}_Level1`, `Storage_{FirstAge,SecondAge}_Level1`, `Farm_FirstAge_Level3`, `Farm_FirstAge_Level3_Wheat`, `Farm_SecondAge_Level{1,3}`, `Windmill_{FirstAge,SecondAge}`, `Barracks_FirstAge_Level3`, `Barracks_SecondAge_Level{1,3}`, `Archery_{FirstAge,SecondAge}_Level1`, `WatchTower_FirstAge_Level3`, `WatchTower_SecondAge_Level3`, `Wonder_SecondAge_Level3`, `Wall_FirstAge`, `Wall_SecondAge`, `WallTowers_Door_FirstAge`, `WallTowers_Door_SecondAge`, `WatchTower_FirstAge_Level2`, `WatchTower_SecondAge_Level2`, `Resource_Tree1`, `Resource_Tree2`, `Resource_PineTree`, `Resource_Rock_{1,2}`, `Resource_Gold_{1,2}`
- **karakter:** `Monk` (köylü), `Cleric` (mızraklı), `Ranger` (okçu), `Warrior` (kılıçlı, şövalyenin binicisi), `Rogue` (atlının binicisi)
- **hayvan:** `Horse`, `Horse_White`, `Donkey`, `Deer`
- **kale:** `siege-catapult`
