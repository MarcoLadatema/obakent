# Ham paketler

Oyunun modelleri ve sesleri bu paketlerden hazırlanır. Oyun bu klasörü okumaz; yalnızca hazırlanmış çıktıları kullanır (`src/sahne/varlıklar/modeller.glb`, `src/ses/varlıklar/`). Kaynaklar ve lisanslar `Documentation/Varlıklar.md`'dedir; hepsi CC0'dır.

| Klasör     | İçerik                                                                                                                                                                             |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `modeller` | Ultimate Fantasy RTS (tam glTF paketi; `_ilk` ilk yüklenen, yalnızca 50 dosyalık sürüm), RPG Character Pack, Ultimate Animated Animal Pack, Kenney Castle Kit                      |
| `sesler`   | Kenney RPG Audio ve UI Audio, 100 CC0 metal and wood SFX, 68 Workshop Sounds (`workshop.7z`), 20 Sword Sound Effects (iki arşiv), Medieval sound effects: Weapon Textures (iki 7z) |
| `müzik`    | The Old Tower Inn, The Bard's Tale (döngü ve tam sürümler), Medieval fair loop                                                                                                     |
| `ortam`    | Forest Ambience (oyunda kullanılan) ve denenmiş kuş ve rüzgâr ortam sesleri                                                                                                        |

Modelleri ya da sesleri yeniden üretmek için arşivler açılır ve `Documentation/Varlıklar.md`'deki alt klasör düzenine konur, sonra `node araçlar/modelleriHazırla.mjs <klasör>` ya da `node araçlar/sesleriHazırla.mjs <klasör>` çalıştırılır.
