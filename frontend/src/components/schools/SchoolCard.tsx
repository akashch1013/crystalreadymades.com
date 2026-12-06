import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, GraduationCap } from 'lucide-react';
import { School } from '../../types';

/**
 * The school's logo on a white rounded tile (logos come in all shapes and colours, so the tile keeps
 * cards uniform), or a cap badge on the school's colour when there is no image or it fails to load.
 */
export const SchoolCrest: React.FC<{ school: Pick<School, 'name' | 'logo' | 'primaryColor'>; className?: string }> = ({
  school,
  className = 'h-16 w-16 sm:h-20 sm:w-20',
}) => {
  const [failed, setFailed] = React.useState(false);
  if (school.logo && !failed) {
    return (
      <span
        className={`${className} shrink-0 inline-flex items-center justify-center overflow-hidden rounded-2xl border border-line bg-white p-1.5 sm:p-2`}
      >
        <img
          src={school.logo}
          alt={`${school.name} logo`}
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
      className={`${className} shrink-0 inline-flex items-center justify-center rounded-2xl text-white`}
      style={{ backgroundColor: school.primaryColor || 'rgb(var(--brand))' }}
    >
      <GraduationCap className="h-1/2 w-1/2" />
    </span>
  );
};

const SchoolCard: React.FC<{ school: School }> = ({ school }) => (
  <Link
    to={`/school-uniforms/${encodeURIComponent(school.slug)}`}
    className="group relative flex h-full flex-col overflow-hidden card card-hover"
  >
    <span
      aria-hidden="true"
      className="h-1.5 w-full"
      style={{ backgroundColor: school.primaryColor || 'rgb(var(--brand))' }}
    />
    <div className="flex flex-1 flex-col items-center px-3 pb-3 pt-4 text-center sm:px-5 sm:pb-5 sm:pt-6">
      <SchoolCrest school={school} />
      <h3 className="mt-3 text-sm font-semibold leading-snug text-text line-clamp-2 transition-colors group-hover:text-brand sm:text-base">
        {school.name}
      </h3>
      <p className="mt-1 mb-3 text-xs leading-5 text-muted sm:text-sm">
        {[school.area, school.board].filter(Boolean).join(' • ')}
      </p>
      <div className="mt-auto flex w-full items-center justify-between border-t border-line pt-2.5 sm:pt-3">
        <span className="text-xs font-medium text-text sm:text-sm">
          {school.productCount} {school.productCount === 1 ? 'item' : 'items'}
        </span>
        <ChevronRight size={16} className="text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />
      </div>
    </div>
  </Link>
);

export const SchoolCardSkeleton: React.FC = () => (
  <div className="card overflow-hidden" aria-hidden="true">
    <div className="h-1.5 w-full bg-surface-muted" />
    <div className="flex flex-col items-center px-3 pb-3 pt-4 sm:px-5 sm:pb-5 sm:pt-6 animate-pulse">
      <div className="h-16 w-16 rounded-2xl bg-surface-muted sm:h-20 sm:w-20" />
      <div className="mt-3 h-4 w-4/5 rounded bg-surface-muted" />
      <div className="mt-2 h-3 w-3/5 rounded bg-surface-muted" />
      <div className="mt-4 h-3 w-full rounded bg-surface-muted" />
    </div>
  </div>
);

export default SchoolCard;
