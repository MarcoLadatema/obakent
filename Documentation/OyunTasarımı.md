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

Dört çağ vardır: **Taş Devri**, **Tunç Çağı**, **Demir Çağı**, **Orta Çağ**. Her taraf Taş Devri'nde başlar. Çağ atlamak kaynak ve zaman ister; yeni çağ yeni binalar ve geliştirmeler açar.

| Hedef çağ  | Bedel                   | Süre   | Şart                                  |
| ---------- | ----------------------- | ------ | ------------------------------------- |
| Tunç Çağı  | 400 yiyecek             | 50 sn  | Yok                                   |
| Demir Çağı | 700 yiyecek, 150 altın  | 75 sn  | Tunç Çağı binalarından 2 bitmiş bina  |
| Orta Çağ   | 1000 yiyecek, 500 altın | 100 sn | Demir Çağı binalarından 2 bitmiş bina |

Hedef: oyuncu Tunç Çağı'na 4. dakika, Demir Çağı'na 9. dakika, Orta Çağ'a 15. dakika civarında varır.

- Çağ atlama **obada** yapılır: oba seçiliyken panelde "Çağ atla" düğmesi görünür (kısayol `T`). Bedel basınca düşer.
- Çağ atlama obanın üretim sırasına girer ve bir yer kaplar. Sürerken o oba köylü üretmez; sıradaki köylüler çağ atlama bitince üretilir. Ekonomiyle çağ atlama arasında seçim yaptıran kural budur.
- Bir taraf aynı anda yalnızca bir obada çağ atlayabilir. Sıradan çıkarılırsa ya da oba yıkılırsa bedel tam olarak geri verilir.
- Şarttaki binalar herhangi iki bina olabilir, aynı türden iki bina da sayılır. Tarla sayılmaz.
- Çağ atlanınca üst şeritteki çağ adı değişir ve kısa bir duyuru görünür. Kilitli binalar kurma menüsünde görünmez.

### Çağlara göre açılanlar

| Çağ        | Binalar (4. faz)  | Geliştirmeler (4. faz) | Askerî içerik (5. faz)       |
| ---------- | ----------------- | ---------------------- | ---------------------------- |
| Taş Devri  | Oba, çadır, ambar |                        | Kışla, mızraklı              |
| Tunç Çağı  | Tarla, değirmen   | Sepet, saban           | Atış alanı, okçu, ahır, atlı |
| Demir Çağı | Demirci           | Balta, kazma           | Kılıçlı, gözcü kulesi        |
| Orta Çağ   |                   | Heybe, pulluk          | Kale, şövalye, mancınık      |

Askerî binalar da çağ şartında sayılır. Üstünlük üçgeninin erken çağda işlemesi için atlı Tunç Çağı'nda gelir; kışla Taş Devri'ndedir.

### Geliştirmeler

Geliştirme, bir binada araştırılan ve o tarafa kalıcı etki veren bir iştir. Binanın üretim sırasına girer, bir yer kaplar ve köylü üretimi gibi sırayla ilerler. Her geliştirme bir taraf için bir kez yapılır; sıradayken düğmesi gizlenir. Sıradan çıkarılırsa ya da bina yıkılırsa bedel tam olarak geri verilir.

| Geliştirme | Yer      | Çağ   | Bedel                  | Süre  | Etki                                                     |
| ---------- | -------- | ----- | ---------------------- | ----- | -------------------------------------------------------- |
| Sepet      | Oba      | Tunç  | 100 yiyecek, 50 odun   | 25 sn | Köylü 10 yerine 13 kaynak taşır                          |
| Saban      | Değirmen | Tunç  | 100 yiyecek, 75 odun   | 30 sn | Tarlada toplama hızı %20 artar                           |
| Balta      | Demirci  | Demir | 150 yiyecek, 75 altın  | 40 sn | Odun toplama hızı %20 artar                              |
| Kazma      | Demirci  | Demir | 150 yiyecek, 100 altın | 40 sn | Taş ve altın toplama hızı %20 artar                      |
| Heybe      | Oba      | Orta  | 200 yiyecek, 150 altın | 50 sn | Köylü 16 kaynak taşır (önce sepet gerekir)               |
| Pulluk     | Değirmen | Orta  | 200 odun, 150 altın    | 50 sn | Tarlada toplama hızı %20 daha artar (önce saban gerekir) |

5. fazda demircide silah ve zırh geliştirmeleri eklenir.

## Ekonomi

Dört kaynak vardır: **yiyecek**, **odun**, **taş**, **altın**.

| Kaynak  | Nereden      | Karodaki miktar | Toplama hızı (birim/sn) |
| ------- | ------------ | --------------- | ----------------------- |
| Yiyecek | Meyve çalısı | 100             | 0,65                    |
| Odun    | Ağaç         | 80              | 0,55                    |
| Taş     | Taş yatağı   | 150             | 0,40                    |
| Altın   | Altın madeni | 200             | 0,35                    |

- **Altın** nadirdir: her başlangıcın yakınında küçük bir maden vardır, gerisi haritaya seyrek dağılır. Altın Demir ve Orta Çağ'a geçişte, Demir ve Orta Çağ geliştirmelerinde, 5. fazda da ileri birimlerde harcanır.

- Kaynakları **köylüler** toplar. Bir köylü en fazla **10** birim taşır (sepet ve heybeyle 13 ve 16), sonra o kaynağı kabul eden en yakın binaya götürüp bırakır ve aynı kaynağa döner.
- **Yük kaybolmaz.** Sırtında yük olan köylü başka cins bir kaynağa gönderilirse önce en yakın oba ya da ambara uğrayıp yükünü bırakır, sonra yeni kaynağa gider. Aynı cins kaynağa gönderilirse yükünü sırtında tutup toplamaya devam eder. İşi bitip boşa çıkan köylü de toplanma alanına gitmeden önce yükünü bırakır. Bırakılacak hiçbir bina yoksa başka cins kaynağa giden köylünün eski yükü kaybolur.
- Kaynak tükenince karo açılır (yürünebilir olur). Köylü yakındaki aynı türden kaynağa kendiliğinden geçer; yakında yoksa boşta kalır.
- Bir kaynağa sol tıklayınca türü, kalan miktarı ve onu toplayan köylü sayısı görünür.
- Boştaki köylü sayısı arayüzde görünür; tek tıkla ya da `.` tuşuyla sıradaki boştaki köylü seçilir.
- Yiyecek Tunç Çağı'ndan sonra tarlalardan da gelir. Av hayvanları (aşağıda) erken oyunda hızlı yiyecek verir.

**Başlangıç:** 200 yiyecek, 200 odun, 100 taş, 0 altın, 6 köylü, 1 oba.

### Oba

Oyuncunun merkez binasıdır; 3 × 3 karo kaplar.

- Kaynaklar obaya bırakılır.
- **Köylü üretir:** 50 yiyecek, 10 saniye. Sıraya en fazla 5 köylü alınır; sıradaki köylü iptal edilirse bedeli geri verilir.
- **Nüfus:** her oba 20 nüfus sağlar. Sınır doluyken üretim bekler.
- Oba seçiliyken sağ tık **toplanma noktası** koyar. Toplanma noktası bir kaynaksa yeni köylü doğrudan toplamaya başlar; kendi yarım temelinse kurmaya katılır.

### Av

Haritada iki av hayvanı vardır. Hayvanlar hiçbir tarafa ait değildir; karo kapatmaz, birimler aralarından geçer.

| Hayvan       | Nerede                  | Can | Davranış                                                       | Leşteki yiyecek |
| ------------ | ----------------------- | --- | -------------------------------------------------------------- | --------------- |
| Geyik        | 4–6'lık sürüler hâlinde | 8   | Vurulunca sürüsüyle birlikte 3–5 karo kaçar, sonra yine otlar  | 100             |
| Yaban domuzu | Tek başına              | 40  | Vurulunca kendisine vurana saldırır (4 hasar, 1,5 sn aralıkla) | 300             |

- **Avlanma:** köylü seçiliyken bir hayvana sağ tıklamak (dokunmatikte Emir ver ile dokunmak) onu avlamaya yollar. Köylü 3 karo yakına gelince mızrak fırlatır: 3 hasar, 1,5 saniyede bir. Hayvan ölünce yerinde leşi kalır ve avlayan köylüler leşten toplamaya başlar.
- **Leş** bir yiyecek kaynağıdır: köylüler çevresinde durup saniyede 0,9 yiyecek toplar (çalıdan hızlı), yükü en yakın oba, ambar ya da değirmene götürür. Leşe sağ tıklamak köylüyü toplamaya yollar. Leş tükenince kaybolur; köylü 9 karo içindeki başka bir leşe, yoksa aynı sürüden bir geyiğe geçer, o da yoksa boşa çıkar.
- **Domuz tehlikelidir:** tek köylü domuzu yenemez (domuz köylüyü daha önce öldürür); üç dört köylüyle avlanır. Domuz saldıranı 8 karodan uzağa kovalamaz, saldıranı ölünce otladığı yere döner. Domuzdan darbe alan köylü kaçmaz, avlamaya devam eder.
- Hayvanları yalnızca köylüler avlar; askerler hayvanlara saldırmaz, hayvanlar da binalara dokunmaz.
- **Yerleşim:** her başlangıcın 10–14 karo yakınında bir geyik sürüsü ve 14–18 karo yakınında iki domuz vardır (ayna simetrisiyle). Haritanın geri kalanına ayna simetrili çiftler hâlinde 12 sürü ve 10 domuz dağılır. Hayvanlar bulundukları yerin 3 karo çevresinde otlar; birkaç saniyede bir yavaşça başka bir yere yürür.
- Bir hayvana ya da leşe sol tıklayınca türü ve canı ya da kalan yiyeceği ve toplayan köylü sayısı görünür. Küçük haritada hayvanlar küçük açık kahverengi noktalardır.
- **Yapay zekâ** Taş Devri'nde obasına 20 karo yakın geyik sürüsünü avlar; yiyecek köylülerinin yarısına kadarını oraya yollar. Domuz avlamaz.

