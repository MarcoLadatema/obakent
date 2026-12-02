# Obakent: Oyun Tasarımı

Obakent, `marcoladatema.com` ziyaretçilerine sürpriz olarak sunulan, tarayıcıda oynanan küçük bir gerçek zamanlı strateji oyunudur. Oyuncu bir göçebe obasından başlar, çağlar boyunca yurdunu büyütür ve haritanın öbür ucundaki yapay zekâ rakibiyle bölgeler için yarışır.

Bu belge oyunun ne olduğunu ve ne olmadığını tanımlar. Bir özellik buraya uymuyorsa ya belge güncellenir ya özellik yapılmaz.

## Temel kararlar

| Konu       | Karar                                                                          |
| ---------- | ------------------------------------------------------------------------------ |
| Tür        | Tepeden bakan 3D, low poly, gerçek zamanlı strateji                            |
| Ton        | Sevimli, oyuncak gibi; masa üstünde duran bir diorama hissi                    |
| Maç süresi | 15–25 dakika, tek maç                                                          |
| Rakip      | Tek yapay zekâ; Kolay / Normal / Zor                                           |
| Harita     | 128 × 128 karo, her maçta rastgele üretilir; aynı tohum aynı haritayı verir    |
| Platform   | Masaüstünde fare ve klavye, telefonda dokunmatik kontroller                    |
| Dil        | Türkçe ve İngilizce; dil adresteki `?dil=tr` / `?dil=en` parametresinden gelir |
| Dağıtım    | Yalnızca tarayıcı; indirilebilir sürüm yok                                     |

## Özgünlük

Oyun türü ve oynanış fikri bilinen RTS oyunlarından esinlenir. **Adlar, arayüz, görseller ve sesler bize aittir** ya da CC0 lisanslıdır. Başka bir oyunun uygarlık, birim veya bina adı, arayüz düzeni ya da müziği kullanılmaz.

## Çağlar

Dört çağ vardır. Her çağ yeni binalar ve birimler açar; çağ atlamak kaynak ve zaman ister.

1. **Taş Devri**: oba, toplayıcılar, mızraklılar
2. **Tunç Çağı**: tarla, kışla, okçular
3. **Demir Çağı**: demirci, kılıçlılar, gözcü kulesi
4. **Orta Çağ**: kale, şövalyeler, mancınık

Kesin birim ve bina listesi ilgili faz başladığında bu belgeye işlenir.

## Ekonomi

Dört kaynak vardır: **yiyecek**, **odun**, **taş**, **altın**.

| Kaynak  | Nereden      | Karodaki miktar | Toplama hızı (birim/sn) |
| ------- | ------------ | --------------- | ----------------------- |
| Yiyecek | Meyve çalısı | 100             | 0,65                    |
| Odun    | Ağaç         | 80              | 0,55                    |
| Taş     | Taş yatağı   | 150             | 0,40                    |
| Altın   | Altın madeni | 200             | 0,35                    |

- **Altın** nadirdir: her başlangıcın yakınında küçük bir maden vardır, gerisi haritaya seyrek dağılır. Bu fazda altınla alınan bir şey yoktur; çağ atlama (4. faz) ve ileri birimler (5. faz) altın ister.

- Kaynakları **köylüler** toplar. Bir köylü en fazla **10** birim taşır, sonra en yakın oba ya da ambara götürüp bırakır ve aynı kaynağa döner.
- **Yük kaybolmaz.** Sırtında yük olan köylü başka cins bir kaynağa gönderilirse önce en yakın oba ya da ambara uğrayıp yükünü bırakır, sonra yeni kaynağa gider. Aynı cins kaynağa gönderilirse yükünü sırtında tutup toplamaya devam eder. İşi bitip boşa çıkan köylü de toplanma alanına gitmeden önce yükünü bırakır. Bırakılacak hiçbir bina yoksa başka cins kaynağa giden köylünün eski yükü kaybolur.
- Kaynak tükenince karo açılır (yürünebilir olur). Köylü yakındaki aynı türden kaynağa kendiliğinden geçer; yakında yoksa boşta kalır.
- Bir kaynağa sol tıklayınca türü, kalan miktarı ve onu toplayan köylü sayısı görünür.
- Boştaki köylü sayısı arayüzde görünür; tek tıkla ya da `.` tuşuyla sıradaki boştaki köylü seçilir.
- Yiyecek, ileride av hayvanları ve tarlalarla da gelecek (Tunç Çağı).

