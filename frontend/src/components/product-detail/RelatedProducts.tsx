import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ProductCard from '../products/ProductCard';
import { Product } from '../../types';

interface RelatedProductsProps {
  products: Product[];
  /** "See all" target, usually the category listing. */
  viewAllTo?: string;
}

/** Phones: a swipeable row with the next card peeking in. Larger screens: a four-column grid. */
const RelatedProducts: React.FC<RelatedProductsProps> = ({ products, viewAllTo }) => {
  if (products.length === 0) return null;

  return (
    <section aria-labelledby="related-heading">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <p className="caption mb-1 text-brand">More to explore</p>
          <h2 id="related-heading" className="h3">
            You may also like
          </h2>
        </div>
        {viewAllTo && (
          <Link
            to={viewAllTo}
            className="inline-flex shrink-0 items-center gap-1 rounded text-sm font-medium text-brand hover:text-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
          >
            See all <ArrowRight size={16} aria-hidden="true" />
          </Link>
        )}
      </div>

      <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
        {products.map((product) => (
          <li key={product.id} className="w-[44%] shrink-0 snap-start sm:w-auto">
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
};

export default RelatedProducts;