## Binalar

Taş Devri'nde üç bina kurulur; Tunç ve Demir Çağı ekonomi binalarını açar.

| Bina     | Alan  | Bedel             | Kurma süresi | Görevi                                                             |
| -------- | ----- | ----------------- | ------------ | ------------------------------------------------------------------ |
| Oba      | 3 × 3 | 200 odun, 100 taş | 60 sn        | Köylü üretir, kaynak bırakılır, 20 nüfus, bölgeyi sahiplenir       |
| Çadır    | 2 × 2 | 40 odun           | 15 sn        | 5 nüfus                                                            |
| Ambar    | 2 × 2 | 80 odun           | 25 sn        | Kaynak bırakılır                                                   |
| Tarla    | 3 × 3 | 60 odun           | 15 sn        | Tunç Çağı. 300 yiyecek verir, üzerinde bir köylü çalışır           |
| Değirmen | 2 × 2 | 100 odun          | 30 sn        | Tunç Çağı. Yalnızca yiyecek bırakılır; saban ve pulluk araştırılır |
| Demirci  | 2 × 2 | 150 odun, 50 taş  | 40 sn        | Demir Çağı. Balta ve kazma araştırılır                             |

**Kurma akışı:**

- Köylü seçiliyken panelde bina düğmeleri görünür. Kısayollar klavyedeki yerlerine göre seçilir: `Z` çadır, `X` ambar, `C` oba, `V` tarla, `B` değirmen, `N` demirci. Yalnızca açılmış binalar görünür.
- Bina seçilince imlecin altında yarı saydam bir hayalet belirir: kurulabilecek yerde yeşil, kurulamayacak yerde kırmızıdır. Hayalet her zaman karo ızgarasına oturur; çevresinde ızgara çizgileri ve yürüme payı halkası görünür (7d-2).
- İlk sol tık hayaleti o yere sabitler; sabit hayalet daha belirgin çizilir ve imleci izlemez. Sabit hayaletin üstüne bir kez daha tıklamak temeli koyar, başka bir yere tıklamak hayaleti oraya taşır. Kurulamayan yere sabitlenince nedeni hemen yazılır. `Shift` ile tık beklemeden kurar ve aynı binadan bir tane daha koymak için hayalet kalır. Sağ tık ya da `Esc` vazgeçer (7d-2).
- **Yürüme payı (7d-2):** Binanın çevresindeki bir karoluk halkada başka bina (köyler dahil) olamaz; böylece binaların arasında her zaman yürünecek yer kalır. Kurulamazsa "Binaların arasında yürüyecek yer kalmalı" uyarısı çıkar. Yapay zekâ bu kurala zaten uyuyordu.
- Bedel temel konunca düşer. Temel karoları hemen kapatır; içinde kalan birimler en yakın boş karoya çıkar, yolu temelden geçen birimler yeni yol bulur.
- Seçili köylüler temele yürür ve kurar. Tek köylü binayı tablodaki sürede bitirir; her ek köylü hızı tek köylünün %60'ı kadar artırır (2 köylü 1,6 kat, 3 köylü 2,2 kat).
- Köylü seçiliyken kendi temeline sağ tıklamak köylüleri kurmaya yollar.
- Temel bitince kuranlar 8 karo içindeki yarım kalmış başka bir temele geçer. Yoksa ambarı kuranlar ambarın yakınındaki en yakın kaynağı toplamaya başlar; diğerleri boşta kalır.
- Temel seçilince ilerlemesi görünür. Panelden ya da `Delete` tuşuyla iptal edilebilir; yapılmamış kısmın bedeli geri verilir (yarısı yapılmış temel bedelin yarısını geri verir, aşağı yuvarlanır).
- Yıkılan ya da iptal edilen bina bir anda kaybolmaz: sallanıp yana yatarak çöker, çevresinden toz kalkar. Ölen birim de yana devrilip toprağa gömülür.
- Oyuncu kendi bitmiş binasını panelden ya da `Delete` tuşuyla yıkabilir. Bedel geri verilmez. Kazara yıkmamak için onay iki adımlıdır: 3 saniye içinde ikinci kez basılınca bina yıkılır. Üretim sırasındaki birimlerin bedeli geri verilir. Savaşta yıkım 5. fazda gelir.
- Temel nüfus vermez, kaynak kabul etmez, köylü üretmez. Bunların hepsi bina bitince başlar.

**Yerleşim kuralları:** binanın bütün karoları haritanın içinde, su olmayan, kaynak ve bina bulunmayan karolar olmalıdır. Temeller de bina sayılır: art arda hızlı konan temeller birbirinin içine giremez. Binalar birbirine bitişik kurulabilir. Hayalet harita kenarında içeride tutulur, dışarı taşmaz.

### Bina taşıma

- Oyuncu kendi bitmiş binasını başka bir yere taşıyabilir: panelde "Taşı" düğmesi ya da `M` tuşu. Oba taşınamaz (bölge sahipliğini belirler). Bina canı tam ve üretim sırası boş olmalıdır; değilse düğme soluk görünür ve basınca nedenini söyler.
- Düğme yerleştirme kipini açar; yeni yer kurmadaki kurallarla seçilir (kendi bölgen, yürüme payı, engel yok). Eski binanın kapladığı alan seçilemez.
- Yer seçilince oraya hemen bedelsiz bir temel konur ve yeri tutar; temel "taşınan bina bekleniyor" der ve henüz kurulamaz. Oyuncunun en yakın boştaki köylüsü (yoksa en yakın köylüsü) eski binayı sökmeye gider. Sağ tıkla başka köylüler de söküme katılabilir; söküm kurma hızıyla ilerler ve tek köylüyle binanın kurma süresinin yarısını alır. Bina söküldükçe görünümde alçalır.
- Söküm bitince eski bina kalkar (yıkım sesi çıkmaz), sökenler yeni temele yürür ve bina orada baştan, normal kurma süresiyle kurulur. Taşımanın kaynak bedeli yoktur; yalnızca zaman alır. Söküm sürerken bina çalışmaya devam eder; söküldükten sonra yeni yerde bitene kadar çalışmaz: çadır nüfus vermez, ambar kaynak kabul etmez.
- Tarla taşınınca kalan yiyeceği ve ekim ayarları yeni tarlaya geçer; yeniden dolmaz.
- İptal: sökülen binanın ya da bekleyen temelin panelinde "Taşımayı iptal et". Söküm bitmeden iptal edilirse bina olduğu gibi kalır. Söküm bittikten sonra temel iptal edilirse bina kaybolur; bedeli ödenmediği için iade yoktur. Eski bina söküm sırasında yıkılırsa yeni yerdeki temel de kalkar.
- Yapay zekâ binalarını taşımaz.

### Tarla

- Tarla bir yiyecek kaynağıdır: 300 yiyecek verir. Tükenince yıkılmaz, **ekim bekler** (7d-3): toprak çıplak kalır, panelde "Ekim bekliyor" yazar.
- **Yeniden ekim (7d-3):** bedeli 40 odun, tek köylüyle 6 saniye sürer; bitince tarla yeniden 300 yiyecek olur. Her tarlanın panelde **Otomatik ek** anahtarı vardır (başta açık): açıksa yiyecek bitince tarladaki köylü odunu ödeyip kendiliğinden eker. Kapalıysa ya da odun yetmiyorsa köylü yükünü bırakıp 8 karo içindeki başka bir tarlaya geçer, yoksa boşa çıkar. Panelden "Yeniden ek" düğmesiyle bedel elle ödenir; tarlaya gelen köylü eker. Ekim bedeli ödenmemiş, otomatik ekimi kapalı tarlaya köylü gönderilemez.
- **Tarlanın üstünden yürünür (7d-3):** tarla yerleşimde engeldir (üstüne bina kurulmaz) ama birimler içinden geçer. Bu yüzden tarlalar yan yana, öteki binalar da tarlanın hemen yanına kurulabilir; yürüme payı tarlaya uygulanmaz.
- Üzerinde aynı anda **bir** köylü çalışır; köylü tarlanın **içinde**, ortasının hemen yanında durur (7d-3). Toplama hızı 0,45/sn (saban ve pullukla 0,54 ve 0,63).
- Tarlayı kuran köylü tarla bitince kendiliğinden çalışmaya başlar. Köylü seçiliyken boş tarlaya sağ tıklamak onu tarlaya yollar. Dolu tarlaya gönderilen köylü 8 karo içindeki boş bir tarlaya geçer; yoksa boşta kalır.
- Köylü yükünü yiyecek kabul eden en yakın binaya (oba, ambar, değirmen) bırakır ve tarlaya döner. Tarla tükenince köylü 8 karo içindeki boş bir tarlaya geçer; yoksa boşa çıkar.
- Tarla seçilince kalan yiyecek (ekimdeyse ekimin ilerlemesi), çalışan köylü ve ekim düğmeleri görünür. Eken köylünün durumu "Tarlayı ekiyor"dur.

## Bölgeler

Harita 16–20 bölgeye ayrılır. Su karoları hiçbir bölgeye ait değildir.

- **Üretim:** iki başlangıç noktası birer bölgenin merkezidir. Kalan merkezler ayna simetrisiyle çift olarak seçilir (bir merkez ve haritanın ortasına göre karşılığı); haritanın ortası kuruysa oraya da bir merkez konabilir. Her kara karosu en yakın merkezin bölgesine girer. Çok küçük kalan bölge silinir ve karoları komşulara dağıtılır. Aynı tohum aynı bölgeleri verir.
- **Sahiplik:** bir bölgede **bitmiş** obası olan taraf o bölgenin sahibidir. Temel bölgeyi sahiplenmez. Oba yıkılırsa bölge sahipsiz kalır.
- **Oba temeli** yalnızca sahipsiz bir bölgeye konur ve bütün karoları aynı bölgede olmalıdır. Aynı bölgeye iki taraf da oba temeli koyabilir (bir taraf en fazla bir tane). Bölgede ilk biten oba, oradaki bütün öbür oba temellerini iptal ettirir; iptal edilen temelin yapılmamış kısmının bedeli sahibine geri verilir. Böylece her bölgede en fazla bir bitmiş oba olur.
- **Oba dışındaki binalar** yalnızca sahibi olunan bölgeye kurulur; bütün karoları o bölgededir.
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

