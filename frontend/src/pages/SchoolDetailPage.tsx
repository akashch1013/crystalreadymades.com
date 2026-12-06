import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import ProductCard from '../components/products/ProductCard';
import { SchoolCrest } from '../components/schools/SchoolCard';
import { fetchSchool, itemTypeLabel } from '../services/schools';
import { SchoolDetail } from '../types';
import { apiErrorMessage } from '../config';

const ALL = 'all';

const SchoolDetailPage: React.FC = () => {
  const { slug = '' } = useParams<{ slug: string }>();
  const [school, setSchool] = React.useState<SchoolDetail | null>(null);
  const [error, setError] = React.useState('');
  const [notFound, setNotFound] = React.useState(false);
  const [type, setType] = React.useState(ALL);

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

  React.useEffect(() => {
    if (school) document.title = `${school.name} Uniforms | Crystal Readymade Garments`;
  }, [school]);

  // Item-type chips, in the order the items are listed.
  const types = React.useMemo(() => {
    const seen = new Map<string, { label: string; count: number }>();
    for (const p of school?.products ?? []) {
      const key = p.categorySlug || p.category;
      const entry = seen.get(key) ?? { label: itemTypeLabel(p.categorySlug, p.category), count: 0 };
      entry.count += 1;
      seen.set(key, entry);
    }
    return Array.from(seen, ([key, v]) => ({ key, ...v }));
  }, [school]);

  const products = (school?.products ?? []).filter(
    (p) => type === ALL || (p.categorySlug || p.category) === type,
  );

  const backLink = (
    <Link
      to="/school-uniforms"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-brand transition-colors"
    >
      <ArrowLeft size={15} />
      All schools
    </Link>
  );

  if (notFound || error) {
    return (
      <div className="min-h-screen bg-bg">
        <div className="container mx-auto px-4 py-6 sm:py-10">
          {backLink}
          <div className="card mx-auto mt-8 max-w-md p-6 text-center" role="alert">
            <p className="font-medium text-text">{notFound ? 'School not found' : 'Something went wrong'}</p>
            <p className="mt-1 text-sm text-muted">
              {notFound ? 'We could not find that school. Please pick it from the list of schools.' : error}
            </p>
            {notFound ? (
              <Link to="/school-uniforms" className="btn btn-primary mt-4">See all schools</Link>
            ) : (
              <button type="button" onClick={load} className="btn btn-primary mt-4 gap-2">
                <RefreshCw size={15} />
                Try again
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className="container mx-auto px-4 py-6 sm:py-10">
        {backLink}

        {/* School header */}
        <div className="card mt-4 overflow-hidden">
          <span
            aria-hidden="true"
            className="block h-1.5 w-full"
            style={{ backgroundColor: school?.primaryColor || 'rgb(var(--surface-muted))' }}
          />
          <div className="flex items-center gap-4 p-4 sm:gap-6 sm:p-6">
            {school ? (
              <SchoolCrest school={school} className="h-16 w-16 sm:h-24 sm:w-24" />
            ) : (
              <div className="h-16 w-16 shrink-0 rounded-full bg-surface-muted animate-pulse sm:h-24 sm:w-24" />
            )}
            <div className="min-w-0">
              <p className="caption text-brand mb-1">School uniforms</p>
              {school ? (
                <>
                  <h1 className="text-xl sm:text-3xl font-semibold tracking-tight leading-tight text-text">{school.name}</h1>
                  <p className="mt-1 text-sm text-muted">
                    {[school.area, school.board].filter(Boolean).join(' • ')}
                    {' · '}
                    {school.productCount} {school.productCount === 1 ? 'item' : 'items'}
                  </p>
                </>
              ) : (
                <div className="animate-pulse">
                  <div className="h-6 w-56 max-w-full rounded bg-surface-muted" />
                  <div className="mt-2 h-4 w-40 rounded bg-surface-muted" />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Item type chips */}
        {types.length > 1 && (
          <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Filter by item type">
            {[{ key: ALL, label: 'All', count: school?.products.length ?? 0 }, ...types].map((t) => {
              const active = type === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setType(t.key)}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
                    active
                      ? 'border-brand bg-brand text-white'
                      : 'border-line bg-surface text-text hover:border-accent hover:bg-surface-muted'
                  }`}
                >
                  {t.label} <span className={active ? 'text-white/80' : 'text-muted'}>({t.count})</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Products */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {school === null
            ? Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="card overflow-hidden animate-pulse" aria-hidden="true">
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
          <p className="py-10 text-center text-muted">Uniform items for this school are coming soon.</p>
        )}

        <p className="mt-8 text-center text-xs sm:text-sm text-muted">
          Uniform patterns can change between school years. If you are unsure about a size or style, visit us at
          Gulmandi or message us before ordering.
        </p>
      </div>
    </div>
  );
};

export default SchoolDetailPage;
