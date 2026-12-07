#!/usr/bin/env node
/**
 * Runs after `vite build` (see package.json). Writes a real HTML file for every public page:
 *
 *   dist/index.html, dist/products/index.html, dist/product/<slug>/index.html,
 *   dist/school-uniforms/<slug>/index.html, ...
 *
 * Each is the built index.html with that page's <title>, description, canonical link, link-preview
 * (Open Graph / Twitter) tags and structured data (JSON-LD). The app still boots the same way;
 * the difference is that a static host answers these URLs with 200 and the right head instead of
 * a 404 page, so search engines can index them. Also writes sitemap.xml, robots.txt and 404.html.
 *
 * Catalog data: the live API first (it may need a minute to wake up), else the committed snapshot
 * seo/catalog.json (python3 seo/export_catalog.py). The build never fails because the API is down.
 *
 * Environment (all optional):
 *   SEO_API_URL          API origin (default: VITE_API_URL, else https://crystalreadymades-api.onrender.com)
 *   SEO_OFFLINE=1        skip the API and use the snapshot
 *   SEO_API_TIMEOUT_MS   per-request timeout (default 70000)
 *   SEO_API_ATTEMPTS     tries per request (default 3)
 */
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BUSINESS,
  OG_IMAGES,
  PRIVATE_PATHS,
  ROBOTS_INDEX,
  ROBOTS_NOINDEX,
  SHORT_NAME,
  SITE_NAME,
  SITE_URL,
  STATIC_PAGES,
  absoluteUrl,
  categoryMeta,
  productMeta,
  schoolMeta,
  staticPageMeta,
} from '../src/seo/seo.js';
import { FAQ_CATEGORIES } from '../src/data/faq.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SNAPSHOT = path.join(ROOT, 'seo', 'catalog.json');
const DEFAULT_API = 'https://crystalreadymades-api.onrender.com';
const BUILD_DATE = new Date().toISOString().slice(0, 10);
const SLUG = /^[a-z0-9][a-z0-9_-]*$/i;

const log = (msg) => console.log(`[seo] ${msg}`);

/* ------------------------------------------------------------------ catalog */

function apiOrigin() {
  for (const value of [process.env.SEO_API_URL, process.env.VITE_API_URL]) {
    if (value && /^https?:\/\//i.test(value)) return value.replace(/\/+$/, '');
  }
  return DEFAULT_API;
}

async function getJson(url) {
  const timeout = Number(process.env.SEO_API_TIMEOUT_MS) || 70000;
  const attempts = Number(process.env.SEO_API_ATTEMPTS) || 3;
  let lastError;
  for (let i = 1; i <= attempts; i += 1) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeout), headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      lastError = err;
      log(`${url} failed (attempt ${i}/${attempts}): ${err?.cause?.code || err?.message || err}`);
      if (i < attempts) await new Promise((r) => setTimeout(r, 5000));
    }
  }
  throw lastError;
}

const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));

async function catalogFromApi() {
  const api = apiOrigin();
  // The first request also wakes the free-plan server.
  const categories = await getJson(`${api}/api/products/categories`);
  const schools = await getJson(`${api}/api/schools`);
  const products = [];
  for (let skip = 0; ; skip += 100) {
    const page = await getJson(`${api}/api/products?limit=100&skip=${skip}`);
    if (!Array.isArray(page)) throw new Error('products: not a list');
    products.push(...page);
    if (page.length < 100 || skip > 10000) break;
  }
  if (!Array.isArray(categories) || !Array.isArray(schools) || products.length === 0) {
    throw new Error('unexpected API response');
  }
  const slugById = new Map(categories.map((c) => [c.id, c.slug]));
  return {
    source: `API ${api}`,
    categories: categories.map((c) => ({
      slug: c.slug,
      name: c.name,
      description: c.description,
      image: c.image,
      parentSlug: c.parentId ? slugById.get(c.parentId) ?? null : null,
    })),
    schools: schools.map((s) => ({
      slug: s.slug, name: s.name, area: s.area, board: s.board, logo: s.logo, description: s.description,
    })),
    products: products.map((p) => ({
      slug: p.slug,
      name: p.name,
      description: p.description,
      price: num(p.price),
      salePrice: num(p.salePrice),
      images: Array.isArray(p.images) ? p.images.filter(Boolean) : [],
      category: p.category,
      categorySlug: p.categorySlug,
      brand: p.brand,
      inStock: p.inStock ?? Number(p.quantity) > 0,
      quantity: num(p.quantity),
      specifications: p.specifications || {},
      reviews: Array.isArray(p.reviews) ? p.reviews.map((r) => ({ rating: num(r.rating) })) : [],
      school: p.school ? { slug: p.school.slug, name: p.school.name } : null,
    })),
  };
}

