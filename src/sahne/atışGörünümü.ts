import {
  BoxGeometry,
  DodecahedronGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  type BufferGeometry,
} from "three";
import type { Harita } from "../dünya/harita";
import { ATIŞ_HALKASI, type Oyun } from "../oyun/oyun";

/** Aynı anda havada olabilecek en fazla mermi; hepsi açılışta bir kez kurulur. */
const HAVUZ_BOYUTU = 48;
/** Okun hızı (karo/sn); uçuş süresi uzaklığa göre değişir. */
const OK_HIZI = 16;
const TAŞ_HIZI = 9;
/** Atışın çıktığı yükseklik ve yayının tepe yüksekliği. */
const ÇIKIŞ_YÜKSEKLİĞİ = 0.6;
const YAY_YÜKSEKLİĞİ = 0.35;

const okGeometrisi = new BoxGeometry(0.025, 0.025, 0.36);
const taşGeometrisi = new DodecahedronGeometry(0.12, 0);
const okMalzemesi = new MeshStandardMaterial({ color: "#4a3424", flatShading: true });
const taşMalzemesi = new MeshStandardMaterial({ color: "#8a8a94", flatShading: true });

interface Mermi {
  ok: Mesh;
  taş: Mesh;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  y1: number;
  y2: number;
  süre: number;
  geçen: number;
  etkin: boolean;
  taşMı: boolean;
}

function mermiKur(geometri: BufferGeometry, malzeme: MeshStandardMaterial): Mesh {
  const m = new Mesh(geometri, malzeme);
  m.visible = false;
  m.castShadow = true;
  return m;
}

/**
 * Okların ve mancınık taşlarının uçuşu. Hasar oyun mantığında atış anında
 * verilir; bu görünüm yalnızca oyunun atış halkasını okuyup mermiyi
 * çıkış noktasından hedefe bir yay çizerek uçurur.
 */
export class AtışGörünümü {
  readonly grup = new Group();
  private readonly havuz: Mermi[] = [];
  private okunan = 0;

  constructor(private readonly harita: Harita) {
    this.grup.name = "atışlar";
    for (let i = 0; i < HAVUZ_BOYUTU; i++) {
      const ok = mermiKur(okGeometrisi, okMalzemesi);
      const taş = mermiKur(taşGeometrisi, taşMalzemesi);
      this.grup.add(ok, taş);
      this.havuz.push({
        ok,
        taş,
        x1: 0,
        z1: 0,
        x2: 0,
        z2: 0,
        y1: 0,
        y2: 0,
        süre: 1,
        geçen: 0,
        etkin: false,
        taşMı: false,
      });
    }
  }

  güncelle(oyun: Oyun, dt: number): void {
    // Görünüm geride kaldıysa halkada üstüne yazılmış eski atışlar atlanır.
    if (oyun.atışSayısı - this.okunan > ATIŞ_HALKASI) this.okunan = oyun.atışSayısı - ATIŞ_HALKASI;
    while (this.okunan < oyun.atışSayısı) {
      const atış = oyun.atışlar[this.okunan % ATIŞ_HALKASI]!;
      this.okunan++;
      this.başlat(atış.x1, atış.z1, atış.x2, atış.z2, atış.taş);
    }

    for (const m of this.havuz) {
      if (!m.etkin) continue;
      m.geçen += dt;
      const t = m.geçen / m.süre;
      const parça = m.taşMı ? m.taş : m.ok;
      if (t >= 1) {
        m.etkin = false;
        parça.visible = false;
        continue;
      }
      const yay = Math.sin(Math.PI * t) * YAY_YÜKSEKLİĞİ * (m.taşMı ? 3 : 1);
      const x = m.x1 + (m.x2 - m.x1) * t;
      const z = m.z1 + (m.z2 - m.z1) * t;
      const y = m.y1 + (m.y2 - m.y1) * t + yay;
      // Ok uçuş yönüne bakar: biraz ilerideki noktaya çevrilir.
      if (!m.taşMı) {
        const t2 = Math.min(1, t + 0.05);
        const ileriY = m.y1 + (m.y2 - m.y1) * t2 + Math.sin(Math.PI * t2) * YAY_YÜKSEKLİĞİ;
        parça.lookAt(m.x1 + (m.x2 - m.x1) * t2, ileriY, m.z1 + (m.z2 - m.z1) * t2);
      }
      parça.position.set(x, y, z);
    }
  }

  /** En eski ya da boştaki mermiyi alıp uçurmaya başlar. */
  private başlat(x1: number, z1: number, x2: number, z2: number, taş: boolean): void {
    let m = this.havuz[0]!;
    for (const aday of this.havuz) {
      if (!aday.etkin) {
        m = aday;
        break;
      }
      if (aday.geçen / aday.süre > m.geçen / m.süre) m = aday;
    }
    if (m.etkin) (m.taşMı ? m.taş : m.ok).visible = false;
    const uzaklık = Math.hypot(x2 - x1, z2 - z1);
    m.x1 = x1;
    m.z1 = z1;
    m.x2 = x2;
    m.z2 = z2;
    m.y1 = this.harita.zeminYüksekliği(x1, z1) + ÇIKIŞ_YÜKSEKLİĞİ;
    m.y2 = this.harita.zeminYüksekliği(x2, z2) + 0.35;
    m.süre = Math.max(0.12, uzaklık / (taş ? TAŞ_HIZI : OK_HIZI));
    m.geçen = 0;
    m.etkin = true;
    m.taşMı = taş;
    m.ok.visible = !taş;
    m.taş.visible = taş;
    // İlk karede doğru yere otursun.
    (taş ? m.taş : m.ok).position.set(x1, m.y1, z1);
  }
}
