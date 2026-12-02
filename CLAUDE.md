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
- **Mantık ve görünüm ayrıdır.** `çekirdek/`, `dünya/`, `yolBulma/`, `birimler/` Three.js'e bağımlı olamaz; testler bu katmanı sınar. Çizim `sahne/`, girdi `girdi/`, DOM arayüzü `arayüz/` altındadır.
- **Rastgelelik tohumludur.** Oyun mantığı `Math.random` kullanmaz; `Rastgele` sınıfını kullanır. Aynı tohum aynı haritayı vermelidir (testi var).
- **Arayüz metni HTML'e ya da koda gömülmez.** Her metin `src/arayüz/diller/tr.json` ve `en.json` içindedir; iki dosyanın anahtarları derleme anında karşılaştırılır.
- **Varlık yolları `base: "/obakent/"` ile çalışmalıdır.** Kök-göreli mutlak yol (`/model.glb`) yazılmaz; Vite'ın `import` ya da `import.meta.env.BASE_URL` yolu kullanılır.
- **Dış varlıklar** yalnızca CC0 ya da eşdeğer lisanslıdır ve `Documentation/Varlıklar.md`'ye kaynağıyla yazılır.
- **Arayüz yazımı sade olur.** Oyunda görünen hiçbir metinde uzun tire (—) ya da yarım tire (–) kullanılmaz; yerine iki nokta, virgül ya da ayrı satır gelir. Süslü, abartılı ya da "yapay zekâ yazmış" hissi veren ifadelerden kaçınılır: kısa, düz, bilgi veren cümleler.
- **Özgünlük:** Tür bilinen RTS oyunlarından esinlenir ama başka bir oyunun adlarını, arayüzünü, görsellerini ya da müziğini kullanmaz.

## Site ile ilişki

Oyun siteye bağımlı değildir; site de oyunun koduna. Site oyunu `?dil=tr|en` parametresiyle bir çerçevede açar. Bu parametre ve `/obakent/` yolu iki depo arasındaki tek sözleşmedir; değişirse sitedeki proje kaydı da güncellenir.
