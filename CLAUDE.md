# Obakent: Proje Yönergesi

Tarayıcıda oynanan küçük bir RTS. Vite + TypeScript + Three.js. Kişisel sitenin (`MarcoLadatema/MarcoLadatema.github.io`) alan adı altında `marcoladatema.com/obakent/` adresinde GitHub Pages proje sitesi olarak yayınlanır.

Tasarımın tek kaynağı `Documentation/OyunTasarımı.md`'dir. Kapsam dışı bir özellik eklenmeden önce belge güncellenir.

## Komutlar

| Komut            | İş                              |
| ---------------- | ------------------------------- |
| `npm run dev`    | Geliştirme sunucusu             |
| `npm test`       | Birim testleri                  |
| `npm run build`  | `tsc --noEmit` + Vite derlemesi |
| `npm run format` | Prettier (`printWidth: 100`)    |

**Push öncesi `npm test` ve `npm run build` çalıştır.** Yayın hattı ikisini de çalıştırır; kırık bir test yayını durdurur.

## Kurallar

- **Adlandırma:** Sınıf, metot, değişken, dosya adları ve yorumlar Türkçedir; Türkçe karakter kullanılır (`haritaÜreteci.ts`, `seçililer`). Three.js, DOM ve TypeScript'in kendi API adları olduğu gibi kalır.
- **Mantık ve görünüm ayrıdır.** `çekirdek/`, `dünya/`, `yolBulma/`, `birimler/`, `binalar/`, `ekonomi/`, `çağlar/`, `savaş/`, `oyun/`, `yapayZekâ/`, `doğa/`, `köyler/` Three.js'e bağımlı olamaz; testler bu katmanı sınar. Çizim `sahne/`, girdi `girdi/`, DOM arayüzü `arayüz/`, ses `ses/` altındadır.
- **Rastgelelik tohumludur.** Oyun mantığı `Math.random` kullanmaz; `Rastgele` sınıfını kullanır. Aynı tohum aynı haritayı vermelidir (testi var).
- **Arayüz metni HTML'e ya da koda gömülmez.** Her metin `src/arayüz/diller/tr.json` ve `en.json` içindedir; iki dosyanın anahtarları derleme anında karşılaştırılır.
- **Varlık yolları `base: "/obakent/"` ile çalışmalıdır.** Kök-göreli mutlak yol (`/model.glb`) yazılmaz; Vite'ın `import` ya da `import.meta.env.BASE_URL` yolu kullanılır.
- **Dış varlıklar** yalnızca CC0 ya da eşdeğer lisanslıdır ve `Documentation/Varlıklar.md`'ye kaynağıyla yazılır.
- **Modeller tek dosyadadır:** `src/sahne/varlıklar/modeller.glb`, `node araçlar/modelleriHazırla.mjs <paketler klasörü>` ile `modelListesi.ts`'ten üretilir; paketler depoya girmez (klasör düzeni `Documentation/Varlıklar.md`'de). Oyun modeli adıyla bulur, yoksa kodla üretilen yedek şekle düşer (testler hep yedeği kullanır). Yükleyici düğüm adlarındaki noktayı siler; ad aranırken `PropertyBinding.sanitizeNodeName` kullanılır.
- **Sesler tek klasördedir:** `src/ses/varlıklar/*.mp3` ve `süreler.json`, `node araçlar/sesleriHazırla.mjs <paketler klasörü>` ile `sesListesi.ts`'ten üretilir (ffmpeg gerekir); paketler depoya girmez (klasör düzeni `Documentation/Varlıklar.md`'de). Mantık katmanı ses çalmaz: olayı `Oyun.sesOlayıEkle` ile ses olayı halkasına yazar (atış halkası gibi, yeni nesne oluşturmadan); `ses/sesSistemi.ts` halkayı okur, hangi sesin ne kadar yüksek ve hangi yandan çalacağına karar verir. Düzey, aralık ve olay eşlemesi `ses/sesKuralları.ts`'tedir. İş sesleri (balta, kazma, çekiç) olay yazmaz; ses sistemi işçileri 0,35 saniyede bir tarar.
- **Zemin basamaklıdır; hiçbir şey ortadaki karonun yüksekliğine güvenmez.** Bina ve köy kapladığı alanın en yüksek karosuna oturur (`Harita.alanınEnYükseği`, `binaYerleştir` bunu karolara yazar ve `zeminYüksekliği` bina karosunda bunu döndürür); alçak kalan karoların üstünü görünümde bir kaide doldurur. Zemine yatırılan her halka (seçim, takım, kaynak, hedef işareti) `sahne/halkaZemini.ts` ile çemberinin altındaki en yüksek zemine konur. Yeni bir zemin işareti eklenirse o da bu yardımcıyı kullanır.
- **Canlı modeller** (birimler, geyik) `canlıKopyası` ile kopyalanır: iskelet ve `AnimationMixer` kopyanındır, geometri ve tek malzeme paylaşılır. Klip `klibeGeç` ile değişir; aynı klip istenince bir şey yapmaz, her karede çağrılabilir. Havuzdan dönen kopya `canlıyıSıfırla` ile baştan başlar.
- **Arayüz yazımı sade olur.** Oyunda görünen hiçbir metinde uzun tire (—) ya da yarım tire (–) kullanılmaz; yerine iki nokta, virgül ya da ayrı satır gelir. Süslü, abartılı ya da "yapay zekâ yazmış" hissi veren ifadelerden kaçınılır: kısa, düz, bilgi veren cümleler.
- **Arayüz renkleri `stil.css`'teki `:root` değişkenlerinden gelir** (parşömen, 8b): `--kâğıt`, `--panel`, `--düğme`, `--birincil`, `--vurgu`, `--çizgi`. Yeni bir panel ya da düğme sabit renk (`#fff` gibi) yazmaz. Yazı tipi Alegreya'dır ve paket olarak gelir (`@fontsource/alegreya`, yalnızca Latin alt kümeleri); dış yazı tipi sunucusu kullanılmaz. Sayı yazan yerler `font-variant-numeric: lining-nums tabular-nums` kullanır, yoksa Alegreya'nın eski biçimli rakamları çıkar.
- **Özgünlük:** Tür bilinen RTS oyunlarından esinlenir ama başka bir oyunun adlarını, arayüzünü, görsellerini ya da müziğini kullanmaz.

