import type { BinaTürü } from "../binalar/bina";
import type { GeliştirmeAdı } from "../çağlar/geliştirme";
import type { KaynakCinsi } from "../ekonomi/kaynak";

/**
 * Arayüzdeki küçük simgeler. Elle çizilmiş, düz renkli SVG'lerdir;
 * hepsi 20×20'lik bir alana çizilir ve metnin yanında 1em boyunda durur.
 */
const çerçeve = (iç: string) =>
  `<svg class="simge" viewBox="0 0 20 20" aria-hidden="true" focusable="false">${iç}</svg>`;

export const KAYNAK_SİMGELERİ: Record<KaynakCinsi, string> = {
  yiyecek: çerçeve(
    `<path d="M10 3.5c1.6-1.6 4-1.4 5 .3-1.9.6-3.4.4-5-.3Z" fill="#4f9e45"/>
     <circle cx="7" cy="12" r="4.2" fill="#e0344a"/>
     <circle cx="13.2" cy="11" r="3.6" fill="#c92a40"/>
     <circle cx="5.8" cy="10.6" r="1.1" fill="#fff" opacity=".55"/>`,
  ),
  odun: çerçeve(
    `<rect x="2" y="6.5" width="14" height="7" rx="3.5" fill="#9a6440"/>
     <ellipse cx="15.5" cy="10" rx="2.6" ry="3.5" fill="#d9a777"/>
     <ellipse cx="15.5" cy="10" rx="1.2" ry="1.7" fill="none" stroke="#9a6440" stroke-width=".8"/>`,
  ),
  taş: çerçeve(
    `<path d="M3 14.5 5.2 7l5-3.2 5.6 2.8 1.7 7.9-7.3 2.2Z" fill="#9b9ba6"/>
     <path d="M5.2 7l5-3.2 1.2 5.2-5.6 1.4Z" fill="#c3c3cc"/>`,
  ),
  altın: çerçeve(
    `<path d="M2.5 15.5 6 8.5h8l3.5 7Z" fill="#e8b532"/>
   <path d="M6 8.5h8l-1.6 3.2H7.6Z" fill="#f7d873"/>
   <path d="M2.5 15.5 6 8.5l1.6 3.2-2.3 3.8Z" fill="#c9931f"/>`,
  ),
};

export const NÜFUS_SİMGESİ = çerçeve(
  `<circle cx="10" cy="6" r="3.2" fill="#f2c79b"/>
   <path d="M4 17c.4-4 2.8-6 6-6s5.6 2 6 6Z" fill="#3d7be0"/>`,
);

export const KÖYLÜ_SİMGESİ = çerçeve(
  `<path d="M5.5 18c.3-3.6 2-5.4 4.5-5.4s4.2 1.8 4.5 5.4Z" fill="#3d7be0"/>
   <circle cx="10" cy="9.6" r="3" fill="#f2c79b"/>
   <ellipse cx="10" cy="7" rx="5.2" ry="1.3" fill="#e8c25c"/>
   <path d="M7.4 7c.3-2 1.2-3 2.6-3s2.3 1 2.6 3Z" fill="#e8c25c"/>`,
);

export const BÖLGE_SİMGESİ = çerçeve(
  `<rect x="4" y="2.5" width="1.6" height="15" rx=".8" fill="#8a5a3b"/>
   <path d="M5.6 3.5h10l-2.6 3.6 2.6 3.6h-10Z" fill="#3d7be0"/>`,
);