## Savaş

### Birimler

| Birim    | Çağ   | Bina       | Bedel                 | Süre  | Can | Saldırı | Aralık | Menzil | Zırh (yakın/ok) | Hız | Üstünlük    | Binaya |
| -------- | ----- | ---------- | --------------------- | ----- | --- | ------- | ------ | ------ | --------------- | --- | ----------- | ------ |
| Köylü    | Taş   | Oba        | 50 yiyecek            | 10 sn | 25  | 3       | 1,5 sn | Yakın  | 0/0             | 2,4 |             | 2      |
| Mızraklı | Taş   | Kışla      | 35 yiyecek, 20 odun   | 18 sn | 45  | 4       | 1,5 sn | Yakın  | 0/0             | 2,4 | Atlıya +12  | 3      |
| Okçu     | Tunç  | Atış alanı | 30 odun, 30 altın     | 22 sn | 30  | 4       | 2 sn   | 5      | 0/0             | 2,4 | Piyadeye +4 | 1      |
| Atlı     | Tunç  | Ahır       | 80 yiyecek, 40 altın  | 25 sn | 80  | 6       | 1,8 sn | Yakın  | 0/2             | 3,6 | Okçuya +6   | 4      |
| Kılıçlı  | Demir | Kışla      | 60 yiyecek, 25 altın  | 20 sn | 70  | 8       | 1,5 sn | Yakın  | 1/1             | 2,4 |             | 8      |
| Şövalye  | Orta  | Ahır       | 100 yiyecek, 80 altın | 30 sn | 130 | 10      | 1,8 sn | Yakın  | 2/3             | 3,4 | Okçuya +8   | 10     |
| Mancınık | Orta  | Kale       | 200 odun, 150 altın   | 40 sn | 60  | 14      | 5 sn   | 9      | 0/6             | 1,2 |             | 120    |
| Kervan   | Tunç  | Oba        | 80 yiyecek, 60 odun   | 30 sn | 60  | 0       |        |        | 0/2             | 2,4 |             | 0      |

- **Hasar** = saldırı + üstünlük − hedefin o saldırı türüne zırhı; en az 1. Okçu ve mancınık uzaktan (ok) vurur, ötekiler yakından.
- **Üstünlük üçgeni:** mızraklı atlıyı, atlı okçuyu, okçu piyadeyi (mızraklı ve kılıçlı) yener. Atlı ve şövalye "atlı" sayılır. Kılıçlı genel piyadedir, mancınık bina yıkar.
- Binaya verilen hasar tablonun son sütunundaki sabit değerdir; zırh uygulanmaz.
- Kervan saldırmaz (bkz. Ticaret).
- Her birim 1 nüfus tutar. Üretim binasının sırası köylü üretimiyle aynı kurallara uyar.

### Askerî binalar

| Bina         | Çağ   | Alan  | Bedel            | Kurma  | Can  | Görevi                                              |
| ------------ | ----- | ----- | ---------------- | ------ | ---- | --------------------------------------------------- |
| Kışla        | Taş   | 3 × 3 | 150 odun         | 40 sn  | 450  | Mızraklı, Demir Çağı'nda kılıçlı üretir             |
| Atış alanı   | Tunç  | 3 × 3 | 150 odun         | 40 sn  | 400  | Okçu üretir                                         |
| Ahır         | Tunç  | 3 × 3 | 175 odun         | 45 sn  | 450  | Atlı, Orta Çağ'da şövalye üretir                    |
| Gözcü kulesi | Demir | 1 × 1 | 125 taş, 50 odun | 50 sn  | 400  | Ok atar (6 hasar, menzil 7, 2 sn)                   |
| Kale         | Orta  | 4 × 4 | 600 taş          | 120 sn | 1500 | Ok atar (10 hasar, menzil 8, 2 sn), mancınık üretir |

Ekonomi binalarının canı: oba 600, çadır 150, ambar 250, tarla 100, değirmen 250, demirci 300. Temelin canı ilerlemesiyle orantılıdır (en az %10) ve kuruldukça artar.

Kısayollar: `R` kışla, `F` atış alanı, `G` ahır, `Y` gözcü kulesi, `U` kale. Seçili binada `K` ilk birimi, `L` ikinci birimi üretir.

### Savaşma

- **Saldırı komutu:** seçili birimlerle düşman birimine ya da binasına sağ tıklamak (dokunmatikte Emir ver ile dokunmak) saldırtır. Birim menzile girene kadar yürür, sonra vurur. Hedef ölünce 6 karo içindeki en yakın düşman birimine geçer; yoksa durur.
- **Emir gruba dağılır (savaş güncellemesi):** düşman birimine verilen saldır emrinde okçular ve mancınıklar tıklanan düşmana ateş eder. Yakın dövüşçüler önce tıklanana gider; ona gidenler 3'ü bulunca kalanlar, tıklananın 5 karo çevresindeki düşmanlardan kendilerine en yakın ve sınırı dolmamış olana dağılır. Hedefe yakın olan önce seçer. Grupta boş düşman kalmazsa fazlası yine tıklanana gider.
- **Birebir sınırı:** bir düşman birimine aynı anda en fazla 3 yakın dövüşçü saldırır. Kendiliğinden savaşta, hedefi ölünce yenisini seçerken ve yardıma gelirken de bu sınır gözetilir: kalabalık tek kişinin çevresine yığılıp ona ulaşamadan beklemez, savaş birebir dağılır. Okçular sınıra girmez. Sınır hedef seçerken uygulanır; başka seçenek yoksa dolu hedef de seçilir.
- **Kendiliğinden savaş:** boştaki asker 6 karo içinde düşman birimi görürse saldırır. Bu kovalamada başladığı yerden 10 karo uzaklaşırsa bırakır ve yerine döner.
- **Dost yardımı:** savaşa giren (düşman görüp saldıran ya da düşman askerinden darbe alan) asker, 8 karo içindeki boştaki dost askerleri de çağırır; onlar düşmanın 5 karo çevresindeki gruptan birine saldırır. Aynı asker saniyede en çok bir kez çağırır; çağrılanlar zincirleme çağırmaz. Köylüler ve iş yapan, emirle yürüyen askerler çağrılmaz.
- **Yürürken karşılık:** yürü emriyle giden asker yolundaki düşmanı görmezden gelir, ama düşman birimi ona vurursa durur ve karşılık verir. Savaş bitince (yakında düşman kalmayınca ya da kovalama 10 karoyu aşınca) gittiği yere yürümeye devam eder. Kuleden ok yiyen yürüyen asker emrini sürdürür.
- **En yakın tehdit:** kendiliğinden savaşan asker, uzaktaki hedefini kovalarken ya da ondan uzaktayken kendisine vuran düşmana döner. Oyuncunun emriyle saldıran asker hedefini değiştirmez.
- **Saldırarak yürü:** askerler seçiliyken J tuşu ya da paneldeki "Saldırarak yürü" düğmesi bir kip açar (imleç nişangâh olur); sonraki sol tık (dokunmatikte dokunuş) yeri seçer. Askerler oraya yürür, yürürken çevrelerine bakar; gördükleri düşmanla savaşıp sonra yola devam eder. Düşmana tıklanırsa ona saldırılır. Sağ tık ya da Esc kipten çıkar. Seçimdeki köylüler yalnızca yürür. Her yeni emir yarıda kalan yürüyüşü siler.
- **Kaynak yıkma:** seçili askerlerle bir kaynağa (ağaç, taş, altın, çalı) sağ tıklamak (dokunmatikte Emir ver ile dokunmak) onu toplamadan yıktırır. Yakın dövüşçü kaynağın yanına gider, okçu ve mancınık menzilinden atar. Her vuruş kaynağın miktarını birimin saldırı değeri kadar düşürür; kimsenin hazinesine kaynak girmez. Miktar bitince kaynak kalkar, karo yürünür ve kurulabilir olur; askerler boşta kalır. Seçimdeki köylüler aynı kaynağı toplar. Rakip yapay zekâ bunu kullanmaz.
- **Köylüler:** askerden darbe alan köylü en yakın obasına doğru kaçar, 5 saniye darbe almazsa işine döner. Köylüden darbe alan köylü karşılık verir. Köylü de sağ tıkla saldırtılabilir.
- **Binalar ok atar:** bitmiş oba (4 hasar, menzil 6, 2 sn), gözcü kulesi ve kale menzildeki en yakın düşman birimine ok atar.
- **Can çubuğu:** hasar almış ya da seçili birim ve binanın üstünde görünür.
- Canı biten birim ölür, binası yıkılır. Düşmanın yıktığı binanın bedeli geri verilmez; sırasındaki işlerin bedeli geri verilir. Köylüler hasarlı binayı onarabilir (aşağıda).

### Onarım

- Köylü seçiliyken kendi hasarlı bitmiş binasına sağ tıklamak (dokunmatikte Emir ver ile dokunmak) onu onarmaya yollar. Oba toplanma noktası hasarlı bir binadaysa yeni köylü de onarmaya katılır.
- Tek köylü binayı, sıfırdan kurma süresi içinde tam cana getirecek hızla onarır; her ek köylü kurmadaki gibi tek köylünün %60'ı kadar hız katar.
- Binayı tam onarmak bedelinin yarısını tutar; bedel onarıldıkça azar azar düşer. Hazine yetmezse onarım durur ve panelde yazar.
- Yalnızca bitmiş bina onarılır; yarım temelin canı zaten kuruldukça artar. Onarım bitince köylü boşa çıkar; tarlayı onaran köylü tarlada çalışmaya başlar.
- Hasarlı bina seçilince panelde onaran köylü sayısı ya da nasıl onarılacağı görünür.

### Zafer

İki yoldan kazanılır:

