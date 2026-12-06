import React from 'react';
import ProductCard from './ProductCard';
import { Product } from '../../types';
import { PackageSearch } from 'lucide-react';

interface ProductGridProps {
  products: Product[];
  loading?: boolean;
  emptyMessage?: string;
}

const ProductGrid: React.FC<ProductGridProps> = ({
  products,
  loading = false,
  emptyMessage = 'No products found',
}) => {
  // Loading skeleton: same shape as the grid card
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="card overflow-hidden animate-pulse">
            <div className="aspect-[4/5] bg-surface-muted" />
            <div className="p-3 space-y-2.5">
              <div className="h-3 bg-surface-muted rounded w-1/3" />
              <div className="h-4 bg-surface-muted rounded w-3/4" />
              <div className="h-4 bg-surface-muted rounded w-1/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 bg-surface-muted rounded-2xl border border-line text-center">
        <PackageSearch size={48} className="text-muted mb-4" />
        <h3 className="text-lg font-semibold text-text mb-1">No products found</h3>
        <p className="text-muted text-sm max-w-sm">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
};

export default ProductGrid;
