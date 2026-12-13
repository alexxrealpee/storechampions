// SEO: páginas que Google puede leer sin ejecutar JavaScript.
// - "/" y "/producto/:id" y "/marca/:key" devuelven el index.html con título, descripción, imagen,
//   enlace canónico y datos estructurados (schema.org) ya escritos en el HTML.
// - Dentro de #root va un resumen en texto (nombre, precio, enlaces) que React reemplaza al cargar.
// - /robots.txt y /sitemap.xml se arman con los productos activos.
import fs from 'node:fs';
import path from 'node:path';

const SITE = (process.env.SITE_URL || 'https://storechampions.com').replace(/\/+$/, '');
const TEL = '+57 321 729 9890';
const LOGO = `${SITE}/store-champions-logo-600.png`;
const HERO = `${SITE}/assets/hero/hero-golden-goose.webp`;

const HOME_TITLE = 'Store Champions | Tenis y Sneakers en Colombia con Envío Gratis';
const HOME_DESC =
  'Compra tenis Nike, Adidas, New Balance, Onitsuka Tiger, Asics, On Cloud, Puma, Vans y más en Colombia. Envío gratis a todo el país y pago contraentrega, Bold o transferencia.';

export const MARCAS = {
  nike: 'Nike', adidas: 'Adidas', nb: 'New Balance', jordan: 'Jordan', 'on-cloud': 'On Cloud', bape: 'Bape',
  puma: 'Puma', asics: 'Asics', vans: 'Vans', 'onitsuka-tiger': 'Onitsuka Tiger', saucony: 'Saucony',
  salomon: 'Salomon', dg: 'Dolce & Gabbana', lv: 'Louis Vuitton', 'off-white': 'Off-White', 'hugo-boss': 'Hugo Boss',
  'golden-goose': 'Golden Goose', versace: 'Versace', balenciaga: 'Balenciaga', gucci: 'Gucci', dior: 'Dior',
};

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const xml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
// JSON dentro de <script>: sin "</" para que no cierre la etiqueta
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const cop = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-CO')}`;
const recorta = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);
const abs = (u) => (!u ? '' : /^https?:\/\//.test(u) ? u : `${SITE}${u.startsWith('/') ? '' : '/'}${u}`);
const tallas = (p) => (Array.isArray(p.sizes) ? p.sizes.filter(Boolean) : []);

function head({ title, description, canonical, image, type = 'website', robots = 'index, follow, max-image-preview:large', extra = '' }) {
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<meta name="robots" content="${robots}" />`,
    `<link rel="canonical" href="${esc(canonical)}" />`,
    `<meta property="og:site_name" content="Store Champions" />`,
    `<meta property="og:locale" content="es_CO" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${esc(canonical)}" />`,
    image ? `<meta property="og:image" content="${esc(image)}" />` : '',
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    image ? `<meta name="twitter:image" content="${esc(image)}" />` : '',
    extra,
  ]
    .filter(Boolean)
    .join('\n    ');
}

const organizacion = {
  '@context': 'https://schema.org',
  '@type': 'OnlineStore',
  '@id': `${SITE}/#tienda`,
  name: 'Store Champions',
  url: `${SITE}/`,
  logo: LOGO,
  image: HERO,
  description: HOME_DESC,
  telephone: TEL,
  areaServed: { '@type': 'Country', name: 'Colombia' },
  address: { '@type': 'PostalAddress', addressCountry: 'CO' },
  contactPoint: [
    { '@type': 'ContactPoint', telephone: TEL, contactType: 'customer service', areaServed: 'CO', availableLanguage: 'es' },
    { '@type': 'ContactPoint', telephone: '+57 324 397 8705', contactType: 'sales', name: 'Ventas al por mayor', areaServed: 'CO', availableLanguage: 'es' },
  ],
};
const sitioWeb = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE}/#web`,
  name: 'Store Champions',
  url: `${SITE}/`,
  inLanguage: 'es-CO',
  publisher: { '@id': `${SITE}/#tienda` },
};

const ENVIO_GRATIS = {
  '@type': 'OfferShippingDetails',
  shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'COP' },
  shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'CO' },
  deliveryTime: {
    '@type': 'ShippingDeliveryTime',
    handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
    transitTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 5, unitCode: 'DAY' },
  },
};

function descProducto(p) {
  const t = tallas(p);
  const base =
    (p.description && String(p.description).trim()) ||
    `${p.name}${p.brand && !p.name.toLowerCase().includes(String(p.brand).toLowerCase()) ? ` de ${p.brand}` : ''} en Store Champions.`;
  return recorta(
    `${base} Precio ${cop(p.price)} COP.${t.length ? ` Tallas EUR ${t.join(', ')}.` : ''} Envío gratis a toda Colombia y pago contraentrega.`,
    300
  );
}