## Performans düzeni

Oyun saniyede 60 kare çizer; her karede çalışan kodun ürettiği çöp, çöp toplayıcı devreye girince takılma olarak geri döner. Kurallar:

- **Kare döngüsünde yeni nesne, dizi ya da metin oluşturulmaz.** Her karede çalışan yerler (`Oyun.güncelle`, görünümlerin `güncelle`'si, HUD, küçük harita) geçici değerleri sınıf alanlarında ya da modül düzeyindeki vektörlerde tutar ve yeniden yazar. `filter`/`map`/yayma (`[...]`) yerine sayan döngü kullanılır.
- **Olay anında ayırmak serbesttir.** Oyuncu komutu, yol araması, bina kurulması gibi seyrek olaylarda dizi ve nesne oluşturulabilir.
- **Türetilmiş bilgi önbelleğe alınır.** Binalardan türeyen bilgi (bölge sahipleri, toplanma alanları) `Oyun.binaSürümü` değişmedikçe yeniden hesaplanmaz; görünüm de değişikliği bu sayıdan ya da aynı dizinin döndürülmesinden anlar.
- **Three.js nesneleri havuzdan gelir.** Ölen birimin, yıkılan binanın modeli silinmez: animasyonu bitince gizlenip türüne göre havuza döner, yeni gelen önce havuzdan alır. Hedef işaretleri ve toz parçaları açılışta kurulan sabit havuzlardır. Geometri ve malzeme paylaşılır; yalnızca saydamlığı tek tek değişen nesnelerin kendi malzemesi vardır.
- **DOM'a yalnızca değişen yazılır.** Sayaçlar değeri değişince biçimlenir; panel seçim değişince hemen, değişmezse saniyede 10 kez denetlenir.
- **Ekran dışındaki birimin animasyonu ilerlemez.** Animasyon karıştırıcısı yalnızca birim ekrandayken güncellenir; dışarıdayken süre birikir ve birim ekrana girdiği karede, çizimden önce tek seferde ilerler (`birimGörünümü.ts`, `GÖRÜŞ_PAYI`). 7b'de 212 birim için birim görünümü kare başına ortalama 2,1 ms sürdü. Nüfus tavanı 200'e çıkınca ölçüldü: her karede bütün karıştırıcılarla 452 birimde 8,4 ms; ekran dışı durdurulunca 412 birimde (161'i ekranda) 3,9 ms, 212 birimde 1,9 ms. Bütün birimler aynı anda ekrandaysa kazanç yoktur; o durum için uzaktaki birimlerin seyrekleştirilmesi sonraki adımdır.
- **Harita parçalara bölünür.** Zemin blokları, ağaçlar, taşlar, altın ve çalılar kurulunca 16 karoluk kare parçalara bölünür (`haritaGörünümü.ts`, `PARÇA_BOYU`); kamera ve güneşin gölge kamerası görmedikleri parçayı çizmez. Tek parçayken bütün harita her karede iki kez (ekran ve gölge) çiziliyordu: 1300×800 ekranda varsayılan yakınlıkta 3,83 milyon üçgen (135 çizim çağrısı), bölünce 0,93 milyon (318 çağrı); en uzakta 4,05 milyondan 1,34 milyona. 32 karoluk parça 1,50 milyon üçgen, 234 çağrı verdi. Haritaya yeni bir örnekli nesne eklenirse bölme kendiliğinden ona da uygulanır; kurulumdan sonra örneği değişen her şey (`kaynakGüncelle` gibi) yeni parçadaki yeri kullanmalıdır.
- **Dış kuşak durağandır.** Haritanın çevresindeki kuşak açılışta bir kez kurulur (`dünya/dışKuşak.ts` veri, `sahne/dışKuşakGörünümü.ts` çizim). Haritanın zemin gürültülerini ve nehir eğrisini kullanır (`zeminGürültüleri`, `nehirEğrisi`); harita üretecinde bu gürültüler değişirse kuşak da onları izler. Uzaklaştıkça bloklar irileşir (1, 2, 4 karo). Bloklar 64, ağaçlar 32 karoluk parçalara bölünür ki ekran dışındaki parçalar çizilmesin: 7d-1'de 1300×800 ekranda kuşak çizilen üçgenlere %5–9 ekledi. Kuşaktaki dağlar kenardan uzaklıklarının 0,72 katından yükseğe çıkmaz; kenara bakan kameranın önünü kapatmasınlar diye bu sınırın testi vardır.
- **Yapay zekâ seyrek karar verir** (zorluğa göre 1–3 saniyede bir); karar anında ayırmak serbesttir ama tek karar birkaç milisaniyeyi geçmemelidir. Pahalı aramalar (kaynak, bina yeri) içten dışa halka halka yapılır, sonuçsuz kalan bina yeri araması 15 saniye tekrarlanmaz.
- **Yol aramasının kare bütçesi vardır** (`KARE_BÜTÇESİ`). Bütçe bitince iş mantığı yol istemeyi sonraki kareye bırakır; yeni bir yol isteyen kod `yolBütçesiVarMı()` ile sorar.
- **Bellek ölçümü:** oyun mantığı uzun süre çalıştırıldığında yığın büyümemelidir. 4. fazda 20 dakikalık simülasyonda 10,4–11,0 MB arasında kaldı; 5a'da iki taraf geçici rakip kuralıyla savaşırken 45 dakikada 11,4 MB civarında düzleşti; 5b'de iki Normal yapay zekâ 40 dakikada 12,4 MB civarında düzleşti; 6a'da av hayvanlarıyla 13,4 MB civarında düzleşti; 6b'de nehir ve geçitlerle 40 dakikada 13,1 MB civarında düzleşti; köprü yol ölçümü eklenince (yapay zekânın uzaklık haritaları, her biri 64 KB) 35. dakikadan sonra 14,1 MB civarında düzleşti ve 60 dakikaya kadar öyle kaldı; 6c-1'de köylerle iki Normal yapay zekâ 13,3–13,9 MB arasında kaldı (köyler maçı 35–41. dakikada bitirdiği için ölçüm maç sonuna kadar sürdü); 6c-2'de kervan ve takasla 60 dakikalık maçta 35. dakikadan sonra 14,1–14,4 MB arasında düzleşti (bu ölçüm, teslim olmuş köyün başında iki ordunun beklediği kilitlenme düzeltilmeden önceydi; düzeltmeden sonra aynı maç 33. dakikada 13,9 MB'de bitti). Büyük bir değişiklikten sonra bu ölçüm tekrarlanır.

## Girdi düzeni: fare ve dokunmatik

Fare ve dokunmatik aynı tuvali dinler; olaylar `pointerType` ile ayrılır.

- **Fare** `SeçimDenetleyici`, `YerleştirmeDenetleyici` (yakalama evresinde, seçimden önce) ve `KameraDenetleyici`'dedir. Bu üçü `pointerType === "touch"` olan olayı yok sayar.
- **Dokunmatik** yalnızca `girdi/dokunmatikDenetleyici.ts`'dedir. Durumları: `bekliyor` → dokunma ya da `kaydır` (tek parmak, 8 px eşiği), basılı tutma (350 ms) → `seçim` kutusu, iki parmak → `çoklu` (açıp kapatma yakınlaştırır, çevirme 4°'yi geçince döndürür). Parmak `tutulabilirMi` olan bir yerde (yerleştirme hayaleti) inerse kip `taşı` olur: sürükleme kamerayı değil o nesneyi taşır. Kendisi oyunu bilmez; `main.ts`'teki eylemleri çağırır. İki parmak hesabı kare döngüsünde `dokunmatik.güncelle()` ile bir kez yapılır.
- **Emir kipi:** dokunmatikte sağ tık yoktur. "Emir ver" düğmesi `main.ts`'teki `emirBekleniyor`'u açar; sonraki dokunuş `SeçimDenetleyici.dokunarakKomutVer` ile komut olur. Seçim komut alamaz hâle gelince kip kendiliğinden kapanır.
- **Yerleştirme:** fare ile ilk tık hayaleti sabitler (`sabit`), sabit hayaletin üstüne ikinci tık kurar, Shift ile tık hemen kurar. Dokunmatikte hayalet ekran ortasında başlar; sürükleme `sürükleyerekTaşı`, dokunuş `dokunulanYereTaşı` ile taşır, hayaletin sağındaki ✓ `sabitYereKur` ile kurar. ✓/✕ kutusunun yeri her karede `main.ts`'te taban köşelerinin izdüşümünden hesaplanır, `MobilKontroller.düğmeleriKonumla` yalnızca piksel değişince yazar.
- **Arayüz:** `arayüz/mobilKontroller.ts` düğmeleri yönetir ve DOM'a yalnızca değişeni yazar. `<html>`'e `dokunmatik` sınıfı eklenir (`hover: none` ve `pointer: coarse` ya da ilk parmak dokunuşu); mobil düzen `stil.css`'te `.dokunmatik` altındadır.
- **Menü (8a):** `arayüz/menü.ts` ana menüyü, duraklatmayı ve alt sayfaları yönetir; `menü.açık` iken kare döngüsü oyuna ve görünümlere `dt = 0` geçirir (görünümlerin süsleme saati de durur), klavye kısayolları çalışmaz. Esc zinciri `main.ts`'tedir: yerleştirme, emir kipi, seçim, sonra duraklatma. Sayfayı yenileyen menü işlemleri (başka harita, yeni maç, dil) tek kullanımlık işaretlerini `sessionStorage`'a yazar; `açılışKararı` açılışta okuyup siler. Görüntü ve kamera ayarları `arayüz/ayarlar.ts`'te (saf, testli), sayfası `arayüz/ayarlarPaneli.ts`'tedir. Arayüz boyutu panellere CSS `zoom` ile uygulanır; konumu piksel olarak hesaplanan öğeler (hayalet düğmeleri, seçim kutusu) bunun dışında tutulur.
- **Bina taşıma:** taşıma bir `KurmaGörevi`dir (`söküm: true`); sökenler `kuranSayısı`'na sayılmaz, `sökenSayısı`'na sayılır. Eski bina `taşımaHedefi`, yeni temel `taşınan` ile birbirine bağlıdır; temel `taşınan` boşalana kadar ilerlemez. Taşıma temeli `bedelsiz`dir, iptalinde iade yapılmaz.
- **Yeni bir fare komutu eklenince dokunmatik karşılığı da düşünülür:** ya bir dokunma hareketi ya da mobil düğme. Klavye kısayolu olan bir işin (H, boştaki köylü, Escape) ekranda bir karşılığı olmalıdır.

## Site ile ilişki

Oyun siteye bağımlı değildir; site de oyunun koduna. Site oyunu `?dil=tr|en` parametresiyle bir çerçevede açar. Bu parametre ve `/obakent/` yolu iki depo arasındaki tek sözleşmedir; değişirse sitedeki proje kaydı da güncellenir. Menüdeki tam ekran düğmesinin çerçevede çalışması için sitenin çerçevesi `allow="fullscreen"` taşımalıdır.
