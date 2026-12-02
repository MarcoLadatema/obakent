import { defineConfig } from "vite";

// Oyun, kişisel sitenin alan adı altında bir proje sitesi olarak yayınlanır:
// marcoladatema.com/obakent/ — tüm varlık yolları bu önekle üretilmelidir.
export default defineConfig({
  base: "/obakent/",
  build: {
    target: "es2023",
    // Three.js tek başına ~500 kB (sıkıştırılmış ~140 kB) tutar; bölmek açılışı hızlandırmaz.
    chunkSizeWarningLimit: 800,
  },
});
