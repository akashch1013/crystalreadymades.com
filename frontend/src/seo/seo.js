// Page titles and descriptions for search engines and link previews.
//
// Plain JavaScript (typed by seo.d.ts) so the same text is used in two places:
//   - the app, through src/hooks/usePageMeta.ts, when the shopper moves between pages;
//   - scripts/prerender-seo.mjs, which writes a real HTML file for every public page at build time.
// Keep the two in step by changing the text here only.

export const SITE_URL = 'https://crystalreadymades.com';
export const SITE_NAME = 'Crystal Readymade Garments';
export const SHORT_NAME = 'Crystal Readymade';

/**
 * The shop's details for structured data (search engines' "business" panel). Keep them in step
 * with STORE in src/config.ts, which the pages show.
 */
export const BUSINESS = {
  telephone: '+91-91300-94080',
  email: 'support@crystalreadymades.com',
  streetAddress: 'Aurangapura Rd, Gulmandi, Aurangpura',
  locality: 'Chhatrapati Sambhajinagar',
  region: 'Maharashtra',
  postalCode: '431001',
  country: 'IN',
  mapsUrl: 'https://maps.app.goo.gl/udjoPGbFH8BR2yR89',
  foundingYear: '1998',
  logo: '/Logo/Hero_Logo.png',
};

/** Link-preview images (1200x630), made by seo/make_og_images.py. */
export const OG_IMAGES = {
  default: '/og/default.jpg',
  schools: '/og/school-uniforms.jpg',
};

export const ROBOTS_INDEX = 'index, follow, max-image-preview:large';
export const ROBOTS_NOINDEX = 'noindex, follow';

/** Paths that are private to a shopper (or the admin): never indexed. */
export const PRIVATE_PATHS = [
  '/account',
  '/admin',
  '/cart',
  '/checkout',
  '/forgot-password',
  '/login',
  '/notifications',
  '/orders',
  '/register',
  '/wishlist',
];

/** Fixed pages: title, description (150-160 characters) and the breadcrumb label. */
export const STATIC_PAGES = {
  '/': {
    title: 'Crystal Readymade Garments | Clothing & School Uniforms, Gulmandi',
    description:
      'Crystal Readymade Garments, Gulmandi, Chhatrapati Sambhajinagar: clothing for kids, babies and women, festive wear and school uniforms since 1998. Shop online.',
    label: 'Home',
  },
  '/products': {
    title: 'Shop Clothing & School Uniforms | Crystal Readymade',
    description:
      'Shop clothing for boys, girls, babies and women, festive wear and school uniforms from Crystal Readymade Garments, Gulmandi, Chhatrapati Sambhajinagar.',
    label: 'Products',
  },
  '/school-uniforms': {
    title: 'School Uniforms by School | Crystal Readymade, Chhatrapati Sambhajinagar',
    description:
      "Find your school's uniform at Crystal Readymade Garments, Gulmandi: shirts, trousers, skirts, sportswear and ties for schools in Chhatrapati Sambhajinagar.",
    label: 'School Uniforms',
  },
  '/our-story': {
    title: 'Our Story: Dressing Families Since 1998 | Crystal Readymade',
    description:
      'Since 1998, Crystal Readymade Garments in Gulmandi, Chhatrapati Sambhajinagar has dressed local families in everyday clothing, festive wear and school uniforms.',
    label: 'Our Story',
  },
  '/blog': {
    title: 'Blog: Style, Care & School Tips | Crystal Readymade',
    description:
      "Tips from Crystal Readymade Garments, Gulmandi, on building a school wardrobe, sizing uniforms for growing kids and caring for children's clothes so they last.",
    label: 'Blog',
  },
  '/faq': {
    title: 'FAQ: Delivery, Payments & Returns | Crystal Readymade',
    description:
      'Answers on delivery times, shipping across India, payments, returns and uniform alterations at Crystal Readymade Garments, Gulmandi, Chhatrapati Sambhajinagar.',
    label: 'FAQ',
  },
  '/terms': {
    title: 'Terms of Service | Crystal Readymade Garments',
    description:
      'The terms for shopping at crystalreadymades.com: accounts, orders, prices, payment, delivery, returns and your rights with Crystal Readymade Garments, Gulmandi.',
    label: 'Terms of Service',
  },
  '/privacy': {
    title: 'Privacy Policy | Crystal Readymade Garments',
    description:
      'How Crystal Readymade Garments, Gulmandi, Chhatrapati Sambhajinagar collects, uses, shares and protects your personal information when you shop on our website.',
    label: 'Privacy Policy',
  },
  '/refund': {
    title: 'Refund & Returns Policy | Crystal Readymade Garments',
    description:
      'Returns, exchanges and refunds at Crystal Readymade Garments: which items can be returned, how to start a return, and when the refund reaches your account.',
    label: 'Refund & Returns Policy',
  },
  '/shipping': {
    title: 'Shipping Policy | Crystal Readymade Garments',
    description:
      'How Crystal Readymade Garments, Gulmandi, Chhatrapati Sambhajinagar packs, dispatches and delivers orders across India, with processing times and tracking.',
    label: 'Shipping Policy',
  },
};

const MAX_DESCRIPTION = 160;
const STORE_PHRASES = [
  'From Crystal Readymade Garments, Gulmandi, Chhatrapati Sambhajinagar.',
  'At Crystal Readymade Garments, Chhatrapati Sambhajinagar.',
  'From Crystal Readymade, Gulmandi.',
];

const SHOP_PHRASES = ['Shop online or in store.', 'Shop online or visit our store.'];

