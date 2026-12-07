// Types for seo.js (plain JS so the build's prerender script can import it too).

export interface PageMetaText {
  title: string;
  description: string;
  /** Site path the page is canonical at, e.g. "/product/boys-navy-pique-polo". */
  path: string;
}

export interface StaticPage {
  title: string;
  description: string;
  label: string;
}

export const SITE_URL: string;
export const SITE_NAME: string;
export const SHORT_NAME: string;
export const BUSINESS: {
  telephone: string;
  email: string;
  streetAddress: string;
  locality: string;
  region: string;
  postalCode: string;
  country: string;
  mapsUrl: string;
  foundingYear: string;
  logo: string;
};
export const OG_IMAGES: { default: string; schools: string };
export const ROBOTS_INDEX: string;
export const ROBOTS_NOINDEX: string;
export const PRIVATE_PATHS: string[];
export const STATIC_PAGES: Record<string, StaticPage>;

export function composeDescription(main: string, extras?: string[][]): string;
export function absoluteUrl(path?: string): string;
export function productPath(slug: string): string;
export function schoolPath(slug: string): string;
export function categoryPath(slug: string): string;

export function productMeta(product: {
  slug: string;
  name: string;
  description?: string | null;
  specifications?: Record<string, unknown> | null;
}): PageMetaText;

export function schoolMeta(
  school: { slug: string; name: string; area?: string | null; description?: string | null },
  products?: { name: string }[],
): PageMetaText;

export function categoryMeta(category: { slug: string; name: string; description?: string | null }): PageMetaText;
export function categoryListingMeta(category: { slug: string; name: string; description?: string | null }): PageMetaText;
export function staticPageMeta(path: string): PageMetaText | null;
