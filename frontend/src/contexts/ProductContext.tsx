import React, {
  createContext,
  useState,
  useContext,
  useMemo,
  useEffect,
} from "react";
import { Product, FilterOptions, Category, Brand } from "../types";
import { API_BASE } from '../config';

interface ProductContextValue {
  loading: boolean;
  products: Product[];
  categories: Category[];
  brands: Brand[];
  filteredProducts: Product[];
  filterOptions: FilterOptions;
  setFilterOptions: React.Dispatch<React.SetStateAction<FilterOptions>>;
  getProductById: (id: string) => Product | undefined;
  getProductBySlug: (slug: string) => Product | undefined;
  searchProducts: (query: string) => Product[];
  clearFilters: () => void;
  deleteProduct: (id: string) => Promise<void>;
  refreshProducts: () => Promise<void>;
}

const normalizeProduct = (p: any): Product => ({
  ...p,
  id: p.id || p._id,
  category: p.category || p.category_name || p.category?.name || '',
  categorySlug: p.categorySlug || p.category_slug || p.category?.slug || '',
  brand: p.brand || p.brand_name || p.brand?.name || '',
  brandSlug: p.brandSlug || p.brand_slug || p.brand?.slug || '',
  price: Number(p.price || 0),
  salePrice: p.salePrice ? Number(p.salePrice) : undefined,
  stock: p.stock ?? p.in_stock ?? p.inStock ?? (Number(p.quantity) > 0),
  quantity: Number(p.quantity || 0),
  ratings: Number(p.ratingAverage ?? p.ratings ?? 0),
  ratingAverage: Number(p.ratingAverage ?? p.ratings ?? 0),
  reviewCount: p.reviewCount ?? p.reviews?.length ?? 0,
  reviews: (p.reviews || []).map((r: any) => ({
    ...r,
    rating: Number(r.rating || 0)
  })),
});

const ProductContext = createContext<ProductContextValue>({
  loading: false,
  products: [],
  categories: [],
  brands: [],
  filteredProducts: [],
  filterOptions: {},
  setFilterOptions: () => {
    throw new Error("setFilterOptions must be used within ProductProvider");
  },
  getProductById: () => undefined,
  getProductBySlug: () => undefined,
  searchProducts: () => [],
  clearFilters: () => {},
  deleteProduct: async () => {},
  refreshProducts: async () => {},
});

