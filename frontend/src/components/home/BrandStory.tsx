import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GraduationCap, Heart, MapPin, ShieldCheck, Sparkles, type LucideIcon } from 'lucide-react';
import { STORE } from '../../config';

/** Short, scannable reasons to love the store. Every line comes from the Our Story page. */
const HIGHLIGHTS: { Icon: LucideIcon; title: string; desc: string; to?: string }[] = [
  { Icon: ShieldCheck, title: 'Reliable quality', desc: 'Comfortable, durable fabrics' },
  { Icon: GraduationCap, title: 'School uniforms', desc: 'Shop by your school', to: '/school-uniforms' },
  { Icon: Heart, title: 'Family trust', desc: 'Honest recommendations' },
  { Icon: Sparkles, title: 'Every occasion', desc: 'Everyday, festive & school' },
];

/** Becomes true once the element scrolls into view (or straight away without IntersectionObserver). */
function useRevealOnce<T extends Element>() {
  const ref = React.useRef<T>(null);
  const [shown, setShown] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, shown };
}

/** Home page teaser for /our-story: one photo, one line of story, four highlights. */
const BrandStory: React.FC = () => {
  const { ref, shown } = useRevealOnce<HTMLDivElement>();
  // CSS-only fade/slide in; skipped entirely for people who prefer reduced motion.
  const reveal = (delay: string) =>
    `motion-safe:transition motion-safe:duration-700 motion-safe:ease-out ${delay} ${
      shown ? 'opacity-100 translate-y-0' : 'motion-safe:opacity-0 motion-safe:translate-y-4'
    }`;

  return (
    <section className="section section-muted overflow-hidden" aria-labelledby="brand-story-title">
      <div
        ref={ref}
        className="container mx-auto grid max-w-6xl items-center gap-9 md:grid-cols-2 md:gap-12 lg:gap-16"
      >
        {/* Photo with a soft pink frame and overlapping badges */}
        <div className={`relative mx-auto w-full max-w-xl ${reveal('')}`}>
          <div
            aria-hidden="true"
            className="absolute -right-3 -top-3 h-full w-full rounded-3xl bg-brand/10 sm:-right-4 sm:-top-4"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-brand/20 blur-3xl"
          />

          <div className="relative overflow-hidden rounded-3xl border border-line bg-surface shadow-soft">
            <img
              src="/images/hero/hero-everyday.webp"
              alt="Children's dresses, shirts and folded tees on a wooden clothes rack"
              width={1536}
              height={1024}
              loading="lazy"
              decoding="async"
              className="aspect-[4/3] w-full object-cover object-[78%_50%]"
            />
            <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-surface/90 px-3 py-1.5 text-xs font-medium text-text shadow-sm backdrop-blur sm:left-4 sm:top-4">
              <MapPin size={14} className="text-brand" aria-hidden="true" />
              Gulmandi, Chhatrapati Sambhajinagar
            </span>
          </div>

          <div className="card absolute -bottom-5 left-4 flex items-center gap-3 px-4 py-3 shadow-soft sm:left-6 md:-left-5">
            <div className="rounded-xl bg-brand/10 p-2 text-brand">
              <Heart size={18} aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <p className="text-lg font-semibold text-brand">Since 1998</p>
              <p className="text-xs text-muted">Dressing generations</p>
            </div>
          </div>
        </div>

        {/* Story */}
        <div className={`pt-2 md:pt-0 ${reveal('motion-safe:delay-150')}`}>
          <p className="caption mb-3 font-semibold text-brand">Our Story</p>
          <h2 id="brand-story-title" className="h2 mb-4 max-w-md">
            Clothes that become childhood <span className="text-brand">memories</span>.
          </h2>
          <p className="mb-5 max-w-lg text-sm leading-6 text-muted sm:mb-6 sm:text-base sm:leading-7">
            Since 1998, Crystal has grown alongside generations of young learners and dreamers, from school
            uniforms worn with pride to outfits for celebrations and everyday adventures. Every piece is
            comfortable, durable and thoughtfully made.
          </p>

          <ul className="mb-6 grid grid-cols-2 gap-2 sm:mb-7 sm:gap-3">
            {HIGHLIGHTS.map(({ Icon, title, desc, to }) => {
              const body = (
                <>
                  <span className="shrink-0 rounded-xl bg-brand/10 p-1.5 text-brand sm:p-2">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 leading-tight">
                    <span className="block text-[13px] font-semibold text-text sm:text-sm">{title}</span>
                    <span className="mt-0.5 hidden text-xs text-muted sm:block">{desc}</span>
                  </span>
                </>
              );
              const box =
                'flex h-full items-center gap-2 rounded-2xl border border-line bg-surface px-2.5 py-2 sm:gap-3 sm:px-4 sm:py-3';
              return (
                <li key={title}>
                  {to ? (
                    <Link to={to} className={`${box} transition-colors hover:border-brand/40 hover:shadow-soft`}>
                      {body}
                    </Link>
                  ) : (
                    <div className={box}>{body}</div>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              to="/our-story"
              className="btn btn-secondary gap-2 border-brand/40 text-brand hover:border-brand hover:bg-brand/5"
            >
              Read our story
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <a
              href={STORE.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-semibold text-text transition-colors hover:text-brand"
            >
              <MapPin size={16} className="text-brand" aria-hidden="true" />
              Visit the store
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default BrandStory;
