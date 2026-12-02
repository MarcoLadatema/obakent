# Obakent: Oyun Tasarımı

Obakent, `marcoladatema.com` ziyaretçilerine sürpriz olarak sunulan, tarayıcıda oynanan küçük bir gerçek zamanlı strateji oyunudur. Oyuncu bir göçebe obasından başlar, çağlar boyunca yurdunu büyütür ve haritanın öbür ucundaki yapay zekâ rakibiyle bölgeler için yarışır.

Bu belge oyunun ne olduğunu ve ne olmadığını tanımlar. Bir özellik buraya uymuyorsa ya belge güncellenir ya özellik yapılmaz.

## Temel kararlar

| Konu       | Karar                                                                          |
| ---------- | ------------------------------------------------------------------------------ |
| Tür        | Tepeden bakan 3D, low poly, gerçek zamanlı strateji                            |
| Ton        | Sevimli, oyuncak gibi; masa üstünde duran bir diorama hissi                    |
| Maç süresi | 5–10 dakika, tek maç                                                           |
| Rakip      | Tek yapay zekâ; Kolay / Normal / Zor                                           |
| Harita     | Her maçta rastgele üretilir; aynı tohum aynı haritayı verir                    |
| Platform   | Önce masaüstü (fare + klavye). Dokunmatik kontrol sonraki bir sürümde gelir    |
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

Üç kaynak vardır: **yiyecek**, **odun**, **taş**. Altın bilinçli olarak yoktur; küçük bir oyunda dördüncü kaynak karmaşıklık katar, karar çeşitliliği katmaz.

| Kaynak  | Nereden      | Karodaki miktar | Toplama hızı (birim/sn) |
| ------- | ------------ | --------------- | ----------------------- |
| Yiyecek | Meyve çalısı | 100             | 0,65                    |
| Odun    | Ağaç         | 80              | 0,55                    |
| Taş     | Taş yatağı   | 150             | 0,40                    |

- Kaynakları **köylüler** toplar. Bir köylü en fazla **10** birim taşır, sonra en yakın obaya götürüp bırakır ve aynı kaynağa döner.
- Kaynak tükenince karo açılır (yürünebilir olur). Köylü yakındaki aynı türden kaynağa kendiliğinden geçer; yakında yoksa boşta kalır.
- Bir kaynağa sol tıklayınca türü, kalan miktarı ve onu toplayan köylü sayısı görünür.
- Boştaki köylü sayısı arayüzde görünür; tek tıkla ya da `.` tuşuyla sıradaki boştaki köylü seçilir.
- Yiyecek, ileride av hayvanları ve tarlalarla da gelecek (Tunç Çağı).

**Başlangıç:** 200 yiyecek, 200 odun, 100 taş, 6 köylü, 1 oba.

### Oba

Oyuncunun merkez binasıdır; 3 × 3 karo kaplar.

- Kaynaklar obaya bırakılır.
- **Köylü üretir:** 50 yiyecek, 10 saniye. Sıraya en fazla 5 köylü alınır; sıradaki köylü iptal edilirse bedeli geri verilir.
- **Nüfus:** her oba 20 nüfus sağlar. Sınır doluyken üretim bekler.
- Oba seçiliyken sağ tık **toplanma noktası** koyar. Toplanma noktası bir kaynaksa yeni köylü doğrudan toplamaya başlar.

## Bölgeler

Harita birkaç bölgeye ayrılır (küçük haritada 7–9). Bir bölgeye **oba** kuran oyuncu orayı sahiplenir. Bölge içinde yalnızca sahibi bina kurabilir.

**Zafer koşulları** (hangisi önce gerçekleşirse):

- Rakibin bütün obalarını yıkmak
- Bölgelerin çoğunu belirli bir süre elde tutmak

## Yapay zekâ

5. faza kadar rakip yalnızca geçici bir kuralla oynar: boşta kalan köylüleri birkaç saniyede bir, hazinede en az olan kaynağın en yakın karosuna gönderilir (`src/oyun/rakipYerTutucusu.ts`). Gerçek yapay zekâ gelince bu kural silinir.

Zorluk seviyesi yapay zekânın hızını, ekonomi verimliliğini ve saldırganlığını değiştirir; hile (bedava kaynak) yalnızca Zor seviyede ve küçük ölçüde kullanılır.

## Görsel ve ses

- **Modeller:** CC0 lisanslı low poly paketler (Quaternius, Kenney, KayKit). Paketler gelene kadar kodla üretilen basit şekiller yer tutucudur.
- **Ses efektleri ve müzik:** CC0 ya da telifsiz kaynaklar.
- CC0 atıf istemese de her dış varlığın kaynağı `Documentation/Varlıklar.md` dosyasına yazılır.

## Teknik

| Konu        | Karar                                                                             |
| ----------- | --------------------------------------------------------------------------------- |
| Dil         | TypeScript                                                                        |
| Derleme     | Vite                                                                              |
| 3D          | Three.js, `WebGLRenderer` (WebGPU çizicisi çok nesneli sahnelerde hâlâ yavaş)     |
| Yol bulma   | Karo ızgarasında A\*; birim sayısı yetmezse akış alanına (flow field) geçilir     |
| Rastgelelik | Tohumlu sözde rastgele üreteç; oyun mantığı `Math.random` kullanmaz               |
| Yayın       | `main` dalına push → GitHub Actions → GitHub Pages → `marcoladatema.com/obakent/` |

Oyun mantığı (harita, yol bulma, birim durumu) Three.js'e bağlı değildir; görünüm katmanı mantığı okur ve çizer. Bu sayede mantık testle sınanabilir.

## Site ile ilişki

Oyun kendi deposunda yaşar. Kişisel site (`MarcoLadatema.github.io`) yalnızca Projeler bölümündeki kayıtla ve oyunu bir çerçevede gösteren sayfayla oyuna bağlanır. Site oyunun koduna bağımlı değildir; oyun da siteye.

## Fazlar

| Faz | Kapsam                                                                 | Durum |
| --- | ---------------------------------------------------------------------- | ----- |
| 1   | İskelet, yayın hattı, rastgele harita, kamera, birim seçme ve yürütme  | ✅    |
| 2   | Ekonomi: kaynak toplama, oba, köylü üretimi, arayüzde kaynak sayaçları | ✅    |
| 3   | Bina kurma ve bölgeler                                                 |       |
| 4   | Çağ atlama                                                             |       |
| 5   | Savaş ve yapay zekâ rakip, zafer koşulları, zorluk seviyeleri          |       |
| 6   | CC0 modeller, ses efektleri, müzik                                     |       |
| 7   | Ana menü, sitedeki "Oyna" düğmesi ve çerçeve sayfası                   |       |
| 8   | Dokunmatik kontroller                                                  |       |