- **Rakibi yok etmek:** bütün binaları (temeller dahil) yıkılan ve bütün birimleri ölen taraf kaybeder.
- **Beyi öldürmek (9b):** beyi ölen taraf kaybeder. Bu kural Yeni maç sayfasından kapatılabilir; kapalıyken bey ölünce maç sürer, bey geri gelmez.

Maç bitince oyun durur; "Kazandın" ya da "Kaybettin" yazısı, nedeni ("Beyin öldü", "Rakibin beyi öldü"), maç süresi ve "Yeni maç" düğmesi görünür. Bölgeler zafer getirmez; kaynak, nüfus ve yer sağlar.

## Savunma ve bey (9. faz)

Kullanıcıyla birlikte seçildi: oba sığınağı ve zil, bey ve çağ özellikleri, duvarlar. Üç parçada yapılır: 9a sığınma, 9b bey, 9c duvarlar.

### Obaya sığınma ve zil (9a)

- **Sığınak:** bitmiş oba en fazla 20 birim alır (köylüler ve bey). İçerideki birim görünmez, seçilemez, vurulamaz ve çalışmaz; nüfusta sayılır.
- **İyileşme:** içerideki köylü saniyede 2, bey saniyede 4 can kazanır.
- **Oklar:** boş oba 1 ok atar (4 hasar, menzil 6, 2 sn). İçerideki her 5 köylü 1 ok ve her oka 2 hasar ekler: 20 köylüyle 5 ok, okların her biri 12 hasar. Oklar menzildeki ayrı düşmanlara, en yakından başlayarak atılır; düşman azsa birine birden çok ok gider. Bey ok sayısına katılmaz.
- **Darbe alan köylü sığınır:** askerden, oktan ya da binadan darbe alan köylü, 20 karo içinde yeri olan kendi obası varsa oraya koşar ve içeri girer. Yoksa eskisi gibi saldırgandan uzağa kaçar. Köylüden darbe alan köylü yine karşılık verir.
- **Zil:** oba seçiliyken "Zil çal" düğmesi (kısayol `P`) obanın bölgesindeki bütün kendi köylülerini obaya çağırır. Yer kalmazsa fazlası 30 karo içinde yeri olan başka bir obaya gider, o da yoksa işine devam eder. Zil çalarken düğme "Zili sustur" olur: basınca içeridekiler ve yoldakiler çıkıp son işlerine döner.
- **Sığın düğmesi:** köylü ya da bey seçiliyken paneldeki "Sığın" (kısayol `P`) onları en yakın yeri olan obaya (bey için oba ya da kale) yollar.
- **Kendiliğinden çıkış:** obanın bölgesinde ya da 12 karo yakınında düşman askeri görüldükten sonra 5 saniye boyunca hiç düşman askeri kalmazsa içeridekiler çıkar, son işlerine döner ve zil susar. Darbe alıp sığınan köylü için düşman görülmüş sayılır. Zil düşman yokken çalındıysa köylüler zil susturulana ya da bir düşman gelip gidene kadar içeride kalır.
- **Yıkılınca:** oba yıkılırsa içeridekiler çevresine çıkar ve en yakın başka obaya sığınmaya koşar.
- Oba seçiliyken panelde içerideki sayı ("İçeride 12/20") ve okların gücü ("3 ok, 8 hasar") yazar. İçerideki birimler küçük haritada görünmez.
- **Yapay zekâ** (Normal ve Zor): obasının bölgesine ya da 12 karo yakınına düşman savaşçısı girince gücü karşılaştırır. Bir birimin gücü canı ile saniyedeki hasarının çarpımıdır; bey de sayılır. Düşmanın gücü evdeki askerlerininkinden fazla değilse askerler karşılar, zil çalmaz. Fazlaysa ve düşman 3 ya da daha çok savaşçıysa zili çalar; zili kendiliğinden çıkış susturur. Kolay zil çalmaz; köylüleri yalnızca darbe alınca sığınır.
- **Köylüler topluca saldırır** (bütün zorluklar): düşman 1 ya da 2 savaşçıysa ve gücü evdeki askerlerininkini aşıyorsa zil çalınmaz; tehdidin 15 karo yakınında canı dörtte birin üstünde en az 6 köylü varsa en yakın 12'si düşmana saldırır. Böylece tek bir bey obayı kilitleyemez. Düşman ölünce ya da gidince köylüler boşta kalır ve işe gönderilir. Oyuncunun köylüleri bunu kendiliğinden yapmaz.
- **Emirle saldıran köylü** (oyuncunun ya da yapay zekânın) asker vurunca kaçmaz; canı dörtte birin altına inince kaçar ya da sığınır.

### Bey (9b)

Her tarafın bir **beyi** vardır. Maç başında obanın yanında doğar, 1 nüfus tutar ve üretilemez; ölürse yenisi gelmez.

| Çağ   | Biçim | Can | Saldırı | Aralık | Zırh (yakın/ok) | Hız | Binaya |
| ----- | ----- | --- | ------- | ------ | --------------- | --- | ------ |
| Taş   | Yaya  | 160 | 9       | 1,6 sn | 1/1             | 2,4 | 6      |
| Tunç  | Atlı  | 220 | 11      | 1,6 sn | 2/2             | 3,4 | 6      |
| Demir | Atlı  | 260 | 13      | 1,6 sn | 2/3             | 3,4 | 8      |
| Orta  | Atlı  | 300 | 15      | 1,6 sn | 3/3             | 3,4 | 10     |

- Yaya bey "piyade", atlı bey "atlı" sınıfındandır (mızraklının atlıya üstünlüğü ona da işler). Çağ atlanınca canının oranı korunur.
- **İyileşme:** 10 saniye darbe almazsa saniyede 1 can kazanır; sığınakta saniyede 4.
- **Sığınak:** obaya (köylülerle aynı 20 yer) ya da kaleye (yalnızca bey) girer. Seçiliyken "Sığın" düğmesi en yakın yeri olan obaya ya da kaleye yollar; sığınaktaki bey o binanın panelindeki "Beyi çıkar" ile çıkar.
- Bey kendiliğinden savaşır, asker gibi saldırarak yürür ve yardıma gelir.
- Üst şeritte beyin canını gösteren bir düğme vardır: tık beyi seçer, ikinci tık kamerayı ona götürür. Sığınaktaysa düğme bunu gösterir.

**Çağ özellikleri:** çağ atlama bitince (Tunç, Demir, Orta) ekranın ortasında üç kart açılır; her biri bir yolun o çağdaki özelliğidir. Oyun durmaz. Seçmeden kapatılırsa üst şeritte "Bey özelliği seç" düğmesi kalır. Seçim kalıcıdır; yollar karıştırılabilir. Özellikler tarafındır: kural kapalıyken bey öldüyse beyle ilgili olanlar boşa gider, ötekiler sürer.

| Çağ   | Savunma (sur beyi)                                                                         | Saldırı (tek başına savaşçı)                                                      | Ekonomi (usta beyi)                               |
| ----- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- | ------------------------------------------------- |
| Tunç  | **Kalkan:** bey %30 az hasar alır                                                          | **Pehlivan:** beyin canı %50 artar                                                | **Usta eller:** binalar %30 hızlı kurulur         |
| Demir | **Sur ustası:** duvar, kapı ve kulelerin canı %50 artar, köylüler onları 2 kat hızlı kurar | **Yarma:** bey vurduğu düşmanın 1,5 karo çevresindeki düşmanlara yarı hasar verir | **Tutumluluk:** binalar ve geliştirmeler %20 ucuz |
| Orta  | **Son kale:** beyin sığındığı oba ya da kale 2 kat ok atar ve yarı hasar alır              | **Efsane:** beyin 5 karo çevresindeki düşman birimlerinin saldırısı 2 azalır      | **Hazine:** her dakika 100 altın gelir            |

**Yapay zekâ:** maç başında haritanın numarasından bir yol seçer (savunma, saldırı ya da ekonomi) ve her çağda o yolun özelliğini alır.

- Kolay: beyi obanın yanında bekletir; sığındırmaz.
- Normal ve Zor: beyin 8 karo yakınında düşman askeri varken canı yarının altına inerse (Zor: düşman askerleri yanındaki dost askerlerden fazlaysa hemen) beyi obaya ya da kaleye sığındırır.
- Zor ve saldırı yolu: Demir Çağı'ndan sonra beyi saldırı dalgasına katar; canı yarıya inince eve döndürür.
- Normal ve Zor saldırı dalgası 10 karo içinde oyuncunun beyini görürse ona yüklenir.

**Yeni maç sayfası:** "Bey ölürse kaybet" seçeneği (varsayılan açık); son seçim tarayıcıda hatırlanır.

### Duvarlar (9c)

| Parça      | Çağ   | Bedel (parça başına)      | Kurma | Can  | Ok                      |
| ---------- | ----- | ------------------------- | ----- | ---- | ----------------------- |
| Duvar      | Taş   | 3 odun (taş duvar: 4 taş) | 4 sn  | 200  |                         |
| Taş duvar  | Demir | Geliştirmeyle             | 6 sn  | 700  |                         |
| Ahşap kule | Tunç  | 60 odun                   | 25 sn | 350  | 4 hasar, menzil 6, 2 sn |
| Taş kule   | Demir | 100 taş, 50 odun          | 40 sn | 1000 | 7 hasar, menzil 7, 2 sn |

