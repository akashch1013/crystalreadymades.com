import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, GraduationCap } from 'lucide-react';
import { School } from '../../types';
import { FOCUS_RING, itemCount, schoolMeta, schoolPath } from './schoolUtils';

/**
 * The school's logo on a white rounded tile. Logos are the schools' real marks in all shapes and
 * colours, so they are only ever contained (never cropped or recoloured); the tile keeps rows even.
 * Without a logo (or if it fails to load) a cap badge on the school's colour stands in.
 */
export const SchoolCrest: React.FC<{
  school: Pick<School, 'name' | 'logo' | 'primaryColor'>;
  /** Size classes for the tile. */
  className?: string;
  /** Decorative when the school's name is written right next to it. */
  decorative?: boolean;
}> = ({ school, className = 'h-14 w-14 sm:h-16 sm:w-16', decorative = false }) => {
  const [failed, setFailed] = React.useState(false);
  if (school.logo && !failed) {
    return (
      <span
        className={`${className} inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-white p-1.5`}
      >
        <img
          src={school.logo}
          alt={decorative ? '' : `${school.name} logo`}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${className} inline-flex shrink-0 items-center justify-center rounded-xl text-white`}
      style={{ backgroundColor: school.primaryColor || 'rgb(var(--brand))' }}
    >
      <GraduationCap className="h-1/2 w-1/2" />
    </span>
  );
};

/** One school in the list: logo tile, name, area and board, item count. The whole card is the link. */
const SchoolCard: React.FC<{ school: School }> = ({ school }) => (
  <Link
    to={schoolPath(school.slug)}
    className={`group card card-hover relative flex h-full items-center gap-3 overflow-hidden p-3 pl-4 sm:gap-4 sm:p-4 sm:pl-5 hover:border-brand/40 ${FOCUS_RING}`}
  >
    {/* A thin edge in the school's own colour: just enough to tell the rows apart at a glance. */}
    <span
      aria-hidden="true"
      className="absolute inset-y-0 left-0 w-1"
      style={{ backgroundColor: school.primaryColor || 'rgb(var(--accent))' }}
    />
    <SchoolCrest school={school} decorative />
    <span className="min-w-0 flex-1">
      <span className="block text-[15px] font-semibold leading-snug text-text line-clamp-2 transition-colors group-hover:text-brand sm:text-base">
        {school.name}
      </span>
      {schoolMeta(school) && (
        <span className="mt-0.5 block truncate text-xs leading-5 text-muted sm:text-sm">{schoolMeta(school)}</span>
      )}
      <span className="mt-1 inline-flex items-center rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-semibold leading-4 text-brand sm:text-xs">
        {itemCount(school.productCount)}
      </span>
    </span>
    <ChevronRight
      size={18}
      aria-hidden="true"
      className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
    />
  </Link>
);

export const SchoolCardSkeleton: React.FC = () => (
  <div className="card flex items-center gap-3 p-3 pl-4 sm:gap-4 sm:p-4 sm:pl-5" aria-hidden="true">
    <div className="h-14 w-14 shrink-0 animate-pulse rounded-xl bg-surface-muted sm:h-16 sm:w-16" />
    <div className="min-w-0 flex-1 animate-pulse">
      <div className="h-4 w-4/5 rounded bg-surface-muted" />
      <div className="mt-2 h-3 w-1/2 rounded bg-surface-muted" />
      <div className="mt-2 h-4 w-14 rounded-full bg-surface-muted" />
    </div>
  </div>
);

export default SchoolCard;
