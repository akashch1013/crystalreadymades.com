import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { FOCUS_RING } from './schoolUtils';

/** The uniform sub-categories (children of "School Uniforms"), for shoppers who know the item, not the school. */
const ITEMS = [
  { slug: 'school-shirts', name: 'Shirts & Blouses', image: '/images/categories/school-shirts.webp' },
  { slug: 'school-bottoms', name: 'Trousers & Skirts', image: '/images/categories/school-bottoms.webp' },
  { slug: 'school-sportswear', name: 'Sports & PE Wear', image: '/images/categories/school-sportswear.webp' },
  { slug: 'school-accessories', name: 'Accessories', image: '/images/categories/school-accessories.webp' },
] as const;

/** "Shop by item": small tiles in the home page's category-card style (photo on top, name + pink link below). */
const ShopByItem: React.FC = () => (
  <section aria-labelledby="shop-by-item" className="bg-surface-muted py-10 sm:py-14">
    <div className="container mx-auto">
      <p className="caption mb-1 font-semibold text-brand">Any school</p>
      <h2 id="shop-by-item" className="text-xl font-semibold tracking-tight text-text sm:text-2xl">
        Shop by <span className="text-brand">item</span>
      </h2>
      <p className="mt-1 text-sm text-muted sm:text-base">Know what you need? Browse each uniform piece across all schools.</p>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:gap-6">
        {ITEMS.map((item) => (
          <Link
            key={item.slug}
            to={`/products?category=${item.slug}`}
            className={`group card card-hover flex flex-col overflow-hidden bg-bg ${FOCUS_RING}`}
          >
            <div className="relative aspect-[3/2] overflow-hidden">
              <img
                src={item.image}
                alt=""
                loading="lazy"
                decoding="async"
                width={1200}
                height={800}
                className="absolute inset-0 h-full w-full object-cover object-[70%_center] transition-transform duration-700 group-hover:scale-105"
              />
            </div>
            <div className="flex flex-1 items-center justify-between gap-2 p-3 sm:p-4">
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-snug text-text sm:text-base">{item.name}</span>
                <span className="mt-0.5 block text-xs font-medium text-brand sm:text-sm">Shop now</span>
              </span>
              <ChevronRight
                size={16}
                aria-hidden="true"
                className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
              />
            </div>
          </Link>
        ))}
      </div>
    </div>
  </section>
);

export default ShopByItem;
