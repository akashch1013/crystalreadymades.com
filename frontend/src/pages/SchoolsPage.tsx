import React from 'react';
import { MessageCircle, RefreshCw, Search, SearchX, X } from 'lucide-react';
import SchoolCard, { SchoolCardSkeleton } from '../components/schools/SchoolCard';
import SchoolHelpBox from '../components/schools/SchoolHelpBox';
import { FOCUS_RING, whatsappWith } from '../components/schools/schoolUtils';
import ShopByItem from '../components/schools/ShopByItem';
import { fetchSchools } from '../services/schools';
import { School } from '../types';
import { apiErrorMessage } from '../config';
import { useStaticPageMeta } from '../hooks/usePageMeta';

const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

/** Every word typed must appear somewhere in the school's name, area or board. */
function matches(school: School, query: string): boolean {
  const haystack = normalize(`${school.name} ${school.area} ${school.board}`);
  return normalize(query)
    .split(' ')
    .every((word) => haystack.includes(word));
}

const SchoolsPage: React.FC = () => {
  const [schools, setSchools] = React.useState<School[] | null>(null);
  const [error, setError] = React.useState('');
  const [query, setQuery] = React.useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);

  const load = React.useCallback(() => {
    setError('');
    setSchools(null);
    fetchSchools()
      .then(setSchools)
      .catch((err) => setError(apiErrorMessage(err, 'We could not load the schools right now. Please try again.')));
  }, []);

  useStaticPageMeta('/school-uniforms');

  React.useEffect(() => {
    load();
  }, [load]);

  const searching = query.trim() !== '';
  const visible = React.useMemo(
    () => (schools && searching ? schools.filter((s) => matches(s, query)) : schools),
    [schools, query, searching],
  );

  const clear = () => {
    setQuery('');
    inputRef.current?.focus();
  };

  const count = schools?.length ?? 0;
  const status =
    schools === null || error
      ? ''
      : searching
        ? `${visible?.length ?? 0} of ${count} ${count === 1 ? 'school' : 'schools'}`
        : `${count} ${count === 1 ? 'school' : 'schools'}`;

  return (
    <div className="min-h-screen bg-bg">
      {/* Hero: text and search on the left over the cream background; on md+ the photo sits in a
          right-hand panel at its own 3:2 shape with a short fade into the text side (as on the home
          hero). On phones the photo is a short rounded strip above the text. */}
      <section className="relative overflow-hidden border-b border-line bg-bg">
        <div className="container mx-auto pb-6 pt-4 sm:pb-8 sm:pt-6 md:flex md:min-h-[340px] md:items-center md:py-12 lg:min-h-[400px]">
          <div className="relative mb-4 aspect-[12/5] overflow-hidden rounded-2xl sm:mb-6 sm:aspect-[2/1] md:absolute md:inset-y-0 md:right-0 md:mb-0 md:aspect-[3/2] md:max-w-[56%] md:rounded-none lg:max-w-[60%]">
            <img
              src="/images/hero/hero-school.webp"
              alt="School shirts, trousers, a pleated skirt, tie, shoes and a school bag laid out on a table"
              width={1536}
              height={1024}
              decoding="async"
              className="h-full w-full object-cover object-[85%_65%] md:object-[85%_70%]"
            />
            <div aria-hidden="true" className="absolute inset-y-0 left-0 hidden w-1/4 bg-gradient-to-r from-bg to-transparent md:block" />
          </div>

          <div className="relative w-full md:max-w-[min(32rem,42vw)]">
            <p className="caption mb-2 font-semibold text-brand md:mb-3">School Uniforms</p>
            <h1 className="h1 text-text md:text-[2.75rem] lg:text-5xl">
              Find your school&apos;s <span className="text-brand">uniform</span>
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted sm:text-base md:mt-4 md:text-lg md:leading-7">
              Shirts, bottoms, sportswear and accessories for {count > 0 ? `${count} schools` : 'local schools'} — in
              every size at our Gulmandi store.
            </p>

            <form role="search" className="relative mt-4 md:mt-6" onSubmit={(e) => e.preventDefault()}>
              <label htmlFor="school-search" className="sr-only">
                Search your school
              </label>
              <Search
                size={18}
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                ref={inputRef}
                id="school-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && query) {
                    e.preventDefault();
                    setQuery('');
                  }
                }}
                placeholder="Search your school"
                autoComplete="off"
                enterKeyHint="search"
                aria-controls="school-list"
                className="input rounded-full py-3 pl-11 pr-12 focus:outline-none text-base shadow-sm sm:text-sm [&::-webkit-search-cancel-button]:appearance-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={clear}
                  aria-label="Clear search"
                  className={`absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-2 text-muted transition-colors hover:bg-surface-muted hover:text-brand ${FOCUS_RING}`}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </form>
          </div>
        </div>
      </section>

      {/* School list */}
      <section aria-labelledby="school-list-title" className="container mx-auto pb-8 pt-5 sm:py-10">
        <div className="mb-3 flex items-baseline justify-between gap-3 sm:mb-4">
          <h2 id="school-list-title" className="text-lg font-semibold tracking-tight text-text sm:text-xl">
            {searching ? 'Matching schools' : 'Pick your school'}
          </h2>
          <p className="shrink-0 text-sm text-muted" aria-live="polite">
            {status}
          </p>
        </div>

        {error ? (
          <div className="card mx-auto max-w-md p-6 text-center" role="alert">
            <p className="font-medium text-text">Something went wrong</p>
            <p className="mt-1 text-sm text-muted">{error}</p>
            <button type="button" onClick={load} className="btn btn-primary mt-4 gap-2">
              <RefreshCw size={15} aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : visible !== null && visible.length === 0 ? (
          searching ? (
            <div className="card flex flex-col items-center px-5 py-8 text-center sm:py-10">
              <span className="rounded-2xl bg-brand/10 p-3 text-brand" aria-hidden="true">
                <SearchX size={24} />
              </span>
              <p className="mt-3 break-words font-semibold text-text">
                No school matches &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="mt-1 max-w-sm text-sm text-muted">
                Check the spelling, or message us the school&apos;s name and we&apos;ll tell you what we have.
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <a
                  href={whatsappWith(`Hi, do you have uniforms for ${query.trim()}?`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary gap-2 px-5 py-2.5"
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  Ask on WhatsApp
                </a>
                <button type="button" onClick={clear} className="btn btn-secondary px-5 py-2.5">
                  Clear search
                </button>
              </div>
            </div>
          ) : (
            <p className="py-10 text-center text-muted">No schools listed yet. Please check back soon.</p>
          )
        ) : (
          <ul id="school-list" className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
            {visible === null
              ? Array.from({ length: 6 }, (_, i) => (
                  <li key={i}>
                    <SchoolCardSkeleton />
                  </li>
                ))
              : visible.map((school) => (
                  <li key={school.id}>
                    <SchoolCard school={school} />
                  </li>
                ))}
          </ul>
        )}
      </section>

      <ShopByItem />

      <div className="container mx-auto py-10 sm:py-14">
        <SchoolHelpBox />
      </div>
    </div>
  );
};

export default SchoolsPage;
