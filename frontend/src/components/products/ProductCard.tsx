import React from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight, Heart, ShoppingBag, Star } from 'lucide-react';
import { Product } from '../../types';
import { useCart } from '../../contexts/CartContext';
import { useWishlist } from '../../contexts/WishlistContext';
import { useToast } from '../../contexts/ToastContext';
import { formatPrice } from '../../config';
import { productSizes } from '../../utils/sizes';

interface ProductCardProps {
  product: Product;
  layout?: 'grid' | 'list';
}

/** Renders filled + half + empty stars matching Amazon's style */
const StarRating: React.FC<{ rating: number; count?: number }> = ({ rating, count }) => {
  // Show nothing until a product has real reviews.
  if (!count || rating <= 0) return null;
  const filled = Math.floor(rating);
  const half = rating - filled >= 0.5;
  const empty = 5 - filled - (half ? 1 : 0);

  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center gap-0.5">
        {[...Array(filled)].map((_, i) => (
          <Star key={`f${i}`} size={13} className="fill-yellow-400 text-yellow-400" />
        ))}
        {half && (
          <span className="relative inline-block" style={{ width: 13, height: 13 }}>
            <Star size={13} className="text-gray-300 fill-gray-200 absolute inset-0" />
            <span className="absolute inset-0 overflow-hidden w-1/2">
              <Star size={13} className="fill-yellow-400 text-yellow-400" />
            </span>
          </span>
        )}
        {[...Array(empty)].map((_, i) => (
          <Star key={`e${i}`} size={13} className="text-gray-300 fill-gray-200" />
        ))}
      </div>
      {count !== undefined && (
        <span className="text-xs text-muted hover:underline cursor-pointer">
          ({count.toLocaleString()})
        </span>
      )}
    </div>
  );
};

