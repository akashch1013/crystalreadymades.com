import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { formatPrice } from '../../config';

const CartSummary: React.FC = () => {
  const {
    items, subtotal, tax, shipping, discount, total, applyDiscount, removeDiscount,
    couponCode, quote, quoteStatus, quoteError, refreshQuote,
  } = useCart();
  const { isAuthenticated } = useAuth();
  const { error } = useToast();
  const navigate = useNavigate();
  
  const [discountCode, setDiscountCode] = useState('');
  const [discountError, setDiscountError] = useState('');
  const [discountSuccess, setDiscountSuccess] = useState('');
  const [applying, setApplying] = useState(false);
  // Until the first server quote arrives these numbers are only a local estimate.
  const estimated = !quote;
  
  const handleApplyDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = discountCode.trim();
    if (!code) {
      setDiscountError('Please enter a discount code');
      return;
    }
    
    setApplying(true);
    const result = await applyDiscount(code);
    setApplying(false);
    if (result.success) {
      setDiscountSuccess(`Discount code "${code.toUpperCase()}" applied successfully!`);
      setDiscountError('');
      setDiscountCode('');
    } else {
      setDiscountError(result.message || 'Invalid discount code');
      setDiscountSuccess('');
    }
  };

  const handleRemoveDiscount = () => {
    removeDiscount();
    setDiscountSuccess('');
    setDiscountError('');
  };
  
  const handleCheckout = () => {
    const invalidItem = items.find(
      item => typeof item.availableQuantity === 'number' && item.quantity > item.availableQuantity
    );

    if (invalidItem) {
      error(`${invalidItem.name} has only ${invalidItem.availableQuantity} available`);
      return;
    }

    if (isAuthenticated) {
      navigate('/checkout');
    } else {
      navigate('/login?redirect=checkout');
    }
  };

  return (
    <div className="card p-6 sticky top-32">
      <h2 className="text-lg font-medium text-text mb-4">Order Summary</h2>
      
      {quoteStatus === 'loading' && (
        <p className="mb-3 text-xs text-muted" aria-live="polite">Updating totals...</p>
      )}
      {quoteStatus === 'error' && (
        <div className="mb-4 text-sm text-red-600" role="alert">
          <p>{quoteError}</p>
          <div className="mt-1 flex gap-3">
            <button type="button" onClick={refreshQuote} className="font-medium underline">
              Try again
            </button>
            {couponCode && (
              <button type="button" onClick={handleRemoveDiscount} className="font-medium underline">
                Remove code {couponCode}
              </button>
            )}
          </div>
        </div>
      )}
      
      <div className={`space-y-3 mb-6 transition-opacity ${quoteStatus === 'loading' || estimated ? 'opacity-70' : ''}`}>
        <div className="flex justify-between text-muted">
          <span>Subtotal</span>
          <span>{formatPrice(subtotal)}</span>
        </div>
        <div className="flex justify-between text-muted">
          <span>Tax</span>
          <span>{formatPrice(tax)}</span>
        </div>
        <div className="flex justify-between text-muted">
          <span>Shipping</span>
          <span>
            {shipping === 0 ? 'Free' : `${formatPrice(shipping)}`}
          </span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-green-600">
            <span>Discount{couponCode ? ` (${couponCode})` : ''}</span>
            <span>-{formatPrice(discount)}</span>
          </div>
        )}
        <div className="divider pt-3 mt-3 flex justify-between font-medium text-text">
          <span>Total{estimated ? ' (estimate)' : ''}</span>
          <span>{formatPrice(total)}</span>
        </div>
      </div>
      
      {/* Discount Code Form */}
      <form onSubmit={handleApplyDiscount} className="mb-6">
        <label htmlFor="discount-code" className="label mb-2">
          Discount Code
        </label>
        <div className="flex">
          <input
            type="text"
            id="discount-code"
            name="discount-code"
            className="input rounded-l-xl rounded-r-none"
            placeholder="Enter code"
            value={discountCode}
            onChange={(e) => setDiscountCode(e.target.value)}
          />
          <button
            type="submit"
            disabled={applying}
            className="btn btn-secondary rounded-l-none rounded-r-xl px-4 py-2 disabled:opacity-60"
          >
            {applying ? 'Applying...' : 'Apply'}
          </button>
        </div>
        {couponCode && (
          <p className="mt-2 flex items-center justify-between text-sm text-muted">
            <span>
              Code <span className="font-medium text-text">{couponCode}</span> applied
            </span>
            <button
              type="button"
              onClick={handleRemoveDiscount}
              className="text-red-600 hover:text-red-700"
            >
              Remove
            </button>
          </p>
        )}
        {discountError && (
          <p className="mt-1 text-red-600 text-sm">{discountError}</p>
        )}
        {discountSuccess && (
          <p className="mt-1 text-green-600 text-sm">{discountSuccess}</p>
        )}
      </form>
      
      {!isAuthenticated && (
        <p className="alert border-line bg-surface-muted text-text mb-3">
          Log in or create an account to place your order. Your cart will be kept.
        </p>
      )}
      <button
        onClick={handleCheckout}
        className="btn btn-primary w-full"
      >
        {isAuthenticated ? 'Proceed to Checkout' : 'Log in to Checkout'}
      </button>
      
      <div className="mt-4 text-center text-sm text-muted">
        <p>Secure checkout powered by Razorpay</p>
      </div>
    </div>
  );
};

export default CartSummary;