- **Kurma:** köylü seçiliyken bina menüsündeki Savunma grubunda "Duvar" (kısayol `I`). Başlangıç karosuna basılıp sürüklenir; bırakınca aradaki çizgi boyunca 1 × 1 parçalar konur. Çizgi dörtlü komşulukla basamaklanır, köşegende sızılacak boşluk kalmaz. Bir çizimde en çok 40 parça. Kurulamayan karolar atlanır; hazine yettiği kadar parça konur. `Shift` ile kip açık kalır. Dokunmatikte ilk dokunuş başlangıcı, ikinci dokunuş sonu seçer, ✓ kurar.
- **Yer:** yalnızca kendi bölgesinde kurulur; sahipsiz ya da rakibin bölgesinde kurulmaz. Duvar yürüme payı istemez: binaya, köye ve başka duvara bitişik kurulabilir; öbür binalar da duvarı yürüme payında saymaz.
- Seçili köylüler en yakın parçadan başlar; biten parçadan 8 karo içindeki sonraki parçaya geçerler.
- **Taş duvar:** Demir Çağı'nda obada "Taş duvar" geliştirmesi açılır (150 taş, 100 odun, 40 sn). Bitince bütün duvar, kapı ve kuleler taşa döner (can oranları korunur); yeni parçalar taş olur. Taş parçaya gelen yakın dövüş hasarı yarıya iner (mancınık tam vurur).
- **Kapı:** bitmiş duvar seçiliyken "Kapı yap" (kısayol `K`, bedel yok, hemen olur). Kendi birimleri kapıdan geçer, düşman geçemez. Kapı canı duvarınkidir.
- **Kule:** bitmiş duvar seçiliyken "Kuleye çevir" (kısayol `L`). Tahta duvar Tunç Çağı'ndan sonra ahşap kuleye, taş duvar taş kuleye çevrilir. Bedel düşer, parça kule temeli olur ve en yakın köylü gidip kurar (seçim duvarda olduğundan başka köylüler sağ tıkla eklenir); temelin canı duvarınkinden aşağı düşmez. İptal edilirse parça duvara döner ve bedelin kalan kısmı geri verilir.
- Duvar taşınamaz; köylüler onarır. Duvar bölgeyi sahiplenmez; obası yıkılan bölgedeki duvarlar yerinde kalır.
- **Duvar kırma:** hedefine yol bulamayan birim (oyuncunun ya da rakibin) yolunu kesen en yakın düşman duvarına, kapısına ya da kulesine saldırır; yıkınca hedefine devam eder.
- Rakip bu fazda duvar kurmaz; yalnızca duvar kırar.
- **Görünüş:** duvar, kapı ve kule Ultimate Fantasy RTS paketinin modelleridir: tahta için `Wall_FirstAge`, `WallTowers_Door_FirstAge`, `WatchTower_FirstAge_Level2`; taş için bunların `SecondAge` karşılıkları. Duvar modeli düz bir kesittir; her parçada komşu duvara (kapı, kule ve temel dahil) doğru yarım kol olarak çizilir, iki yanı dolu parçada tek tam kesit olur, böylece çizgi kesintisiz durur. Tek başına parça x yönünde bir kesittir. Kapı çizginin yönüne döner, iki yanındaki burçlar komşu parçaların üstüne taşar. Duvar ailesi öbür binalar gibi harita ortasına dönmez. Model yüklenemezse kodla kurulan yedek şekil çizilir. Yerleştirirken her karo ayrı bir kutu hayaletidir: kurulamayan ya da hazinenin yetmediği parçalar kırmızıdır.

## Harita

- 128 × 128 karo. İki başlangıç haritanın karşılıklı köşelerine yakındır; aralarında yaklaşık 125 karo vardır (yürüyerek bir dakika kadar).
- Göl ve koylar, ormanlar, taş yatakları, meyve çalıları ve altın madenleri gürültüyle dağıtılır. Her başlangıcın çevresi aynı kaynak setiyle, ayna simetrisiyle donatılır.
- **Dış kuşak (7d-1):** Oynanabilir alanın çevresinde 120 karoluk oynanamayan bir kuşak vardır. Kuşak haritanın kendi zemin gürültülerini, ormanlarını ve nehrini sürdürür: sınırın hemen dışı haritanın devamı gibi ova, göl, kıyı ve ormandır. Dağlar kenardan 10 karo uzaklaştıktan sonra yer yer, yavaş yavaş yükselir; göl ve nehir kıyısında vadiler açılır. Harita kenarı bu yüzden artık suyla çevrili değildir. Kamera sınırı basittir: kameranın baktığı nokta (ekranın ortası) haritanın içinde kalır, kenarlardan 3 karo dışarı taşabilir. Böylece kenardaki her şey ekranın ortasına getirilebilir ve alttaki panellerin altında kalmaz; kenardayken ekranın yarısında dış kuşak görünür. Sınır açıya, yakınlığa ve ekran oranına bağlı değildir. (Savaş güncellemesi düzeltmesi: önceki sınır ekranın zemindeki izinden her karede yeniden hesaplanıyordu; döndürüp yakınlaşırken odağı ileri geri itip kamerayı takıltıyor, panellerin örttüğü alt kenara ulaştırmıyordu.) Kuşağın dış ucu hiçbir açıdan görünmez. Dağlar kenardan uzaklaştıkça kameranın bakış açısından daha yavaş yükselir, bu yüzden kenara bakan kameranın önünü kapatmaz.
- **Sınır çizgisi (7d-1):** Oynanabilir alanın kenarında zemini izleyen ince kırmızı bir kare durur; küçük haritada da ince kırmızı bir çizgidir.
- **Kamera açısı (7d-1):** Kamera haritanın kenarlarına dik bakarak başlar: oyuncunun köşesi sol altta, rakibinki sağ üsttedir. Q ve E ile serbestçe döner. Binalar çeyrek dönüşlere oturur, hiçbiri çapraz durmaz.
- **Küçük harita** sağ üst köşededir: araziyi, kaynakları, binaları, birimleri ve kameranın gördüğü alanı gösterir. Sol tık ya da sürükleme kamerayı oraya götürür; sağ tık seçili birimleri oraya yürütür. Küçük harita kamerayla birlikte döner ama ölçeği hiç değişmez. Kamera kenarlara dik bakarken harita küçük haritanın karesini tam doldurur. Kamera döndükçe haritanın köşeleri küçük haritanın dışına taşar, küçük haritanın köşelerinde dış kuşak görünür; boş arka plan kalmaz.
- Av hayvanları (6a) Ekonomi bölümünde anlatılır. Tarafsız köyler (6c) kendi bölümündedir.

### Nehir ve geçitler

- **Nehir:** her haritada bir nehir, iki başlangıcın arasından geçerek haritayı çaprazlama ikiye böler. Kıvrımlıdır, 3–4 karo genişliktedir, kıyıları kumdur ve haritanın merkezine göre ayna simetriklidir; iki başlangıç nehre eşit uzaktır. Nehir suyuna basılamaz. Bölgeler nehri aşmaz: her kara karosu kendi yakasındaki en yakın bölge merkezine düşer.
- **Hazır geçitler:** ortada bir taş köprü (2 karo genişlik). Nehrin iki ucunda, üslerden uzakta birer sığ geçit (3 karo genişlik); sığ geçitte birimler %60 hızla yürür. Bu ikisi uzun bir dolambaçtır: iki yaka arasındaki kısa yol ya ortadaki taş köprüden ya da kurulan bir köprüden geçer. Taş köprü ve sığ geçit maç başından açıktır, kimsenin değildir ve yıkılmaz.
- **Köprü yerleri:** taş köprüyle sığ geçitlerin arasında dört köprü yeri vardır (ayna simetrili iki çift). İki kıyısındaki ahşap kazıklardan tanınır. Geçitlerin çevresinde göl, ağaç ve kaynak olmaz.
- **Köprü kurma:** köylü seçiliyken köprü yerine sağ tıklamak (dokunmatikte Emir ver ile dokunmak) köprüyü başlatır. Bedeli 150 odun, tek köylüyle 40 saniyedir; her ek köylü binalardaki gibi tek köylünün %60'ı kadar hız katar. Köylüler iki kıyıdan çalışır. Yarım köprüye yalnızca onu başlatan taraf devam eder. Başlanan köprü iptal edilmez. Biten köprüden herkes geçer; köprüyü kuran taraf panelde yazar.
- **Köprü yıkma:** ahşap köprünün 300 canı vardır. Rakibin kurduğu bitmiş köprüye asker seçiliyken sağ tıklamak askerleri köprüye saldırtır; köylüler köprüye saldırmaz, insan kendi köprüsünü yıkamaz. Askerler binaya vurdukları hasarı köprüye de vurur. Canı biten köprü çöker: köprü yerine döner, kimsenin olmaz ve yeniden kurulabilir. Üstündeki birimler en yakın kıyıya çıkar, yolu köprüden geçenler yeni yol arar. Köprü onarılmaz. Taş köprü ve sığ geçit yıkılmaz.
- Köprü yerine, köprüye ya da sığ geçide sol tıklamak panelde ne olduğunu, bedelini, kurma ilerlemesini ve ahşap köprünün canını gösterir. Küçük harita köprüleri kahverengi, sığ geçitleri açık mavi gösterir.

## Tarafsız köyler

Haritada kimseye ait olmayan köyler vardır. Köy ele geçirilebilir (askerle ya da hediyeyle) ve köyle ticaret yapılabilir. 6c-1 köyleri, ele geçirmeyi ve kazancı; 6c-2 takası ve kervanı getirir.

### Yer ve görünüş

- Her haritada **4 köy** vardır, haritanın merkezine göre ayna simetrik iki çift. Her yakada iki köy durur: biri başlangıca yakın (26–36 karo), öbürü nehir kıyısında, bir köprü yerinin ucuna 6–14 karo yakın. Karşı yakadaki oyuncu kıyı köyüne o köprüyle kısa yoldan varır; köprü yoksa taş köprüden dolanır.
- Köy 4 × 4 karo kaplar: birkaç ev, bir gözcü kulesi ve ortada bayrak direği. Köyün karolarına basılmaz ve bina kurulmaz; çevresindeki bir karoluk halka açıktır. Köyün çevresinde kaynak olmaz.
- Köy bölge sahipliğine sayılmaz. Zafere de sayılmaz: köyü olan ama başka hiçbir şeyi kalmayan taraf kaybeder.
- Köyün bayrağı sahibinin rengindedir, tarafsız köyün bayrağı beyazdır. Küçük haritada köy sahibinin renginde, tarafsızsa açık gri bir karedir.
- Köye sol tıklamak panelde sahibini, direnişini, iki tarafın bağlılığını ve köyün ne kazandırdığını gösterir.

### Askerle ele geçirme

