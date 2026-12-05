import { Vector3 } from "three";
// Arayüz yazı tipi: Alegreya (SIL OFL), yalnızca Latin ve Türkçeyi kapsayan alt kümeler.
import "@fontsource/alegreya/latin-500.css";
import "@fontsource/alegreya/latin-ext-500.css";
import "@fontsource/alegreya/latin-700.css";
import "@fontsource/alegreya/latin-ext-700.css";
import "@fontsource/alegreya/latin-800.css";
import "@fontsource/alegreya/latin-ext-800.css";
import "@fontsource/alegreya/latin-700-italic.css";
import "@fontsource/alegreya/latin-ext-700-italic.css";
import "./stil.css";
import { Çevirmen, dilBelirle } from "./arayüz/çeviri";
import { Hud, KURMA_TUŞLARI, type HudEylemleri } from "./arayüz/hud";
import { KüçükHarita } from "./arayüz/küçükHarita";
import { MobilKontroller } from "./arayüz/mobilKontroller";
import { AyarlarPaneli } from "./arayüz/ayarlarPaneli";
import { PanelDüğmesi } from "./arayüz/panelGizleme";
import { açılışKararı, beyKuralı, Menü, yenilenenSayfayıAyarla } from "./arayüz/menü";
import { SesAyarlarıPaneli } from "./arayüz/sesAyarları";
import { tamEkranDüğmeleriniKur } from "./arayüz/tamEkran";
import { BİNA_BİLGİSİ, KURULABİLİR_BİNALAR, type Bina } from "./binalar/bina";
import { binanınBirimleri } from "./birimler/birimBilgisi";
import type { Birim, Takım } from "./birimler/birim";
import { yeniTohum } from "./çekirdek/rastgele";
import { dışKuşakÜret } from "./dünya/dışKuşak";
import { haritaÜret } from "./dünya/haritaÜreteci";
import { DokunmatikDenetleyici } from "./girdi/dokunmatikDenetleyici";
import { KameraDenetleyici } from "./girdi/kameraDenetleyici";
import { SeçimDenetleyici, type Seçim } from "./girdi/seçimDenetleyici";
import { YerleştirmeDenetleyici } from "./girdi/yerleştirmeDenetleyici";
import { Oyun, YÜRÜME_PAYI } from "./oyun/oyun";
import { AtışGörünümü } from "./sahne/atışGörünümü";
import { BinaGörünümü } from "./sahne/binaGörünümü";
import { BirimGörünümü } from "./sahne/birimGörünümü";
import { GeçitGörünümü } from "./sahne/geçitGörünümü";
import { KöyGörünümü } from "./sahne/köyGörünümü";
import { HayvanGörünümü } from "./sahne/hayvanGörünümü";
import { BölgeGörünümü } from "./sahne/bölgeGörünümü";
import { HaritaGörünümü } from "./sahne/haritaGörünümü";
import { HedefİşaretiGösterici } from "./sahne/hedefİşareti";
import { KaynakHalkası } from "./sahne/kaynakHalkası";
import { gölgeyiOdağaTaşı, sahneKur } from "./sahne/sahneKurulumu";
import { YerleştirmeHayaleti } from "./sahne/yerleştirmeHayaleti";
import { modelleriYükle } from "./sahne/modeller";
import { YüklemeEkranı } from "./arayüz/yüklemeEkranı";
import type { Dönem } from "./sahne/binaGörünümü";
import { SesSistemi } from "./ses/sesSistemi";
import { YapayZekâ } from "./yapayZekâ/yapayZekâ";
import type { Zorluk } from "./yapayZekâ/zorluk";

/** Başlangıçta her tarafın sahip olduğu köylü sayısı. */
const BAŞLANGIÇ_KÖYLÜ_SAYISI = 6;
/** Bir karede işlenecek en uzun süre; sekme arkadan dönünce birimler ışınlanmasın. */
const EN_UZUN_KARE = 0.05;
/** Yıkma onayı için ikinci basışın beklendiği süre (ms). */
const YIKMA_ONAY_SÜRESİ = 3000;

