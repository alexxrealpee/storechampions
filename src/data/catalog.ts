import { BrandCardItem, OrderRecord, Product } from '../types/store';

export const HERO_DESKTOP_IMAGE =
  '/assets/hero/hero-golden-goose.webp';

export const HERO_MOBILE_IMAGE =
  '/assets/hero/hero-golden-goose.webp';

/** Foto principal elegida en el panel (el servidor la escribe en la página como window.__SC.hero) */
type AjustesPagina = { hero?: string | null; resenas?: string[] };
const ajustesPagina = (): AjustesPagina =>
  (typeof window !== 'undefined' ? (window as unknown as { __SC?: AjustesPagina }).__SC : undefined) ?? {};
export function heroActual(): string {
  return ajustesPagina().hero || HERO_DESKTOP_IMAGE;
}
/** Capturas de reseñas de clientes subidas en el panel (en el orden elegido) */
export function resenasActuales(): string[] {
  const r = ajustesPagina().resenas;
  return Array.isArray(r) ? r : [];
}

export const PROMO_FLASH_BG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuA7Cky_c5bJwMuBBB0EPOEXoNGhMbRDOSI4BrrjTR4YXytkgQmg9W2NxZSELkwkVc5w8GsuGU1e_KCUQYCJxwV-gvfCyeUOvXn1t6l24PTfpBOs9oXqyzT2o_A7eXA1lqoJSLwQK4s1QoLpv8yMk2QOce4Y94b3DfaDUOuyYRjjVu5tLOaZgShbhS59vcmo7zUktw7jV6iXh6aagGr_Xt4PenyCCedhqPHkc6vCft8';

export const PROMO_WHOLESALE_BG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDha5lipqhAdiHgC-te8N2vU3EfbswtC6haIzfKCWD7-ArQgB4qEMIFIfqHH1i1KNgbuRI2bP5wIcptECmn7SszBXsz-XQHiTJRFbVfLTkbQ7zpUafwTBLCIjcvwiefSj7UKpKk0vaDolgAp1LTQhTV37QA_oszdx0Tx3x5PL7DZUEYlmrLQqk_--YtmAH_8xpE_UQ3bSliSrNHX4vwmaNMVwkKg8N2JMKspoQvrbE';

export const BRAND_CARDS: BrandCardItem[] = [
  { key: 'nike', name: 'Nike', modelsLabel: '173 MODELOS' },
  { key: 'adidas', name: 'Adidas', modelsLabel: '258 MODELOS' },
  { key: 'nb', name: 'NB', mobileShortName: 'New Balance', modelsLabel: '64 MODELOS' },
  { key: 'jordan', name: 'Jordan', modelsLabel: '4 MODELOS' },
  { key: 'on-cloud', name: 'On cloud', modelsLabel: '51 MODELOS' },
  { key: 'bape', name: 'Bape', modelsLabel: '1 MODELO' },
  { key: 'puma', name: 'Puma', modelsLabel: '45 MODELOS' },
  { key: 'asics', name: 'Asics', modelsLabel: '5 MODELOS' },
  { key: 'vans', name: 'Vans', modelsLabel: '6 MODELOS' },
  { key: 'onitsuka-tiger', name: 'Onitsuka Tiger', modelsLabel: 'NUEVA MARCA' },
  { key: 'saucony', name: 'Saucony', modelsLabel: 'NUEVA MARCA' },
  { key: 'salomon', name: 'Salomon', modelsLabel: 'PRÓXIMAMENTE', comingSoon: true },
  { key: 'dg', name: 'D&G', modelsLabel: '1 MODELO' },
  { key: 'lv', name: 'LV', modelsLabel: '10 MODELOS' },
  { key: 'off-white', name: 'Off-White', modelsLabel: '5 MODELOS' },
  { key: 'hugo-boss', name: 'Hugo boss', modelsLabel: '4 MODELOS' },
  { key: 'golden-goose', name: 'Golden Goose', modelsLabel: '45 MODELOS' },
  { key: 'versace', name: 'Versace', modelsLabel: '2 MODELOS' },
];

export const GAMA_ALTA_SHOWCASE = [
  { key: 'balenciaga' as const, name: 'BALENCIAGA', count: '24 modelos', mobileCount: '18 Modelos' },
  { key: 'versace' as const, name: 'VERSACE', count: '18 modelos', mobileCount: '12 Modelos' },
  { key: 'gucci' as const, name: 'GUCCI', count: '15 modelos', mobileCount: '15 Modelos' },
  { key: 'dior' as const, name: 'DIOR', count: '12 modelos', mobileCount: '9 Modelos' },
  { key: 'golden-goose' as const, name: 'GOLDEN GOOSE', count: '45 modelos', mobileCount: '45 Modelos' },
  { key: 'off-white' as const, name: 'OFF-WHITE', count: '5 modelos', mobileCount: '5 Modelos' },
  { key: 'lv' as const, name: 'LOUIS VUITTON', count: '16 modelos', mobileCount: '10 Modelos' },
];

