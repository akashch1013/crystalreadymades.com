import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlignLeft,
  Banknote,
  Check,
  Heart,
  ListChecks,
  MessageCircle,
  Minus,
  PackageSearch,
  Phone,
  Plus,
  School,
  ShoppingBag,
  Store,
  Truck,
} from 'lucide-react';
import Breadcrumbs from '../components/common/Breadcrumbs';
import ProductGallery from '../components/product-detail/ProductGallery';
import DetailSection from '../components/product-detail/DetailSection';
import ProductReviews from '../components/product-detail/ProductReviews';
import RelatedProducts from '../components/product-detail/RelatedProducts';
import ProductDetailSkeleton from '../components/product-detail/ProductDetailSkeleton';
import Stars from '../components/product-detail/Stars';
import { useProducts } from '../contexts/ProductContext';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useToast } from '../contexts/ToastContext';
import { Product, Review } from '../types';
import { formatPrice, API_BASE, STORE } from '../config';
import { sameSize, specText, splitList } from '../utils/sizes';
import { usePageMeta } from '../hooks/usePageMeta';
import { SHORT_NAME, productMeta } from '../seo/seo';

type DetailProduct = Product & { ratingAverage: number; inStock?: boolean };

const normalizeDetail = (raw: any): DetailProduct => {
  const reviews: Review[] = (raw.reviews || []).map((r: any) => ({ ...r, rating: Number(r.rating || 0) }));
  return {
    ...raw,
    images: Array.isArray(raw.images) ? raw.images.filter(Boolean) : [],
    price: Number(raw.price || 0),
    salePrice: raw.salePrice ? Number(raw.salePrice) : undefined,
    quantity: Number(raw.quantity || 0),
    ratings: Number(raw.ratingAverage ?? raw.ratings ?? 0),
    ratingAverage: Number(raw.ratingAverage ?? raw.ratings ?? 0),
    reviews,
  };
};

/** Spec rows shown as chips near the price instead of in the details table. */
const CHIP_SPECS = ['sizes', 'colours', 'colors'];

const LOW_STOCK = 5;

