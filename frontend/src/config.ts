// Shared app configuration: one place for the API address, store details and money formatting.

/**
 * Base URL of the Django API, without a trailing slash.
 * Leave VITE_API_URL unset to call the API on the same origin (`/api/...`),
 * which is how the site runs behind a single domain or tunnel.
 */
export const API_BASE: string = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export const STORE = {
  name: 'Crystal Readymade Garments',
  shortName: 'Crystal Readymade',
  address: 'Aurangapura Rd, Gulmandi, Aurangpura, Chhatrapati Sambhajinagar, Maharashtra 431001',
  addressShort: 'Aurangapura Rd, Gulmandi, Chhatrapati Sambhajinagar',
  mapsUrl: 'https://maps.app.goo.gl/udjoPGbFH8BR2yR89',
  email: 'support@crystalreadymades.com',
  phoneDisplay: '+91 91300 94080',
  phoneHref: 'tel:+919130094080',
  whatsappUrl: 'https://wa.me/919130094080',
} as const;

const inr = (fractionDigits: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
const INR_WHOLE = inr(0);
const INR_PAISE = inr(2);

/** Formats rupees the same way everywhere: ₹1,299 or ₹980.91 when there are paise. */
export function formatPrice(value: number | string | null | undefined): string {
  const amount = Number(value ?? 0);
  if (!Number.isFinite(amount)) return INR_WHOLE.format(0);
  return Number.isInteger(Math.round(amount * 100) / 100) ? INR_WHOLE.format(amount) : INR_PAISE.format(amount);
}

/** Name to show for an order's customer: the shipping-address name, else the account id. */
export function orderCustomerName(order: { userId?: string | number; shippingAddress?: unknown }): string {
  const name = (order.shippingAddress as { name?: string } | null | undefined)?.name;
  return name?.trim() || `Customer #${order.userId ?? ''}`;
}

/** Badge colours for order and ticket statuses, shared by every page that shows one. */
const STATUS_BADGE: Record<string, string> = {
  pending: 'border-amber-200 bg-amber-50 text-amber-800',
  open: 'border-amber-200 bg-amber-50 text-amber-800',
  processing: 'border-sky-200 bg-sky-50 text-sky-800',
  in_progress: 'border-sky-200 bg-sky-50 text-sky-800',
  shipped: 'border-violet-200 bg-violet-50 text-violet-800',
  out_for_delivery: 'border-orange-200 bg-orange-50 text-orange-800',
  delivered: 'border-green-200 bg-green-50 text-green-800',
  resolved: 'border-green-200 bg-green-50 text-green-800',
  cancelled: 'border-red-200 bg-red-50 text-red-700',
};

export function statusBadgeClass(status: string | null | undefined): string {
  return `badge border ${STATUS_BADGE[status ?? ''] ?? 'border-line bg-surface-muted text-muted'}`;
}
