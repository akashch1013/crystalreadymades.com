import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Share2 } from 'lucide-react';

interface ProductGalleryProps {
  images: string[];
  name: string;
  discountPct: number;
  outOfStock: boolean;
  isWishlisted: boolean;
  onToggleWishlist: () => void;
  onShare: () => void;
}

const PLACEHOLDER = 'https://via.placeholder.com/800';

const scrollBehavior = (): ScrollBehavior =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

const floatingButton =
  'flex h-10 w-10 items-center justify-center rounded-full border border-line/70 bg-surface/90 shadow-sm backdrop-blur transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60';

/**
 * Swipeable gallery: CSS scroll-snap does the swiping (no JS gesture code); the dots and
 * thumbnails follow the scroll position.
 */
const ProductGallery: React.FC<ProductGalleryProps> = ({
  images,
  name,
  discountPct,
  outOfStock,
  isWishlisted,
  onToggleWishlist,
  onShare,
}) => {
  const slides = images.length > 0 ? images : [PLACEHOLDER];
  const scroller = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [active, setActive] = useState(0);
  const many = slides.length > 1;

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const handleScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = scroller.current;
      if (!el || el.clientWidth === 0) return;
      const index = Math.round(el.scrollLeft / el.clientWidth);
      setActive(Math.max(0, Math.min(slides.length - 1, index)));
    });
  };

  const goTo = (index: number) => {
    const el = scroller.current;
    const next = (index + slides.length) % slides.length;
    setActive(next);
    el?.scrollTo({ left: next * el.clientWidth, behavior: scrollBehavior() });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!many) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(active + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(active - 1);
    }
  };

  return (
    <div>
      <div className="group/gallery relative">
        <div
          ref={scroller}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          tabIndex={many ? 0 : undefined}
          role="region"
          aria-roledescription="carousel"
          aria-label={many ? `${name} images, ${slides.length} photos. Swipe or use arrow keys.` : `${name} image`}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl border border-line bg-surface-muted [scrollbar-width:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((src, index) => (
            <div key={`${src}-${index}`} className="relative aspect-square w-full shrink-0 snap-center snap-always">
              <img
                src={src}
                alt={many ? `${name}, photo ${index + 1} of ${slides.length}` : name}
                loading={index === 0 ? 'eager' : 'lazy'}
                decoding="async"
                draggable={false}
                className="absolute inset-0 h-full w-full select-none object-cover"
              />
            </div>
          ))}
        </div>

        {/* Badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {discountPct > 0 && (
            <span className="badge bg-brand text-white shadow-sm">{discountPct}% off</span>
          )}
          {outOfStock && <span className="badge bg-text/80 text-white">Out of stock</span>}
        </div>

        {/* Wishlist + share */}
        <div className="absolute right-3 top-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={onToggleWishlist}
            aria-pressed={isWishlisted}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`${floatingButton} ${isWishlisted ? 'text-brand' : 'text-text hover:text-brand'}`}
          >
            <Heart size={18} className={isWishlisted ? 'fill-current' : ''} />
          </button>
          <button
            type="button"
            onClick={onShare}
            aria-label="Share this product"
            className={`${floatingButton} text-text hover:text-brand`}
          >
            <Share2 size={18} />
          </button>
        </div>

        {/* Arrows on larger screens (phones swipe) */}
        {many && (
          <>
            <button
              type="button"
              onClick={() => goTo(active - 1)}
              aria-label="Previous photo"
              className={`${floatingButton} absolute left-3 top-1/2 hidden -translate-y-1/2 text-text opacity-0 transition-opacity hover:text-brand focus-visible:opacity-100 group-hover/gallery:opacity-100 md:flex`}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={() => goTo(active + 1)}
              aria-label="Next photo"
              className={`${floatingButton} absolute right-3 top-1/2 hidden -translate-y-1/2 text-text opacity-0 transition-opacity hover:text-brand focus-visible:opacity-100 group-hover/gallery:opacity-100 md:flex`}
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}

        {/* Dots (phones) */}
        {many && (
          <div className="absolute inset-x-0 bottom-3 flex justify-center sm:hidden">
            <div className="flex items-center gap-1.5 rounded-full bg-surface/80 px-2.5 py-1.5 shadow-sm backdrop-blur">
              {slides.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => goTo(index)}
                  aria-label={`Show photo ${index + 1}`}
                  aria-current={active === index ? 'true' : undefined}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    active === index ? 'w-5 bg-brand' : 'w-1.5 bg-text/25'
                  }`}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Thumbnails (sm and up) */}
      {many && (
        <div className="mt-3 hidden gap-2 overflow-x-auto pb-1 sm:flex">
          {slides.map((src, index) => (
            <button
              key={`${src}-thumb-${index}`}
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Show photo ${index + 1}`}
              aria-current={active === index ? 'true' : undefined}
              className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface-muted transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
                active === index ? 'ring-2 ring-brand' : 'opacity-75 ring-1 ring-line hover:opacity-100'
              }`}
            >
              <img src={src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductGallery;