const clean = (text) => String(text ?? '').replace(/\s+/g, ' ').trim();
const sentence = (text) => {
  const t = clean(text);
  return t && !/[.!?]$/.test(t) ? `${t}.` : t;
};

function truncate(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.–-]+$/, '')}…`;
}

/**
 * A meta description of at most 160 characters: as many whole sentences of `main` as fit, then
 * the combination of `extras` (each a list of alternative phrasings, in order) that brings it
 * closest to 160 characters. Extras keep their order; at most one phrasing of each is used, and
 * the first extra is always included when one of its phrasings fits.
 */
export function composeDescription(main, extras = []) {
  const sentences = clean(main).match(/[^.!?]+(?:[.!?]+|$)/g) ?? [];
  let base = '';
  for (const s of sentences.map(sentence).filter(Boolean)) {
    const next = base ? `${base} ${s}` : s;
    if (next.length > MAX_DESCRIPTION) break;
    base = next;
  }
  if (!base) base = truncate(sentence(main), MAX_DESCRIPTION);

  let best = '';
  const walk = (i, text) => {
    if (text.length > MAX_DESCRIPTION) return;
    if (text.length > best.length) best = text;
    if (i === extras.length) return;
    walk(i + 1, text);
    for (const option of extras[i]) {
      const phrase = sentence(option);
      if (phrase) walk(i + 1, `${text} ${phrase}`);
    }
  };
  // The first extra is the most useful one: always used when one of its phrasings fits.
  const firsts = (extras[0] ?? []).map(sentence).filter((p) => p && base.length + 1 + p.length <= MAX_DESCRIPTION);
  for (const start of firsts.length ? firsts.map((p) => `${base} ${p}`) : [base]) walk(1, start);
  return best;
}

/** "Sizes 2-3Y to 13-14Y." from a specifications object, or ''. */
function sizesPhrase(specifications) {
  const raw = specifications?.Sizes ?? specifications?.sizes;
  const sizes = clean(raw).split(',').map(clean).filter(Boolean);
  if (sizes.length === 0) return '';
  return sizes.length === 1 ? `Size ${sizes[0]}.` : `Sizes ${sizes[0]} to ${sizes[sizes.length - 1]}.`;
}

/** Turns a site path into the canonical absolute URL (no trailing slash except the home page). */
export function absoluteUrl(path = '/') {
  if (/^https?:\/\//i.test(path)) return path;
  const [pathname, query = ''] = String(path).split('?');
  const trimmed = pathname.replace(/\/+$/, '') || '/';
  return `${SITE_URL}${trimmed.startsWith('/') ? '' : '/'}${trimmed}${query ? `?${query}` : ''}`;
}

export function productPath(slug) {
  return `/product/${encodeURIComponent(slug)}`;
}

export function schoolPath(slug) {
  return `/school-uniforms/${encodeURIComponent(slug)}`;
}

export function categoryPath(slug) {
  return `/category/${encodeURIComponent(slug)}`;
}

export function productMeta(product) {
  return {
    title: `${clean(product.name)} | ${SHORT_NAME}`,
    description: composeDescription(product.description || product.name, [
      STORE_PHRASES,
      [sizesPhrase(product.specifications)],
      SHOP_PHRASES,
      ['Delivered across India.'],
    ]),
    path: productPath(product.slug),
  };
}

/** The item part of a school product's name: "Nath Valley School – Trousers" -> "trousers". */
function itemName(product, schoolName) {
  const name = clean(product.name);
  const item = name.startsWith(schoolName) ? name.slice(schoolName.length).replace(/^[\s–—-]+/, '') : name;
  return item.toLowerCase().replace(/\bt-shirt/g, 'T-shirt');
}

function listPhrase(items) {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** `products`: the school's uniform items (to list them), optional. */
export function schoolMeta(school, products = []) {
  const name = clean(school.name);
  const items = [...new Set(products.map((p) => itemName(p, name)).filter(Boolean))];
  const area = clean(school.area);
  return {
    title: `${name} Uniforms | ${SHORT_NAME}, Chhatrapati Sambhajinagar`,
    description: composeDescription(
      school.description ||
        `${name}${area ? ` (${area})` : ''} uniforms at Crystal Readymade, Gulmandi, Chhatrapati Sambhajinagar.`,
      [
        items.length
          ? [listPhrase(items), `${items.slice(0, 3).join(', ')} and more`, `${items.slice(0, 2).join(', ')} and more`].map(
              (list) => `Includes ${list}.`,
            )
          : [],
        ['In every size.'],
        SHOP_PHRASES,
      ],
    ),
    path: schoolPath(school.slug),
  };
}

export function categoryMeta(category) {
  const name = clean(category.name);
  return {
    title: `${name} | ${SITE_NAME}`,
    description: composeDescription(category.description || name, [
      STORE_PHRASES,
      SHOP_PHRASES,
      ['Delivered across India.'],
    ]),
    path: categoryPath(category.slug),
  };
}

/** Product listing filtered to one category: /products?category=<slug>. */
export function categoryListingMeta(category) {
  const meta = categoryMeta(category);
  return {
    ...meta,
    title: `Shop ${clean(category.name)} | ${SHORT_NAME}`,
    path: `/products?category=${encodeURIComponent(category.slug)}`,
  };
}

export function staticPageMeta(path) {
  const key = (String(path).split('?')[0].replace(/\/+$/, '') || '/');
  const page = STATIC_PAGES[key];
  return page ? { title: page.title, description: page.description, path: key } : null;
}