**Başlangıç:** 200 yiyecek, 200 odun, 100 taş, 0 altın, 6 köylü, 1 oba.

### Oba

Oyuncunun merkez binasıdır; 3 × 3 karo kaplar.

- Kaynaklar obaya bırakılır.
- **Köylü üretir:** 50 yiyecek, 10 saniye. Sıraya en fazla 5 köylü alınır; sıradaki köylü iptal edilirse bedeli geri verilir.
- **Nüfus:** her oba 20 nüfus sağlar. Sınır doluyken üretim bekler.
- Oba seçiliyken sağ tık **toplanma noktası** koyar. Toplanma noktası bir kaynaksa yeni köylü doğrudan toplamaya başlar; kendi yarım temelinse kurmaya katılır.

## Binalar

Taş Devri'nde üç bina kurulur. Sonraki çağların binaları 4. fazda eklenir.

| Bina  | Alan  | Bedel             | Kurma süresi | Görevi                                                       |
| ----- | ----- | ----------------- | ------------ | ------------------------------------------------------------ |
| Oba   | 3 × 3 | 200 odun, 100 taş | 60 sn        | Köylü üretir, kaynak bırakılır, 20 nüfus, bölgeyi sahiplenir |
| Çadır | 2 × 2 | 40 odun           | 15 sn        | 5 nüfus                                                      |
| Ambar | 2 × 2 | 80 odun           | 25 sn        | Kaynak bırakılır                                             |

**Kurma akışı:**

- Köylü seçiliyken panelde bina düğmeleri görünür. Kısayollar klavyedeki yerlerine göre seçilir: `Z` çadır, `X` ambar, `C` oba.
- Bina seçilince imlecin altında yarı saydam bir hayalet belirir: kurulabilecek yerde yeşil, kurulamayacak yerde kırmızıdır.
- Sol tık temeli koyar. `Shift` basılıysa aynı binadan bir tane daha koymak için hayalet kalır. Sağ tık ya da `Esc` vazgeçer.
- Bedel temel konunca düşer. Temel karoları hemen kapatır; içinde kalan birimler en yakın boş karoya çıkar, yolu temelden geçen birimler yeni yol bulur.
- Seçili köylüler temele yürür ve kurar. Tek köylü binayı tablodaki sürede bitirir; her ek köylü hızı tek köylünün %60'ı kadar artırır (2 köylü 1,6 kat, 3 köylü 2,2 kat).
- Köylü seçiliyken kendi temeline sağ tıklamak köylüleri kurmaya yollar.
- Temel bitince kuranlar 8 karo içindeki yarım kalmış başka bir temele geçer. Yoksa ambarı kuranlar ambarın yakınındaki en yakın kaynağı toplamaya başlar; diğerleri boşta kalır.
- Temel seçilince ilerlemesi görünür. Panelden ya da `Delete` tuşuyla iptal edilebilir; yapılmamış kısmın bedeli geri verilir (yarısı yapılmış temel bedelin yarısını geri verir, aşağı yuvarlanır).
- Yıkılan ya da iptal edilen bina bir anda kaybolmaz: sallanıp yana yatarak çöker, çevresinden toz kalkar. Ölen birim de yana devrilip toprağa gömülür.
- Oyuncu kendi bitmiş binasını panelden ya da `Delete` tuşuyla yıkabilir. Bedel geri verilmez. Kazara yıkmamak için onay iki adımlıdır: 3 saniye içinde ikinci kez basılınca bina yıkılır. Üretim sırasındaki birimlerin bedeli geri verilir. Savaşta yıkım 5. fazda gelir.
- Temel nüfus vermez, kaynak kabul etmez, köylü üretmez. Bunların hepsi bina bitince başlar.

**Yerleşim kuralları:** binanın bütün karoları haritanın içinde, su olmayan, kaynak ve bina bulunmayan karolar olmalıdır. Temeller de bina sayılır: art arda hızlı konan temeller birbirinin içine giremez. Binalar birbirine bitişik kurulabilir. Hayalet harita kenarında içeride tutulur, dışarı taşmaz.

## Bölgeler

Harita 16–20 bölgeye ayrılır. Su karoları hiçbir bölgeye ait değildir.

