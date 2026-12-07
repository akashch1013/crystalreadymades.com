import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Home, MapPin, Phone, Plus } from 'lucide-react';
import { Address } from '../../types';
import { SelectedMark, StepHeading, selectableCardClass } from './CheckoutStep';

/** The existing add-address page; it comes back to checkout after saving or cancelling. */
export const ADD_ADDRESS_PATH = '/account/addresses/new?redirect=checkout';

/** Saved addresses can arrive camelCased or snake_cased depending on where they were read from. */
type SavedAddress = Address & {
  address_type?: string;
  is_default?: boolean;
  postal_code?: string;
  contact_no?: string;
};

const addressType = (a: SavedAddress) => {
  const raw = (a.addressType || a.address_type || '').trim();
  const key = raw.toLowerCase();
  if (key === 'home') return { label: 'Home', Icon: Home };
  // The address form saves "Office"; older data may say "Work".
  if (key === 'office' || key === 'work') return { label: raw.charAt(0).toUpperCase() + raw.slice(1), Icon: Briefcase };
  return { label: raw || 'Other', Icon: MapPin };
};

interface AddressPickerProps {
  addresses: SavedAddress[];
  /** The selected address id. */
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  step?: number;
}

/**
 * Delivery address step of checkout: one selectable card per saved address. Each card wraps a
 * real (visually hidden) radio, so Tab moves into the group and the arrow keys change the choice.
 */
const AddressPicker: React.FC<AddressPickerProps> = ({ addresses, value, onChange, step = 1 }) => {
  const headingId = 'checkout-address-heading';

  if (addresses.length === 0) {
    return (
      <section aria-labelledby={headingId}>
        <StepHeading step={step} id={headingId} title="Delivery address" />
        <div className="rounded-2xl border-2 border-dashed border-line bg-surface-muted/40 px-6 py-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand/10">
            <MapPin size={22} className="text-brand" aria-hidden="true" />
          </div>
          <p className="font-semibold text-text">Where should we deliver?</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            Add a delivery address to place your order. We'll save it to your account for next time.
          </p>
          <Link to={ADD_ADDRESS_PATH} className="btn btn-primary mt-5">
            <Plus size={16} className="mr-1.5" aria-hidden="true" />
            Add a new address
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby={headingId}>
      <StepHeading step={step} id={headingId} title="Delivery address" />

      <div role="radiogroup" aria-labelledby={headingId} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {addresses.map((address) => {
          const id = String(address.id);
          const selected = id === String(value);
          const { label, Icon } = addressType(address);
          const isDefault = address.isDefault || address.is_default;
          const postalCode = address.postalCode || address.postal_code;
          const phone = address.contactNo || address.contact_no;
          const street = [address.line1, address.line2].filter(Boolean).join(', ');
          const cityLine = [address.city, [address.state, postalCode].filter(Boolean).join(' ')]
            .filter(Boolean)
            .join(', ');
          const detailsId = `checkout-address-${id}-details`;

          return (
            <label key={id} className={`${selectableCardClass(selected)} flex-col p-4`}>
              <input
                type="radio"
                name="address"
                value={id}
                checked={selected}
                onChange={onChange}
                className="sr-only"
                aria-label={`${label} address for ${address.name}`}
                aria-describedby={detailsId}
              />

              <span className="flex items-start justify-between gap-3">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                    <Icon size={12} aria-hidden="true" />
                    {label}
                  </span>
                  {isDefault && (
                    <span className="inline-flex items-center rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand">
                      Default
                    </span>
                  )}
                </span>
                <SelectedMark selected={selected} />
              </span>

              <span id={detailsId} className="mt-3 block min-w-0">
                <span className="block font-semibold leading-6 text-text break-words">{address.name}</span>
                <span className="mt-0.5 block text-sm leading-6 text-muted break-words">
                  {street && <span className="block">{street}</span>}
                  {address.locality && <span className="block">{address.locality}</span>}
                  {cityLine && <span className="block">{cityLine}</span>}
                </span>
                {phone && (
                  <span className="mt-2 flex items-center gap-1.5 text-sm text-muted">
                    <Phone size={13} aria-hidden="true" className="shrink-0" />
                    <span className="sr-only">Phone: </span>
                    {phone}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>

      <Link
        to={ADD_ADDRESS_PATH}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line px-4 py-3 text-sm font-medium text-brand transition-colors hover:border-brand/50 hover:bg-brand/[0.03] hover:text-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
      >
        <Plus size={16} aria-hidden="true" />
        Add a new address
      </Link>
    </section>
  );
};

export default AddressPicker;