async function loadCatalog() {
  if (process.env.SEO_OFFLINE !== '1') {
    try {
      return await catalogFromApi();
    } catch (err) {
      log(`API unavailable (${err?.message || err}); using the snapshot instead.`);
    }
  }
  const data = JSON.parse(await fs.readFile(SNAPSHOT, 'utf8'));
  return { ...data, source: `snapshot ${path.relative(ROOT, SNAPSHOT)}` };
}

/* ------------------------------------------------------------------ html */

const escapeAttr = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** JSON for a <script> element: nothing in it can close the element or start a comment. */
const scriptJson = (data) =>
  JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

const escapeXml = (s) =>
  String(s ?? '').replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]);

const cleanText = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

function headTags(page) {
  const I = '    ';
  const meta = (attr, key, content) => `${I}<meta ${attr}="${key}" content="${escapeAttr(content)}" />`;
  const lines = [
    `${I}<title>${escapeAttr(page.title)}</title>`,
    meta('name', 'description', page.description),
    meta('name', 'robots', page.noindex ? ROBOTS_NOINDEX : ROBOTS_INDEX),
  ];
  if (page.url) lines.push(`${I}<link rel="canonical" href="${escapeAttr(page.url)}" />`);
  lines.push(
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:locale', 'en_IN'),
    meta('property', 'og:type', page.ogType || 'website'),
    meta('property', 'og:title', page.title),
    meta('property', 'og:description', page.description),
  );
  if (page.url) lines.push(meta('property', 'og:url', page.url));
  const image = page.image || { url: absoluteUrl(OG_IMAGES.default), width: 1200, height: 630, alt: SITE_NAME };
  lines.push(meta('property', 'og:image', image.url));
  if (image.width) lines.push(meta('property', 'og:image:width', image.width), meta('property', 'og:image:height', image.height));
  if (image.alt) lines.push(meta('property', 'og:image:alt', image.alt));
  for (const [key, value] of page.extraMeta || []) lines.push(meta('property', key, value));
  lines.push(
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', page.title),
    meta('name', 'twitter:description', page.description),
    meta('name', 'twitter:image', image.url),
  );
  if (page.jsonLd?.length) {
    const graph = { '@context': 'https://schema.org', '@graph': page.jsonLd };
    lines.push(`${I}<script type="application/ld+json">${scriptJson(graph)}</script>`);
  }
  return `<!-- seo:start (written by scripts/prerender-seo.mjs) -->\n${lines.join('\n')}\n${I}<!-- seo:end -->`;
}

const SEO_REGION = /<!-- seo:start[\s\S]*?<!-- seo:end -->/;

function applyHead(template, page) {
  const tags = headTags(page);
  if (SEO_REGION.test(template)) return template.replace(SEO_REGION, () => tags);
  // index.html without the markers: drop its own title/description and add ours before </head>.
  return template
    .replace(/\s*<title>[\s\S]*?<\/title>/i, '')
    .replace(/\s*<meta\s+name=["']description["'][^>]*>/i, '')
    .replace(/<\/head>/i, () => `    ${tags}\n  </head>`);
}

/* ------------------------------------------------------------------ structured data */

const STORE_ID = `${SITE_URL}/#store`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const storeRef = { '@type': 'ClothingStore', '@id': STORE_ID, name: SITE_NAME };

function storeJsonLd() {
  return {
    '@type': 'ClothingStore',
    '@id': STORE_ID,
    name: SITE_NAME,
    alternateName: SHORT_NAME,
    url: absoluteUrl('/'),
    description: STATIC_PAGES['/'].description,
    logo: absoluteUrl(BUSINESS.logo),
    image: [absoluteUrl(OG_IMAGES.default), absoluteUrl(OG_IMAGES.schools)],
    telephone: BUSINESS.telephone,
    email: BUSINESS.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: BUSINESS.streetAddress,
      addressLocality: BUSINESS.locality,
      addressRegion: BUSINESS.region,
      postalCode: BUSINESS.postalCode,
      addressCountry: BUSINESS.country,
    },
    hasMap: BUSINESS.mapsUrl,
    areaServed: [
      { '@type': 'City', name: BUSINESS.locality },
      { '@type': 'Country', name: 'India' },
    ],
    priceRange: '₹₹',
    currenciesAccepted: 'INR',
    foundingDate: BUSINESS.foundingYear,
  };
}

function websiteJsonLd() {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: absoluteUrl('/'),
    name: SITE_NAME,
    alternateName: SHORT_NAME,
    inLanguage: 'en-IN',
    publisher: { '@id': STORE_ID },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/products?search={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };
}

/** crumbs: [label, path][]; the last one is the page itself. */
function breadcrumbJsonLd(crumbs) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map(([name, p], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: cleanText(name),
      item: absoluteUrl(p),
    })),
  };
}