const urlProducto = (p) => `${SITE}/producto/${encodeURIComponent(p.id)}`;
const fotos = (p) => [p.image, p.altImage, ...(Array.isArray(p.gallery) ? p.gallery : [])].filter(Boolean).map(abs).slice(0, 6);

function ldProducto(p) {
  const url = urlProducto(p);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#producto`,
    name: p.name,
    image: fotos(p),
    description: descProducto(p),
    sku: p.sku || p.id,
    brand: { '@type': 'Brand', name: p.brand || MARCAS[p.brandKey] || 'Store Champions' },
    category: 'Calzado > Tenis',
    ...(p.gender ? { audience: { '@type': 'PeopleAudience', suggestedGender: p.gender === 'Dama' ? 'female' : p.gender === 'Hombre' ? 'male' : 'unisex' } } : {}),
    ...(tallas(p).length ? { size: tallas(p).join(', ') } : {}),
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: 'COP',
      price: Math.round(Number(p.price) || 0),
      availability: p.inStock === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': `${SITE}/#tienda` },
      shippingDetails: ENVIO_GRATIS,
    },
  };
}

const migas = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
});

// Resumen en texto dentro de #root (Google lo lee aunque no ejecute JS; React lo reemplaza al cargar)
// Mientras carga la app se ve solo el logo centrado; el texto para Google queda en la página pero sin mostrarse
// (es el mismo contenido que la app pinta después, así que no es texto "escondido" para engañar).
const caja = (inner) =>
  `<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#fff">` +
  `<img src="/store-champions-logo.webp" alt="Store Champions" width="180" height="58" style="width:180px;height:auto;opacity:.9" /></div>` +
  `<main style="position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0">${inner}</main>`;
const enlacesMarcas = () =>
  `<nav aria-label="Marcas"><h2 style="font-size:16px">Marcas</h2><p>${Object.entries(MARCAS)
    .map(([k, n]) => `<a href="/marca/${k}">Tenis ${esc(n)}</a>`)
    .join(' · ')}</p></nav>`;
const listaProductos = (list) =>
  `<ul>${list
    .map((p) => `<li><a href="/producto/${encodeURIComponent(p.id)}">${esc(p.name)}</a> ${cop(p.price)} COP</li>`)
    .join('')}</ul>`;