- **Üretim:** iki başlangıç noktası birer bölgenin merkezidir. Kalan merkezler ayna simetrisiyle çift olarak seçilir (bir merkez ve haritanın ortasına göre karşılığı); haritanın ortası kuruysa oraya da bir merkez konabilir. Her kara karosu en yakın merkezin bölgesine girer. Çok küçük kalan bölge silinir ve karoları komşulara dağıtılır. Aynı tohum aynı bölgeleri verir.
- **Sahiplik:** bir bölgede **bitmiş** obası olan taraf o bölgenin sahibidir. Temel bölgeyi sahiplenmez. Oba yıkılırsa bölge sahipsiz kalır.
- **Oba temeli** yalnızca sahipsiz bir bölgeye konur ve bütün karoları aynı bölgede olmalıdır. Aynı bölgeye iki taraf da oba temeli koyabilir (bir taraf en fazla bir tane). Bölgede ilk biten oba, oradaki bütün öbür oba temellerini iptal ettirir; iptal edilen temelin yapılmamış kısmının bedeli sahibine geri verilir. Böylece her bölgede en fazla bir bitmiş oba olur.
- **Çadır ve ambar** yalnızca sahibi olunan bölgeye kurulur; bütün karoları o bölgededir.
- Bölge sınırları zeminde ince şeritlerle çizilir. Şerit sınırın iki yanında ayrı boyanır: sahipli bölgenin yanı sahibin renginde, sahipsiz bölgenin yanı açık renktedir.
- Üst şeritte oyuncunun sahip olduğu bölge sayısı görünür ("Bölge 1/18").
- Kurulamayan yere tıklanınca nedeni kısa bir uyarıyla söylenir: engel var, bölge senin değil, bu bölgede zaten oba var, bu bölgede zaten oba temelin var, kaynak yetmiyor.

### Toplanma alanı

Boşta kalan köylüler olduğu yerde durmaz; kendi bölgesindeki obanın yakınındaki toplanma alanına gidip sıra hâlinde dizilir.

- Her sahipli bölgenin bir toplanma alanı vardır: obayla arasında 1 ile 7 karo boşluk kalan, 4 × 3 yerlik bir dikdörtgen. Alanın çevresinde bir karo boşluk bırakılır. Kaynak ve bina bulunan yerlerden uzak olan alan seçilir ki yollar ve toplama yerleri kapanmasın. Sıkışık bir bölgede önce 3 × 2 alan, o da sığmazsa çevre boşluğu olmadan 4 × 3 alan denenir.
- Köylü işi bitince (kaynak tükendi, temel bitti) ya da üretilip toplanma noktası olmadan çıkınca 1,5 saniye bekler, sonra alandaki ilk boş yere yürür. Alan doluysa yakındaki boş karoya gider.
- Köylü önce bulunduğu bölgenin alanına gider. O bölge kendi tarafının değilse en yakın kendi obasının bölgesine gider. Hiç obası yoksa yerinde kalır.
- **Oyuncunun bilerek yürüttüğü köylü** varınca yerinde bekler, toplanma alanına dönmez.
- Toplanma alanındaki köylü boşta sayılır: boştaki sayacında görünür ve yeni iş verilince alandan ayrılır.
- Alanın üstüne bina kurulursa alan yeniden seçilir.

**Zafer koşulu:** tek bir koşul vardır, rakibi yok etmek: bütün binaları yıkılan ve bütün birimleri ölen taraf kaybeder. Bölgeler zafer getirmez; kaynak, nüfus ve yer sağlar.

## Harita

- 128 × 128 karo. İki başlangıç haritanın karşılıklı köşelerine yakındır; aralarında yaklaşık 125 karo vardır (yürüyerek bir dakika kadar).
- Göl ve koylar, ormanlar, taş yatakları, meyve çalıları ve altın madenleri gürültüyle dağıtılır. Her başlangıcın çevresi aynı kaynak setiyle, ayna simetrisiyle donatılır.
- **Küçük harita** sağ üst köşededir: araziyi, kaynakları, binaları, birimleri ve kameranın gördüğü alanı gösterir. Sol tık ya da sürükleme kamerayı oraya götürür; sağ tık seçili birimleri oraya yürütür.
- Haritaya sonra eklenecekler (6. faz): av hayvanları, nehirler ve köprüler, tarafsız köyler.

## Yapay zekâ

