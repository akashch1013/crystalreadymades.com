import React from 'react';
import { ChevronDown } from 'lucide-react';

interface DetailSectionProps {
  title: string;
  icon: React.ReactNode;
  /** Open on first render; afterwards the shopper controls it. */
  defaultOpen?: boolean;
  children: React.ReactNode;
}

/** Collapsible card in the style of the FAQ page. Native <details>, so it toggles without JS. */
const DetailSection: React.FC<DetailSectionProps> = ({ title, icon, defaultOpen = false, children }) => (
  <details
    open={defaultOpen}
    className="group card rounded-2xl transition-all hover:border-brand/40 hover:shadow-soft [&_summary::-webkit-details-marker]:hidden"
  >
    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 sm:p-5">
      <span className="flex min-w-0 items-center gap-3">
        <span className="shrink-0 rounded-xl bg-brand/10 p-2 text-brand" aria-hidden="true">
          {icon}
        </span>
        <h2 className="text-base font-semibold text-text">{title}</h2>
      </span>
      <ChevronDown
        size={20}
        className="shrink-0 text-brand transition-transform duration-200 group-open:rotate-180"
        aria-hidden="true"
      />
    </summary>
    <div className="px-4 pb-5 text-sm leading-relaxed text-muted sm:px-5">{children}</div>
  </details>
);

export default DetailSection;
