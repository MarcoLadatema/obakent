import "./stil.css";
import { Çevirmen, dilBelirle } from "./arayüz/çeviri";
import { Hud, mobilUyarısınıKur, type HudEylemleri } from "./arayüz/hud";
import type { Bina } from "./binalar/bina";
import type { Birim, Takım } from "./birimler/birim";
import type { KaroKonumu } from "./dünya/harita";
import { yeniTohum } from "./çekirdek/rastgele";
import { haritaÜret } from "./dünya/haritaÜreteci";
import { yakındakiKaynak } from "./ekonomi/toplama";
import { KameraDenetleyici } from "./girdi/kameraDenetleyici";
import { SeçimDenetleyici } from "./girdi/seçimDenetleyici";
import { Oyun } from "./oyun/oyun";
import { BinaGörünümü } from "./sahne/binaGörünümü";
import { BirimGörünümü } from "./sahne/birimGörünümü";
import { HaritaGörünümü } from "./sahne/haritaGörünümü";
import { HedefİşaretiGösterici } from "./sahne/hedefİşareti";
import { sahneKur } from "./sahne/sahneKurulumu";

/** Başlangıçta her tarafın sahip olduğu köylü sayısı. */
const BAŞLANGIÇ_KÖYLÜ_SAYISI = 6;
/** Bir karede işlenecek en uzun süre; sekme arkadan dönünce birimler ışınlanmasın. */
const EN_UZUN_KARE = 0.05;

function başlat(): void {
  const çevirmen = new Çevirmen(dilBelirle());
  çevirmen.sayfayıÇevir();

  const kap = document.getElementById("oyun");
  const seçimKutusu = document.getElementById("seçim-kutusu");
  if (!kap || !seçimKutusu) throw new Error("Oyun alanı sayfada bulunamadı.");

  if (!webglVarMı()) {
    kap.textContent = çevirmen.metin("hata.webgl");
    kap.classList.add("hata");
    return;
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
  const rakipKöylüleri = oyun.birimYöneticisi.kümeHalindeEkle(
    "köylü",
    1,
    rakipBaşlangıcı,
    BAŞLANGIÇ_KÖYLÜ_SAYISI,
  );
  rakibiİşeKoş(oyun, rakipKöylüleri, rakipBaşlangıcı);

  const { çizici, sahne, kamera } = sahneKur(kap, harita);
  const haritaGörünümü = new HaritaGörünümü(harita);
  const binaGörünümü = new BinaGörünümü(harita);
  const birimGörünümü = new BirimGörünümü(harita);
  const işaret = new HedefİşaretiGösterici();
  sahne.add(haritaGörünümü.grup, binaGörünümü.grup, birimGörünümü.grup, işaret.grup);

  const kameraDenetleyici = new KameraDenetleyici(kamera, çizici.domElement, harita);
  kameraDenetleyici.odakla(oyuncuBaşlangıcı);
  const seçim = new SeçimDenetleyici(çizici.domElement, kamera, oyun, işaret, seçimKutusu);

  let boştakiSırası = 0;
  const eylemler: HudEylemleri = {
    boştakiniSeç: () => {
      const boştakiler = oyun.boştakiKöylüler(0);
      if (boştakiler.length === 0) {
        hud.uyar("uyarı.boştaYok");
        return;
      }
      // Her basışta sıradaki boştaki köylüye geçer.
      const köylü = boştakiler[boştakiSırası++ % boştakiler.length]!;
      seçim.birimleriSeç([köylü]);
      kameraDenetleyici.odakla(köylü.karo);
    },
    köylüÜret: (bina) => {
      const sonuç = oyun.üretimeEkle(bina);
      if (sonuç === "kaynakYetersiz") hud.uyar("uyarı.yiyecekYetersiz");
      else if (sonuç === "sıraDolu") hud.uyar("uyarı.sıraDolu");
    },
    üretimiİptalEt: (bina, sıra) => oyun.üretimiİptalEt(bina, sıra),
  };
  const hud = new Hud(çevirmen, oyun, eylemler);
  mobilUyarısınıKur();

  window.addEventListener("keydown", (o) => {
    if (o.ctrlKey || o.metaKey || o.altKey) return;
    switch (o.code) {
      case "Escape":
        seçim.temizle();
        break;
      case "Period":
      case "NumpadDecimal":
        eylemler.boştakiniSeç();
        break;
      case "KeyH":
        seçim.binaSeç(obalar[0]);
        kameraDenetleyici.odakla(oyuncuBaşlangıcı);
        break;
      case "KeyK": {
        const bina = seçim.seçim.bina;
        if (bina && !o.repeat) eylemler.köylüÜret(bina);
        break;
      }
    }
  });

  // Yalnızca geliştirme sunucusunda: tarayıcı testleri oyunu doğrudan sürebilsin.
  // Üretim derlemesinde bu blok tamamen silinir.
  if (import.meta.env.DEV) {
    Object.assign(window, { obakent: { oyun, kamera, seçim, harita, kameraDenetleyici } });
  }

  let öncekiZaman = performance.now();
  çizici.setAnimationLoop((şimdi: number) => {
    const dt = Math.min(EN_UZUN_KARE, (şimdi - öncekiZaman) / 1000);
    öncekiZaman = şimdi;
    const zaman = şimdi / 1000;

    oyun.güncelle(dt);
    kameraDenetleyici.güncelle(dt);
    işaret.güncelle(dt);
    binaGörünümü.güncelle(oyun.binalar, seçim.seçim.bina, zaman);
    birimGörünümü.güncelle(oyun.birimler, seçim.seçim.birimler, dt, zaman);
    hud.güncelle(seçim.seçim);
    çizici.render(sahne, kamera);
  });
}

/**
 * Rakip henüz düşünmüyor (yapay zekâ 5. fazda gelir); ama obası boş durmasın
 * diye köylüleri yarı yarıya yiyecek ve oduna gönderilir.
 */
function rakibiİşeKoş(oyun: Oyun, köylüler: readonly Birim[], merkez: KaroKonumu): void {
  const yiyecek = yakındakiKaynak(oyun.harita, merkez, "yiyecek", undefined, 12);
  const odun = yakındakiKaynak(oyun.harita, merkez, "odun", undefined, 12);
  const yarı = Math.ceil(köylüler.length / 2);
  if (yiyecek) oyun.toplamayaGönder(köylüler.slice(0, yarı), yiyecek);
  if (odun) oyun.toplamayaGönder(köylüler.slice(yarı), odun);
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

başlat();