export const PRODUCTS: Product[] = [
  // Featured New Arrivals: Golden Goose 1.1
  {
    id: 'gg-vintage-star-white-navy',
    sku: 'SC-GG-101',
    name: 'Golden Goose 1.1 Vintage Star White/Navy',
    brand: 'Golden Goose',
    brandKey: 'golden-goose',
    subtitle: 'Línea Dama · Edición 1.1',
    gender: 'Dama',
    qualityTier: 'Gama Alta 1.1',
    categories: ['todos', 'dama', 'gama-alta', 'importados'],
    price: 290000,
    badge: 'NUEVO',
    freeShipping: true,
    isNewArrival: true,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBOI_3iaVZ2SQZuBg-ZHDRejfpXEV266buLk6iUX6y8ucwqNXMPRylXhDaCO-ACKCz5MInEG5yi7Me4iZcDCzW8VAqiijoqficyCCOr5Q3nhXQdSHCJcJdYkikVv7VEF449_lxLYFKEyWGPtTkXLt43wTRx9CvqQO4Jms0BdtMVPEIkuewx_xsObWCLbazSHIcyJg7z5Kzomg3wjO5PxuVKf2qnIQCUmLhwEUfhdKM',
    altImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuARINVt2QIT21XLMBb5lHWVWKE4_1pK9COe-DUJDNao0XKBQidRVtWpepfnq5UNvmh2rGOi4q6N2TpZFr0d_Hgg5ZZO5cguCJksLZabQjNEPHFM3_Oi9Jg1Ay6J4r-inAXx97WvPuP_9gHnUGML-3SbtO5Tj5DAiz21iiT2yrW9_3Owjhepn5YbVPJgnF8nI-ih7OZWV72mdcYnpmNdSgeSRgvYlvT71EqO2pWAnno',
    sizes: ['36', '37', '38', '39', '40'],
    defaultSize: '37',
    styleTags: ['Gama Alta 1.1', 'Archivo'],
    colorway: ['Blanco', 'Azul'],
    availabilityTag: 'GAMA ALTA 1.1',
    description:
      'Edición Gama Alta 1.1 elaborada en cuero vacuno italiano con acabado vintage artesanal, estrella en gamuza azul marino y talonera plateada. Incluye caja original, cubrepolvo y pasaporte de autenticidad.',
    highlights: [
      'Cuero natural suave con acabado distressed hecho a mano',
      'Plantilla ortopédica interna elevada 2.5 cm para mayor confort',
      'Caja rígida, bolsa guardapolvo y cordones encerados',
    ],
  },
  {
    id: 'gg-metallic-pink-edition',
    sku: 'SC-GG-102',
    name: 'Golden Goose 1.1 Metallic Pink Edition',
    brand: 'Golden Goose',
    brandKey: 'golden-goose',
    subtitle: 'Línea Dama · Edición 1.1',
    gender: 'Dama',
    qualityTier: 'Gama Alta 1.1',
    categories: ['todos', 'dama', 'gama-alta', 'importados'],
    price: 290000,
    badge: 'GAMA ALTA 1.1',
    freeShipping: true,
    isNewArrival: true,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBFT7vEs-JRU_NxQ9x7bK95bCTLLLNzFGtY5ki8QJ7OacOQTUKUI3dm4vKSSu-aVJlfxwxEVp1FrUedtCFf5hKf_-LqOU-4YpVA6mm8RyNtyYfFi34reV6r5isisCFfh6l3X0KRwZA_aU2b3YXa_GclC1KmNLGUWXCSIxT2u-y5BmZewOUloHbfbCIgog0DrQ9CPqOExZcg7sYBhBW9OVGghX_2zzFX79ZF_QBQMVA',
    altImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCt1uVn7LDTMsBP3RVGSMIwSs_E4EX-Mzr2xBcSHWytFV3ZEewwvciJlZnnVzMNLw8MBgkBpOmkZqLt_tE7XmXyVXHJBTEKtWJ0hKczKlGGwB3EAi8CM4adNbUcgBVD1LPyWDceeK6Z7qXFCyJ7SWUuD2BrcQ_I8vFVZp91ygTcsMcpmv_zlC5vNvcQCZT6yQbjPHG2sdzDOezMsyR8BSSIb2r7A9u9Qj44wW8aX6c',
    sizes: ['36', '37', '38', '39'],
    defaultSize: '37',
    styleTags: ['Gama Alta 1.1', 'Drop Limitado'],
    colorway: ['Crema', 'Rosa'],
    availabilityTag: 'GAMA ALTA 1.1',
    description:
      'Silueta Super-Star en tono crema perlado con contrafuerte rosa metálico, detalles en glitter plateado y suela vulcanizada de desgaste controlado.',
    highlights: [
      'Costuras reforzadas de alta fidelidad 1:1',
      'Acabado rosa metalizado resistente a rayones',
      'Despacho inmediato desde bodega Medellín',
    ],
  },
  {
    id: 'gg-red-star-classic',
    sku: 'SC-GG-103',
    name: 'Golden Goose 1.1 Red Star Classic',
    brand: 'Golden Goose',
    brandKey: 'golden-goose',
    subtitle: 'Línea Dama · Edición 1.1',
    gender: 'Dama',
    qualityTier: 'Gama Alta 1.1',
    categories: ['todos', 'dama', 'gama-alta', 'importados'],
    price: 290000,
    badge: 'MÁS VENDIDO',
    freeShipping: true,
    isNewArrival: true,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuB_1GchL0EwIhoDaQUvLGw-1H2pB-TKATYRX79ZU1Cn0ENRE4htPk8crT3AG_kCwGaKHCop1cZVxh3pl-CZ4qVBzMDLpWzWTf31xC7GT4mjEg6aUPeeecwpxFrM3NrM2AYKIxCPwdEsRiJHHNUM1SWlBLXOAehti0b54CvD0gYm5Q_z5UIthuAQ4n7lDA_-iyYfI4iAYS7OQf-GwgPBTIXFvIT1DujZ2qH5tYmxVE0',
    altImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBrHsDfer-B83sx-DqQqA4-etZLcBsSKQ6fn6_UXQi4MefwZq30sVfFI7z4CnadN5P7k8lpgPLWnD2rkBqWTmVWEgYARmOjo27-3PAlOBqyDz5y_q6huDJ8dZdPIX-L4z3dQYtduxSU-OIOwaN9xvysCCR9Q7B53ay8oeb1YAtkKUd9YZxWb9ZD4cn8piqi0ErwKZaTsFrTAnkkBzPJJB9fax9cD7kbNwAdfmBNpV8',
    sizes: ['37', '38', '39', '40'],
    defaultSize: '38',
    styleTags: ['Gama Alta 1.1', 'Archivo'],
    colorway: ['Blanco', 'Rojo'],
    availabilityTag: 'ÚLTIMOS PARES',
    description:
      'El clásico más buscado de la colección: cuero blanco mate con estrella en gamuza rojo carmesí y lengüeta marcada. Versátil para looks urbanos y casuales.',
    highlights: [
      'Gamuza italiana de pelo corto en rojo vibrante',
      'Suela antideslizante en tono hueso',
      'Envío gratis asegurado a toda Colombia',
    ],
  },
  {
    id: 'gg-suede-navy-edition',
    sku: 'SC-GG-104',
    name: 'Golden Goose 1.1 Suede Navy Edition',
    brand: 'Golden Goose',
    brandKey: 'golden-goose',
    subtitle: 'Línea Dama / Unisex · Edición 1.1',
    gender: 'Unisex',
    qualityTier: 'Gama Alta 1.1',
    categories: ['todos', 'unisex', 'dama', 'gama-alta', 'importados'],
    price: 290000,
    badge: 'NUEVO',
    freeShipping: true,
    isNewArrival: true,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuB5tWEPcuDfwFS9OD-wAGXQu4L1yKXnah8miBWZKm5FZBSkL8q9IdMTaBt8hERnnfyxSKVeHkBfnBm-B_kIB4wmHiTDISAQPDjhghCpSfKDVZ5Jtbpsr08faamdPnw9DxiOlNj6UqR5eaAHtz9l6ebRZ38uFFCKwj-_id7ABbpBIw3ZfetxyBnuwEkORX7vpOKDYUco76DBJDLVWFb4GAzLipLr09L9QSpXYiQKsd4',
    altImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDzOZT9ufh1LS1ruI4Ccr6aOaJidU3Cz0Y_x6oGwNzwLycjxFWvVQnm0zDUwTQIgWtYxzlJ9Bm-zst6cwM-YtzxzLg7EIZz-EfJEt-nYQMqu4JdPVPQ0kq-RsTKb-PQncGzhyPROlkzBQ8klStTRzAc_4_advTAd3GBZBFnOuaUwbyEP3-VISSz7_YRrMDFtBSlB7mhxKTy-lLFtTdRJLLvHaTvZnoHKe-2OANbp98',
    sizes: ['36', '37', '38', '39', '40'],
    defaultSize: '38',
    styleTags: ['Gama Alta 1.1', 'Baloncesto'],
    colorway: ['Blanco', 'Azul', 'Negro'],
    availabilityTag: 'GAMA ALTA 1.1',
    description:
      'Silueta Ball Star en gamuza azul medianoche combinada con paneles en cuero napa blanco y talón en contraste negro texturizado.',
    highlights: [
      'Tallaje exacto colombiano (horma normal)',
      'Forro interior en rizo de algodón transpirable',
      'Cambio de talla sin complicaciones',
    ],
  },

  // Flash Deals Section
  {
    id: 'adidas-anfu-ballet-dama',
    sku: 'SC-AD-201',
    name: 'Adidas Anfu Ballet Dama',
    brand: 'Adidas',
    brandKey: 'adidas',
    subtitle: 'Dama · Calzado Urbano',
    gender: 'Dama',
    qualityTier: 'Importado Premium',
    categories: ['todos', 'dama', 'importados', 'ofertas'],
    price: 170000,
    originalPrice: 200000,
    discountPercent: 15,
    badge: '-15% OFF',
    freeShipping: true,
    isFlashDeal: true,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDKAsH126vg4K34KHAPupjjXlH3paADdYRDsf1V5wIAUpaXXB-eYw6TC_jq72q1j9VnQthHcN2q1mZRTtBgG7cz6AYuZj6Zj6aCkj5mfauE8tNuJmR7GevncfhLdSLGf8V2BKb6EO9tl942YIW9Ay6K-Z4oruMKUczLvrWpvqKRknoY9t0QiWG4fSZzzhX3uNLngtp3hi79Jg7RyRmmUzXniYS8iENfU2AN0SgA09k',
    altImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDG-hn-olFD9pVr0yN2gYwoTBfSlRj5nK7VrfOi45QfzKj_jx_x3OcV3qRuroJzdZmOfqo-yWPTqeoHPCcwxuJvi1EaQP654gzOXgOtASU4Kq9pkdallB8F0XqLxc8VtWQ0vDwDoDIOiQmNqqDSZlQ_wt6skCg-9N9ow20H3hDEJJY9GGorjTLt-NgvJskWhFNjlolOFcF6FxHAlydQI7PIGUD8EYDoRHApmph8Xs8',
    sizes: ['36', '37', '38', '39'],
    defaultSize: '36',
    styleTags: ['Drop Limitado', 'Archivo'],
    colorway: ['Negro', 'Blanco'],
    availabilityTag: 'ESENCIAL',
    description:
      'Diseño urbano estilizado inspirado en el ballet contemporáneo. Correa superior ajustable, perfil bajo ultraligero y las icónicas tres franjas en contraste.',
    highlights: [
      'Descuento activo del 15% por temporada',
      'Suela flexible de goma de alto agarre',
      'Disponible para pago contraentrega en ciudades principales',
    ],
  },
  {
    id: 'adidas-tokyo-dama',
    sku: 'SC-AD-202',
    name: 'Adidas Tokyo Dama',
    brand: 'Adidas',
    brandKey: 'adidas',
    subtitle: 'Dama · Retro Heritage',
    gender: 'Dama',
    qualityTier: 'Importado Premium',
    categories: ['todos', 'dama', 'importados', 'ofertas'],
    price: 180000,
    originalPrice: 200000,
    discountPercent: 10,
    badge: '-10% OFF',
    freeShipping: false,
    isFlashDeal: true,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAZh6FE0TLLHtKw0y7oFSiT_fMFizMOleYPSPYspTtWXX9TVjyBFvhgyUbUPyEUXpBC9_XCVFEJ-3qV55t0HMZdsFJTouWfTL7OyYDPY4qc27KK6ISdh_-pIFvGU-9v9k-butIKnfdwa5jktBufbOSoh4wXDTzLMRonz0WGVF--n0QWjKCT9IIDj5Kpv1KplNs8xy3G0LFgAQTRbjRjteqhRXZn1OysZC8BqsdIPGc',
    altImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCdlSoCTw7Bpj3HpVF4amt3AtyzNf4aNnzsOmxKfoLLzktisMHO-vgpB-KLPWS4Ir_CBEatVGJnP4nBotGps_J_XjSaYtFy6flFNGEdEQ9ajjfcDIFFj5dnyREn6ABQs-fhpDnTK9QVvDdggNbhWTECnpZ-RmRbkG_3ySXMmhOoq9yFBlSTbD0b6LZOBn1jaVhxYe2Wfw8jktS0y2R1xYHqCTi88hMCGwiQ9x-lWIk',
    sizes: ['36', '37', '38', '39'],
    defaultSize: '37',
    styleTags: ['Running', 'Archivo'],
    colorway: ['Crema', 'Blanco'],
    availabilityTag: 'ESENCIAL',
    description:
      'Silueta runner retro de los años 70 en gamuza suave tono crema con cordones tipo cinta y suela caramelo de perfil delgado.',
    highlights: [
      'Incluye doble juego de cordones (cinta ancha y clásico)',
      'Suela gum-sole resistente al desgaste',
      'Peso pluma ideal para uso diario en ciudad',
    ],
  },
  {
    id: 'adidas-zpecial-dama',
    sku: 'SC-AD-203',
    name: 'Adidas Zpecial Dama',
    brand: 'Adidas',
    brandKey: 'adidas',
    subtitle: 'Dama · Terrace Culture',
    gender: 'Dama',
    qualityTier: 'Importado Premium',
    categories: ['todos', 'dama', 'importados', 'ofertas'],
    price: 170000,
    originalPrice: 200000,
    discountPercent: 15,
    badge: '-15% OFF',
    freeShipping: false,
    isFlashDeal: true,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAc_eiR7Cdpqp1iBZ0mbBjWKkTkOOxRaEJ43cFgdFG7tpk1Q4-xIG1MnYcGoBCgiER6gpbqSlsInu9avYGUIbA-7HZCQmxVtLuZKduvm1EsvoFXzF3mcdPnfGY4TsvfoEMudpF4wKSHjiSE_AI7vx7tAOuyj2qXCglPoVWuXsMyoJn-yagdnZ9gafehxOeogqPaLEnckBm3pJzn2pEkO-IrYL-9zIjxsP3g876kLeY',
    altImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAHbu53ZNw1uwzw7hGc582PyhUBtlQvXaofh75bGnZ60yyVMumVEzrU7iH3HHLIuz8Ig2bqKzxl9DYsS5euFqXkI6et2PM4NwIwvuoXHZk_BShlioCbAny4CFwGLtCgn6nyr1AS_59ds5FN5S2IT3toTTrddc-ehLnZVD6XFACi8E-5jYelD9xqJsFwCqzyKz5r80qkTigRomTpNlG4k7Ohr26cJOkHVpGIOomkK8Q',
    sizes: ['36', '37', '38', '39'],
    defaultSize: '38',
    styleTags: ['Archivo', 'Drop Limitado'],
    colorway: ['Rojo', 'Blanco'],
    availabilityTag: 'ÚLTIMOS PARES',
    description:
      'Clásico Handball Spezial en gamuza rojo escarlata con franjas blancas dentadas y suela color caramelo. Tendencia absoluta de moda urbana.',
    highlights: [
      'Gamuza cepillada de tacto premium',
      'Plantilla acolchada con soporte de arco',
      'Despacho desde Bogotá en 24 horas hábiles',
    ],
  },
  {
    id: 'camiseta-manga-sisa-oversize',
    sku: 'SC-SW-301',
    name: 'Camiseta Manga Sisa Oversize',
    brand: 'Streetwear Champions',
    brandKey: 'streetwear',
    subtitle: 'Streetwear · Oversize Fit',
    gender: 'Unisex',
    qualityTier: 'Streetwear Champions',
    categories: ['todos', 'hombre', 'unisex', 'ofertas'],
    price: 89900,
    originalPrice: 110000,
    discountPercent: 18,
    badge: '-18% OFF',
    freeShipping: false,
    isFlashDeal: true,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDaiKqD6cFGr15YVjEpat4aVDVaGqRkYC9__zC-vuPJi-H-gwaovDaDHlbv029_ZUatNL0EUwWVPdw9cYINs3cRF8rCZSGY7C_OL5cviq-e8FbrmP0zGbOnt3-OLJmAkT3XDA-YhSurtzULru1rFlHG6yWia6Y7w27ho_ujLvoOmUHpB8tJBiGG5pjl4UdZr6_GTXO1Hm-l1vuA6Z5atMglW98J76B74OOxLjomqf8',
    altImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDXUUKHiohUQykMEPq87gbHOE7XQQKHfgCZ6l3W4e0tt_NhJfE-PpxM_IpdZfzlPHbOxA2jhi7WBkbnSLMksgY-hHCa7Fbw0E6BJHQsgJBcyD6kesYxv9UtDHiwyhRhuvrK2OdsYW7MOBMK1oO122o9g7xOUBK1Se19mDl4N1FPnkrQFn5MBI364pnR8bcCkg9W01yeXmyYfCZPjxy-hCSxVEZwzr2bkPOuZkvVy58',
    sizes: ['M', 'L', 'XL', 'XXL'],
    defaultSize: 'L',
    colors: [
      { name: 'Beige', hex: '#D4C3A3' },
      { name: 'Blanco', hex: '#FFFFFF' },
      { name: 'Negro', hex: '#111111' },
      { name: 'Gris Oscuro', hex: '#52525B' },
    ],
    styleTags: ['Streetwear', 'Drop Limitado'],
    colorway: ['Crema', 'Blanco', 'Negro', 'Gris'],
    availabilityTag: 'ESENCIAL',
    description:
      'Camiseta sin mangas corte boxy drop-shoulder confeccionada en algodón pesado de 260 gramos. Cuello acanalado grueso y caída estructurada para entrenamiento o outfit urbano.',
    highlights: [
      'Algodón peinado 260 GSM de alto gramaje',
      'Pre-encogida: no deforma al lavar',
      'Disponible en 4 tonos neutros combinables',
    ],
  },

  // Additional Full Catalog Sneakers (with generated studio assets)
  {
    id: 'nike-dunk-low-retro-panda',
    sku: 'SC-NK-401',
    name: 'Nike Dunk Low Retro Black & White',
    brand: 'Nike',
    brandKey: 'nike',
    subtitle: 'Hombre / Unisex · Importado',
    gender: 'Unisex',
    qualityTier: 'Importado Premium',
    categories: ['todos', 'hombre', 'unisex', 'importados'],
    price: 245000,
    originalPrice: 280000,
    discountPercent: 12,
    badge: 'IMPORTADO',
    freeShipping: false,
    image: '/src/assets/images/sneaker_nike_dunk_panda_1795912824759.jpg',
    sizes: ['37', '38', '39', '40', '41', '42', '43'],
    defaultSize: '40',
    styleTags: ['Baloncesto', 'Archivo'],
    colorway: ['Negro', 'Blanco'],
    availabilityTag: 'ESENCIAL',
    description:
      'El referente indiscutible del streetwear en Colombia. Capellada en cuero liso bicromático negro y blanco con puntera microperforada y suela moteada de tracción duradera.',
    highlights: [
      'Cuero sintético premium con acabado mate',
      'Lengüeta acolchada en malla transpirable',
      'Disponible en tallas completas de 37 a 43 COL',
    ],
  },
  {
    id: 'jordan-retro-fire-crimson',
    sku: 'SC-JD-402',
    name: 'Jordan Retro 3/4 White Crimson Black',
    brand: 'Jordan',
    brandKey: 'jordan',
    subtitle: 'Hombre · Colección Basket',
    gender: 'Hombre',
    qualityTier: 'Importado Premium',
    categories: ['todos', 'hombre', 'importados'],
    price: 310000,
    badge: 'EXCLUSIVO',
    freeShipping: true,
    image: '/src/assets/images/sneaker_jordan_retro_4_1795912826026.jpg',
    sizes: ['39', '40', '41', '42', '43'],
    defaultSize: '41',
    styleTags: ['Baloncesto', 'Drop Limitado'],
    colorway: ['Blanco', 'Rojo', 'Negro'],
    availabilityTag: 'ÚLTIMOS PARES',
    description:
      'Silueta icónica de baloncesto retro en cuero granulado blanco, refuerzos en negro mate y acentos en rojo carmesí con cámara de aire visible en el talón.',
    highlights: [
      'Unidad Air visible para amortiguación superior',
      'Cuello medio acolchado de soporte al tobillo',
      'Envío gratis prioritario a todo el país',
    ],
  },
  {
    id: 'new-balance-9060-quartz-grey',
    sku: 'SC-NB-403',
    name: 'New Balance 9060 Quartz Grey',
    brand: 'NB',
    brandKey: 'nb',
    subtitle: 'Unisex · Lifestyle Running',
    gender: 'Unisex',
    qualityTier: 'Importado Premium',
    categories: ['todos', 'hombre', 'dama', 'unisex', 'importados'],
    price: 265000,
    originalPrice: 295000,
    discountPercent: 10,
    badge: 'TOP VENTAS',
    freeShipping: true,
    image: '/src/assets/images/sneaker_new_balance_9060_1795912826049.jpg',
    sizes: ['36', '37', '38', '39', '40', '41', '42'],
    defaultSize: '39',
    styleTags: ['Running', 'Archivo'],
    colorway: ['Gris', 'Crema'],
    availabilityTag: 'ESENCIAL',
    description:
      'Estética chunky futurista con paneles superpuestos en gamuza gris y malla abierta transpirable. Entresuela esculpida de doble densidad para jornadas largas.',
    highlights: [
      'Comodidad superior para caminar todo el día',
      'Combinación neutra fácil de vestir',
      'Envío gratis a toda Colombia',
    ],
  },
  {
    id: 'on-cloud-monster-chalk',
    sku: 'SC-OC-404',
    name: 'On Cloudmonster Chalk & Slate',
    brand: 'On cloud',
    brandKey: 'on-cloud',
    subtitle: 'Unisex · Performance Suizo',
    gender: 'Unisex',
    qualityTier: 'Importado Premium',
    categories: ['todos', 'hombre', 'dama', 'unisex', 'importados'],
    price: 275000,
    badge: 'NUEVO',
    freeShipping: true,
    image: '/src/assets/images/sneaker_on_cloud_monster_1795912827146.jpg',
    sizes: ['37', '38', '39', '40', '41', '42', '43'],
    defaultSize: '40',
    styleTags: ['Running', 'Trail'],
    colorway: ['Blanco', 'Gris'],
    availabilityTag: 'ESENCIAL',
    description:
      'Ingeniería suiza con cápsulas CloudTec de máxima amortiguación, upper en tejido técnico ultraligero y pisada explosiva para running urbano o uso diario.',
    highlights: [
      'Suela CloudTec hueca de retorno de energía',
      'Tejido técnico de ventilación continua',
      'Envío nacional gratis en 24–48 horas',
    ],
  },
  {
    id: 'lv-trainer-gama-alta-obsidian',
    sku: 'SC-LV-501',
    name: 'Louis Vuitton Trainer 1.1 Obsidian White',
    brand: 'LV',
    brandKey: 'lv',
    subtitle: 'Hombre · Gama Alta 1.1',
    gender: 'Hombre',
    qualityTier: 'Gama Alta 1.1',
    categories: ['todos', 'hombre', 'gama-alta', 'importados'],
    price: 380000,
    badge: 'GAMA ALTA 1.1',
    freeShipping: true,
    image: '/src/assets/images/sneaker_lv_trainer_1_1_1795912827265.jpg',
    sizes: ['39', '40', '41', '42', '43'],
    defaultSize: '41',
    styleTags: ['Gama Alta 1.1', 'Baloncesto', 'Drop Limitado'],
    colorway: ['Blanco', 'Negro'],
    availabilityTag: 'GAMA ALTA 1.1',
    description:
      'Edición de lujo Gama Alta 1.1 en cuero becerro blanco y paneles grabados en negro obsidiana. Suela robusta de caucho bicolor con detalles exactos de pasarela.',
    highlights: [
      'Cuero genuino de grano fino y grabado en relieve',
      'Empaque completo de lujo con bolsa y tarjeta',
      'Verificación de calidad antes del despacho',
    ],
  },
  {
    id: 'puma-suede-xl-skate-black',
    sku: 'SC-PM-405',
    name: 'Puma Suede XL Skate Black/White',
    brand: 'Puma',
    brandKey: 'puma',
    subtitle: 'Unisex · Skate & Street',
    gender: 'Unisex',
    qualityTier: 'Importado Premium',
    categories: ['todos', 'hombre', 'dama', 'unisex', 'ofertas'],
    price: 195000,
    originalPrice: 230000,
    discountPercent: 15,
    badge: '-15% OFF',
    freeShipping: false,
    image: '/src/assets/images/sneaker_puma_suede_xl_1795912827680.jpg',
    sizes: ['36', '37', '38', '39', '40', '41', '42'],
    defaultSize: '39',
    styleTags: ['Streetwear', 'Archivo'],
    colorway: ['Negro', 'Blanco'],
    availabilityTag: 'ESENCIAL',
    description:
      'Inspiración skate de los 2000 con lengüeta acolchada XL, cordones anchos blancos y gamuza negra de alta resistencia sobre suela vulcanizada blanca.',
    highlights: [
      'Silueta ancha en tendencia skate/baggy',
      'Incluye cordones extra en negro',
      'Descuento flash del 15% por tiempo limitado',
    ],
  },
];