export const BİNA_SİMGELERİ: Record<BinaTürü, string> = {
  oba: çerçeve(
    `<path d="M2 15.5h16" stroke="#c9a46a" stroke-width="2" stroke-linecap="round"/>
     <rect x="4.2" y="10" width="11.6" height="5" fill="#f3ead6"/>
     <path d="M3 10.5 10 3.5l7 7Z" fill="#3d7be0"/>
     <rect x="8.6" y="11.5" width="2.8" height="3.5" fill="#8a5a3b"/>`,
  ),
  çadır: çerçeve(
    `<path d="M2.5 16 10 4l7.5 12Z" fill="#e6d3ae"/>
     <path d="M10 4l3.4 12H6.6Z" fill="#3d7be0"/>
     <path d="M10 10.5 11.6 16H8.4Z" fill="#6b4a32"/>`,
  ),
  ambar: çerçeve(
    `<rect x="3.5" y="9" width="13" height="7.5" fill="#b07a4f"/>
     <path d="M2 9.5 10 4l8 5.5Z" fill="#8a5a3b"/>
     <path d="M3.5 12h13M3.5 14.3h13" stroke="#8a5a3b" stroke-width=".7"/>
     <rect x="8.4" y="11" width="3.2" height="5.5" fill="#6b4a32"/>`,
  ),
  tarla: çerçeve(
    `<path d="M2 12.5 10 8.5l8 4-8 4.5Z" fill="#b5884f"/>
     <path d="M4.5 12.6 11 9.4M7 13.8l6.6-3.2M9.6 15l6.4-3.1" stroke="#e8c25c" stroke-width="1.3" stroke-linecap="round"/>`,
  ),
  değirmen: çerçeve(
    `<path d="M6 17 7.3 8h5.4L14 17Z" fill="#e6d3ae"/>
     <path d="M6.6 8.5 10 5l3.4 3.5Z" fill="#8a5a3b"/>
     <path d="M10 6.5 3.5 2.5M10 6.5l6.5-4M10 6.5l-5 6.5M10 6.5l5 6.5" stroke="#6b4a32" stroke-width="1.4" stroke-linecap="round"/>
     <rect x="8.8" y="12.5" width="2.4" height="4.5" fill="#6b4a32"/>`,
  ),
  demirci: çerçeve(
    `<rect x="3" y="9" width="11" height="7.5" fill="#9b9ba6"/>
     <path d="M2 9.5 8.5 4.5 15 9.5Z" fill="#6b4a32"/>
     <rect x="13" y="3" width="2.6" height="7" fill="#6e6e78"/>
     <path d="M10 13h7.5l-1.6 2H11.6Z M12.3 15h3.4v1.6h-3.4Z" fill="#3e3e46"/>`,
  ),
};

export const GELİŞTİRME_SİMGELERİ: Record<GeliştirmeAdı, string> = {
  sepet: çerçeve(
    `<path d="M3.5 9h13l-1.6 7.5H5.1Z" fill="#c99a5b"/>
     <path d="M4.3 11.5h11.4M4.8 14h10.4" stroke="#8a5a3b" stroke-width=".8"/>
     <path d="M6 9a4 4 0 0 1 8 0" fill="none" stroke="#8a5a3b" stroke-width="1.3"/>`,
  ),
  heybe: çerçeve(
    `<path d="M2.5 8h6.5v7.5a3.25 3.25 0 0 1-6.5 0Z M11 8h6.5v7.5a3.25 3.25 0 0 1-6.5 0Z" fill="#b5463c"/>
     <rect x="2.5" y="6" width="15" height="2.6" rx="1" fill="#8a5a3b"/>
     <path d="M4 11.5h3.5M12.5 11.5H16" stroke="#e8c25c" stroke-width="1.2"/>`,
  ),
  saban: çerçeve(
    `<path d="M3 4.5 12.5 13" stroke="#8a5a3b" stroke-width="1.8" stroke-linecap="round"/>
     <path d="M10.5 12.5 17 11.5l-2.5 5-6-1Z" fill="#9b9ba6"/>`,
  ),
  pulluk: çerçeve(
    `<path d="M2.5 6 11 12.5M5 3.5l8 7" stroke="#8a5a3b" stroke-width="1.6" stroke-linecap="round"/>
     <path d="M9.5 12 17.5 10.5l-2.5 6-7-1Z" fill="#6e6e78"/>
     <circle cx="5.5" cy="15" r="2.2" fill="none" stroke="#6b4a32" stroke-width="1.3"/>`,
  ),
  balta: çerçeve(
    `<path d="M5 17.5 13 5" stroke="#8a5a3b" stroke-width="1.8" stroke-linecap="round"/>
     <path d="M10.5 4.5c2-1.6 5-1.4 6.5.6l-2.4 4.4c-1.4-1.2-3.4-1.6-5.2-1.2Z" fill="#9b9ba6"/>`,
  ),
  kazma: çerçeve(
    `<path d="M6 17.5 12 6" stroke="#8a5a3b" stroke-width="1.8" stroke-linecap="round"/>
     <path d="M3 5.5c3.5-2.6 9.5-3 14-.5-4-.6-8.6-.1-14 .5Z" fill="#6e6e78" stroke="#6e6e78" stroke-width="1.4" stroke-linejoin="round"/>`,
  ),
};

/** Çağ atlama: yukarı bakan üç basamak. */
export const ÇAĞ_SİMGESİ = çerçeve(
  `<path d="M2.5 17h15v-3h-4v-3.5h-4V7h-4v10Z" fill="#c9931f"/>
   <path d="M15 2.5 18 6h-2v4h-2V6h-2Z" fill="#3d7be0"/>`,
);
