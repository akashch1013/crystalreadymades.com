import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { School } from '../../types';
import { SchoolCrest } from './SchoolCard';
import { FOCUS_RING, itemCount, schoolPath } from './schoolUtils';

/** A horizontally scrolling row of small logo cards for the other schools. Renders nothing if there are none. */
const OtherSchools: React.FC<{ schools: School[] }> = ({ schools }) => {
  if (schools.length === 0) return null;
  return (
    <section aria-labelledby="other-schools" className="mt-12 sm:mt-16">
      <div className="mb-3 flex items-end justify-between gap-4 sm:mb-4">
        <h2 id="other-schools" className="text-xl font-semibold tracking-tight text-text sm:text-2xl">
          Other <span className="text-brand">schools</span>
        </h2>
        <Link
          to="/school-uniforms"
          className={`inline-flex shrink-0 items-center gap-0.5 rounded-full text-sm font-medium text-brand hover:text-brand-strong ${FOCUS_RING}`}
        >
          See all schools
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 pt-1 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 sm:scroll-px-6 lg:scroll-px-8">
        {schools.map((s) => (
          <li key={s.id} className="w-40 shrink-0 snap-start sm:w-44">
            <Link
              to={schoolPath(s.slug)}
              className={`group card card-hover flex h-full flex-col items-center p-3 text-center hover:border-brand/40 ${FOCUS_RING}`}
            >
              <SchoolCrest school={s} decorative className="h-14 w-14" />
              <span className="mt-2 text-sm font-semibold leading-snug text-text line-clamp-2 group-hover:text-brand">
                {s.name}
              </span>
              <span className="mt-auto pt-1 text-xs text-muted">
                {[s.area, itemCount(s.productCount)].filter(Boolean).join(' • ')}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default OtherSchools;
