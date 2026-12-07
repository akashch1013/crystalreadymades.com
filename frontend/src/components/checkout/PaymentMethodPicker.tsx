import React from 'react';
import { Banknote, CreditCard } from 'lucide-react';
import { SelectedMark, StepHeading, selectableCardClass } from './CheckoutStep';

const METHODS = [
  {
    value: 'online',
    title: 'Online Payment',
    description: 'UPI, cards, net banking or wallets, secured by Razorpay',
    Icon: CreditCard,
  },
  {
    value: 'cod',
    title: 'Cash on Delivery',
    description: 'Pay in cash when your order arrives',
    Icon: Banknote,
  },
] as const;

interface PaymentMethodPickerProps {
  /** 'online' or 'cod'. */
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  step?: number;
}

/** Payment step of checkout: two selectable cards backed by real (visually hidden) radios. */
const PaymentMethodPicker: React.FC<PaymentMethodPickerProps> = ({ value, onChange, step = 2 }) => {
  const headingId = 'checkout-payment-heading';

  return (
    <section aria-labelledby={headingId} className="border-t border-line pt-6">
      <StepHeading step={step} id={headingId} title="Payment method" />

      <div role="radiogroup" aria-labelledby={headingId} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {METHODS.map(({ value: method, title, description, Icon }) => {
          const selected = value === method;
          const descriptionId = `checkout-payment-${method}-description`;
          return (
            <label key={method} className={`${selectableCardClass(selected)} items-start gap-3 p-4`}>
              <input
                type="radio"
                name="payment-method"
                value={method}
                checked={selected}
                onChange={onChange}
                className="sr-only"
                aria-label={title}
                aria-describedby={descriptionId}
              />
              <span
                aria-hidden="true"
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                  selected ? 'bg-brand text-white' : 'bg-brand/10 text-brand'
                }`}
              >
                <Icon size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-6 text-text">{title}</span>
                <span id={descriptionId} className="block text-sm leading-5 text-muted">
                  {description}
                </span>
              </span>
              <SelectedMark selected={selected} />
            </label>
          );
        })}
      </div>
    </section>
  );
};

export default PaymentMethodPicker;
