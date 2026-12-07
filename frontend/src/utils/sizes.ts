import { Product } from '../types';

/** "2-3Y, 3-4Y" → ["2-3Y", "3-4Y"] */
export const splitList = (value?: string) =>
  (value || '')
    .split(/[,|]/)
    .map((part) => part.trim())
    .filter(Boolean);

/** A specification value as text: lists and objects are joined with commas. */
export const specText = (value: unknown) =>
  typeof value === 'object' && value !== null ? Object.values(value).join(', ') : String(value ?? '');

/** The value of a specification row, matched case-insensitively by name ('' when missing). */
export const specValue = (specifications: Product['specifications'], name: string) =>
  specText(Object.entries(specifications || {}).find(([key]) => key.toLowerCase() === name)?.[1] ?? '');

/**
 * Sizes a product comes in, from its "Sizes" specification. The server reads the same
 * row the same way (store/pricing.py) and rejects an order line without one of them.
 */
export const productSizes = (product: Pick<Product, 'specifications'> | null | undefined) =>
  splitList(specValue(product?.specifications, 'sizes'));

/** Same size, ignoring case and surrounding spaces (the server matches sizes this way too). */
export const sameSize = (a?: string | null, b?: string | null) =>
  (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