const HOME_CRUMB = [STATIC_PAGES['/'].label, '/'];
const crumb = (p) => [STATIC_PAGES[p].label, p];

function faqJsonLd(url) {
  return {
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    mainEntity: FAQ_CATEGORIES.flatMap((c) =>
      c.questions.map((item) => ({
        '@type': 'Question',
        name: cleanText(item.q),
        acceptedAnswer: { '@type': 'Answer', text: cleanText(item.a) },
      })),
    ),
  };
}

const absoluteAsset = (src) => (/^https?:\/\//i.test(src) ? src : absoluteUrl(src.startsWith('/') ? src : `/${src}`));

/** The 1200x630 preview JPG for a product photo, if seo/make_og_images.py made one. */
function productImage(product) {
  const src = product.images?.[0];
  if (!src) return null;
  const stem = /^\/images\/products\/([\w-]+)\.\w+$/.exec(src)?.[1];
  const og = stem && `/og/products/${stem}.jpg`;
  if (og && existsSync(path.join(DIST, og))) {
    return { url: absoluteUrl(og), width: 1200, height: 630, alt: cleanText(product.name) };
  }
  return { url: absoluteAsset(src), alt: cleanText(product.name) };
}

function productJsonLd(product, url) {
  const price = Number(product.price);
  const sale = Number(product.salePrice);
  const onSale = Number.isFinite(sale) && sale > 0 && sale < price;
  const offer = {
    '@type': 'Offer',
    url,
    priceCurrency: 'INR',
    price: (onSale ? sale : price).toFixed(2),
    availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    itemCondition: 'https://schema.org/NewCondition',
    seller: storeRef,
  };
  if (onSale) {
    offer.priceSpecification = {
      '@type': 'UnitPriceSpecification',
      priceType: 'https://schema.org/StrikethroughPrice',
      price: price.toFixed(2),
      priceCurrency: 'INR',
    };
  }
  const data = {
    '@type': 'Product',
    '@id': `${url}#product`,
    name: cleanText(product.name),
    description: cleanText(product.description),
    sku: product.slug,
    url,
    image: (product.images || []).map(absoluteAsset),
    brand: { '@type': 'Brand', name: product.brand || SHORT_NAME },
    offers: offer,
  };
  if (product.category) data.category = product.category;
  // Only real reviews from the shop's own data; nothing is ever made up.
  const ratings = (product.reviews || []).map((r) => Number(r.rating)).filter((r) => r >= 1 && r <= 5);
  if (ratings.length > 0) {
    data.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1),
      reviewCount: ratings.length,
      bestRating: 5,
      worstRating: 1,
    };
  }
  return data;
}

/* ------------------------------------------------------------------ pages */

function staticPage(p, extra = {}) {
  const meta = staticPageMeta(p);
  const url = absoluteUrl(p);
  return {
    path: p,
    title: meta.title,
    description: meta.description,
    url,
    jsonLd: p === '/' ? [] : [breadcrumbJsonLd([HOME_CRUMB, crumb(p)])],
    ...extra,
  };
}

function buildPages(catalog) {
  const pages = [];
  const skip = (what, slug) => log(`skipping ${what} with an unusable slug: ${JSON.stringify(slug)}`);

  pages.push(staticPage('/', { jsonLd: [storeJsonLd(), websiteJsonLd()] }));
  pages.push(staticPage('/products'));
  pages.push(
    staticPage('/school-uniforms', {
      image: { url: absoluteUrl(OG_IMAGES.schools), width: 1200, height: 630, alt: 'School uniforms' },
    }),
  );
  const story = staticPage('/our-story');
  story.jsonLd.push(storeJsonLd());
  pages.push(story);
  pages.push(staticPage('/blog'));
  const faq = staticPage('/faq');
  faq.jsonLd.push(faqJsonLd(faq.url));
  pages.push(faq);
  for (const p of ['/terms', '/privacy', '/refund', '/shipping']) pages.push(staticPage(p));

  // Category landing pages: the top-level categories (/category/clothing, /category/uniforms).
  for (const c of catalog.categories.filter((c) => !c.parentSlug)) {
    if (!SLUG.test(c.slug || '')) {
      skip('category', c.slug);
      continue;
    }
    const meta = categoryMeta(c);
    const isUniforms = c.slug === 'uniforms';
    pages.push({
      ...meta,
      url: absoluteUrl(meta.path),
      image: isUniforms
        ? { url: absoluteUrl(OG_IMAGES.schools), width: 1200, height: 630, alt: c.name }
        : c.image
          ? { url: absoluteAsset(c.image), alt: c.name }
          : undefined,
      jsonLd: [breadcrumbJsonLd([HOME_CRUMB, [c.name, meta.path]])],
    });
  }

  for (const s of catalog.schools) {
    if (!SLUG.test(s.slug || '')) {
      skip('school', s.slug);
      continue;
    }
    const items = catalog.products.filter((p) => p.school?.slug === s.slug);
    const meta = schoolMeta(s, items);
    pages.push({
      ...meta,
      url: absoluteUrl(meta.path),
      image: { url: absoluteUrl(OG_IMAGES.schools), width: 1200, height: 630, alt: `${s.name} uniforms` },
      jsonLd: [breadcrumbJsonLd([HOME_CRUMB, crumb('/school-uniforms'), [s.name, meta.path]])],
    });
  }

  for (const p of catalog.products) {
    if (!SLUG.test(p.slug || '')) {
      skip('product', p.slug);
      continue;
    }
    const meta = productMeta(p);
    const url = absoluteUrl(meta.path);
    const crumbs = [HOME_CRUMB, crumb('/products')];
    if (p.category) {
      crumbs.push([p.category, `/products?category=${encodeURIComponent(p.categorySlug || p.category)}`]);
    }
    crumbs.push([p.name, meta.path]);
    const price = Number(p.salePrice) > 0 && Number(p.salePrice) < Number(p.price) ? p.salePrice : p.price;
    pages.push({
      ...meta,
      url,
      ogType: 'product',
      image: productImage(p) || undefined,
      sitemapImage: p.images?.[0] ? absoluteAsset(p.images[0]) : null,
      extraMeta: [
        ['product:price:amount', Number(price).toFixed(2)],
        ['product:price:currency', 'INR'],
        ['product:availability', p.inStock ? 'in stock' : 'out of stock'],
        ['product:condition', 'new'],
      ],
      jsonLd: [productJsonLd(p, url), breadcrumbJsonLd(crumbs)],
    });
  }
  return pages;
}