/** Los 32 departamentos de Colombia y Bogotá D.C. (para el formulario de envío) */
/** Cuentas para pagos por transferencia (el cliente elige a cuál paga y sube el comprobante) */
export type BankAccount = { id: string; banco: string; detalle: string; numero: string; titular?: string };
export const BANK_ACCOUNTS: BankAccount[] = [
  { id: 'llave-bancolombia', banco: 'Bancolombia (llave)', detalle: 'Llave', numero: '@elizabethm501', titular: 'Elizabeth Martínez' },
  { id: 'bancolombia', banco: 'Bancolombia', detalle: 'Cuenta de ahorros', numero: '75264952433', titular: 'Juan Camilo Mejía' },
  { id: 'davivienda', banco: 'Davivienda', detalle: 'Cuenta de ahorros', numero: '488445627398' },
  { id: 'nequi', banco: 'Nequi', detalle: 'Número Nequi', numero: '3243978705' },
  { id: 'daviplata', banco: 'Daviplata', detalle: 'Número Daviplata', numero: '3243978705' },
];

export const COLOMBIAN_DEPARTMENTS = [
  'Amazonas', 'Antioquia', 'Arauca', 'Atlántico', 'Bogotá D.C.', 'Bolívar', 'Boyacá', 'Caldas', 'Caquetá',
  'Casanare', 'Cauca', 'Cesar', 'Chocó', 'Córdoba', 'Cundinamarca', 'Guainía', 'Guaviare', 'Huila',
  'La Guajira', 'Magdalena', 'Meta', 'Nariño', 'Norte de Santander', 'Putumayo', 'Quindío', 'Risaralda',
  'San Andrés y Providencia', 'Santander', 'Sucre', 'Tolima', 'Valle del Cauca', 'Vaupés', 'Vichada',
];