const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { products } = useProducts();
  const { addItem, isInCart, items: cartItems } = useCart();
  const { addItem: addToWishlist, removeItem: removeFromWishlist, isInWishlist } = useWishlist();
  const { success, info, error: showError } = useToast();

  const [product, setProduct] = useState<DetailProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [sizeError, setSizeError] = useState(false);
  const [atPageEnd, setAtPageEnd] = useState(false);
  const pageEndRef = useRef<HTMLDivElement>(null);
  const sizePickerRef = useRef<HTMLDivElement>(null);
  const sizeChipRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setQuantity(1);
    setSelectedSize(null);
    setSizeError(false);

    const fetchProduct = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/products/${slug}`);
        if (!response.ok) throw new Error('Product not found');
        const data = await response.json();
        if (cancelled) return;
        setProduct(normalizeDetail(data));
      } catch {
        if (cancelled) return;
        setProduct(null);
        setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchProduct();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Slide the phone action bar away once the shopper reaches the footer.
  useEffect(() => {
    const el = pageEndRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    // The huge top margin makes "intersecting" mean "at or above the bottom of the viewport",
    // so a fast fling past the marker still counts.
    const observer = new IntersectionObserver(([entry]) => setAtPageEnd(entry.isIntersecting), {
      rootMargin: '100000px 0px 0px 0px',
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [product?.id, loading]);

  usePageMeta(
    product && !loading
      ? productMeta(product)
      : notFound
        ? { title: `Product not found | ${SHORT_NAME}`, noindex: true }
        : null,
  );

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (!product || notFound) {
    return (
      <div className="page">
        <div className="container mx-auto flex max-w-md flex-col items-center py-20 text-center sm:py-28">
          <span className="mb-5 rounded-2xl bg-brand/10 p-4 text-brand" aria-hidden="true">
            <PackageSearch size={32} />
          </span>
          <h1 className="h3 mb-2">We couldn&apos;t find that product</h1>
          <p className="mb-8 text-sm text-muted">
            It may have sold out for good, or the link may be incorrect. Have a look at what&apos;s in store instead.
          </p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link to="/products" className="btn btn-primary">
              Browse products
            </Link>
            <Link to="/" className="btn btn-secondary">
              Go to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── Derived values ──────────────────────────────────────────────
  const available = Math.max(0, product.quantity || 0);
  const inStock = product.inStock !== false && available > 0;
  const isWishlisted = isInWishlist(product.id);

  const onSale = product.salePrice !== undefined && product.salePrice > 0 && product.salePrice < product.price;
  const currentPrice = onSale ? (product.salePrice as number) : product.price;
  const discountPct = onSale ? Math.round(((product.price - currentPrice) / product.price) * 100) : 0;

  const reviews = product.reviews || [];
  const reviewCount = reviews.length;
  const average = reviewCount
    ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviewCount
    : 0;

  const specEntries = Object.entries(product.specifications || {});
  const specValue = (name: string) =>
    specText(specEntries.find(([key]) => key.toLowerCase() === name)?.[1] ?? '');
  const sizes = splitList(specValue('sizes'));
  const hasSizes = sizes.length > 0;
  // A cart line is product + size, so "in cart" means this size is in the cart.
  const inCart = hasSizes ? selectedSize !== null && isInCart(product.id, selectedSize) : isInCart(product.id);
  const cartLines = cartItems.filter((item) => String(item.productId) === String(product.id));
  const sizesInCart = hasSizes ? sizes.filter((size) => cartLines.some((item) => sameSize(item.size, size))) : [];
  // Every size draws on the same stock.
  const canStillAdd = Math.max(0, available - cartLines.reduce((sum, item) => sum + item.quantity, 0));
  const colours = splitList(specValue('colours') || specValue('colors'));
  const detailRows: [string, string][] = [
    ...(product.brand ? [['Brand', product.brand] as [string, string]] : []),
    ...specEntries
      .filter(([key]) => !CHIP_SPECS.includes(key.toLowerCase()))
      .map(([key, value]) => [key, specText(value)] as [string, string]),
  ].filter(([, value]) => value);

  const categoryKey = product.categorySlug || product.category;
  const categoryLink = `/products?category=${encodeURIComponent(categoryKey)}`;
  const isSchoolItem = Boolean(product.school) || (product.categorySlug || '').startsWith('school-');

  const related = products
    .filter(
      (item) =>
        item.slug !== product.slug &&
        (product.categorySlug ? item.categorySlug === product.categorySlug : item.category === product.category),
    )
    .slice(0, 8);

  const whatsappHelp = `${STORE.whatsappUrl}?text=${encodeURIComponent(
    `Hi! I have a question about "${product.name}" (${window.location.origin}/product/${product.slug}).`,
  )}`;

  // ── Handlers ────────────────────────────────────────────────────
  const handleQuantityChange = (value: number) => {
    if (!Number.isFinite(value)) return;
    setQuantity(Math.max(1, Math.min(available || 1, Math.floor(value))));
  };

  const selectSize = (size: string) => {
    setSelectedSize(size);
    setSizeError(false);
  };

  const showSizeError = () => {
    setSizeError(true);
    const picker = sizePickerRef.current;
    if (!picker) return;
    picker.scrollIntoView({ behavior: 'smooth', block: 'center' });
    sizeChipRefs.current[0]?.focus({ preventScroll: true });
  };

  // Radio-group keyboard support: arrows move and select, like native radio buttons.
  const handleSizeKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = sizes.length - 1;
    let next: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    if (next === null) return;
    event.preventDefault();
    sizeChipRefs.current[next]?.focus();
    selectSize(sizes[next]);
  };

  const handleAddToCart = () => {
    if (hasSizes && !selectedSize) {
      showSizeError();
      return;
    }
    if (quantity > canStillAdd) {
      showError(
        canStillAdd > 0
          ? `Only ${canStillAdd} more of ${product.name} can be added`
          : `${product.name} has only ${available} available`,
      );
      return;
    }
    // addItem merges into the existing line for this product and size, so this never creates a duplicate.
    addItem(product, quantity, selectedSize ?? undefined);
    success(selectedSize ? `Added to cart (size ${selectedSize})` : 'Added to cart');
  };

  const handleWishlistToggle = () => {
    if (isWishlisted) {
      removeFromWishlist(product.id);
      info('Removed from wishlist');
    } else {
      addToWishlist(product.id);
      success('Added to wishlist');
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: product.name, text: `${product.name} at ${STORE.shortName}`, url });
      } catch {
        // Closing the share sheet is not an error worth reporting.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      success('Link copied');
    } catch {
      showError('Could not copy the link');
    }
  };

  const handleReviewAdded = (review: Review) => {
    setProduct((current) => {
      if (!current) return current;
      const nextReviews = [review, ...(current.reviews || [])];
      const nextAverage =
        nextReviews.reduce((sum, item) => sum + Number(item.rating || 0), 0) / nextReviews.length;
      return {
        ...current,
        reviews: nextReviews,
        ratings: nextAverage,
        ratingAverage: nextAverage,
        reviewCount: nextReviews.length,
      };
    });
  };

  const scrollToReviews = () => {
    document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderPrimaryAction = (extra: string) =>
    inCart ? (
      <Link to="/cart" className={`btn btn-secondary whitespace-nowrap ${extra}`} aria-label="In cart. View cart">
        <Check size={18} className="mr-2 shrink-0 text-brand" aria-hidden="true" />
        In cart — View cart
      </Link>
    ) : inStock ? (
      <button type="button" onClick={handleAddToCart} className={`btn btn-primary whitespace-nowrap ${extra}`}>
        <ShoppingBag size={18} className="mr-2 shrink-0" aria-hidden="true" />
        Add to Cart
      </button>
    ) : (
      <button type="button" disabled className={`btn btn-disabled whitespace-nowrap ${extra}`}>
        Out of stock
      </button>
    );

  const wishlistButtonClass = (size: string) =>
    `${size} flex shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
      isWishlisted
        ? 'border-brand/40 bg-brand/10 text-brand'
        : 'border-line bg-surface text-text hover:border-brand/40 hover:text-brand'
    }`;

  const stockStatus = !inStock ? (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-red-700">
      <span className="h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />
      Out of stock
    </span>
  ) : available <= LOW_STOCK ? (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-700">
      <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
      Only {available} left
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-green-700">
      <span className="h-2 w-2 rounded-full bg-green-500" aria-hidden="true" />
      In stock
    </span>
  );

  const returnsLine = onSale
    ? 'This item is discounted, so it can’t be returned.'
    : isSchoolItem
      ? 'Returns and exchanges within 7 days of delivery, in person at our Gulmandi store. Items must be unworn, with tags intact.'
      : 'Returns within 7 days of delivery. Items must be unworn and unwashed, with tags and packaging intact.';

  const trustItems = [
    { icon: <Truck size={18} />, title: 'Delivery in 7–10 days', note: 'Across India' },
    { icon: <Banknote size={18} />, title: 'Cash on delivery', note: 'Or pay online' },
    { icon: <Store size={18} />, title: 'Visit our store', note: 'Gulmandi', href: STORE.mapsUrl },
  ];

  return (
    <div className="page pb-28 md:pb-16">
      <div className="container mx-auto pt-3 sm:pt-5">
        <Breadcrumbs
          className="mb-3 sm:mb-5"
          items={[
            { label: 'Home', to: '/' },
            { label: 'Products', to: '/products' },
            ...(product.category ? [{ label: product.category, to: categoryLink }] : []),
            { label: product.name },
          ]}
        />

        <div className="grid gap-6 md:grid-cols-2 md:items-start md:gap-10 lg:gap-14">
          {/* ── Gallery ── */}
          <div className="md:sticky md:top-32">
            <ProductGallery
              key={product.slug}
              images={product.images || []}
              name={product.name}
              discountPct={discountPct}
              outOfStock={!inStock}
              isWishlisted={isWishlisted}
              onToggleWishlist={handleWishlistToggle}
              onShare={handleShare}
            />
          </div>

          {/* ── Info ── */}
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-2 text-xs font-medium uppercase tracking-widest">
              {product.category && (
                <Link to={categoryLink} className="rounded text-brand hover:text-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50">
                  {product.category}
                </Link>
              )}
              {product.category && product.brand && <span className="text-line" aria-hidden="true">•</span>}
              {product.brand && <span className="text-muted">{product.brand}</span>}
            </p>

            <h1 className="mt-1.5 text-xl font-semibold leading-snug tracking-tight text-text sm:text-2xl">
              {product.name}
            </h1>

            {product.school && (
              <Link
                to={`/school-uniforms/${product.school.slug}`}
                className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted transition-colors hover:border-brand/40 hover:text-brand"
              >
                <School size={14} className="shrink-0" aria-hidden="true" />
                <span className="truncate">Uniform for {product.school.name}</span>
              </Link>
            )}

            <div className="mt-2">
              <button
                type="button"
                onClick={scrollToReviews}
                className="inline-flex items-center gap-2 rounded text-sm text-muted transition-colors hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
              >
                {reviewCount > 0 ? (
                  <>
                    <Stars rating={average} size={15} />
                    <span>
                      <span className="font-medium text-text">{average.toFixed(1)}</span>
                      {' · '}
                      <span className="underline decoration-line underline-offset-4">
                        {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
                      </span>
                    </span>
                  </>
                ) : (
                  <span className="underline decoration-line underline-offset-4">No reviews yet</span>
                )}
              </button>
            </div>

            {/* Price + stock */}
            <div className="mt-4 rounded-2xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <span className="text-2xl font-semibold tracking-tight text-text">{formatPrice(currentPrice)}</span>
                {onSale && (
                  <>
                    <span className="text-sm text-muted">
                      MRP <span className="line-through">{formatPrice(product.price)}</span>
                    </span>
                    <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand-strong">
                      {discountPct}% off
                    </span>
                  </>
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                {stockStatus}
                <span className="text-xs text-muted">Taxes &amp; delivery calculated at checkout</span>
              </div>
            </div>

            {/* Size picker (the chosen size goes on the cart line and the order) / colours */}
            {(sizes.length > 0 || colours.length > 0) && (
              <div className="mt-5 space-y-4">
                {sizes.length > 0 && (
                  <div ref={sizePickerRef} className="scroll-mt-32">
                    <h2 id="size-label" className="label mb-2">
                      Size
                      {selectedSize && <span className="font-normal text-muted">: {selectedSize}</span>}
                    </h2>
                    <div
                      role="radiogroup"
                      aria-labelledby="size-label"
                      aria-describedby={sizeError ? 'size-error' : undefined}
                      aria-invalid={sizeError || undefined}
                      className="flex flex-wrap gap-2"
                    >
                      {sizes.map((size, index) => {
                        const checked = selectedSize === size;
                        // Roving tab stop: the chosen chip, or the first one before a choice.
                        const tabStop = selectedSize ? checked : index === 0;
                        return (
                          <button
                            key={size}
                            ref={(el) => {
                              sizeChipRefs.current[index] = el;
                            }}
                            type="button"
                            role="radio"
                            aria-checked={checked}
                            tabIndex={tabStop ? 0 : -1}
                            onClick={() => selectSize(size)}
                            onKeyDown={(event) => handleSizeKeyDown(event, index)}
                            className={`min-h-[2.5rem] min-w-[3rem] rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 ${
                              checked
                                ? 'border-brand bg-brand text-white shadow-sm'
                                : sizeError
                                  ? 'border-red-300 bg-surface text-text hover:border-brand hover:text-brand'
                                  : 'border-line bg-surface text-text hover:border-brand/60 hover:text-brand'
                            }`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                    {sizeError && (
                      <p id="size-error" role="alert" className="mt-2 text-sm font-medium text-red-600">
                        Please choose a size
                      </p>
                    )}
                    {sizesInCart.length > 0 && (
                      <p className="mt-2 text-xs text-muted">
                        In your cart: <span className="font-medium text-text">{sizesInCart.join(', ')}</span>
                      </p>
                    )}
                    <p className="mt-2 text-xs text-muted">
                      Not sure which size?{' '}
                      <a
                        href={whatsappHelp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-brand hover:text-brand-strong hover:underline"
                      >
                        Ask us on WhatsApp
                      </a>
                    </p>
                  </div>
                )}
                {colours.length > 0 && (
                  <div>
                    <h2 className="label mb-2">Colours</h2>
                    <ul className="flex flex-wrap gap-2">
                      {colours.map((colour) => (
                        <li
                          key={colour}
                          className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-text"
                        >
                          {colour}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Quantity */}
            {inStock && !inCart && (
              <div className="mt-5 flex items-center justify-between gap-4 md:justify-start">
                <label htmlFor="quantity" className="label">
                  Quantity
                </label>
                <div className="flex items-center rounded-full border border-line bg-surface">
                  <button
                    type="button"
                    onClick={() => handleQuantityChange(quantity - 1)}
                    disabled={quantity <= 1}
                    aria-label="Decrease quantity"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-text transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 disabled:cursor-not-allowed disabled:text-line disabled:hover:bg-transparent"
                  >
                    <Minus size={16} />
                  </button>
                  <input
                    type="number"
                    id="quantity"
                    inputMode="numeric"
                    value={quantity}
                    onChange={(event) => handleQuantityChange(parseInt(event.target.value, 10) || 1)}
                    min={1}
                    max={available}
                    className="h-10 w-10 bg-transparent text-center text-sm font-medium text-text [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleQuantityChange(quantity + 1)}
                    disabled={quantity >= available}
                    aria-label="Increase quantity"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-text transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 disabled:cursor-not-allowed disabled:text-line disabled:hover:bg-transparent"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>
            )}

            {/* Actions (desktop/tablet; phones use the bottom bar) */}
            <div className="mt-6 hidden items-center gap-3 md:flex">
              {renderPrimaryAction('h-12 flex-1')}
              <button
                type="button"
                onClick={handleWishlistToggle}
                aria-pressed={isWishlisted}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                className={wishlistButtonClass('h-12 w-12')}
              >
                <Heart size={20} className={isWishlisted ? 'fill-current' : ''} />
              </button>
            </div>

            {/* Trust strip */}
            <ul className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
              {trustItems.map((item) => {
                const body = (
                  <>
                    <span className="mb-1.5 text-brand" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="text-xs font-semibold leading-tight text-text">{item.title}</span>
                    <span className="mt-0.5 text-[11px] leading-tight text-muted">{item.note}</span>
                  </>
                );
                const boxClass =
                  'flex h-full flex-col items-center rounded-2xl border border-line bg-surface-muted/60 px-2 py-3 text-center';
                return (
                  <li key={item.title}>
                    {item.href ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${boxClass} transition-colors hover:border-brand/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50`}
                      >
                        {body}
                      </a>
                    ) : (
                      <div className={boxClass}>{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>

            {/* Details */}
            <div className="mt-6 space-y-3">
              {product.description && (
                <DetailSection title="Description" icon={<AlignLeft size={18} />} defaultOpen>
                  <p className="max-w-prose whitespace-pre-line">{product.description}</p>
                </DetailSection>
              )}

              {detailRows.length > 0 && (
                <DetailSection title="Product details" icon={<ListChecks size={18} />}>
                  <dl className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                    {detailRows.map(([key, value]) => (
                      <div key={key} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 px-3 py-2.5">
                        <dt className="font-medium text-text">{key}</dt>
                        <dd className="break-words">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </DetailSection>
              )}

              <DetailSection title="Delivery & returns" icon={<Truck size={18} />}>
                <ul className="max-w-prose list-disc space-y-2 pl-5 marker:text-brand">
                  <li>
                    Packed and dispatched within 2–3 business days, then delivered in 3–5 business days to metro cities
                    and 5–7 business days elsewhere in India.
                  </li>
                  <li>{returnsLine}</li>
                  <li>Received a damaged or wrong item? Tell us within 48 hours, with an unboxing video.</li>
                </ul>
                <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                  <Link to="/shipping" className="font-medium text-brand hover:text-brand-strong hover:underline">
                    Shipping policy
                  </Link>
                  <Link to="/refund" className="font-medium text-brand hover:text-brand-strong hover:underline">
                    Returns &amp; refunds
                  </Link>
                </p>
              </DetailSection>

              <DetailSection title="Need help?" icon={<MessageCircle size={18} />}>
                <p className="max-w-prose">
                  Questions about sizing, fabric or school uniforms? Message us, call, or drop by the store at{' '}
                  {STORE.addressShort}.
                </p>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <a
                    href={whatsappHelp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary px-5 py-2.5"
                  >
                    <MessageCircle size={16} className="mr-2 text-brand" aria-hidden="true" />
                    WhatsApp us
                  </a>
                  <a href={STORE.phoneHref} className="btn btn-secondary px-5 py-2.5">
                    <Phone size={16} className="mr-2 text-brand" aria-hidden="true" />
                    {STORE.phoneDisplay}
                  </a>
                </div>
              </DetailSection>
            </div>
          </div>
        </div>

        <div className="mt-12 sm:mt-16">
          <ProductReviews
            slug={product.slug || slug || ''}
            reviews={reviews}
            average={average}
            onReviewAdded={handleReviewAdded}
          />
        </div>

        {related.length > 0 && (
          <div className="mt-12 sm:mt-16">
            <RelatedProducts products={related} viewAllTo={categoryLink} />
          </div>
        )}

        <div ref={pageEndRef} aria-hidden="true" className="h-px" />
      </div>

      {/* Phone action bar */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_-20px_rgba(32,24,28,0.35)] backdrop-blur transition-[transform,visibility] duration-300 md:hidden ${
          atPageEnd ? 'invisible translate-y-full' : 'visible translate-y-0'
        }`}
      >
        <div className="container mx-auto flex items-center gap-2.5 py-2.5">
          <div className="min-w-0 shrink-0">
            <p className="text-base font-semibold leading-tight text-text">{formatPrice(currentPrice)}</p>
            {inStock && selectedSize ? (
              <p className="text-xs leading-tight text-muted">
                Size <span className="font-medium text-text">{selectedSize}</span>
              </p>
            ) : onSale ? (
              <p className="text-xs leading-tight text-muted">
                <span className="line-through">{formatPrice(product.price)}</span>{' '}
                <span className="font-medium text-brand-strong">{discountPct}% off</span>
              </p>
            ) : (
              <p className="text-xs leading-tight text-muted">
                {!inStock ? 'Unavailable' : hasSizes ? 'Pick a size' : 'In stock'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleWishlistToggle}
            aria-pressed={isWishlisted}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`${wishlistButtonClass('h-11 w-11')} ml-auto`}
          >
            <Heart size={18} className={isWishlisted ? 'fill-current' : ''} />
          </button>
          {renderPrimaryAction('h-11 min-w-0 flex-1 px-4')}
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;
