import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ROBOTS_INDEX, ROBOTS_NOINDEX, SHORT_NAME, absoluteUrl, staticPageMeta } from '../seo/seo';

export interface PageMeta {
  /** Full <title>. Leave out to keep the current one (e.g. a parent page that only marks noindex). */
  title?: string;
  description?: string;
  /** Path the page is canonical at; defaults to the current pathname. */
  path?: string;
  /** Private or empty pages: keep them out of search results. */
  noindex?: boolean;
}

function setMeta(attribute: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attribute, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function setCanonical(href: string | null) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!href) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

/**
 * Keeps the document head in step with the page as the shopper moves around the app: title,
 * description, canonical link, robots and the link-preview text. The build writes the same values
 * into each page's HTML file (scripts/prerender-seo.mjs); both take their text from src/seo/seo.js.
 * Pass null while the page's data is still loading, to leave the head as it is.
 */
export function usePageMeta(meta: PageMeta | null | undefined): void {
  const { pathname } = useLocation();
  const title = meta?.title;
  const description = meta?.description;
  const path = meta?.path;
  const noindex = meta?.noindex ?? false;
  const active = Boolean(meta);

  useEffect(() => {
    if (!active) return;
    if (title) {
      document.title = title;
      setMeta('property', 'og:title', title);
      setMeta('name', 'twitter:title', title);
    }
    if (description) {
      setMeta('name', 'description', description);
      setMeta('property', 'og:description', description);
      setMeta('name', 'twitter:description', description);
    }
    setMeta('name', 'robots', noindex ? ROBOTS_NOINDEX : ROBOTS_INDEX);
    const url = noindex ? null : absoluteUrl(path ?? pathname);
    setCanonical(url);
    if (url) setMeta('property', 'og:url', url);
  }, [active, title, description, path, noindex, pathname]);
}

/** Head for one of the fixed pages listed in src/seo/seo.js (home, FAQ, policies ...). */
export function useStaticPageMeta(path: string): void {
  usePageMeta(staticPageMeta(path));
}

/** Head for a private page (cart, account, orders ...): "<label> | Crystal Readymade", not indexed. */
export function usePrivatePageMeta(label?: string): void {
  usePageMeta({ title: label ? `${label} | ${SHORT_NAME}` : undefined, noindex: true });
}