const ProductCard: React.FC<ProductCardProps> = ({ product, layout = 'grid' }) => {
  const { addItem, isInCart, removeProduct } = useCart();
  const { addItem: addToWishlist, removeItem: removeFromWishlist, isInWishlist } = useWishlist();
  const { success, info } = useToast();

  const isWishlisted = isInWishlist(product.id);
  const isOutOfStock = product.quantity <= 0;
  const inCart = isInCart(product.id);
  // A cart line needs a size for these, so the card sends shoppers to the product page to pick one
  // (the whole card is already a link there) instead of toggling the product in and out of the cart.
  const needsSize = productSizes(product).length > 0;

  const discountPct = product.salePrice
    ? Math.round(((product.price - product.salePrice) / product.price) * 100)
    : 0;

  const displayPrice = product.salePrice ?? product.price;
  const rating = product.ratingAverage ?? product.ratings ?? 0;
  const reviewCount = product.reviewCount ?? product.reviews?.length ?? 0;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Toggle: a second click takes the product back out of the cart.
    if (inCart) {
      removeProduct(product.id);
      info('Removed from cart');
    } else if (!isOutOfStock) {
      addItem(product, 1);
      success('Added to cart');
    }
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isWishlisted) {
      removeFromWishlist(product.id);
      info(`Removed from wishlist`);
    } else {
      addToWishlist(product.id);
      success(`Added to wishlist`);
    }
  };

  // ============================================================================
  // GRID LAYOUT (Home page, featured products, minimal vertical card)
  // ============================================================================
  if (layout === 'grid') {
    // Compact card: two per row on phones, like a typical shopping app.
    return (
      <Link
        to={`/product/${product.slug}`}
        className="group relative card card-hover overflow-hidden flex flex-col h-full"
      >
        {/* Product image: 4:5, the usual shape for clothing photos */}
        <div className="relative aspect-[4/5] overflow-hidden bg-surface-muted">
          <img
            src={product.images?.[0] || 'https://via.placeholder.com/300'}
            alt={product.name}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />

          {discountPct > 0 && (
            <span className="absolute top-2 left-2 rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-semibold text-white sm:px-2 sm:text-xs">
              -{discountPct}%
            </span>
          )}

          <button
            onClick={handleWishlist}
            className={`absolute top-2 right-2 z-10 rounded-full p-1.5 shadow-sm transition-colors sm:p-2 ${
              isWishlisted ? 'bg-brand text-white' : 'bg-surface/90 text-text hover:text-brand'
            }`}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            <Heart size={16} className={isWishlisted ? 'fill-current' : ''} />
          </button>

          {isOutOfStock && (
            <div className="absolute inset-x-0 bottom-0 bg-text/75 py-1 text-center text-[11px] font-medium text-white sm:text-xs">
              Out of stock
            </div>
          )}
        </div>

        {/* Product info */}
        <div className="flex flex-1 flex-col p-2.5 sm:p-3.5">
          <h3 className="text-[13px] font-medium leading-snug text-text line-clamp-2 transition-colors group-hover:text-brand sm:text-sm">
            {product.name}
          </h3>

          <div className="mt-1">
            <StarRating rating={rating} count={reviewCount} />
          </div>

          <div className="mt-auto flex items-end justify-between gap-1 pt-2">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
              <span className="text-sm font-semibold text-text sm:text-base">{formatPrice(displayPrice)}</span>
              {product.salePrice && (
                <span className="text-[11px] text-muted line-through sm:text-xs">{formatPrice(product.price)}</span>
              )}
            </div>
            {needsSize && !isOutOfStock ? (
              <span
                className={`inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full border py-1 pl-2 pr-1.5 text-[11px] font-medium leading-4 transition-colors sm:py-1.5 sm:pl-2.5 sm:pr-2 sm:text-xs ${
                  inCart
                    ? 'border-brand/40 bg-brand/10 text-brand-strong group-hover:border-brand group-hover:bg-brand group-hover:text-white'
                    : 'border-line bg-surface text-text group-hover:border-brand group-hover:text-brand'
                }`}
                title={inCart ? 'In cart. Choose another size' : 'Choose a size on the product page'}
              >
                {inCart && <Check size={12} strokeWidth={2.5} aria-hidden="true" />}
                Choose size
                <ChevronRight size={12} aria-hidden="true" />
              </span>
            ) : (
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock && !inCart}
                className={`shrink-0 rounded-full border p-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-40 sm:p-2 ${
                  inCart
                    ? 'border-brand bg-brand text-white hover:border-brand-strong hover:bg-brand-strong'
                    : 'border-line bg-surface text-text hover:border-brand hover:bg-brand hover:text-white'
                }`}
                aria-pressed={inCart}
                aria-label={inCart ? 'Remove from cart' : 'Add to cart'}
                title={inCart ? 'In cart (tap to remove)' : 'Add to cart'}
              >
                {inCart ? <Check size={16} strokeWidth={2.5} /> : <ShoppingBag size={16} />}
              </button>
            )}
          </div>
        </div>
      </Link>
    );
  }

  // ============================================================================
  // LIST LAYOUT (Products search page, Amazon horizontal style)
  // ============================================================================
  return (
    <Link
      to={`/product/${product.slug}`}
      className="group flex flex-col sm:flex-row bg-surface border border-line rounded-2xl overflow-hidden hover:shadow-soft hover:border-accent transition-all duration-200"
    >
      {/* ── Left/Top: Product Image ── */}
      <div className="relative flex-shrink-0 w-full sm:w-[220px] lg:w-[260px] bg-surface-muted aspect-[4/3] sm:aspect-auto">
        <img
          src={product.images?.[0] || 'https://via.placeholder.com/300'}
          alt={product.name}
          className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {/* Discount badge */}
        {discountPct > 0 && (
          <span className="absolute top-3 left-3 bg-brand text-white text-[12px] font-bold px-2 py-1 rounded">
            Up to {discountPct}% off
          </span>
        )}
        {/* Wishlist button */}
        <button
          onClick={handleWishlist}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-3 right-3 p-1.5 rounded-full shadow transition-colors border border-line z-10
            ${isWishlisted
              ? 'bg-brand text-white border-brand hover:bg-brand-strong'
              : 'bg-surface/90 text-muted hover:text-brand hover:border-brand'}`}
        >
          <Heart size={16} className={isWishlisted ? 'fill-current' : ''} />
        </button>
      </div>

      {/* ── Right/Bottom: Product Info ── */}
      <div className="flex flex-col justify-between flex-1 p-4 sm:p-5 sm:pl-6 min-w-0">
        <div>
          {/* Brand */}
          <p className="text-xs text-brand hover:underline font-medium mb-1 truncate hidden sm:block">
            {product.brand || product.category}
          </p>

          {/* Product Name */}
          <h3 className="text-[16px] sm:text-[18px] font-medium text-text leading-snug mb-1 line-clamp-3 sm:line-clamp-2 group-hover:text-brand transition-colors">
            {product.name}
          </h3>

          {/* Star Rating & Review Count */}
          <div className="mb-2">
            <StarRating rating={rating} count={reviewCount} />
          </div>

          <p className="text-xs text-text mb-1 sm:hidden">
            Brand: <strong>{product.brand || product.category}</strong>
          </p>

          {/* Short description if available */}
          {product.description && (
            <p className="text-sm text-muted line-clamp-2 mb-3 leading-relaxed hidden md:block mt-2">
              {product.description}
            </p>
          )}
        </div>

        <div className="mt-2">
          {/* Price block */}
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-[22px] sm:text-[28px] font-medium text-text">
              {formatPrice(displayPrice)}
            </span>
            {product.salePrice && (
              <span className="text-sm text-muted line-through">
                M.R.P: {formatPrice(product.price)}
              </span>
            )}
          </div>

          <div className="mb-4" />

          {/* Add to cart / Stock status */}
          {isOutOfStock && !inCart ? (
            <p className="text-sm font-semibold text-red-700 mb-3">Currently unavailable.</p>
          ) : needsSize ? (
            // Part of the card's link: opens the product page, where the size is chosen.
            <span className={`btn w-full sm:w-auto ${inCart ? 'btn-secondary' : 'btn-primary'}`}>
              {inCart && <Check size={18} className="mr-2" aria-hidden="true" />}
              {inCart ? 'In cart · Choose another size' : 'Choose size'}
              <ChevronRight size={18} className="ml-1" aria-hidden="true" />
            </span>
          ) : (
            <button
              type="button"
              onClick={handleAddToCart}
              aria-pressed={inCart}
              className={`btn w-full sm:w-auto ${inCart ? 'btn-secondary' : 'btn-primary'}`}
            >
              {inCart ? (
                <>
                  <Check size={18} className="mr-2" />
                  In cart · Remove
                </>
              ) : (
                'Add to Cart'
              )}
            </button>
          )}
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;
