// Dış ses paketlerinden oyunun ses dosyalarını üretir.
//
// Kullanım:
//   node araçlar/sesleriHazırla.mjs <paketler klasörü>
//
// Paketler klasöründe her paket kendi alt klasöründedir (bkz.
// `src/ses/sesListesi.ts`, `SesPaketi`). Paketler depoda tutulmaz; yalnızca
// çıktısı (`src/ses/varlıklar/*.mp3` ve `süreler.json`) tutulur.
//
// Her ses: gerekiyorsa baştaki sessizlik atılır, en uzun süreye kesilip sonu
// yumuşakça kısılır, tepe düzeyi -1 dB'ye getirilir ve MP3'e çevrilir.
// Efektler tek kanal (96 kbps), müzik çift kanal (128 kbps), ortam çift kanal
// (96 kbps) olur. MP3 kodlayıcısı sesin başına ve sonuna sessizlik ekleyebilir;
// döngülerin kesintisiz çalması için her dosyanın gerçek süresi
// `süreler.json`'a yazılır, oyun döngüyü bu süreye göre kurar.
//
// ffmpeg ve ffprobe yolda olmalıdır.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join as yolBirleştir } from "node:path";
import { SES_KAYNAKLARI, sesDosyaAdı } from "../src/ses/sesListesi.ts";

const paketler = process.argv[2];
if (!paketler || !existsSync(paketler)) {
  console.error("Kullanım: node araçlar/sesleriHazırla.mjs <paketler klasörü>");
  process.exit(1);
}

const çıktı = fileURLToPath(new URL("../src/ses/varlıklar/", import.meta.url));
mkdirSync(çıktı, { recursive: true });
// Listeden çıkarılan sesin eski dosyası kalmasın.
for (const ad of readdirSync(çıktı)) if (ad.endsWith(".mp3")) rmSync(yolBirleştir(çıktı, ad));

const KODLAMA = {
  efekt: ["-ac", "1", "-b:a", "96k"],
  müzik: ["-ac", "2", "-b:a", "128k"],
  ortam: ["-ac", "2", "-b:a", "96k"],
};

/** Süzgeç zincirinden geçen sesin en yüksek düzeyi (dB); ffmpeg ölçümü stderr'e yazar. */
function ölç(girdi, süzgeç) {
  const sonuç = execFileSync(
    "sh",
    ["-c", 'ffmpeg -hide_banner -i "$1" -af "$2volumedetect" -f null - 2>&1', "ölç", girdi, süzgeç],
    { encoding: "utf8" },
  );
  const tepe = /max_volume: (-?[\d.]+) dB/.exec(sonuç);
  if (!tepe) throw new Error(`${girdi}: düzey ölçülemedi\n${sonuç}`);
  return Number(tepe[1]);
}

function süre(dosya) {
  return Number(
    execFileSync(
      "ffprobe",
      ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", dosya],
      { encoding: "utf8" },
    ),
  );
}

const süreler = {};
let toplam = 0;
for (const [ad, çeşitler] of Object.entries(SES_KAYNAKLARI)) {
  çeşitler.forEach((kaynak, sıra) => {
    const girdi = yolBirleştir(paketler, kaynak.paket, kaynak.dosya);
    if (!existsSync(girdi)) throw new Error(`Bulunamadı: ${girdi}`);
    const süzgeçler = [];
    if (kaynak.sessizliğiAt) {
      süzgeçler.push("silenceremove=start_periods=1:start_threshold=-45dB");
    }
    if (kaynak.enUzun) {
      const kısma = Math.min(0.15, kaynak.enUzun / 3);
      süzgeçler.push(
        `atrim=end=${kaynak.enUzun}`,
        `afade=t=out:st=${(kaynak.enUzun - kısma).toFixed(3)}:d=${kısma.toFixed(3)}`,
      );
    }
    const zincir = süzgeçler.length ? `${süzgeçler.join(",")},` : "";
    const tepe = ölç(girdi, zincir);
    const kazanç = (-1 - tepe).toFixed(2);
    const dosyaAdı = `${sesDosyaAdı(ad, sıra)}.mp3`;
    const hedef = yolBirleştir(çıktı, dosyaAdı);
    execFileSync(
      "ffmpeg",
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-i",
        girdi,
        "-af",
        `${zincir}volume=${kazanç}dB`,
        "-ar",
        "44100",
        ...KODLAMA[kaynak.kanal],
        hedef,
      ],
      { stdio: "inherit" },
    );
    // Gerçek süre: kodlamadan önceki sesin süresi (döngüler bu süreyle kurulur).
    const ham = yolBirleştir(çıktı, "geçici.wav");
    execFileSync("ffmpeg", [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-i",
      girdi,
      "-af",
      zincir.replace(/,$/, "") || "anull",
      ham,
    ]);
    süreler[sesDosyaAdı(ad, sıra)] = Number(süre(ham).toFixed(4));
    rmSync(ham);
    toplam += 1;
  });
}

writeFileSync(yolBirleştir(çıktı, "süreler.json"), `${JSON.stringify(süreler, null, 2)}\n`);
console.log(`${toplam} ses hazırlandı: ${çıktı}`);