export const useProducts = () => useContext(ProductContext);

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({});

  const fetchWithRetry = async (url: string, options = {}, retries = 3) => {
    try {
      const response = await fetch(url, options);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return response;
    } catch (error) {
      if (retries > 0) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        return fetchWithRetry(url, options, retries - 1);
      }
      throw error;
    }
  };

  
  useEffect(() => {
    const fetchData = async () => {
      try {

        const [productRes, categoryRes, brandRes] = await Promise.all([
          fetchWithRetry(`${API_BASE}/api/products`),
          fetchWithRetry(`${API_BASE}/api/products/categories`),
          fetchWithRetry(`${API_BASE}/api/products/brands`)
        ]);


        const [productData, categoryData, brandData] = await Promise.all([
          productRes.json(),
          categoryRes.json(),
          brandRes.json()
        ]);

        setProducts(productData.map(normalizeProduct));
        setCategories(categoryData.map((c: any) => {
          // API may return 'parentId' (camelCase) or 'parent_id' (snake_case)
          const rawParentId = c.parentId ?? c.parent_id ?? null;
          return {
            ...c,
            id: String(c.id),
            parentId: rawParentId !== null && rawParentId !== undefined ? String(rawParentId) : undefined,
          };
        }));
        setBrands(brandData.map((b: any) => ({ ...b, id: String(b.id) })));
      } catch (error) {
        console.error("Failed to fetch product data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getCategoryAndDescendantSlugs = (categorySlug: string) => {
    const parentCategory = categories.find(
      (category) => category.slug === categorySlug || category.name.toLowerCase() === categorySlug.toLowerCase()
    );

    if (!parentCategory) {
      return [categorySlug];
    }

    const slugs = new Set<string>([parentCategory.slug]);

    const collectChildren = (parentId: string) => {
      categories
        .filter((category) => category.parentId === parentId)
        .forEach((child) => {
          if (!slugs.has(child.slug)) {
            slugs.add(child.slug);
            collectChildren(child.id);
          }
        });
    };

    collectChildren(parentCategory.id);
    return Array.from(slugs);
  };

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (filterOptions.category) {
      const categorySlugs = getCategoryAndDescendantSlugs(filterOptions.category);
      result = result.filter((p) =>
        categorySlugs.includes(p.categorySlug || p.category)
      );
    }

    if (filterOptions.brand) {
      result = result.filter(p =>
        p.brandSlug
          ? p.brandSlug === filterOptions.brand
          : p.brand === filterOptions.brand
      );
    }

    if (filterOptions.minPrice !== undefined) {
      result = result.filter(p => {
        const price = p.salePrice || p.price;
        return price >= filterOptions.minPrice!;
      });
    }

    if (filterOptions.maxPrice !== undefined) {
      result = result.filter(p => {
        const price = p.salePrice || p.price;
        return price <= filterOptions.maxPrice!;
      });
    }

    if (filterOptions.rating !== undefined) {
      result = result.filter(p => p.ratings >= filterOptions.rating!);
    }

    if (filterOptions.tags?.length) {
      result = result.filter(p =>
        filterOptions.tags!.some(tag => p.tags.includes(tag))
      );
    }

    if (filterOptions.search?.trim()) {
      const terms = filterOptions.search.toLowerCase().split(' ').filter(Boolean);
      result = result.filter(p => {
        const text = `
          ${p.name}
          ${p.description}
          ${p.category}
          ${p.brand}
          ${p.tags.join(' ')}
        `.toLowerCase();
        return terms.every(term => text.includes(term));
      });
    }

    if (filterOptions.sortBy) {
      switch (filterOptions.sortBy) {
        case "price-asc":
          result.sort((a, b) => (a.salePrice || a.price) - (b.salePrice || b.price));
          break;
        case "price-desc":
          result.sort((a, b) => (b.salePrice || b.price) - (a.salePrice || a.price));
          break;
        case "newest":
          result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          break;
        case "popular":
          result.sort((a, b) => b.ratings - a.ratings);
          break;
      }
    }

    return result;
  }, [filterOptions, products]);

  const getProductById = (id: string) => 
    products.find(p => String(p.id) === String(id) || (p as Product & { _id?: string })._id === id);

  const getProductBySlug = (slug: string) => 
    products.find(p => p.slug === slug);

  const searchProducts = (query: string) => {
    if (!query.trim()) return [];
    const terms = query.toLowerCase().split(" ");
    return products.filter(p => {
      const text = `
        ${p.name}
        ${p.description}
        ${p.category}
        ${p.brand}
        ${p.tags.join(" ")}
      `.toLowerCase();
      return terms.some(term => text.includes(term));
    });
  };

  const clearFilters = () => setFilterOptions({});

  // Re-fetch the product list, e.g. after an admin creates or edits a product.
  const refreshProducts = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/products`);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const productData = await response.json();
      setProducts(productData.map(normalizeProduct));
    } catch (error) {
      console.error("Failed to refresh products:", error);
    }
  };

  const deleteProduct = async (productId: string) => {
    try {
      const response = await fetchWithRetry(`${API_BASE}/api/products/${productId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
        },
      });

      if (!response.ok) throw new Error("Failed to delete product");
      setProducts(prev => prev.filter(p => p.id !== productId));
    } catch (error) {
      console.error("Error deleting product:", error);
    }
  };

  return (
    <ProductContext.Provider
      value={{
        loading,
        products,
        categories,
        brands,
        filteredProducts,
        filterOptions,
        setFilterOptions,
        getProductById,
        getProductBySlug,
        searchProducts,
        clearFilters,
        deleteProduct,
        refreshProducts,
      }}
    >
      {children}
    </ProductContext.Provider>
  );
};