5. faza kadar rakip yalnızca geçici bir kuralla oynar: boşta kalan köylüleri birkaç saniyede bir, hazinede en az olan kaynağın en yakın karosuna gönderilir (`src/oyun/rakipYerTutucusu.ts`). Rakip bu sürede bina kurmaz. Gerçek yapay zekâ gelince bu kural silinir.

Zorluk seviyesi yapay zekânın hızını, ekonomi verimliliğini ve saldırganlığını değiştirir; hile (bedava kaynak) yalnızca Zor seviyede ve küçük ölçüde kullanılır.

## Görsel ve ses

- **Modeller:** CC0 lisanslı low poly paketler (Quaternius, Kenney, KayKit). Paketler gelene kadar kodla üretilen basit şekiller yer tutucudur.
- **Ses efektleri ve müzik:** CC0 ya da telifsiz kaynaklar.
- CC0 atıf istemese de her dış varlığın kaynağı `Documentation/Varlıklar.md` dosyasına yazılır.

## Teknik

| Konu        | Karar                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------- |
| Dil         | TypeScript                                                                                  |
| Derleme     | Vite                                                                                        |
| 3D          | Three.js, `WebGLRenderer` (WebGPU çizicisi çok nesneli sahnelerde hâlâ yavaş)               |
| Yol bulma   | Karo ızgarasında A\*; kare başına bir arama bütçesi vardır, aşan istek sonraki kareye kalır |
| Gölge       | Güneşin gölge kamerası yalnızca kameranın baktığı yeri kapsar; alan yakınlaştırmayla büyür  |
| Rastgelelik | Tohumlu sözde rastgele üreteç; oyun mantığı `Math.random` kullanmaz                         |
| Yayın       | `main` dalına push → GitHub Actions → GitHub Pages → `marcoladatema.com/obakent/`           |

Oyun mantığı (harita, yol bulma, birim durumu) Three.js'e bağlı değildir; görünüm katmanı mantığı okur ve çizer. Bu sayede mantık testle sınanabilir.

## Dokunmatik kontroller

- Tek parmakla sürükleme kamerayı taşır. İki parmağı açıp kapatmak yakınlaştırır veya uzaklaştırır. İki parmağı çevirmek kamerayı döndürür ve yakınlaştırmayla aynı anda çalışır. Küçük harita da kamerayı taşır.
- Haritada kısa süre basılı tutup kutu görünce sürüklemek, kutunun içindeki oyuncu birimlerini seçer.
- Birime, binaya veya kaynağa dokunmak seçim yapar. Emir ver düğmesinden sonra haritaya dokunmak seçili birimi yürütür, kaynak toplatır veya kurmaya gönderir. Oba seçiliyken aynı işlem toplanma noktasını belirler.
- Bina menüsünden tür seçildikten sonra haritaya dokunmak konumu önizler. Kur düğmesi temeli koyar, Vazgeç düğmesi yerleştirmeyi kapatır.
- Oyun yatay ve dikey ekranda çalışır. Obaya dön, boştaki köylüyü seç ve seçimi temizle işlemlerine ekrandan ulaşılır.

## Site ile ilişki

Oyun kendi deposunda yaşar. Kişisel site (`MarcoLadatema.github.io`) yalnızca Projeler bölümündeki kayıtla ve oyunu bir çerçevede gösteren sayfayla oyuna bağlanır. Site oyunun koduna bağımlı değildir; oyun da siteye.

## Fazlar

| Faz       | Kapsam                                                                  | Durum              |
| --------- | ----------------------------------------------------------------------- | ------------------ |
| 1         | İskelet, yayın hattı, rastgele harita, kamera, birim seçme ve yürütme   | ✅                 |
| 2         | Ekonomi: kaynak toplama, oba, köylü üretimi, arayüzde kaynak sayaçları  | ✅                 |
| 3         | Bina kurma, bölgeler, 128 × 128 harita, küçük harita, altın             | ✅                 |
| 3 sonrası | Dokunmatik kontroller ve mobil arayüz                                   | ✅                 |
| 4         | Çağ atlama                                                              |                    |
| 5         | Savaş ve yapay zekâ rakip, zafer koşulu, zorluk seviyeleri              |                    |
| 6         | Harita zenginliği: av hayvanları, nehirler ve köprüler, tarafsız köyler |                    |
| 7         | CC0 modeller, ses efektleri, müzik                                      |                    |
| 8         | Ana menü, sitedeki "Oyna" düğmesi ve çerçeve sayfası                    |                    |