export const COLOMBIAN_CITIES = [
  'Bogotá D.C.',
  'Medellín',
  'Cali',
  'Barranquilla',
  'Cartagena',
  'Bucaramanga',
  'Pereira',
  'Manizales',
  'Santa Marta',
  'Cúcuta',
  'Ibagué',
  'Villavicencio',
  'Otra ciudad / Municipio',
];

export const COURIERS = [
  { name: 'Servientrega', detail: 'Envío express' },
  { name: 'Inter Rapidísimo', detail: 'Cobertura total' },
  { name: 'Envía', detail: 'Rastreo activo' },
  { name: 'Deprisa', detail: 'Aéreo y terrestre' },
];

export const PAYMENT_GATEWAYS = ['Bold', 'Transferencia', 'Nequi', 'Daviplata', 'Contra entrega'];

export const INITIAL_ORDERS: OrderRecord[] = [
  {
    id: 'SC-2026-1042',
    createdAt: '2026-11-27 14:22',
    customerName: 'Camila Restrepo',
    phone: '+57 311 482 9011',
    city: 'Medellín',
    address: 'Cra 43A #14-109, El Poblado',
    paymentMethod: 'Transferencia',
    courier: 'Servientrega',
    items: [
      {
        productId: 'gg-vintage-star-white-navy',
        name: 'Golden Goose 1.1 Vintage Star White/Navy',
        size: '37',
        quantity: 1,
        unitPrice: 290000,
      },
    ],
    subtotal: 290000,
    shippingCost: 0,
    total: 290000,
    statusStep: 2,
    estimatedDelivery: 'Mañana antes de las 6:00 PM',
  },
  {
    id: 'SC-2026-1088',
    createdAt: '2026-11-28 09:40',
    customerName: 'Mateo Valderrama',
    phone: '+57 300 541 2290',
    city: 'Bogotá D.C.',
    address: 'Calle 85 #15-32, Chapinero',
    paymentMethod: 'Contraentrega',
    courier: 'Inter Rapidísimo',
    items: [
      {
        productId: 'nike-dunk-low-retro-panda',
        name: 'Nike Dunk Low Retro Black & White',
        size: '41',
        quantity: 1,
        unitPrice: 245000,
      },
      {
        productId: 'camiseta-manga-sisa-oversize',
        name: 'Camiseta Manga Sisa Oversize',
        size: 'L',
        color: 'Negro',
        quantity: 1,
        unitPrice: 89900,
      },
    ],
    subtotal: 334900,
    shippingCost: 0,
    total: 334900,
    statusStep: 1,
    estimatedDelivery: '24 – 48 horas hábiles',
  },
];

