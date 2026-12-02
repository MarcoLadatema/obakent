import "./stil.css";
import { Çevirmen, dilBelirle } from "./arayüz/çeviri";
import { Hud, mobilUyarısınıKur } from "./arayüz/hud";
import { BirimYöneticisi } from "./birimler/birimYöneticisi";
import { yeniTohum } from "./çekirdek/rastgele";
import { haritaÜret } from "./dünya/haritaÜreteci";
import { KameraDenetleyici } from "./girdi/kameraDenetleyici";
import { SeçimDenetleyici } from "./girdi/seçimDenetleyici";
import { BirimGörünümü } from "./sahne/birimGörünümü";
import { haritaGörünümüKur } from "./sahne/haritaGörünümü";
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
  const { çizici, sahne, kamera } = sahneKur(kap, harita);
  sahne.add(haritaGörünümüKur(harita));

  const yönetici = new BirimYöneticisi(harita);
  const [oyuncuBaşlangıcı, rakipBaşlangıcı] = harita.başlangıçNoktaları;
  if (!oyuncuBaşlangıcı || !rakipBaşlangıcı) throw new Error("Haritada başlangıç noktası yok.");
  yönetici.kümeHalindeEkle("köylü", 0, oyuncuBaşlangıcı, BAŞLANGIÇ_KÖYLÜ_SAYISI);
  yönetici.kümeHalindeEkle("köylü", 1, rakipBaşlangıcı, BAŞLANGIÇ_KÖYLÜ_SAYISI);

  const birimGörünümü = new BirimGörünümü(harita);
  const işaret = new HedefİşaretiGösterici();
  sahne.add(birimGörünümü.grup, işaret.grup);

  const hud = new Hud(çevirmen, harita.tohum);
  mobilUyarısınıKur();

  const kameraDenetleyici = new KameraDenetleyici(kamera, çizici.domElement, harita);
  kameraDenetleyici.odakla(oyuncuBaşlangıcı);
  const seçim = new SeçimDenetleyici(
    çizici.domElement,
    kamera,
    harita,
    yönetici,
    işaret,
    seçimKutusu,
    (s) => hud.seçimGüncelle(s),
  );

  let öncekiZaman = performance.now();
  çizici.setAnimationLoop((şimdi: number) => {
    const dt = Math.min(EN_UZUN_KARE, (şimdi - öncekiZaman) / 1000);
    öncekiZaman = şimdi;

    yönetici.güncelle(dt);
    kameraDenetleyici.güncelle(dt);
    işaret.güncelle(dt);
    birimGörünümü.güncelle(yönetici.birimler, seçim.seçililer, dt, şimdi / 1000);
    çizici.render(sahne, kamera);
  });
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