- Köyün **direnişi** 500'dür; köyü koruyan muhafızları temsil eder. Asker seçiliyken tarafsız köye ya da rakibin köyüne sağ tıklamak (dokunmatikte Emir ver ile dokunmak) askerleri köye saldırtır. Askerler binaya vurdukları hasarı direnişe vurur. Köylüler köye saldırmaz. Köy saldırı sürerken (ör. hediyeyle) askerlerin tarafına geçerse askerler vurmayı bırakır.
- Direniş biten köy **teslim olur**: sahibi varsa artık ona kazanç sağlamaz, kulesi ok atmaz.
- Teslim olmuş köyün 6 karo çevresinde yalnızca bir tarafın askeri varsa köy 15 saniyede o tarafın olur. İki tarafın askeri birlikteyse ele geçirme durur. Köy alınınca direnişi tam dolar ve iki tarafın bağlılığı sıfırlanır.
- Teslim olmuş köy 30 saniye boyunca kimse tarafından ele geçirilmeye başlanmazsa direnişi dolar ve eski sahibine (ya da tarafsızlığa) döner.

### Hediyeyle kazanma

- Yalnızca **tarafsız** köy hediyeyle kazanılır. Köylü seçiliyken tarafsız köye sağ tıklamak köylüyü köye elçi olarak yollar.
- Elçi köyün yanına vardıktan 10 saniye sonra ve sonra her 10 saniyede bir hediye verir (aynı köye yeniden emir vermek bu süreyi kısaltmaz): 40 yiyecek ve 20 altın hazineden düşer, o tarafın köydeki bağlılığı %10 artar. Bağlılığı %100'e varan tarafa köy katılır; on hediye (400 yiyecek, 200 altın) yeter. Birden çok elçi hediyeyi hızlandırır.
- Hazine bir hediyeyi karşılamazsa elçi bekler ve panelde yazar. Köy birine katılınca ya da teslim olunca elçiler boşa çıkar.
- İki tarafın bağlılığı ayrıdır ve azalmaz; önce %100'e varan alır. Elçi askerden darbe alırsa öbür köylüler gibi kaçar.

### Kazanç

Sahibi olan ve teslim olmamış köy sahibine:

- **Gelir:** her 20 saniyede 10 yiyecek ve 5 altın (dakikada 30 yiyecek, 15 altın).
- **Nüfus:** nüfus sınırını 5 artırır (200 tavanı geçilmez).
- **Savunma:** kulesi 7 karo içindeki en yakın düşman birimine ok atar (6 hasar, 2 sn).

Tarafsız köyün kulesi yalnızca köye saldıran askerlere ok atar.

### Ticaret (6c-2)

- **Takas:** tarafsız köy ve kendi köyün takas yapar; rakibin köyü ve teslim olmuş köy yapmaz. Köy seçiliyken panelde yiyecek, odun ve taş için "100 sat" ve "100 al" düğmeleri vardır; karşılığı altındır. Köyün her kaynak için ayrı bir fiyatı vardır, birim başına 1 altından başlar. Satarken fiyatın %75'i (kendi köyünde %85'i), alırken fiyatın tamamı ödenir. Her satış o kaynağın fiyatını %4 düşürür, her alış %4 artırır; fiyat 0,3 ile 3 arasında kalır ve her 10 saniyede 1'e olan farkının %5'i kadar geri döner. Takas için köyün yanında birim gerekmez.
- **Kervan:** Tunç Çağı'ndan sonra obada üretilir: 80 yiyecek, 60 odun, 30 sn, 1 nüfus, can 60, hız 2,4, saldırmaz. Kervan seçiliyken tarafsız köye ya da kendi köyüne sağ tıklamak (dokunmatikte Emir ver ile dokunmak) onu ticarete yollar: en yakın obasıyla köy arasında gidip gelir ve her dönüşte yolun uzunluğunun yarısı kadar altın getirir (kendi köyünde %20 fazla). Rakibin köyüne kervan gönderilemez; köy rakibe geçer ya da teslim olursa kervan taşıdığı altını obaya getirir ve boşa çıkar. Başka köye yollanan kervan taşıdığını kaybetmez. Toplanma noktası bir köyün üstündeyse yeni kervan oraya gider. Darbe alan kervan köylü gibi kaçar; köye saldıramaz, köy ele geçirirken asker sayılmaz.

## Yapay zekâ

Rakip, oyuncunun kullandığı komutların aynısını kullanır (`src/yapayZekâ/`): temel koyar, köylü ve asker üretir, kaynağa ve saldırıya gönderir. Haritanın tamamını bilir ama sis olmadığı için bu bir avantaj değildir. Birkaç saniyede bir karar verir; karar aralığı zorluğa göre değişir.

### Zorluk

Zorluk ana menünün Yeni maç sayfasında seçilir: Kolay, Normal, Zor. Son seçim tarayıcıda hatırlanır ve seçili gelir. Adresteki `?zorluk=kolay|normal|zor` parametresi menüyü atlar ve maçı hemen başlatır.

|                  | Kolay                      | Normal                      | Zor                           |
| ---------------- | -------------------------- | --------------------------- | ----------------------------- |
| Karar aralığı    | 3 sn                       | 1,5 sn                      | 1 sn                          |
| Köylü hedefi     | 12                         | 22                          | 30                            |
| Köylüler arası   | 25 sn                      | 10 sn                       | Beklemez                      |
| Ordu sınırı      | 4 + dakikada 0,1, en çok 8 | 4 + dakikada 0,3, en çok 18 | 4 + dakikada 0,5, en çok 30   |
| En ileri çağ     | Demir                      | Orta                        | Orta                          |
| En erken çağ     | Tunç 6., Demir 16. dk      | Sınır yok                   | Sınır yok                     |
| Kışla            | 6. dakika                  | 4. dakika                   | 2,5. dakika                   |
| İlk saldırı      | 18. dakika                 | 12. dakika                  | 9. dakika                     |
| Saldırı aralığı  | 7 dakika                   | 5 dakika                    | 3 dakika                      |
| Dalga ölünce     | 3 dk asker üretmez         | 1,5 dk                      | 45 sn                         |
| Ordu karışımı    | Sabit                      | Oyuncuya göre               | Oyuncuya göre                 |
| Geliştirmeler    | Yalnızca Tunç Çağı'nınki   | Hepsi                       | Hepsi                         |
| Yeni bölgeye oba | Kurmaz                     | 1                           | 2                             |
| Köprü            | Kurmaz, yıkmaz             | Kurar, yıkar                | Kurar, yıkar, yandan saldırır |
| Köyler           | İlgilenmez                 | Hediye, alır                | Hediye, alır                  |
| Ticaret          | Yapmaz                     | 2 kervan                    | 3 kervan                      |

**Hiçbir zorluk hile yapmaz** (7c sonrası denge): rakip kaynağını oyuncu gibi toplar, birimini ve binasını bedelini ödeyerek üretir. Zor'daki eski hile (%15 hızlı toplama, maç başında fazladan 200 yiyecek ve odun) kaldırıldı; hile düzeneği de koddan çıkarıldı. Zorluklar arasındaki fark kararların sıklığı, ekonominin büyüme hızı ve saldırganlıktır.

**Neden yavaşlatıldı:** rakip hiç boş durmadığı için insan oyuncudan hızlı büyüyordu. Ölçümde oyuncu bir şey yapmazken Kolay 3. dakikada 16 köylüye ulaşıyor, 12. dakikada 9 askerle saldırıyordu; ordusunu kaynak değil yalnızca ordu sınırı durdurduğundan ölen asker hemen yerine konuyordu. Artık köylüler arasında bekleme, daha küçük ve yavaş büyüyen ordu ve dalga ölünce bekleme var. Aynı ölçümde ilk dalgalar: Kolay 18. dakikada 5, Normal 12. dakikada 7, Zor 9. dakikada 8 asker.

### Ekonomi

