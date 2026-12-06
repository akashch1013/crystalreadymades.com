import axios from 'axios';
import { API_BASE } from '../config';
import { Product, School, SchoolDetail } from '../types';

// Same shape the product context gives the rest of the app (numbers as numbers, ids as strings).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const normalizeProduct = (p: any): Product => ({
  ...p,
  id: String(p.id),
  category: p.category || '',
  categorySlug: p.categorySlug || '',
  brand: p.brand || '',
  brandSlug: p.brandSlug || '',
  price: Number(p.price || 0),
  salePrice: p.salePrice ? Number(p.salePrice) : undefined,
  stock: p.inStock ?? Number(p.quantity) > 0,
  quantity: Number(p.quantity || 0),
  ratings: Number(p.ratingAverage ?? 0),
  ratingAverage: Number(p.ratingAverage ?? 0),
  reviewCount: p.reviews?.length ?? 0,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  reviews: (p.reviews || []).map((r: any) => ({ ...r, rating: Number(r.rating || 0) })),
});

export async function fetchSchools(): Promise<School[]> {
  const { data } = await axios.get<School[]>(`${API_BASE}/api/schools`);
  return Array.isArray(data) ? data : [];
}

export async function fetchSchool(slug: string): Promise<SchoolDetail> {
  const { data } = await axios.get(`${API_BASE}/api/schools/${encodeURIComponent(slug)}`);
  return { ...data, products: (data.products || []).map(normalizeProduct) };
}

/** Short chip label for a uniform item's category. */
export function itemTypeLabel(categorySlug: string | undefined, fallback: string): string {
  switch (categorySlug) {
    case 'school-shirts':
      return 'Shirts';
    case 'school-bottoms':
      return 'Trousers & Skirts';
    case 'school-sportswear':
      return 'Sportswear';
    case 'school-accessories':
      return 'Accessories';
    default:
      return fallback || 'Other';
  }
}
