import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { STORE } from '../../config';
import { usePageMeta } from '../../hooks/usePageMeta';
import { staticPageMeta } from '../../seo/seo';

/**
 * Shared layout for the legal pages (Terms, Privacy, Refund, Shipping).
 * Takes the FAQ page's look (muted header band, brand caption, white cards on cream)
 * but keeps the type small and the structure formal: numbered sections and clauses,
 * a table of contents (sticky sidebar on desktop, collapsible on mobile).
 */

export interface LegalSection {
  id: string;
  title: string;
  /** Free-form content; rendered under the heading. */
  body?: React.ReactNode;
  /** Numbered sub-clauses, rendered as 1.1, 1.2 ... after `body`. */
  clauses?: React.ReactNode[];
}

interface LegalDocumentProps {
  eyebrow: string;
  /** Title, e.g. "Terms of" ... */
  title: string;
  /** ... and the part shown in the brand colour, e.g. "Service". */
  highlight?: string;
  intro: React.ReactNode;
  lastUpdated: string;
  sections: LegalSection[];
}

const RELATED = [
  { to: '/terms', label: 'Terms of Service' },
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/refund', label: 'Refund Policy' },
  { to: '/shipping', label: 'Shipping Policy' },
  { to: '/faq', label: 'FAQ' },
];

// Clears the sticky header: taller on phones (it carries the search bar).
const SCROLL_MARGIN = 'scroll-mt-40 md:scroll-mt-36';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Inline link styled for running legal text. */
export const LegalLink: React.FC<{ to: string; children: React.ReactNode }> = ({ to, children }) =>
  to.startsWith('/') ? (
    <Link to={to} className="font-medium text-brand underline-offset-2 hover:underline">
      {children}
    </Link>
  ) : (
    <a href={to} className="font-medium text-brand underline-offset-2 hover:underline">
      {children}
    </a>
  );

/** Bulleted, or with `ordered`, (a) (b) (c) list. */
export const LegalList: React.FC<{ items: React.ReactNode[]; ordered?: boolean }> = ({ items, ordered }) =>
  ordered ? (
    <ol className="space-y-1.5">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2">
          <span className="shrink-0 text-muted">({String.fromCharCode(97 + i)})</span>
          <span>{item}</span>
        </li>
      ))}
    </ol>
  ) : (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-brand">
      {items.map((item, i) => (
        <li key={i} className="pl-1">
          {item}
        </li>
      ))}
    </ul>
  );

/** A bold lead-in for list items and clauses: "Timeframe." */
export const Term: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="font-semibold text-text">{children}</span>
);

/** The store's contact details as a compact definition list. */
export const LegalContactDetails: React.FC = () => (
  <dl className="grid gap-x-6 gap-y-2 rounded-xl border border-line bg-surface-muted/60 p-4 sm:grid-cols-[8rem_minmax(0,1fr)]">
    <dt className="font-medium text-text">Business</dt>
    <dd>{STORE.name}</dd>
    <dt className="font-medium text-text">Address</dt>
    <dd>
      <a href={STORE.mapsUrl} target="_blank" rel="noreferrer" className="hover:text-brand">
        {STORE.address}
      </a>
    </dd>
    <dt className="font-medium text-text">Email</dt>
    <dd>
      <a href={`mailto:${STORE.email}`} className="break-all text-brand hover:underline">
        {STORE.email}
      </a>
    </dd>
    <dt className="font-medium text-text">Phone / WhatsApp</dt>
    <dd>
      <a href={STORE.phoneHref} className="text-brand hover:underline">
        {STORE.phoneDisplay}
      </a>
      <span className="text-muted"> · </span>
      <a href={STORE.whatsappUrl} target="_blank" rel="noreferrer" className="text-brand hover:underline">
        WhatsApp
      </a>
    </dd>
  </dl>
);

