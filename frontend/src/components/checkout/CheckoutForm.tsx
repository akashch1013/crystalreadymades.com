import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { useOrders } from '../../contexts/OrderContext';
import { createRazorpayOrder, verifyPayment } from '../../services/razorpay';
import { loadRazorpayScript } from '../../utils/loadRazorpay';
import { formatPrice } from '../../config';

/** What the server saved, passed on so the confirmation shows the server's numbers. */
export interface PlacedOrderInfo {
  total: number;
  paymentMethod: 'online' | 'cod';
}

interface CheckoutFormProps {
  onSuccess: (orderId: string, info?: PlacedOrderInfo) => void;
}

/** An online order created on the server but not paid yet; reused if the customer retries. */
interface PendingOnlineOrder {
  id: string;
  total: number;
  key: string;
}

const CheckoutForm: React.FC<CheckoutFormProps> = ({ onSuccess }) => {
  const { user } = useAuth();
  const { items, total, clearCart, couponCode, quoteReady, quoteStatus, quoteError, refreshQuote } = useCart();
  const { createOrder, markOrderPaid } = useOrders();
  const navigate = useNavigate();

  const [selectedAddress, setSelectedAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('online');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const pendingOrder = useRef<PendingOnlineOrder | null>(null);

  useEffect(() => {
    if (!user?.addresses?.length) return;

    const defaultAddress = user.addresses.find((addr: any) => addr.isDefault || addr.is_default);
    const fallbackAddress = user.addresses[0];

    if (!selectedAddress || !user.addresses.some((a) => String(a.id) === String(selectedAddress))) {
      setSelectedAddress(String(defaultAddress?.id || fallbackAddress.id));
    }
  }, [selectedAddress, user?.addresses]);

  const handleAddressChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedAddress(e.target.value);
  };

  const handlePaymentMethodChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPaymentMethod(e.target.value);
  };

  /** Same cart, coupon and address as the unpaid order we already created? Then pay that one. */
  const orderKey = () =>
    JSON.stringify([selectedAddress, couponCode ?? '', items.map(i => [i.productId, i.quantity])]);

  const awaitingPaymentMessage = (orderId: string, reason?: string) =>
    `Your payment didn't go through${reason ? ` (${reason})` : ''}. ` +
    `Order #${orderId} is saved as awaiting payment and will be cancelled automatically if it isn't paid. ` +
    'Your cart has not changed, so you can try again.';

  /** Creates the online order on the server; returns null (and shows the error) if it was rejected. */
  const createOnlineOrder = async (): Promise<PendingOnlineOrder | null> => {
    const result = await createOrder('online', selectedAddress);
    if (!result.success || !result.orderId) {
      setError(result.error || 'Failed to create order. Please try again.');
      return null;
    }
    const serverTotal = result.order?.total ?? total;
    if (Math.abs(serverTotal - total) >= 0.01) {
      // The server's numbers win; refresh the summary so it matches what Razorpay will charge.
      setNotice(`Your total was updated to ${formatPrice(serverTotal)}.`);
      refreshQuote();
    }
    const created = { id: result.orderId, total: serverTotal, key: orderKey() };
    pendingOrder.current = created;
    return created;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedAddress) {
      setError('Please select a shipping address');
      return;
    }

    if (items.length === 0) {
      setError('Your cart is empty');
      return;
    }

    const invalidItem = items.find(
      item => typeof item.availableQuantity === 'number' && item.quantity > item.availableQuantity
    );
    if (invalidItem) {
      setError(`${invalidItem.name} has only ${invalidItem.availableQuantity} available. Please update your cart.`);
      return;
    }

    if (!quoteReady) {
      setError(quoteError || 'Please wait while we calculate your total.');
      return;
    }

    // The Razorpay popup takes over from here; until it opens, this function clears `loading`.
    let popupOpened = false;
    setLoading(true);
    setError('');
    setNotice('');

    try {
      // ─── COD Flow ────────────────────────────────────────
      if (paymentMethod === 'cod') {
        const result = await createOrder('cod', selectedAddress);

        if (result.success && result.orderId) {
          clearCart();
          onSuccess(result.orderId, { total: result.order?.total ?? total, paymentMethod: 'cod' });
        } else {
          setError(result.error || 'Failed to create order. Please try again.');
        }
        return;
      }

      // ─── Online Payment Flow ─────────────────────────────
      // Step 1: Load the Razorpay SDK before creating anything on the server.
      const razorpayLoaded = await loadRazorpayScript();
      if (!razorpayLoaded || !(window as any).Razorpay) {
        setError('Failed to load Razorpay. Please try again later.');
        return;
      }


      // Step 2: Create the DB order (status 'pending', payment 'pending'), or reuse the unpaid one
      // from a previous attempt with the same cart, coupon and address.
      let order = pendingOrder.current?.key === orderKey() ? pendingOrder.current : null;
      const reused = order !== null;
      if (!order) {
        order = await createOnlineOrder();
        if (!order) return;
      }

      // Step 3: Create the Razorpay order; the backend charges the DB order's server total.
      let razorpayOrder: { razorpayOrderId: string; amount: number; keyId?: string };
      try {
        razorpayOrder = await createRazorpayOrder(order.id);
      } catch (err) {
        if (!reused) throw err;
        // The earlier unpaid order may have expired; start over with a fresh one.
        pendingOrder.current = null;
        order = await createOnlineOrder();
        if (!order) return;
        razorpayOrder = await createRazorpayOrder(order.id);
      }
      const dbOrderId = order.id;
      const paidTotal = order.total;

      // The API sends Razorpay's public key with the order; the build-time value is a fallback.
      const razorpayKey = razorpayOrder.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID;
      if (!razorpayKey) throw new Error('Online payment is not available right now. Please try Cash on Delivery.');

      // Build prefill
      const prefill: any = {};
      if (user?.name) prefill.name = user.name;
      if (user?.email) prefill.email = user.email;
      if (user?.phone) {
        const contact = String(user.phone).replace(/\D/g, '').slice(-10);
        if (contact.length === 10) prefill.contact = contact;
      }

      let failureReason: string | undefined;

      // Step 4: Open Razorpay checkout
      const options = {
        key: razorpayKey,
        amount: razorpayOrder.amount, // paise, from the server
        currency: 'INR',
        name: 'CrystalReadymade',
        description: `Payment for order #${dbOrderId}`,
        order_id: razorpayOrder.razorpayOrderId,
        prefill,
        notes: { db_order_id: dbOrderId },
        theme: { color: '#e05b7a' },
        handler: async (response: any) => {
          // Step 5: Verify the signature on the server; only then is the order placed.
          setLoading(true);
          const verified = await verifyPayment(
            response.razorpay_payment_id,
            response.razorpay_order_id,
            response.razorpay_signature,
            dbOrderId
          );

          if (!verified.success) {
            setError(
              `We couldn't confirm your payment for order #${dbOrderId}. If money was taken from your account, ` +
                'please contact support with this order number. Your cart has not changed.'
            );
            setLoading(false);
            return;
          }

          pendingOrder.current = null;
          markOrderPaid(dbOrderId);
          clearCart();
          if (verified.onHold) {
            // Paid, but stock ran out (or the order had expired) before payment was confirmed.
            setNotice(
              `Payment received for order #${dbOrderId}, but some items went out of stock while you were paying. ` +
                'Our team will contact you to arrange a replacement or a full refund.'
            );
            setLoading(false);
            return;
          }
          onSuccess(dbOrderId, { total: paidTotal, paymentMethod: 'online' });
        },
        modal: {
          // Closed without paying (or after a failed attempt): the order stays awaiting payment.
          ondismiss: () => {
            setNotice(awaitingPaymentMessage(dbOrderId, failureReason));
            setLoading(false);
          },
        },
      };

      const rzp = new (window as any).Razorpay(options);
      // A failed attempt keeps the popup open so the customer can retry; remember why it failed.
      rzp.on?.('payment.failed', (response: any) => {
        failureReason = response?.error?.description || response?.error?.reason;
      });
      rzp.open();
      popupOpened = true;
    } catch (err) {
      console.error('Checkout error:', err);
      const message = err instanceof Error && err.message ? err.message : '';
      setError(message || 'An error occurred during checkout. Please try again.');
    } finally {
      if (!popupOpened) setLoading(false);
    }
  };

  const payDisabled = loading || !selectedAddress || items.length === 0 || !quoteReady;
  const buttonLabel = loading
    ? 'Processing...'
    : !quoteReady
    ? quoteStatus === 'error'
      ? 'Total unavailable'
      : 'Calculating total...'
    : paymentMethod === 'cod'
    ? `Place Order · ${formatPrice(total)}`
    : `Pay ${formatPrice(total)}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert border-amber-200 bg-amber-50 text-amber-800">{notice}</div>}

      {/* Shipping Address */}
      <div>
        <h3 className="h3 mb-4">Shipping Address</h3>

        {user?.addresses && user.addresses.length > 0 ? (
          <div>
            <select
              id="address"
              name="address"
              value={selectedAddress}
              onChange={handleAddressChange}
              className="select"
            >
              <option value="">Select an address</option>
              {user.addresses.map((address: any) => (
                <option key={address.id} value={String(address.id)}>
                  {address.addressType || address.address_type || 'Address'} ({address.name}):{' '}
                  {address.line1}, {address.city}, {address.state} {address.postalCode || address.postal_code}
                </option>
              ))}
            </select>

            <div className="mt-2">
              <button
                type="button"
                onClick={() => navigate('/account/addresses/new?redirect=checkout')}
                className="text-brand hover:text-brand-strong text-sm font-medium"
              >
                + Add a new address
              </button>
            </div>
          </div>
        ) : (
          <div className="alert border-yellow-200 bg-yellow-50 text-yellow-700 mb-4">
            <p>You don't have any saved addresses.</p>
            <button
              type="button"
              onClick={() => navigate('/account/addresses/new?redirect=checkout')}
              className="mt-2 text-brand hover:text-brand-strong font-medium"
            >
              + Add a new address
            </button>
          </div>
        )}
      </div>

      {/* Payment Method */}
      <div>
        <h3 className="h3 mb-4">Payment Method</h3>

        <div className="space-y-4">
          <label className="flex items-center p-4 border border-line rounded-2xl cursor-pointer hover:bg-surface-muted">
            <input
              type="radio"
              name="payment-method"
              value="online"
              checked={paymentMethod === 'online'}
              onChange={handlePaymentMethodChange}
              className="h-4 w-4 text-brand focus:ring-brand"
            />
            <div className="ml-3">
              <span className="block text-sm font-medium text-text">Online Payment</span>
              <span className="block text-sm text-muted">
                Pay securely with Razorpay using card, UPI, wallet, or net banking
              </span>
            </div>
          </label>

          <label className="flex items-center p-4 border border-line rounded-2xl cursor-pointer hover:bg-surface-muted">
            <input
              type="radio"
              name="payment-method"
              value="cod"
              checked={paymentMethod === 'cod'}
              onChange={handlePaymentMethodChange}
              className="h-4 w-4 text-brand focus:ring-brand"
            />
            <div className="ml-3">
              <span className="block text-sm font-medium text-text">Cash on Delivery</span>
              <span className="block text-sm text-muted">Pay when you receive your order</span>
            </div>
          </label>
        </div>
      </div>

      <div>
        <button
          type="submit"
          disabled={payDisabled}
          className="btn btn-primary w-full disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {buttonLabel}
        </button>
        {quoteStatus === 'error' && !loading && (
          <p className="mt-2 text-sm text-red-600">
            {quoteError}{' '}
            <button type="button" onClick={refreshQuote} className="font-medium underline">
              Try again
            </button>
          </p>
        )}
      </div>
    </form>
  );
};

export default CheckoutForm;