/* ------------------------------------------------------------------ output */

function fileFor(pagePath) {
  const rel = pagePath === '/' ? '' : decodeURIComponent(pagePath).replace(/^\/+/, '');
  const file = path.join(DIST, rel, 'index.html');
  if (!file.startsWith(DIST + path.sep)) throw new Error(`refusing to write outside dist: ${pagePath}`);
  return file;
}

function sitemap(pages) {
  const urls = pages.map((p) => {
    const image = p.sitemapImage ? `\n    <image:image><image:loc>${escapeXml(p.sitemapImage)}</image:loc></image:image>` : '';
    return `  <url>\n    <loc>${escapeXml(p.url)}</loc>\n    <lastmod>${BUILD_DATE}</lastmod>${image}\n  </url>`;
  });
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
    `${urls.join('\n')}\n</urlset>\n`
  );
}

function robots() {
  // Sign-in pages stay crawlable so their "noindex" can be seen; pages behind the account are
  // simply not worth crawling.
  const disallow = PRIVATE_PATHS.filter((p) => !['/login', '/register', '/forgot-password'].includes(p));
  return [
    'User-agent: *',
    'Allow: /',
    ...disallow.map((p) => `Disallow: ${p}`),
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
  ].join('\n');
}

function warnDuplicates(pages) {
  for (const key of ['title', 'description', 'url']) {
    const seen = new Map();
    for (const p of pages) {
      if (seen.has(p[key])) log(`warning: duplicate ${key} on ${seen.get(p[key])} and ${p.path}: ${p[key]}`);
      else seen.set(p[key], p.path);
    }
  }
}

async function main() {
  const indexFile = path.join(DIST, 'index.html');
  if (!existsSync(indexFile)) throw new Error('dist/index.html not found: run `vite build` first');
  const template = await fs.readFile(indexFile, 'utf8');

  const catalog = await loadCatalog();
  log(
    `catalog from ${catalog.source}: ${catalog.products.length} products, ${catalog.schools.length} schools, ` +
      `${catalog.categories.length} categories`,
  );

  const pages = buildPages(catalog);
  warnDuplicates(pages);
  for (const page of pages) {
    const file = fileFor(page.path);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, applyHead(template, page));
  }

  // For hosts that serve 404.html for unknown paths (Render's build command copies index.html
  // over it, which is fine: a 404 response is never indexed and the app fixes the head).
  await fs.writeFile(
    path.join(DIST, '404.html'),
    applyHead(template, {
      title: `Page not found | ${SHORT_NAME}`,
      description: STATIC_PAGES['/'].description,
      noindex: true,
    }),
  );
  await fs.writeFile(path.join(DIST, 'sitemap.xml'), sitemap(pages));
  await fs.writeFile(path.join(DIST, 'robots.txt'), robots());
  log(`wrote ${pages.length} pages, sitemap.xml (${pages.length} URLs), robots.txt and 404.html`);
}

main().catch((err) => {
  // Never fail the deploy over SEO extras: the app itself is already built.
  console.error('[seo] prerender failed; the site is built without per-page files:', err);
});