const LegalDocument: React.FC<LegalDocumentProps> = ({ eyebrow, title, highlight, intro, lastUpdated, sections }) => {
  const { pathname, hash } = useLocation();
  const [activeId, setActiveId] = useState<string>(sections[0]?.id ?? '');
  const [tocOpen, setTocOpen] = useState(false);

  // Title and description come from src/seo/seo.js (the build writes the same into the page's HTML).
  usePageMeta(staticPageMeta(pathname) ?? { title: `${title}${highlight ? ` ${highlight}` : ''} | ${STORE.name}` });

  // Deep links (/terms#governing-law): wait a frame so the route's scroll-to-top runs first.
  useEffect(() => {
    if (!hash) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [hash]);

  // Highlight the section being read in the sidebar.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) setActiveId(visible[0].target.id);
      },
      { rootMargin: '-120px 0px -70% 0px' },
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [sections]);

  const goTo = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    setTocOpen(false);
    // Let the mobile contents block collapse first so the target doesn't move mid-scroll.
    requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      window.history.replaceState(window.history.state, '', `#${id}`);
      setActiveId(id);
    });
  };

  const toc = (variant: 'sidebar' | 'inline') => (
    <ol className={variant === 'sidebar' ? 'space-y-0.5 border-l border-line' : 'grid gap-x-6 gap-y-1 sm:grid-cols-2'}>
      {sections.map((s, i) => {
        const active = variant === 'sidebar' && activeId === s.id;
        return (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              onClick={(e) => goTo(e, s.id)}
              aria-current={active ? 'location' : undefined}
              className={
                variant === 'sidebar'
                  ? `-ml-px flex gap-2 border-l py-1 pl-3 text-[13px] leading-snug transition-colors ${
                      active ? 'border-brand font-medium text-brand' : 'border-transparent text-muted hover:text-text'
                    }`
                  : 'flex gap-2 py-1 text-sm leading-snug text-muted hover:text-brand'
              }
            >
              <span className="w-5 shrink-0 tabular-nums">{i + 1}.</span>
              <span>{s.title}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );

  return (
    <div className="page">
      {/* Header band, as on the FAQ page but compact */}
      <section className="section-muted border-b border-line">
        <div className="container mx-auto max-w-7xl py-8 sm:py-14">
          <p className="caption mb-3 text-brand">{eyebrow}</p>
          <h1 className="text-2xl font-semibold leading-tight tracking-tight text-text sm:text-3xl">
            {title} {highlight && <span className="text-brand">{highlight}</span>}
          </h1>
          <div className="mt-3 max-w-[72ch] text-sm leading-relaxed text-muted sm:text-[15px]">{intro}</div>
          <p className="mt-4 text-xs text-muted">
            <span className="font-semibold text-text">Last updated:</span> {lastUpdated}
          </p>
        </div>
      </section>

      <div className="container mx-auto max-w-7xl py-8 sm:py-12">
        <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 xl:gap-14">
          {/* Desktop: sticky contents */}
          <aside className="hidden lg:block">
            <nav aria-label="Contents" className="sticky top-32 max-h-[calc(100vh-9.5rem)] overflow-y-auto pb-4 pr-2">
              <p className="caption mb-3">Contents</p>
              {toc('sidebar')}
            </nav>
          </aside>

          <div className="min-w-0">
            {/* Mobile/tablet: collapsible contents, styled like the FAQ items */}
            <details
              className="group card mb-6 lg:hidden"
              open={tocOpen}
              onToggle={(e) => setTocOpen((e.currentTarget as HTMLDetailsElement).open)}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 [&::-webkit-details-marker]:hidden">
                <span className="text-sm font-semibold text-text">
                  Contents <span className="font-normal text-muted">· {sections.length} sections</span>
                </span>
                <ChevronDown size={18} className="shrink-0 text-brand transition-transform group-open:rotate-180" />
              </summary>
              <nav aria-label="Contents" className="border-t border-line px-5 py-3">
                {toc('inline')}
              </nav>
            </details>

            <article className="card px-5 py-6 sm:px-10 sm:py-10">
              {sections.map((s, i) => {
                const n = i + 1;
                return (
                  <section
                    key={s.id}
                    id={s.id}
                    aria-labelledby={`${s.id}-title`}
                    className={`${SCROLL_MARGIN} ${i > 0 ? 'mt-7 border-t border-line pt-7' : ''}`}
                  >
                    <h2 id={`${s.id}-title`} className="flex gap-2 text-base font-semibold leading-snug text-text">
                      <span className="w-6 shrink-0 tabular-nums text-brand">{n}.</span>
                      <span>{s.title}</span>
                    </h2>
                    <div className="mt-3 max-w-[72ch] space-y-3 text-sm leading-relaxed text-text/80 sm:text-[15px] sm:pl-8">
                      {s.body}
                      {s.clauses && (
                        <ol className="space-y-3">
                          {s.clauses.map((clause, j) => (
                            <li key={j} className="flex gap-2 sm:gap-3">
                              <span className="w-7 shrink-0 font-medium tabular-nums text-muted sm:w-8">
                                {n}.{j + 1}
                              </span>
                              <div className="min-w-0 flex-1 space-y-2">{clause}</div>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  </section>
                );
              })}
            </article>

            {/* Related documents, in the FAQ's support-box style */}
            <nav
              aria-label="Related policies"
              className="mt-6 rounded-2xl border border-brand/20 bg-surface-muted px-5 py-4 text-sm"
            >
              <span className="mr-2 font-semibold text-text">Related:</span>
              {RELATED.filter((r) => r.to !== pathname).map((r, i) => (
                <React.Fragment key={r.to}>
                  {i > 0 && <span className="mx-2 text-line">|</span>}
                  <Link to={r.to} className="text-muted transition-colors hover:text-brand">
                    {r.label}
                  </Link>
                </React.Fragment>
              ))}
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LegalDocument;
