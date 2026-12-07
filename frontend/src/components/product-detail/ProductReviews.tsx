import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquareText, PenLine, Star } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { Review } from '../../types';
import { API_BASE } from '../../config';
import Stars from './Stars';

interface ProductReviewsProps {
  slug: string;
  reviews: Review[];
  average: number;
  /** Called with the saved review so the page can update its list and average. */
  onReviewAdded: (review: Review) => void;
}

const INITIAL_VISIBLE = 3;

const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || '?';

const ProductReviews: React.FC<ProductReviewsProps> = ({ slug, reviews, average, onReviewAdded }) => {
  const { user } = useAuth();
  const { success, error: showError } = useToast();
  const [showAll, setShowAll] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const count = reviews.length;
  const visible = showAll ? reviews : reviews.slice(0, INITIAL_VISIBLE);
  const distribution = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    total: reviews.filter((review) => Math.round(Number(review.rating)) === stars).length,
  }));

  const handleReviewSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const trimmedComment = reviewComment.trim();

    if (!user) {
      showError('Please login to write a review');
      return;
    }

    if (!trimmedComment) {
      showError('Please write a short review');
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/api/products/${slug}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          rating: reviewRating,
          comment: trimmedComment,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.detail || data?.message || 'Unable to submit review');
      }

      onReviewAdded({ ...data, rating: Number(data.rating || 0) });
      setReviewComment('');
      setReviewRating(5);
      setFormOpen(false);
      success('Thanks! Your review has been added');
    } catch (err: unknown) {
      showError(err instanceof Error && err.message ? err.message : 'Unable to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const writeAction = user ? (
    <button
      type="button"
      onClick={() => setFormOpen((open) => !open)}
      aria-expanded={formOpen}
      aria-controls="write-review"
      className="btn btn-secondary w-full sm:w-auto"
    >
      <PenLine size={16} className="mr-2" aria-hidden="true" />
      Write a review
    </button>
  ) : (
    <Link
      to={`/login?redirect=${encodeURIComponent(`/product/${slug}`)}`}
      className="btn btn-secondary w-full sm:w-auto"
    >
      Log in to write a review
    </Link>
  );

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="scroll-mt-40 md:scroll-mt-36">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="caption mb-1 text-brand">Reviews</p>
          <h2 id="reviews-heading" className="h3">
            What customers say
          </h2>
        </div>
      </div>

      <div className="card p-5 sm:p-6">
        {count > 0 ? (
          <div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-8">
            <div className="flex items-center gap-4 sm:block">
              <p className="text-4xl font-semibold leading-none text-text">{average.toFixed(1)}</p>
              <div className="sm:mt-2">
                <Stars rating={average} size={16} />
                <p className="mt-1 text-xs text-muted">
                  Based on {count} {count === 1 ? 'review' : 'reviews'}
                </p>
              </div>
            </div>

            <ul className="space-y-1.5" aria-label="Rating breakdown">
              {distribution.map(({ stars, total }) => (
                <li key={stars} className="flex items-center gap-2 text-xs text-muted">
                  <span className="flex w-7 shrink-0 items-center gap-0.5">
                    {stars}
                    <Star size={11} className="fill-yellow-400 text-yellow-400" aria-hidden="true" />
                  </span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                    <span
                      className="block h-full rounded-full bg-yellow-400"
                      style={{ width: `${count ? (total / count) * 100 : 0}%` }}
                    />
                  </span>
                  <span className="w-5 shrink-0 text-right tabular-nums">{total}</span>
                  <span className="sr-only">
                    {total} {total === 1 ? 'review' : 'reviews'} with {stars} {stars === 1 ? 'star' : 'stars'}
                  </span>
                </li>
              ))}
            </ul>

            {writeAction}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-2 text-center sm:flex-row sm:justify-between sm:text-left">
            <div className="flex flex-col items-center gap-3 sm:flex-row">
              <span className="rounded-2xl bg-brand/10 p-3 text-brand" aria-hidden="true">
                <MessageSquareText size={22} />
              </span>
              <div>
                <p className="font-medium text-text">No reviews yet</p>
                <p className="text-sm text-muted">Bought this? Help other parents with a quick review.</p>
              </div>
            </div>
            {writeAction}
          </div>
        )}

        {user && formOpen && (
          <form
            id="write-review"
            onSubmit={handleReviewSubmit}
            className="mt-5 border-t border-line pt-5"
          >
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted">
                Posting as <span className="font-medium text-text">{user.name}</span>
              </p>
              <div className="flex items-center gap-1" role="radiogroup" aria-label="Your rating">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={reviewRating === star}
                    onClick={() => setReviewRating(star)}
                    className="rounded-full p-1 text-yellow-400 transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
                    aria-label={`${star} star${star === 1 ? '' : 's'}`}
                  >
                    <Star size={24} className={star <= reviewRating ? 'fill-current' : 'text-line'} />
                  </button>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="label mb-2 block">Your review</span>
              <textarea
                value={reviewComment}
                onChange={(event) => setReviewComment(event.target.value)}
                className="textarea min-h-24 resize-y"
                placeholder="Tell other parents about the fit, fabric, and quality..."
              />
            </label>
            <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setFormOpen(false)} className="btn btn-ghost w-full sm:w-auto">
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary w-full disabled:opacity-60 sm:w-auto"
              >
                {submitting ? 'Submitting…' : 'Submit review'}
              </button>
            </div>
          </form>
        )}
      </div>

      {count > 0 && (
        <>
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {visible.map((review) => (
              <li key={review.id} className="card p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-semibold text-brand"
                    aria-hidden="true"
                  >
                    {initials(review.userName || 'Customer')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <p className="truncate text-sm font-medium text-text">{review.userName || 'Customer'}</p>
                      <p className="text-xs text-muted">{formatDate(review.createdAt)}</p>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <Stars rating={Number(review.rating)} size={13} />
                      <span className="sr-only">Rated {Number(review.rating)} out of 5</span>
                    </div>
                    {review.comment && (
                      <p className="mt-2 text-sm leading-relaxed text-muted">{review.comment}</p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {count > INITIAL_VISIBLE && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setShowAll((value) => !value)}
                aria-expanded={showAll}
                className="btn btn-ghost text-brand"
              >
                {showAll ? 'Show fewer reviews' : `Show all ${count} reviews`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default ProductReviews;
