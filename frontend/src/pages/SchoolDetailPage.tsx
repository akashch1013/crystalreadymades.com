import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, MessageCircle, RefreshCw, SearchX } from 'lucide-react';
import ProductCard from '../components/products/ProductCard';
import { SchoolCrest } from '../components/schools/SchoolCard';
import OtherSchools from '../components/schools/OtherSchools';
import { FOCUS_RING, itemCount, schoolMeta, whatsappWith } from '../components/schools/schoolUtils';
import { fetchSchool, fetchSchools, itemTypeLabel } from '../services/schools';
import { School, SchoolDetail } from '../types';
import { apiErrorMessage } from '../config';
import { usePageMeta } from '../hooks/usePageMeta';
import { SHORT_NAME, schoolMeta as schoolPageMeta } from '../seo/seo';

const ALL = 'all';

/** Chip order: the way a uniform is usually bought. Any other item types follow. */
const TYPE_ORDER = ['school-shirts', 'school-bottoms', 'school-sportswear', 'school-accessories'];
const typeRank = (key: string) => {
  const i = TYPE_ORDER.indexOf(key);
  return i === -1 ? TYPE_ORDER.length : i;
};

/** The school's colour as a faint tint (8% opacity) for the header band, if it is a plain #rrggbb. */
const tint = (color?: string) => (color && /^#[0-9a-f]{6}$/i.test(color) ? `${color}14` : 'transparent');

const BackLink: React.FC = () => (
  <Link
    to="/school-uniforms"
    className={`-ml-1 inline-flex items-center gap-0.5 whitespace-nowrap rounded-full py-1 pl-0.5 pr-2 text-sm font-medium text-muted transition-colors hover:text-brand ${FOCUS_RING}`}
  >
    <ChevronLeft size={17} aria-hidden="true" />
    All schools
  </Link>
);

const SchoolDetailPage: React.FC = () => {
  const { slug = '' } = useParams<{ slug: string }>();
  const [school, setSchool] = React.useState<SchoolDetail | null>(null);
  const [others, setOthers] = React.useState<School[]>([]);
  const [error, setError] = React.useState('');
  const [notFound, setNotFound] = React.useState(false);
  const [type, setType] = React.useState(ALL);
  const barRef = React.useRef<HTMLDivElement>(null);
  const gridRef = React.useRef<HTMLDivElement>(null);

  const load = React.useCallback(() => {
    setError('');
    setNotFound(false);
    setSchool(null);
    setType(ALL);
    fetchSchool(slug)
      .then(setSchool)
      .catch((err) => {
        if (err?.response?.status === 404) setNotFound(true);
        else setError(apiErrorMessage(err, 'We could not load this school right now. Please try again.'));
      });
  }, [slug]);

  React.useEffect(() => {
    load();
  }, [load]);

  // The "Other schools" row is a nice-to-have: if the list fails to load it is simply left out.
  React.useEffect(() => {
    let alive = true;
    fetchSchools()
      .then((list) => alive && setOthers(list))
      .catch(() => alive && setOthers([]));
    return () => {
      alive = false;
    };
  }, []);

  usePageMeta(
    school
      ? schoolPageMeta(school, school.products)
      : notFound
        ? { title: `School not found | ${SHORT_NAME}`, noindex: true }
        : null,
  );

  // Item-type chips with counts, only for types this school has.
  const types = React.useMemo(() => {
    const seen = new Map<string, { label: string; count: number }>();
    for (const p of school?.products ?? []) {
      const key = p.categorySlug || p.category;
      const entry = seen.get(key) ?? { label: itemTypeLabel(p.categorySlug, p.category), count: 0 };
      entry.count += 1;
      seen.set(key, entry);
    }
    return Array.from(seen, ([key, v]) => ({ key, ...v })).sort((a, b) => typeRank(a.key) - typeRank(b.key));
  }, [school]);

  const products = (school?.products ?? []).filter(
    (p) => type === ALL || (p.categorySlug || p.category) === type,
  );

  const pickType = (key: string) => {
    setType(key);
    // If the list has been scrolled under the sticky chips, bring its top back into view.
    const bar = barRef.current;
    const grid = gridRef.current;
    if (!bar || !grid) return;
    const gap = grid.getBoundingClientRect().top - bar.getBoundingClientRect().bottom;
    if (gap < 0) {
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollBy({ top: gap - 16, behavior: smooth ? 'smooth' : 'auto' });
    }
  };

  const otherSchools = others.filter((s) => s.slug !== slug);

  if (notFound || error) {
    return (
      <div className="min-h-screen bg-bg">
        <div className="container mx-auto py-5 sm:py-8">
          <BackLink />
          <div className="card mx-auto mt-8 max-w-md p-6 text-center" role="alert">
            <span className="mx-auto inline-flex rounded-2xl bg-brand/10 p-3 text-brand" aria-hidden="true">
              {notFound ? <SearchX size={24} /> : <RefreshCw size={24} />}
            </span>
            <p className="mt-3 font-semibold text-text">{notFound ? 'School not found' : 'Something went wrong'}</p>
            <p className="mt-1 text-sm text-muted">
              {notFound ? 'We could not find that school. Please pick it from the list of schools.' : error}
            </p>
            {notFound ? (
              <Link to="/school-uniforms" className="btn btn-primary mt-4">
                See all schools
              </Link>
            ) : (
              <button type="button" onClick={load} className="btn btn-primary mt-4 gap-2">
                <RefreshCw size={15} aria-hidden="true" />
                Try again
              </button>
            )}
          </div>
          <OtherSchools schools={otherSchools} />
        </div>
      </div>
    );
  }

  const chips = [{ key: ALL, label: 'All', count: school?.products.length ?? 0 }, ...types];

  return (
    <div className="min-h-screen bg-bg">
      {/* Header band: cream, with the faintest wash of the school's colour towards the right. */}
      <section
        className="bg-bg"
        style={{ backgroundImage: `linear-gradient(100deg, transparent 45%, ${tint(school?.primaryColor)})` }}
      >
        <div className="container mx-auto pb-5 pt-3 sm:pb-8 sm:pt-5">
          <BackLink />
          <div className="mt-3 flex items-center gap-4 sm:mt-4 sm:gap-6">
            {school ? (
              <SchoolCrest school={school} className="h-20 w-20 shadow-sm sm:h-24 sm:w-24" />
            ) : (
              <div className="h-20 w-20 shrink-0 animate-pulse rounded-xl bg-surface-muted sm:h-24 sm:w-24" />
            )}
            <div className="min-w-0">
              <p className="caption mb-1 font-semibold text-brand">School uniforms</p>
              {school ? (
                <>
                  <h1 className="text-2xl font-semibold leading-tight tracking-tight text-text sm:text-3xl">
                    {school.name}
                  </h1>
                  <p className="mt-1 text-sm text-muted">
                    {[schoolMeta(school), itemCount(school.products.length)].filter(Boolean).join(' • ')}
                  </p>
                </>
              ) : (
                <div className="animate-pulse" aria-hidden="true">
                  <div className="h-7 w-56 max-w-full rounded bg-surface-muted" />
                  <div className="mt-2 h-4 w-40 rounded bg-surface-muted" />
                </div>
              )}
            </div>
          </div>
          {school && (
            <p className="mt-3 flex items-start gap-1.5 text-xs leading-5 text-muted sm:mt-4 sm:text-sm">
              <MessageCircle size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-brand sm:mt-[3px]" />
              <span>
                Uniform colours or patterns changed?{' '}
                <a
                  href={whatsappWith(`Hi, I have a question about the ${school.name} uniform.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded font-medium text-brand underline-offset-2 hover:text-brand-strong hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
                >
                  Ask us on WhatsApp
                </a>
              </span>
            </p>
          )}
        </div>
      </section>

      {/* Item-type chips: stick just below the site header (131px tall on phones with its search
          row, 81px from md up) and scroll sideways when they do not fit. */}
      {(school === null || types.length > 1) && (
        <div
          ref={barRef}
          className="sticky top-[131px] z-30 border-y border-line bg-bg/95 backdrop-blur supports-[backdrop-filter]:bg-bg/85 md:top-[114px]"
        >
          <nav aria-label="Filter by item type" className="container mx-auto">
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-2.5 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {school === null
                ? Array.from({ length: 4 }, (_, i) => (
                    <span key={i} aria-hidden="true" className="h-8 w-24 shrink-0 animate-pulse rounded-full bg-surface-muted" />
                  ))
                : chips.map((t) => {
                    const active = type === t.key;
                    return (
                      <button
                        key={t.key}
                        type="button"
                        aria-current={active ? 'true' : undefined}
                        onClick={() => pickType(t.key)}
                        className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${FOCUS_RING} ${
                          active
                            ? 'border-brand bg-brand text-white'
                            : 'border-line bg-surface text-text hover:border-brand/40 hover:text-brand'
                        }`}
                      >
                        {t.label}
                        <span
                          className={`rounded-full px-1.5 text-xs leading-5 ${
                            active ? 'bg-white/20 text-white' : 'bg-surface-muted text-muted'
                          }`}
                        >
                          {t.count}
                        </span>
                      </button>
                    );
                  })}
            </div>
          </nav>
        </div>
      )}

      <div className="container mx-auto pb-12 pt-5 sm:pb-16 sm:pt-8">
        {/* Products */}
        <div ref={gridRef} className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {school === null
            ? Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="card animate-pulse overflow-hidden" aria-hidden="true">
                  <div className="aspect-square bg-surface-muted" />
                  <div className="space-y-2 p-3">
                    <div className="h-4 w-4/5 rounded bg-surface-muted" />
                    <div className="h-4 w-1/3 rounded bg-surface-muted" />
                  </div>
                </div>
              ))
            : products.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>

        {school !== null && school.products.length === 0 && (
          <div className="card mx-auto max-w-md px-5 py-8 text-center">
            <p className="font-semibold text-text">Uniform items for this school are coming soon</p>
            <p className="mt-1 text-sm text-muted">Message us and we&apos;ll tell you what we have in store today.</p>
            <a
              href={whatsappWith(`Hi, do you have uniforms for ${school.name}?`)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary mt-4 gap-2 px-5 py-2.5"
            >
              <MessageCircle size={16} aria-hidden="true" />
              WhatsApp us
            </a>
          </div>
        )}

        {school !== null && <OtherSchools schools={otherSchools} />}
      </div>
    </div>
  );
};

export default SchoolDetailPage;