export function seoRoutes(app, { distDir, activeProducts, leerAjustes = async () => ({}) }) {
  let plantilla = null;
  const base = () => (plantilla ??= fs.readFileSync(path.join(distDir, 'index.html'), 'utf8'));
  // Ajustes del panel (foto principal): se escriben en la página para que la foto correcta cargue desde el inicio
  const conAjustes = async (html) => {
    let aj = {};
    try {
      aj = (await leerAjustes()) || {};
    } catch {
      /* sin ajustes: se usa la foto original */
    }
    const hero = typeof aj.heroImagen === 'string' ? aj.heroImagen : '';
    if (hero) html = html.replace('href="/assets/hero/hero-golden-goose.webp"', `href="${esc(hero)}"`).replace(' type="image/webp" fetchpriority', ' fetchpriority');
    const resenas = Array.isArray(aj.resenas) ? aj.resenas.filter((u) => typeof u === 'string') : [];
    const datos = JSON.stringify({ hero: hero || null, resenas }).replace(/</g, '\\u003c');
    return html.replace('</head>', `  <script>window.__SC=${datos}</script>\n  </head>`);
  };
  const render = (seo, cuerpo) =>
    conAjustes(
      base()
        .replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, head(seo))
        .replace('<div id="root"></div>', `<div id="root">${caja(cuerpo)}</div>`)
    );
  const enviar = (res, html, status = 200) => {
    Promise.resolve(html).then((h) => res.status(status).set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' }).send(h));
  };
  const lista = async () => {
    try {
      return await activeProducts();
    } catch {
      return [];
    }
  };

  app.get('/robots.txt', (_req, res) => {
    res
      .type('text/plain')
      .set('Cache-Control', 'public, max-age=3600')
      .send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', async (_req, res) => {
    const list = await lista();
    const hoy = new Date().toISOString().slice(0, 10);
    const marcas = new Set(list.map((p) => p.brandKey).filter((k) => MARCAS[k]));
    const urls = [
      `<url><loc>${SITE}/</loc><lastmod>${hoy}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`,
      ...[...marcas].map((k) => `<url><loc>${SITE}/marca/${k}</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`),
      ...list.map((p) => {
        const img = abs(p.image);
        return `<url><loc>${xml(urlProducto(p))}</loc><changefreq>weekly</changefreq><priority>0.7</priority>${
          img ? `<image:image><image:loc>${xml(img)}</image:loc><image:title>${xml(p.name)}</image:title></image:image>` : ''
        }</url>`;
      }),
    ];
    res
      .type('application/xml')
      .set('Cache-Control', 'public, max-age=1800')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`
      );
  });

  const portada = async (_req, res) => {
    const list = await lista();
    const destacados = list.filter((p) => p.inStock !== false).slice(0, 48);
    enviar(
      res,
      render(
        { title: HOME_TITLE, description: HOME_DESC, canonical: `${SITE}/`, image: HERO, extra: ld(organizacion) + ld(sitioWeb) },
        `<h1>Store Champions: tenis y sneakers en Colombia</h1><p>${esc(HOME_DESC)}</p>${enlacesMarcas()}<h2 style="font-size:16px">Productos destacados</h2>${listaProductos(destacados)}`
      )
    );
  };
  app.get('/', portada);
  app.get('/index.html', portada);

  app.get('/producto/:id', async (req, res) => {
    const id = String(req.params.id).slice(0, 80);
    const p = (await lista()).find((x) => x.id === id);
    if (!p) {
      return enviar(
        res,
        render(
          { title: 'Producto no disponible | Store Champions', description: HOME_DESC, canonical: `${SITE}/`, image: HERO, robots: 'noindex, follow' },
          `<h1>Este producto ya no está disponible</h1><p><a href="/">Ver todos los tenis de Store Champions</a></p>`
        ),
        404
      );
    }
    const url = urlProducto(p);
    const marca = MARCAS[p.brandKey];
    const largo = `${p.name} | Tenis en Colombia | Store Champions`;
    const titulo = largo.length <= 70 ? largo : `${recorta(p.name, 52)} | Store Champions`;
    const t = tallas(p);
    enviar(
      res,
      render(
        {
          title: titulo,
          description: recorta(descProducto(p), 160),
          canonical: url,
          image: abs(p.image) || HERO,
          type: 'product',
          extra:
            `<meta property="product:price:amount" content="${Math.round(Number(p.price) || 0)}" />\n    <meta property="product:price:currency" content="COP" />\n    ` +
            ld(ldProducto(p)) +
            ld(
              migas([
                ['Inicio', `${SITE}/`],
                ...(marca ? [[`Tenis ${marca}`, `${SITE}/marca/${p.brandKey}`]] : []),
                [p.name, url],
              ])
            ),
        },
        `<p><a href="/">Inicio</a>${marca ? ` › <a href="/marca/${p.brandKey}">Tenis ${esc(marca)}</a>` : ''}</p>` +
          `<h1>${esc(p.name)}</h1>` +
          (p.image ? `<img src="${esc(abs(p.image))}" alt="${esc(p.name)}" width="320" height="320" style="max-width:100%;height:auto;object-fit:cover" />` : '') +
          `<p><strong>${cop(p.price)} COP</strong>${p.originalPrice > p.price ? ` <s>${cop(p.originalPrice)}</s>` : ''}</p>` +
          (t.length ? `<p>Tallas (EUR): ${esc(t.join(', '))}</p>` : '') +
          `<p>${esc(descProducto(p))}</p>`
      )
    );
  });

  app.get('/marca/:key', async (req, res, next) => {
    const key = String(req.params.key);
    const nombre = MARCAS[key];
    if (!nombre) return next();
    const url = `${SITE}/marca/${key}`;
    const deMarca = (await lista()).filter((p) => p.brandKey === key);
    const title = `Tenis ${nombre} en Colombia | Store Champions`;
    const description = recorta(
      `Compra tenis ${nombre} originales y Gama Alta 1.1 en Colombia: ${deMarca.length || 'nuevos'} modelos para dama y caballero. Envío gratis y pago contraentrega.`,
      160
    );
    enviar(
      res,
      render(
        {
          title,
          description,
          canonical: url,
          image: abs(deMarca[0]?.image) || HERO,
          extra:
            ld({
              '@context': 'https://schema.org',
              '@type': 'CollectionPage',
              name: title,
              url,
              description,
              isPartOf: { '@id': `${SITE}/#web` },
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: deMarca.length,
                itemListElement: deMarca.slice(0, 50).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: urlProducto(p), name: p.name })),
              },
            }) + ld(migas([['Inicio', `${SITE}/`], [`Tenis ${nombre}`, url]])),
        },
        `<p><a href="/">Inicio</a></p><h1>Tenis ${esc(nombre)} en Colombia</h1><p>${esc(description)}</p>${listaProductos(deMarca.slice(0, 200))}${enlacesMarcas()}`
      )
    );
  });

  // Resto de páginas de la app (panel, etc.): la misma página con los ajustes
  app.get('*', async (req, res, next) => {
    if (req.path.startsWith('/api/') || /\.[a-z0-9]{2,5}$/i.test(req.path)) return next();
    enviar(res, await conAjustes(base()));
  });
}