- Köylü hedefine kadar köylü üretir. Obanın sırasında aynı anda en fazla iki köylü tutar ki kaynak bağlanmasın. Taş Devri'nde köylü üretimi çağ için biriktirilen yiyeceğe dokunmaz; sonraki çağlarda dokunabilir.
- Köylüleri çağa göre bir oranla dağıtır (yiyecek / odun / taş / altın): Taş Devri %50 / %40 / %10 / 0, Tunç Çağı %50 / %30 / %5 / %15, Demir Çağı %40 / %30 / %10 / %20, Orta Çağ %40 / %25 / %10 / %25. Boşa çıkan köylü oranın en gerisinde kalan kaynağa gider; her kararda en fazla iki köylü fazlalıktan eksiğe kaydırılır. Bir kararda en fazla 8 boştaki köylü işe gönderilir.
- **Birikim:** hazinede biriken kaynak toplamayı yavaşlatır. Taşta 300, öbür kaynaklarda 800'ün üstündeki kaynağın payı ×0,3 sayılır; çağ için biriktirilen ve henüz yetmeyen kaynağın payı ×1,6 sayılır.
- **Ulaşılamayan kaynak:** rakip, obalarından yürüyerek varılabilen karoların haritasını tutar (bina değişince ya da 10 saniyede bir yenilenir) ve yalnızca bunlardaki kaynağı seçer. Gönderildiği kaynakta toplamaya başlayamadan boşa çıkan köylünün kaynağı ve 2 karo çevresi 90 saniye seçilmez.
- Yiyecek önce çalılardan toplanır. Tunç Çağı'ndan sonra obanın 12 karo yakınında çalı kalmadıysa tarla kurar; boş tarla varsa köylüyü oraya yollar. Tarla oba ya da değirmenin 3–5 karo yakınına, yer yoksa obadan 6–10 karo uzağa kurulur. Rakibin tarlalarında otomatik ekim açıktır; ekim bekleyen tarla, odunu yetiyorsa boş tarla sayılır ve önce ona köylü yollanır (7d-3).
- Kaynağı en yakın bırakma yerinden 10 karodan uzak düşen en az üç köylü varsa o kaynağın yanına ambar kurar.
- Nüfus sınırına 3 kalınca çadır kurar. Aynı anda en fazla iki temeli olur (Kolay bir).
- **Bina yeri:** bina yalnızca çevresindeki bir karoluk halka tamamen açıksa ve köylülerin varabileceği bir yerdeyse kurulur; böylece rakip kendi geçidini kapatmaz. Ulaşılamaz kalan temel iptal edilir.
- Hasarlı bitmiş binasını, 8 karo yakınında düşman yoksa iki köylüyle onarır.
- **Köprü (Normal ve Zor):** Tunç Çağı'ndan sonra, odunu 300'ü geçince köprü yerlerini gerçek yürüme yoluyla ölçer. Ölçülen yollar: her obasından en yakın oyuncu obasına (saldırı), ana obasından nehrin öbür yakasındaki en yakın iki sahipsiz bölgeye (yayılma) ve öbür yakadaki kaynağa gönderdiği köylülerin kaynağından ana obaya (toplama; gidip gelindiği için kazanç iki kat sayılır). Bir köprü yeri bu yollardan birini en az 15 karo kısaltıyorsa en çok kısaltanı iki köylüyle kurar. Ölçüm için her uç noktadan kendi yakasında bir uzaklık haritası çıkarır: kararda en fazla bir harita hesaplanır (128 × 128 haritada yaklaşık 1 ms), haritalar 60 saniye geçerlidir. Bir geçitten giden yol, iki yakadaki uzaklıkların ve geçidin boyunun toplamıdır; bu yüzden köprü açılıp kapanınca haritalar yeniden hesaplanmaz. Yarım kalan köprüsünde çalışan yoksa yeniden iki köylü yollar. Kolay köprü kurmaz.
- **Köprü yıkma (Normal ve Zor):** oyuncunun kurduğu bitmiş bir köprü, oyuncunun obasından rakibin bir obasına giden yolu öbür açık geçitlere göre en az 15 karo kısaltıyorsa rakip evdeki boştaki askerlerinden en fazla dördünü köprüyü yıkmaya gönderir. Savunma başlarsa bu askerler de savunmaya döner.
- **Yandan saldırı (Zor):** ana obasından oyuncunun en yakın obasına giden en kısa yolun geçtiği geçidin 10 karo çevresinde oyuncunun bitmiş bir gözcü kulesi ya da kalesi varsa o geçit tutulmuş sayılır. Zor o zaman tutulmamış köprü yerlerinden yolu en kısa olanı seçer, boşsa kazanç şartı aramadan köprüyü kurar. Köprü bitmişse saldırı dalgası önce köprünün öbür ucuna yürür, karşı yakaya geçince saldırır.

- **Köyler (Normal ve Zor):** Tunç Çağı'ndan sonra kendi yakasındaki tarafsız bir köye, yiyeceği 400'ü ve altını 150'yi geçince bir elçi köylü yollar; aynı anda tek köye elçi yollar. Saldırı dalgası oyuncunun köylerini de hedefler; en yakın hedef bir köyse oraya gider. Teslim olmuş köyün 6 karo çevresindeki askerleri köy ele geçirilene kadar orada kalır. Kendi köyü teslim olmuşsa evdeki askerleri oraya yollar. Teslim olmuş köyün çevresinde düşman askeri de varsa (Kolay dahil) oradaki boştaki askerleri ona saldırır; köyün öbür yanındaki düşman görüş mesafesinin dışında kalabilir ve iki taraf yoksa sonsuza dek bekler.
- **Ticaret (Normal ve Zor):** Tunç Çağı'ndan sonra ana obasına en yakın kendi köyüyle, yoksa kendi yakasındaki tarafsız köyle ticaret yapar. Köylü sayısı hedefin yarısını geçince kervan hedefine (Normal 2, Zor 3) kadar kervan üretir ve boştaki kervanları köye yollar. Kararda en fazla bir takas yapar: altını 800'ün altındayken birikim sınırını (bkz. Ekonomi) ve çağ için biriktirdiğini 200 aşan kaynağı, en az 60 altın getiriyorsa satar; çağ ya da bina için biriktirdiği bir kaynak eksikse ve bedeli en çok 130 altınsa, altını bedelin 300 fazlasına yetiyorsa alır.

### Gelişme

- **Çağ atlama:** köylü sayısı eşiği geçince ve şart sağlanınca çağ atlar. Eşik Tunç için köylü hedefinin yarısı, Demir için dörtte üçü, Orta için tamamıdır.
- **Bina sırası:** Taş Devri'nde kışla; Tunç Çağı'nda değirmen, atış alanı, ahır; Demir Çağı'nda demirci ve bir gözcü kulesi; Orta Çağ'da kale (Kolay kurmaz). Askerî binalar çağ şartını da karşılar.
- **Geliştirmeler:** kaynağı bedelin iki katından fazlaysa sırayla yapar: sepet, saban, balta, kazma, heybe, pulluk.
- **Yeni bölge:** Tunç Çağı'ndan sonra köylü hedefinin dörtte üçüne varınca obasına en yakın sahipsiz bölgeye oba kurar.

### Ordu

- Asker üreten her bitmiş binanın sırasında en fazla iki asker tutar; ordu sınırı dakikayla büyür (Kolay dakikada 0,5, Normal 1, Zor 1,5 asker; başlangıç 4, 6, 8). Köylü hedefine varılana kadar ordu köylü sayısının yarısını geçmez ki ekonomi aç kalmasın.
- **Karışım:** Kolay her binadan sırayla üretir. Normal ve Zor oyuncunun ordusunu sayar ve üstün geleni öne alır: piyadeye karşı okçu, okçuya karşı atlı, atlıya karşı mızraklı. Demir Çağı'nda oyuncunun atlısı azsa kışla kılıçlı üretir; Orta Çağ'da ahır şövalye, kale iki mancınık üretir.
- **Savunma:** oyuncunun birimi rakibin bir binasına 12 karo yaklaşırsa evdeki bütün askerler en yakın düşmana saldırır. Sayıca gerideyse çağ için biriktirdiği kaynağı da askere harcar.
- **Saldırı:** ilk saldırı dakikasından sonra, ordu sınırının %70'ine ve en az 4 / 6 / 8 askere ulaşınca bütün evdeki askerleri ordunun ortasına en yakın oyuncu binasına gönderir. Sonraki saldırı aralık dolunca gelir. Yolda 5 karo yakınında oyuncu askeri görülünce önce onunla savaşır. Hedefini yıkan asker sıradaki binaya, bina kalmadıysa kalan birimlere geçer.
- **Çekilme (Normal ve Zor):** saldırı dalgasının dörtte birinden azı kalmışsa ve çevresindeki oyuncu askerleri iki katından fazlaysa ordu eve döner.

## Görsel ve ses

- **Modeller:** CC0 lisanslı low poly paketler. Binalar, köyler ve kaynaklar (ağaç, taş, altın) Quaternius'un "Ultimate Fantasy RTS" paketinden gelir (7a). Kişiler Quaternius'un "RPG Character Pack", atlar, eşek ve geyik "Ultimate Animated Animal Pack" paketinden gelir; mancınık Kenney'nin "Castle Kit" paketindendir (7b). Yaban domuzu, çalılar ve kervanın arabası kodla üretilen basit şekillerdir.
- **Animasyon:** Kişiler ve hayvanlar iskeletlidir. Birim durur, koşar, çalışır (köylü toplarken ve kurarken), saldırır ve ölür; saldırı klibi iki darbe arasındaki süreye yayılır. Ölen birim ölüm klibiyle yere düşer, sonra toprağa gömülür. Geyik otlarken arada başını kaldırıp bakınır.
- **Atlı:** Binici atın sırtına bağlıdır, at dörtnala kalktıkça onunla sallanır. Binicinin bacakları gizlenir. Atlının binicisi hançerli, şövalyeninki kılıçlı askerdir; şövalyenin atı beyazdır.
- **İki dönem:** Taş ve Tunç Çağlarında binalar ahşap modellerle çizilir. Taraf Demir Çağı'na geçince bütün binaları taş ve kiremitli modellere döner. Yalnızca o çağda açılan binaların (demirci, gözcü kulesi, kale) tek modeli vardır.
- **Takım rengi:** Modellerin çatı ve sancak rengi tarafın rengine boyanır; bu rengi taşımayan modellerin köşesine taraf bayrağı dikilir. Köy binaları tarafsız bir kiremit rengindedir. Kişilerin ve atlıların rengi tarafı göstermez; ayaklarının altında tarafın renginde ince bir halka durur. Kervanın arabasının örtüsü ve mancınığın boyalı parçaları tarafın rengindedir.
- **Çeşit:** Çadırın üç modeli vardır; yan yana kurulan çadırlar birbirinden ayrılsın diye her biri kimliğine göre birini alır. Ağaç, taş ve altın karoları da birkaç model arasından seçilir, boyları ve yönleri hafifçe oynar.
- **Yedek şekiller:** Model dosyası yüklenemezse oyun kodla üretilen eski şekillerle sürer. Testler de bu şekilleri kullanır.
- **Ses (7c):** Bütün sesler CC0'dır (kaynaklar `Documentation/Varlıklar.md`'de). Tarayıcı sesi ilk tık ya da tuştan önce başlatmaz; ses o anda açılır, dosyalar arkada iner. Sekme arkaya geçince ses durur.
  - **Dünya sesleri:** kılıç çarpışması ve savurma, ok ve mancınık atışı, binaya vuruş, ölüm, bina çöküşü; işçilerin balta, kazma ve çekiç vuruşları. Yalnızca kameranın duyduğu alanda (görüş uzaklığının 1,1 katı artı 6 karo) duyulur, uzaklaştıkça kısılır, ekranın hangi yanındaysa o hoparlörden gelir. Kamera uzaklaştıkça dünya sesleri biraz kısılır. Aynı ses art arda yapay duyulmasın diye perdesi hafifçe oynar, birden çok çeşidi varsa biri seçilir.
  - **Bildirimler:** oyuncunun kendi temeli, biten binası, üretilen birimi, çağ atlaması ve takası nerede olursa olsun duyulur. Ekran dışındaki birimine ya da binasına saldırılınca bir uyarı sesi çalar (en sık 12 saniyede bir). Rakibin bu işleri duyulmaz.
  - **Arayüz:** düğme tıkı, birim ve bina seçimi, komut verme ve uyarılar.
  - **Sınırlar:** aynı anda en fazla 14 efekt çalar; her sesin iki çalınışı arasında en kısa bir süre vardır, kalabalık savaşta aynı anda düşen onlarca darbe tek sese iner.
  - **Müzik:** üç parça sırayla çalar. Her parça kısa bir döngüdür ve en az 2,5 dakika sürer, sonra kısılarak susar; iki parça arasında 25 saniye sessizlik olur. Ortam sesi (kuş, rüzgâr, orman) hep döner.
  - **Ayarlar:** Kontroller panelinde efekt, müzik ve ortam sesi düzeyi ile "Sesi kapat" düğmesi vardır; ayarlar tarayıcıda saklanır.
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
- Bina menüsünden tür seçilince hayalet ekranın ortasındaki karoya konur. Hayaleti parmakla sürüklemek onu ızgarada taşır; hayaletin dışından başlayan sürükleme kamerayı kaydırır. Başka bir yere dokunmak hayaleti oraya koyar. Hayaletin sağında iki yuvarlak düğme durur: yeşil ✓ temeli koyar, kırmızı ✕ yerleştirmeyi kapatır. Düğmeler hayaletle birlikte kayar ve alttaki paneli örtmez (7d-2).
- Oyun yatay ve dikey ekranda çalışır. Obaya dön, boştaki köylüyü seç ve seçimi temizle işlemlerine ekrandan ulaşılır.
- Saldırarak yürü: paneldeki düğmeden sonra haritaya dokunmak askerleri oraya saldırarak yürütür.

