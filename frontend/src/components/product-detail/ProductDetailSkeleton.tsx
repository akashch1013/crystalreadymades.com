import React from 'react';

const bar = 'rounded-full bg-surface-muted';

/** Placeholder with the same shape as the product page, so nothing jumps when data arrives. */
const ProductDetailSkeleton: React.FC = () => (
  <div className="page pb-28 md:pb-0" aria-busy="true" aria-live="polite">
    <span className="sr-only">Loading product…</span>
    <div className="container mx-auto pt-3 sm:pt-5">
      <div className="animate-pulse">
        <div className={`mb-3 h-7 w-32 sm:mb-5 sm:h-5 sm:w-72 ${bar}`} />
        <div className="grid gap-6 md:grid-cols-2 md:gap-10 lg:gap-14">
          <div>
            <div className="aspect-square w-full rounded-2xl bg-surface-muted" />
            <div className="mt-3 hidden gap-2 sm:flex">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-20 w-20 rounded-xl bg-surface-muted" />
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <div className={`h-3 w-28 ${bar}`} />
            <div className={`h-6 w-4/5 ${bar}`} />
            <div className={`h-4 w-40 ${bar}`} />
            <div className={`h-8 w-48 ${bar}`} />
            <div className={`h-4 w-24 ${bar}`} />
            <div className="flex gap-2 pt-2">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="h-9 w-14 rounded-full bg-surface-muted" />
              ))}
            </div>
            <div className="hidden h-12 w-full rounded-full bg-surface-muted md:block" />
            <div className="grid grid-cols-3 gap-2 pt-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-16 rounded-2xl bg-surface-muted" />
              ))}
            </div>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 rounded-2xl bg-surface-muted" />
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);

export default ProductDetailSkeleton;