export const SIZE_GUIDE_SHOES = [
  { col: '35', usWomen: '5.5', usMen: '4', cm: '22.5' },
  { col: '36', usWomen: '6', usMen: '4.5', cm: '23.0' },
  { col: '37', usWomen: '6.5 / 7', usMen: '5.5', cm: '23.5' },
  { col: '38', usWomen: '7.5', usMen: '6', cm: '24.5' },
  { col: '39', usWomen: '8', usMen: '7', cm: '25.0' },
  { col: '40', usWomen: '9', usMen: '7.5', cm: '25.5' },
  { col: '41', usWomen: '9.5', usMen: '8.5', cm: '26.5' },
  { col: '42', usWomen: '10.5', usMen: '9', cm: '27.0' },
  { col: '43', usWomen: '11', usMen: '10', cm: '28.0' },
];

export const SIZE_GUIDE_APPAREL = [
  { size: 'M', chest: '114 cm', length: '72 cm', fit: '1.65 m – 1.74 m' },
  { size: 'L', chest: '120 cm', length: '75 cm', fit: '1.75 m – 1.82 m' },
  { size: 'XL', chest: '126 cm', length: '78 cm', fit: '1.83 m – 1.90 m' },
  { size: 'XXL', chest: '132 cm', length: '81 cm', fit: '+1.90 m o fit muy amplio' },
];