## Site ile ilişki

Oyun kendi deposunda yaşar. Kişisel site (`MarcoLadatema.github.io`) yalnızca Projeler bölümündeki kayıtla ve oyunu bir çerçevede gösteren sayfayla oyuna bağlanır. Site oyunun koduna bağımlı değildir; oyun da siteye.

## Menüler (8a)

- **Ana menü:** oyun açılınca çıkar; arkasında oynanacak harita görünür, oyunun panelleri gizlidir. Düğmeler: Yeni maç, Ayarlar, Nasıl oynanır. Maç başlayana kadar oyun zamanı ilerlemez.
- **Yeni maç:** zorluk seçilir (çift tık hemen başlatır) ve harita numarası görünür. "Başka harita" sayfayı yeni bir numarayla yeniler ve bu sayfaya döner; yeni harita arkada görünür. Numara elle de yazılabilir: aynı numara hep aynı haritayı verir. Arkadaki haritada "Başla" sayfayı yenilemeden maçı başlatır; başka bir numara ya da süren bir maçın içinden yeni maç sayfayı yeniler ve maç hemen başlar (bu durumda "Başlarsan şu anki maç biter." yazar).
- **Yükleme ekranı:** sayfa açılınca parşömen zeminde oyun adı, bir ilerleme çubuğu ve yüzde görünür. İlerleme modellerin indirilen baytıdır; bitince ekran kısa bir geçişle solar ve ana menü gelir. Modeller inmezse ekran yine kalkar, oyun yedek şekillerle açılır.
- **Duraklatma:** üst şeridin başındaki ☰ düğmesi ya da Esc açar. Esc önce yerleştirmeyi, sonra saldırarak yürü kipini, sonra emir kipini, sonra seçimi iptal eder; iptal edilecek bir şey kalmayınca oyunu durdurur. Menü açıkken oyun, animasyonlar ve kamera durur, müzik sürer; oyunun kısayolları çalışmaz, Esc bir önceki sayfaya döner, duraklatma sayfasında oyuna döner. Düğmeler: Devam et, Ayarlar, Nasıl oynanır, Yeni maç. Maç sonu penceresindeki "Yeni maç" da Yeni maç sayfasını açar.
- **Tam ekran:** ana menüde ve duraklatma menüsünde "Tam ekran" düğmesi oyunu tam ekrana alır; tam ekrandayken yazısı "Tam ekrandan çık" olur ve basınca eski hâline döner. Tarayıcının kendi düğmesiyle çıkılınca da yazı güncellenir. Tam ekrandayken Chrome ve Edge'de Esc oyuna kalır (klavye kilidi): kısa basış iptal eder ya da oyunu durdurur, tam ekrandan çıkmak için Esc basılı tutulur. Firefox ve Safari bu kilidi desteklemez, orada Esc tam ekrandan çıkar. Tarayıcı tam ekranı desteklemiyorsa (iPhone'daki Safari) düğme görünmez; orada oyun Paylaş menüsünden "Ana Ekrana Ekle" ile eklenip açılınca tarayıcı çubukları olmadan açılır (`manifest.webmanifest`). Site oyunu çerçevede açarken çerçeveye `allow="fullscreen"` vermelidir (8c).
- **Ayarlar:** ses (efekt, müzik, ortam, sesi kapat), gölgeler (açık, kapalı), arayüz boyutu (küçük, olağan, büyük, çok büyük; oyun tuvali değişmez), kamera kaydırma hızı (%50 ile %200, klavye ve ekran kenarı için), dil (Türkçe, English). Her değişiklik hemen uygulanır ve tarayıcıda saklanır. Dil, maç başlamadıysa sayfa yenilenerek hemen değişir; maç sürüyorsa bir sonraki maçta değişir. Adresteki `?dil=` parametresi saklanan dilden önce gelir; dil değişince adres de güncellenir.
- **Nasıl oynanır:** amaç, bölgeler ve köyler hakkında kısa bilgi, fare ve klavye kısayolları; dokunmatik cihazda kısayollar yerine dokunma rehberi görünür. Eski sağ alttaki Kontroller paneli kaldırıldı.

## Arayüz görünümü (8b)

Üç taslak arasından (sade modern, ahşap ve deri, parşömen) parşömen seçildi.

- **Görünüm:** paneller kenarları kararmış kâğıt gibidir; yazı mürekkep rengi, vurgu kırmızı mühür rengidir. Seçili ve ana düğmeler koyu mürekkep zeminli, açık yazılıdır. Köşeler keskine yakındır (3 ile 4 piksel). Yazı tipi Alegreya'dır; sayaçlarda rakamlar düz ve eşit genişliktedir.
- **Bina menüsü:** köylü seçiliyken binalar üç grupta durur: Ekonomi (çadır, ambar, oba, tarla, değirmen, demirci), Askerî (kışla, atış alanı, ahır), Savunma (gözcü kulesi, kale). Henüz açılmamış bina soluk, kesik kenarlı görünür ve açılacağı çağı yazar; tıklanmaz. Telefonda grup adı düğmelerin üstündedir.
- **Takas:** köy panelindeki takas bir tablodur: her kaynak bir satır, yanında "100 sat" ile gelecek altın ve "100 al" ile ödenecek altın.
- **Gizlenebilir paneller:** seçim panelinin ve küçük haritanın köşesindeki düğme paneli küçültür. Küçültülen seçim paneli yalnızca başlığını gösterir; küçük harita kapanır ve yerinde açma düğmesi kalır (kapalıyken çizilmez). Tercih tarayıcıda saklanır.
- **Telefon:** üst şeritte oyunun adı gizlenir, menü ve Boşta düğmeleri biraz küçülür.

## Fazlar

| Faz       | Kapsam                                                                  | Durum |
| --------- | ----------------------------------------------------------------------- | ----- |
| 1         | İskelet, yayın hattı, rastgele harita, kamera, birim seçme ve yürütme   | ✅    |
| 2         | Ekonomi: kaynak toplama, oba, köylü üretimi, arayüzde kaynak sayaçları  | ✅    |
| 3         | Bina kurma, bölgeler, 128 × 128 harita, küçük harita, altın             | ✅    |
| 3 sonrası | Dokunmatik kontroller ve mobil arayüz                                   | ✅    |
| 4         | Çağ atlama, tarla, değirmen, demirci, geliştirmeler                     | ✅    |
| 5a        | Savaş: askerî binalar ve birimler, saldırı, binaların ok atması, zafer  | ✅    |
| 5b        | Yapay zekâ rakip, zorluk seviyeleri                                     | ✅    |
| 6a        | Av hayvanları: geyik ve yaban domuzu                                    | ✅    |
| 6b        | Nehirler, hazır geçitler, köprü kurma                                   | ✅    |
| 6c-1      | Tarafsız köyler: yer, ele geçirme (askerle, hediyeyle), kazanç          | ✅    |
| 6c-2      | Köylerle ticaret: takas ve kervan                                       | ✅    |
| 7a        | Bina, köy ve kaynak modelleri, iki dönem                                | ✅    |
| 7b        | Birim ve hayvan modelleri, animasyonlar                                 | ✅    |
| 7d-1      | Dış kuşak (dağlar, açık deniz), küçük harita kuşağı, karesel kamera     | ✅    |
| 7d-2      | Bina ızgarası, yeni yerleştirme, binalar arası yürüme payı              | ✅    |
| 7d-3      | Tarlada ekim aşaması, tarlanın içinde çalışan köylü                     | ✅    |
| 7c        | Ses efektleri ve müzik                                                  | ✅    |
| 8a        | Menüler: ana menü, duraklatma (Esc), ayarlar menüsü                     | ✅    |
| 8b        | Oyun içi arayüzün yeniden tasarımı, gizlenebilir paneller (önce taslak) | ✅    |
| 8 ara     | Savaş güncellemesi, kamera sınırı, kaide rengi, küçük kusurlar          | ✅    |
| 8c        | Sitedeki "Oyna" düğmesi ve çerçeve sayfası                              |       |
| 9a        | Obaya sığınma ve zil                                                    | ✅    |
| 9b        | Bey, beyi öldürerek kazanma, çağ özellikleri                            | ✅    |
| 9c        | Duvarlar, kapı, taş duvar, duvar kuleleri                               | ✅    |