async function başlat(): Promise<void> {
  const çevirmen = new Çevirmen(dilBelirle());
  çevirmen.sayfayıÇevir();

  const kap = document.getElementById("oyun");
  const seçimKutusu = document.getElementById("seçim-kutusu");
  if (!kap || !seçimKutusu) throw new Error("Oyun alanı sayfada bulunamadı.");

  if (!webglVarMı()) {
    document.getElementById("yükleme")?.remove();
    kap.textContent = çevirmen.metin("hata.webgl");
    kap.classList.add("hata");
    return;
  }

  // Paket modelleri yüklenemezse oyun kodla üretilen yedek şekillerle açılır.
  const yükleme = new YüklemeEkranı(çevirmen);
  try {
    await modelleriYükle((oran) => yükleme.ilerle(oran));
  } catch (hata) {
    console.warn("Modeller yüklenemedi, yedek şekiller kullanılıyor.", hata);
  }

  const harita = haritaÜret(adrestekiTohum() ?? yeniTohum());
  const oyun = new Oyun(harita);
  const [oyuncuBaşlangıcı, rakipBaşlangıcı] = harita.başlangıçNoktaları;
  if (!oyuncuBaşlangıcı || !rakipBaşlangıcı) throw new Error("Haritada başlangıç noktası yok.");
  const obalar: Record<Takım, Bina> = {
    0: oyun.binaKur("oba", 0, oyuncuBaşlangıcı),
    1: oyun.binaKur("oba", 1, rakipBaşlangıcı),
  };
  oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, oyuncuBaşlangıcı, BAŞLANGIÇ_KÖYLÜ_SAYISI);
  oyun.birimYöneticisi.kümeHalindeEkle("köylü", 1, rakipBaşlangıcı, BAŞLANGIÇ_KÖYLÜ_SAYISI);
  oyun.beyDoğur(0, obalar[0]);
  oyun.beyDoğur(1, obalar[1]);

  const { çizici, sahne, kamera, güneş } = sahneKur(kap, harita);
  const dışKuşak = dışKuşakÜret(harita);
  const haritaGörünümü = new HaritaGörünümü(harita, dışKuşak);
  const binaGörünümü = new BinaGörünümü(harita);
  /** Demir Çağı'ndan sonra taraf binaları ikinci dönemin modeliyle çizilir. */
  const dönem = (takım: Takım): Dönem => (oyun.çağ(takım) >= 2 ? 1 : 0);
  const birimGörünümü = new BirimGörünümü(harita, kamera);
  const hayvanGörünümü = new HayvanGörünümü(harita);
  const geçitGörünümü = new GeçitGörünümü(harita);
  const köyGörünümü = new KöyGörünümü(harita, oyun.köyler);
  const işaret = new HedefİşaretiGösterici(harita);
  // Tarayıcı sesi ilk dokunuştan önce başlatmaz; ses sistemi ilk tık ya da tuşta açılır.
  const ses = new SesSistemi();
  const sesiBaşlat = () => ses.başlat();
  window.addEventListener("pointerdown", sesiBaşlat, { capture: true });
  window.addEventListener("keydown", sesiBaşlat, { capture: true });
  işaret.gösterilince = () => ses.çal("komut");
  // Her düğme tıkı kısa bir ses çıkarır.
  document.addEventListener("click", (o) => {
    if (o.target instanceof Element && o.target.closest("button")) ses.çal("tık", 1, 0, false);
  });
  const kaynakHalkası = new KaynakHalkası(harita);
  const bölgeGörünümü = new BölgeGörünümü(harita);
  const hayalet = new YerleştirmeHayaleti(harita);
  const atışGörünümü = new AtışGörünümü(harita);
  sahne.add(
    haritaGörünümü.grup,
    geçitGörünümü.grup,
    köyGörünümü.grup,
    bölgeGörünümü.şeritler,
    binaGörünümü.grup,
    hayalet.grup,
    birimGörünümü.grup,
    hayvanGörünümü.grup,
    işaret.grup,
    atışGörünümü.grup,
    kaynakHalkası.halka,
  );

  const kameraDenetleyici = new KameraDenetleyici(kamera, çizici.domElement, harita);
  kameraDenetleyici.odakla(oyuncuBaşlangıcı);
  const seçim = new SeçimDenetleyici(
    çizici.domElement,
    kamera,
    oyun,
    işaret,
    seçimKutusu,
    (sonuç) => hud.uyar(`uyarı.köprü.${sonuç}`),
  );
  const yerleştirme = new YerleştirmeDenetleyici(
    çizici.domElement,
    oyun,
    seçim,
    hayalet,
    (sonuç) => hud.uyar(`uyarı.${sonuç}`),
    () => document.documentElement.classList.contains("dokunmatik"),
  );

  let emirBekleniyor = false;
  const emirVerilebilirMi = (seçili: Seçim) =>
    seçili.birimler.size > 0 || Boolean(seçili.bina?.tamamlandı && seçili.bina.bilgi.üretim);
  const obayaDön = () => {
    emirBekleniyor = false;
    yerleştirme.vazgeç();
    const oba = oyun.binalar.includes(obalar[0])
      ? obalar[0]
      : oyun.binalar.find((bina) => bina.takım === 0 && bina.tür === "oba" && bina.tamamlandı);
    if (oba) seçim.binaSeç(oba);
    else seçim.temizle();
    if (oba && oba !== obalar[0]) {
      const merkez = oba.merkez;
      kameraDenetleyici.noktayaOdakla(merkez.x, merkez.z);
    } else kameraDenetleyici.odakla(oyuncuBaşlangıcı);
  };

  let boştakiSırası = 0;
  const eylemler: HudEylemleri = {
    takasYap: (köy, cins, yön) => {
      const sonuç = oyun.takasYap(köy, 0, cins, yön);
      if (sonuç === "kaynakYetersiz") hud.uyar("uyarı.takas.kaynakYetersiz");
    },
    boştakiniSeç: () => {
      const boştakiler = oyun.boştakiKöylüler(0);
      if (boştakiler.length === 0) {
        hud.uyar("uyarı.boştaYok");
        return;
      }
      emirBekleniyor = false;
      // Her basışta sıradaki boştaki köylüye geçer.
      const köylü = boştakiler[boştakiSırası++ % boştakiler.length]!;
      seçim.birimleriSeç([köylü]);
      kameraDenetleyici.odakla(köylü.karo);
    },
    birimÜret: (bina, tür) => {
      const sonuç = oyun.üretimeEkle(bina, tür);
      if (sonuç === "kaynakYetersiz") hud.uyar("uyarı.kaynakYetersiz");
      else if (sonuç === "sıraDolu") hud.uyar("uyarı.sıraDolu");
      else if (sonuç === "çağKilitli") hud.uyar("uyarı.birimKilitli");
    },
    üretimiİptalEt: (bina, sıra) => oyun.üretimiİptalEt(bina, sıra),
    çağAtla: (oba) => {
      const sonuç = oyun.çağAtla(oba);
      if (sonuç !== "tamam") hud.uyar(`uyarı.${sonuç}`);
    },
    tarlayıEk: (bina) => {
      if (oyun.tarlayıEk(bina) !== "tamam") hud.uyar("uyarı.kaynakYetersiz");
    },
    otomatikEkDeğiştir: (bina) => oyun.otomatikEkDeğiştir(bina),
    geliştir: (bina, ad) => {
      const sonuç = oyun.geliştir(bina, ad);
      if (sonuç !== "tamam") hud.uyar(`uyarı.${sonuç}`);
    },
    yerleştirmeyeBaşla: (tür) => {
      emirBekleniyor = false;
      seçim.saldırıYürüyüşünüAyarla(false);
      yerleştirme.başla(tür);
    },
    temeliİptalEt: (bina) => {
      oyun.temeliİptalEt(bina);
      seçim.temizle();
    },
    binayıYık: (bina, kaynak) => {
      // Kazara yıkmamak için ikinci basış istenir.
      const şimdi = performance.now();
      if (yıkmaOnayı?.bina !== bina || şimdi - yıkmaOnayı.zaman > YIKMA_ONAY_SÜRESİ) {
        yıkmaOnayı = { bina, zaman: şimdi };
        hud.uyar(kaynak === "tuş" ? "uyarı.yıkmaOnayıTuş" : "uyarı.yıkmaOnayıDüğme");
        return;
      }
      yıkmaOnayı = null;
      oyun.binayıYık(bina);
      seçim.temizle();
    },
    taşımayaBaşla: (bina) => {
      emirBekleniyor = false;
      seçim.saldırıYürüyüşünüAyarla(false);
      yerleştirme.taşımayaBaşla(bina);
    },
    taşımayıİptalEt: (bina) => oyun.taşımayıİptalEt(bina),
    kapıYap: (bina) => {
      if (!oyun.kapıYap(bina)) hud.uyar("uyarı.kuleOlmaz");
    },
    kuleyeÇevir: (bina) => {
      // Seçim duvardır; kuleyi ona en yakın, sığınakta olmayan köylü kurar.
      let enYakın: Birim | null = null;
      for (const b of oyun.birimler) {
        if (b.takım !== 0 || b.tür !== "köylü" || b.sığınak || !b.canlı) continue;
        if (!enYakın || bina.uzaklık(b) < bina.uzaklık(enYakın)) enYakın = b;
      }
      const sonuç = oyun.kuleyeÇevir(bina, enYakın ? [enYakın] : []);
      if (sonuç === "olmaz") hud.uyar("uyarı.kuleOlmaz");
      else if (sonuç !== "tamam") hud.uyar(`uyarı.${sonuç}`);
    },
    saldırarakYürü: () => {
      if (!seçim.saldırıYürüyüşüVerilebilirMi) return;
      emirBekleniyor = false;
      yerleştirme.vazgeç();
      seçim.saldırıYürüyüşünüAyarla(true);
      hud.uyar("uyarı.saldırıYeriSeç");
    },
    zil: (oba) => {
      if (oba.zilÇalıyor || oba.sığınanlar.length > 0) oyun.zilSustur(oba);
      else oyun.zilÇal(oba);
    },
    sığın: () => {
      const birimler = [...seçim.seçim.birimler].filter(
        (b) => b.takım === 0 && (b.tür === "köylü" || b.tür === "bey"),
      );
      if (birimler.length === 0) return;
      if (oyun.sığınmayaGönder(birimler) === 0) hud.uyar("sığınak.yerYok");
    },
    sığınaktanÇıkar: (birim) => oyun.sığınaktanÇıkar(birim),
    beyiSeç: () => {
      const bey = oyun.beyler[0];
      if (!bey) {
        hud.uyar("uyarı.beyYok");
        return;
      }
      emirBekleniyor = false;
      // Sığınaktaki bey seçilemez; sığındığı bina seçilir.
      if (bey.sığınak) {
        const zatenSeçili = seçim.seçim.bina === bey.sığınak;
        seçim.binaSeç(bey.sığınak);
        if (zatenSeçili) kameraDenetleyici.odakla(bey.sığınak.merkez);
        return;
      }
      const zatenSeçili = seçim.seçim.birimler.size === 1 && seçim.seçim.birimler.has(bey);
      seçim.birimleriSeç([bey]);
      if (zatenSeçili) kameraDenetleyici.odakla(bey.karo);
    },
    beyÖzelliğiSeç: (özellik) => oyun.beyÖzelliğiSeç(0, özellik),
  };
  let yıkmaOnayı: { bina: Bina; zaman: number } | null = null;
  const hud = new Hud(çevirmen, oyun, eylemler);
  hud.uyarılınca = () => ses.çal("uyarı", 1, 0, false);
  new SesAyarlarıPaneli(çevirmen, ses);
  tamEkranDüğmeleriniKur(çevirmen);
  new AyarlarPaneli(
    çevirmen,
    (ayarlar) => {
      kameraDenetleyici.kaydırmaHızı = ayarlar.kameraHızı;
      güneş.castShadow = ayarlar.gölgeler;
      document.documentElement.style.setProperty("--arayüz-ölçeği", String(ayarlar.arayüzBoyutu));
    },
    () => {
      // Maç başlamadıysa kaybedilecek bir şey yok: sayfa yeni dille hemen açılır.
      if (rakip) return false;
      yenilenenSayfayıAyarla("ayarlar");
      window.location.reload();
      return true;
    },
  );
  const mobil = new MobilKontroller({
    obayaDön,
    seçimTemizle: () => {
      emirBekleniyor = false;
      seçim.temizle();
    },
    emirKipiniDeğiştir: () => {
      emirBekleniyor = !emirBekleniyor && emirVerilebilirMi(seçim.seçim);
    },
    yerleştirmeyiİptalEt: () => yerleştirme.vazgeç(),
    kur: () => yerleştirme.sabitYereKur(),
  });
  const dokunmatik = new DokunmatikDenetleyici(çizici.domElement, {
    dokun: (x, y) => {
      if (yerleştirme.yerleştirilen) yerleştirme.dokunulanYereTaşı(x, y);
      else if (seçim.saldırıYürüyüşüBekleniyor) seçim.saldırarakYürüt(x, y);
      else if (emirBekleniyor && emirVerilebilirMi(seçim.seçim)) {
        if (seçim.dokunarakKomutVer(x, y)) emirBekleniyor = false;
      } else {
        emirBekleniyor = false;
        seçim.dokun(x, y);
      }
    },
    kaydır: (dx, dy) => kameraDenetleyici.sürüklemeyleKaydır(dx, dy),
    yakınlaştır: (oran) => kameraDenetleyici.yakınlaştır(oran),
    döndür: (radyan) => kameraDenetleyici.döndür(radyan),
    tutulabilirMi: (x, y) => yerleştirme.hayaletinÜstündeMi(x, y),
    taşı: (x, y) => yerleştirme.sürükleyerekTaşı(x, y),
    kutuSeçilebilirMi: () =>
      !emirBekleniyor && !seçim.saldırıYürüyüşüBekleniyor && yerleştirme.yerleştirilen === null,
    kutuyuÇiz: (x1, y1, x2, y2) => seçim.kutuyuÇiz(x1, y1, x2, y2),
    kutuyuSeç: (x1, y1, x2, y2) => seçim.kutuyuSeç(x1, y1, x2, y2),
    kutuyuGizle: () => seçim.kutuyuGizle(),
  });
  // Dokunmatik kur ve vazgeç düğmeleri hayaletin sağ kenarının yanında durur.
  const düğmeNoktası = new Vector3();
  const seçimPaneli = document.getElementById("seçim-paneli")!;
  const düğmeleriKonumla = () => {
    const tür = yerleştirme.yerleştirilen;
    const alan = yerleştirme.sabitAlan;
    if (!tür || !alan || !document.documentElement.classList.contains("dokunmatik")) {
      mobil.düğmeleriKonumla(null, 0);
      return;
    }
    const boyut = BİNA_BİLGİSİ[tür].boyut;
    const kutu = çizici.domElement.getBoundingClientRect();
    const y = harita.yükseklik(alan.x, alan.z);
    // Yürüme payıyla birlikte taban karesinin dört köşesinden ekranda en sağdaki
    // ve ortalama yükseklik; düğmeler payın dışında kalır.
    const a = alan.x - YÜRÜME_PAYI;
    const b = alan.z - YÜRÜME_PAYI;
    const kenar = boyut + YÜRÜME_PAYI * 2;
    let sağ = -Infinity;
    let toplamY = 0;
    for (let i = 0; i < 4; i++) {
      düğmeNoktası.set(a + (i & 1 ? kenar : 0), y, b + (i & 2 ? kenar : 0));
      düğmeNoktası.project(kamera);
      sağ = Math.max(sağ, ((düğmeNoktası.x + 1) / 2) * kutu.width);
      toplamY += ((1 - düğmeNoktası.y) / 2) * kutu.height;
    }
    // Düğmeler ekrandan taşmaz.
    const x = Math.min(Math.max(kutu.left + sağ + 6, 8), kutu.right - 64);
    // Alttaki seçim paneli düğmeleri örtmesin.
    const panel = seçimPaneli.getBoundingClientRect();
    const alt = panel.height > 0 ? Math.min(panel.top, kutu.bottom) : kutu.bottom;
    const ortaY = Math.min(Math.max(kutu.top + toplamY / 4, 60), alt - 56);
    mobil.düğmeleriKonumla(x, ortaY);
  };
  const görüşKöşeleri = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  const küçükHarita = new KüçükHarita(oyun, dışKuşak, {
    kameraAçısı: () => kameraDenetleyici.yönAçısı,
    görüşAlanı: () => {
      // Dört köşe her çizimde aynı vektörlere yazılır; yeni nesne oluşturulmaz.
      const kutu = çizici.domElement.getBoundingClientRect();
      const x = [kutu.left, kutu.right, kutu.right, kutu.left];
      const y = [kutu.top, kutu.top, kutu.bottom, kutu.bottom];
      for (let i = 0; i < 4; i++) {
        if (!seçim.zemindekiNokta(x[i]!, y[i]!, görüşKöşeleri[i])) return [];
      }
      return görüşKöşeleri;
    },
    kamerayıTaşı: (x, z) => kameraDenetleyici.noktayaOdakla(x, z),
    komutVer: (x, z) => seçim.komutVer(x, z),
  });

  // Küçük haritanın köşesindeki düğme haritayı gizler; gizliyken yerinde yalnızca düğme kalır.
  const haritaDüğmesi = new PanelDüğmesi(
    "harita",
    document.getElementById("küçük-harita")!,
    çevirmen,
    {
      gizle: "harita.gizle",
      göster: "harita.göster",
    },
  );
  document.body.append(haritaDüğmesi.düğme);

  // Sağ tık oyunun komutudur; tarayıcının menüsü panellerin üstünde de açılmaz.
  document.addEventListener("contextmenu", (o) => o.preventDefault());

  window.addEventListener("keydown", (o) => {
    if (o.ctrlKey || o.metaKey || o.altKey) return;
    // Menü açıkken oyunun kısayolları çalışmaz; Esc menüde geri gider.
    if (menü.açık) {
      if (o.code === "Escape") menü.geri();
      return;
    }
    if (!rakip) return;
    switch (o.code) {
      case "Escape":
        // Önce yerleştirme kipi kapanır, sonra emir kipi, sonra seçim; geriye
        // iptal edilecek bir şey kalmayınca oyun durur ve menü açılır.
        if (yerleştirme.yerleştirilen) yerleştirme.vazgeç();
        else if (seçim.saldırıYürüyüşüBekleniyor) seçim.saldırıYürüyüşünüAyarla(false);
        else if (emirBekleniyor) emirBekleniyor = false;
        else if (seçimVarMı(seçim.seçim)) seçim.temizle();
        else duraklat();
        break;
      case "Delete": {
        const bina = seçim.seçim.bina;
        if (bina?.tamamlandı) eylemler.binayıYık(bina, "tuş");
        else if (bina) eylemler.temeliİptalEt(bina);
        break;
      }
      case "Period":
      case "NumpadDecimal":
        eylemler.boştakiniSeç();
        break;
      case "KeyH":
        obayaDön();
        break;
      case "KeyK":
      case "KeyL": {
        const bina = seçim.seçim.bina;
        // Seçili duvar: K kapı yapar, L kuleye çevirir.
        if (bina?.tür === "duvar" && bina.tamamlandı && bina.takım === 0) {
          if (o.repeat) break;
          if (o.code === "KeyK") eylemler.kapıYap(bina);
          else eylemler.kuleyeÇevir(bina);
          break;
        }
        // Seçili binanın ilk (K) ya da ikinci (L) birimi.
        const tür = bina?.tamamlandı
          ? binanınBirimleri(bina.tür)[o.code === "KeyK" ? 0 : 1]
          : undefined;
        if (bina && tür && bina.takım === 0 && !o.repeat) eylemler.birimÜret(bina, tür);
        break;
      }
      case "KeyM": {
        // Seçili kendi binasını taşı.
        const bina = seçim.seçim.bina;
        if (bina?.tamamlandı && bina.takım === 0 && bina.tür !== "oba" && !bina.sökülüyor) {
          if (bina.can < bina.bilgi.can - 0.01) hud.uyar("uyarı.canEksik");
          else if (bina.kuyruk.length > 0) hud.uyar("uyarı.üretimVar");
          else eylemler.taşımayaBaşla(bina);
        }
        break;
      }
      case "KeyJ":
        if (!o.repeat) eylemler.saldırarakYürü();
        break;
      case "KeyP": {
        // Oba seçiliyse zil, köylü ya da bey seçiliyse sığın.
        if (o.repeat) break;
        const bina = seçim.seçim.bina;
        if (bina?.tür === "oba" && bina.tamamlandı && bina.takım === 0) eylemler.zil(bina);
        else eylemler.sığın();
        break;
      }
      case "KeyT": {
        const bina = seçim.seçim.bina;
        if (bina?.tür === "oba" && bina.takım === 0 && !o.repeat) eylemler.çağAtla(bina);
        break;
      }
      default: {
        // Z, X, C, V, B, N: köylü seçiliyken açılmış bir binayı yerleştirmeye başlar.
        const tür = KURULABİLİR_BİNALAR.find(
          (t) => KURMA_TUŞLARI[t].kod === o.code && oyun.binaAçıkMı(t, 0),
        );
        const köylüVar = [...seçim.seçim.birimler].some((b) => b.tür === "köylü");
        if (tür && köylüVar && !o.repeat) eylemler.yerleştirmeyeBaşla(tür);
      }
    }
  });

  // Yalnızca geliştirme sunucusunda: tarayıcı testleri oyunu doğrudan sürebilsin.
  // Üretim derlemesinde bu blok tamamen silinir.
  if (import.meta.env.DEV) {
    Object.assign(window, {
      obakent: {
        oyun,
        kamera,
        seçim,
        harita,
        kameraDenetleyici,
        yerleştirme,
        ses,
        rakip: () => rakip,
        binaGörünümü,
        birimGörünümü,
        haritaGörünümü,
        çizici,
      },
    });
  }

  // Maç başlayana kadar rakip yoktur ve oyun zamanı ilerlemez; harita menünün arkasında görünür.
  let rakip: YapayZekâ | null = null;
  const maçıBaşlat = (zorluk: Zorluk) => {
    oyun.beyKuralı = beyKuralı();
    rakip = new YapayZekâ(oyun, 1, zorluk);
    hud.zorluk = zorluk;
  };
  const menü = new Menü(harita.tohum, {
    maçıBaşlat,
    maçSürüyor: () => rakip !== null && oyun.kazanan === null,
  });
  const duraklat = () => {
    yerleştirme.vazgeç();
    emirBekleniyor = false;
    menü.aç("duraklatma");
  };
  document.getElementById("menü-düğmesi")!.addEventListener("click", duraklat);
  document.getElementById("yeni-maç")!.addEventListener("click", () => {
    document.getElementById("maç-sonu")!.hidden = true;
    menü.aç("yeniMaç");
  });
  const açılış = açılışKararı();
  if (açılış.tür === "başlat") {
    menü.maçBaşlatıldı();
    maçıBaşlat(açılış.zorluk);
  } else {
    menü.aç(açılış.sayfa);
  }
  yükleme.kapat();

  let öncekiZaman = performance.now();
  /** Görünümlerin süsleme saati (bayrak, su): oyun dururken o da durur. */
  let zaman = 0;
  çizici.setAnimationLoop((şimdi: number) => {
    const gerçekDt = Math.min(EN_UZUN_KARE, (şimdi - öncekiZaman) / 1000);
    öncekiZaman = şimdi;
    // Menü açıkken oyun durur: birimler, animasyonlar ve kamera donar; müzik sürer.
    const dt = menü.açık ? 0 : gerçekDt;
    zaman += dt;

    if (rakip && !menü.açık) {
      oyun.güncelle(dt);
      rakip.güncelle(dt);
    }
    dokunmatik.güncelle();
    kameraDenetleyici.güncelle(dt);
    gölgeyiOdağaTaşı(güneş, kameraDenetleyici.odakNoktası, kameraDenetleyici.görüşUzaklığı);
    işaret.güncelle(dt);
    yerleştirme.güncelle();
    bölgeGörünümü.güncelle(oyun.bölgeSahipleri());
    binaGörünümü.güncelle(oyun.binalar, seçim.seçim.bina, zaman, dt, oyun.zaman, dönem);
    kaynakHalkası.güncelle(seçim.seçim.kaynak);
    birimGörünümü.güncelle(oyun.birimler, seçim.seçim.birimler, dt, zaman, oyun.zaman);
    hayvanGörünümü.güncelle(oyun.hayvanlar, seçim.seçim.hayvan, dt, zaman, oyun.zaman);
    atışGörünümü.güncelle(oyun, dt);
    geçitGörünümü.güncelle();
    köyGörünümü.güncelle(seçim.seçim.köy);
    const seçili = seçim.seçim;
    const emirVerilebilir = emirVerilebilirMi(seçili);
    if (!emirVerilebilir) emirBekleniyor = false;
    const seçimVar = seçimVarMı(seçili);
    ses.güncelle(
      dt,
      oyun,
      kameraDenetleyici.odakNoktası,
      kameraDenetleyici.yönAçısı,
      kameraDenetleyici.görüşUzaklığı,
      seçim.seçimSürümü,
      seçimVar,
      seçili.bina !== null || seçili.köy !== null,
    );
    hud.güncelle(seçili, yerleştirme.yerleştirilen, yerleştirme.taşınan !== null);
    mobil.güncelle(
      seçimVar,
      emirVerilebilir,
      emirBekleniyor,
      yerleştirme.yerleştirilen !== null,
      yerleştirme.sabitAlan !== null,
    );
    düğmeleriKonumla();
    küçükHarita.güncelle(dt);
    çizici.render(sahne, kamera);
  });
}

function seçimVarMı(seçili: Seçim): boolean {
  return (
    seçili.birimler.size > 0 ||
    seçili.bina !== null ||
    seçili.kaynak !== null ||
    seçili.hayvan !== null ||
    seçili.geçit !== null ||
    seçili.köy !== null
  );
}

/** Adresteki `?tohum=` parametresi; aynı haritayı paylaşmak ve hata ayıklamak için. */
function adrestekiTohum(): number | null {
  const değer = new URL(window.location.href).searchParams.get("tohum");
  if (değer === null || !/^\d{1,9}$/u.test(değer)) return null;
  return Number(değer);
}

function webglVarMı(): boolean {
  try {
    return document.createElement("canvas").getContext("webgl2") !== null;
  } catch {
    return false;
  }
}

// Kurulum yarıda kalırsa yükleme ekranı takılı kalmaz.
başlat().catch((hata: unknown) => {
  YüklemeEkranı.kaldır();
  throw hata;
});
