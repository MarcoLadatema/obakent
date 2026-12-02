# Obakent

Tarayıcıda oynanan küçük, low poly bir gerçek zamanlı strateji oyunu. Bir göçebe obasından başla, çağlar boyunca yurdunu büyüt.

**Oyna:** [marcoladatema.com/obakent](https://marcoladatema.com/obakent/)

Oyun geliştirme aşamasındadır. Tasarım ve yol haritası: [`Documentation/OyunTasarımı.md`](Documentation/OyunTasarımı.md)

## Geliştirme

```bash
npm install
npm run dev
```

| Komut            | İş                                        |
| ---------------- | ----------------------------------------- |
| `npm run dev`    | Geliştirme sunucusu                       |
| `npm test`       | Birim testleri (Vitest)                   |
| `npm run build`  | Tip denetimi + üretim derlemesi (`dist/`) |
| `npm run format` | Prettier ile biçimlendir                  |

Adres parametreleri: `?dil=tr` / `?dil=en` dili, `?tohum=1234` haritayı belirler.

`main` dalına push, GitHub Actions ile `marcoladatema.com/obakent/` adresine yayınlar.
