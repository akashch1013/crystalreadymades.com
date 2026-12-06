import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface Crumb {
  label: string;
  /** Leave out for the current page (the last crumb). */
  to?: string;
}

interface BreadcrumbsProps {
  items: Crumb[];
  className?: string;
}

/**
 * Phones: a single "‹ Parent" back chip, so the trail never wraps into a block of links.
 * sm and up: a one-line trail with chevron separators; the current page truncates instead of wrapping.
 */
const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ items, className = '' }) => {
  if (items.length === 0) return null;
  const parent = [...items].reverse().find((item) => item.to);

  return (
    <div className={className}>
      {parent?.to && (
        <nav aria-label="Breadcrumb" className="sm:hidden">
          <Link
            to={parent.to}
            className="inline-flex max-w-full items-center gap-1 rounded-full border border-line bg-surface/80 py-1 pl-2 pr-3.5 text-sm text-muted transition-colors hover:border-brand/40 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
          >
            <ChevronLeft size={16} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{parent.label}</span>
          </Link>
        </nav>
      )}

      <nav aria-label="Breadcrumb" className="hidden sm:block">
        <ol className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-sm text-muted">
          {items.map((item, index) => {
            const isLast = index === items.length - 1;
            return (
              <li
                key={`${item.label}-${index}`}
                className={`flex items-center gap-1.5 ${isLast ? 'min-w-0' : 'shrink-0'}`}
              >
                {index > 0 && <ChevronRight size={14} className="shrink-0 text-muted/50" aria-hidden="true" />}
                {isLast || !item.to ? (
                  <span
                    aria-current={isLast ? 'page' : undefined}
                    className={`truncate ${isLast ? 'font-medium text-text' : ''}`}
                    title={isLast ? item.label : undefined}
                  >
                    {item.label}
                  </span>
                ) : (
                  <Link
                    to={item.to}
                    className="rounded transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
};

export default Breadcrumbs;
