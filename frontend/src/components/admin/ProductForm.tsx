import React, { useState, useMemo } from "react";
import { Product, Category } from "../../types";
import { API_BASE } from '../../config';
import { useProducts } from "../../contexts/ProductContext";

// The API also returns the category/brand ids; ProductContext keeps them on
// the product object even though the shared Product type does not list them.
type ProductWithIds = Product & {
  categoryId?: number | string;
  brandId?: number | string;
};

interface ProductFormProps {
  product?: ProductWithIds;
  onSubmit: (product: any) => void | Promise<void>;
}

// API field names (camelCase) -> form field names used for inline errors.
const API_FIELD_TO_FORM: Record<string, string> = {
  categoryId: "categoryId",
  brandId: "brandId",
  salePrice: "salePrice",
  price: "price",
  name: "name",
  description: "description",
  quantity: "quantity",
  images: "images",
};

const FIELD_LABELS: Record<string, string> = {
  categoryId: "Category",
  brandId: "Brand",
  salePrice: "Sale price",
  price: "Price",
  name: "Name",
  description: "Description",
  quantity: "Quantity",
  images: "Images",
  slug: "Slug",
  tags: "Tags",
  specifications: "Specifications",
};

const firstMessage = (value: unknown): string => {
  if (Array.isArray(value)) return value.map(firstMessage).filter(Boolean).join(" ");
  if (value && typeof value === "object") return Object.values(value).map(firstMessage).filter(Boolean).join(" ");
  return value == null ? "" : String(value);
};

const ProductForm: React.FC<ProductFormProps> = ({ product, onSubmit }) => {
  const { categories, brands } = useProducts();
  const [formData, setFormData] = useState({
    name: product?.name || "",
    description: product?.description || "",
    price: product?.price || 0,
    salePrice: product?.salePrice || 0,
    categoryId: product?.categoryId != null ? String(product.categoryId) : "",
    brandId: product?.brandId != null ? String(product.brandId) : "",
    quantity: product?.quantity || 0,
    images: product?.images || [],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  // Products belong to leaf categories (ones with no subcategories).
  const leafCategories = useMemo(() => {
    const byId = new Map(categories.map((c: Category) => [String(c.id), c]));
    const parentIds = new Set(
      categories.filter((c: Category) => c.parentId).map((c: Category) => String(c.parentId))
    );
    const label = (c: Category): string => {
      const parent = c.parentId ? byId.get(String(c.parentId)) : undefined;
      return parent ? `${label(parent)} › ${c.name}` : c.name;
    };
    return categories
      .filter((c: Category) => !parentIds.has(String(c.id)))
      .map((c: Category) => ({ id: String(c.id), label: label(c) }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [categories]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value, type } = e.target;

    const parsedValue: string | number =
      type === "number" ? (value === "" ? 0 : parseFloat(value)) : value;

    setFormData((prev) => ({
      ...prev,
      [name]: parsedValue,
    }));

    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleImageChange = (index: number, value: string) => {
    const newImages = [...formData.images];
    newImages[index] = value;
    setFormData((prev) => ({ ...prev, images: newImages }));
  };

  const addImageField = () => {
    setFormData((prev) => ({
      ...prev,
      images: [...prev.images, ""],
    }));
  };

  const removeImageField = (index: number) => {
    if (formData.images.length <= 1) return;

    const newImages = [...formData.images];
    newImages.splice(index, 1);
    setFormData((prev) => ({ ...prev, images: newImages }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Product name is required";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Product description is required";
    }

    if (formData.price <= 0) {
      newErrors.price = "Price must be greater than 0";
    }

    if (formData.salePrice > 0 && formData.salePrice >= formData.price) {
      newErrors.salePrice = "Sale price must be less than regular price";
    }

    if (!formData.categoryId) {
      newErrors.categoryId = "Category is required";
    }

    if (!formData.brandId) {
      newErrors.brandId = "Brand is required";
    }

    if (formData.quantity < 0) {
      newErrors.quantity = "Quantity cannot be negative";
    }

    const hasEmptyImage = formData.images.some((img) => !img.trim());
    if (hasEmptyImage) {
      newErrors.images = "All image URLs must be provided";
    }

    return newErrors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setSubmitError([]);
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    try {
      setLoading(true);

      // camelCase keys: the API's camel-case parser maps them to snake_case.
      // The slug is generated (and kept unique) by the server; stock status
      // follows the quantity.
      const productData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: formData.price,
        salePrice: formData.salePrice > 0 ? formData.salePrice : null,
        categoryId: Number(formData.categoryId),
        brandId: Number(formData.brandId),
        quantity: formData.quantity,
        images: formData.images.map((img) => img.trim()),
      };

      const token = localStorage.getItem("token");
      const apiUrl = API_BASE;

      const url = product 
        ? `${apiUrl}/api/products/${product.id}` 
        : `${apiUrl}/api/products`;

      const method = product ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(productData),
      });

      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const action = product ? "update" : "create";
        if (response.status === 401 || response.status === 403) {
          setSubmitError([
            firstMessage(result?.detail) || `You are not allowed to ${action} products. Please log in as an admin.`,
          ]);
          return;
        }
        if (result && typeof result === "object" && !Array.isArray(result)) {
          const fieldErrors: Record<string, string> = {};
          const messages: string[] = [];
          Object.entries(result).forEach(([key, value]) => {
            const message = firstMessage(value);
            if (!message) return;
            const formField = API_FIELD_TO_FORM[key];
            if (formField) fieldErrors[formField] = message;
            const fieldLabel = FIELD_LABELS[key];
            messages.push(fieldLabel ? `${fieldLabel}: ${message}` : message);
          });
          setErrors(fieldErrors);
          setSubmitError(messages.length ? messages : [`Failed to ${action} product (HTTP ${response.status}).`]);
        } else {
          setSubmitError([`Failed to ${action} product (HTTP ${response.status}).`]);
        }
        return;
      }

      await onSubmit(result);
    } catch (error) {
      console.error("Error saving product:", error);
      setSubmitError([
        `Could not save the product: ${error instanceof Error ? error.message : "network error"}. Please try again.`,
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-6">
      {submitError.length > 0 && (
        <div className="alert alert-error" role="alert">
          <p className="font-medium">
            {product ? "The product could not be updated." : "The product could not be created."}
          </p>
          <ul className="mt-1 list-disc pl-5">
            {submitError.map((message, index) => (
              <li key={index}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <label
          htmlFor="name"
          className="label block mb-1"
        >
          Product Name
        </label>
        <input
          type="text"
          id="name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          className={`input${errors.name ? " border-red-500" : ""}`}
        />
        {errors.name && (
          <p className="mt-1 text-sm text-red-600">{errors.name}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="description"
          className="label block mb-1"
        >
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          value={formData.description}
          onChange={handleChange}
          className={`textarea${errors.description ? " border-red-500" : ""}`}
        />
        {errors.description && (
          <p className="mt-1 text-sm text-red-600">{errors.description}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="price"
            className="label block mb-1"
          >
            Price (₹)
          </label>
          <input
            type="number"
            id="price"
            name="price"
            min="0"
            step="0.01"
            value={formData.price}
            onChange={handleChange}
            className={`input${errors.price ? " border-red-500" : ""}`}
          />
          {errors.price && (
            <p className="mt-1 text-sm text-red-600">{errors.price}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="salePrice"
            className="label block mb-1"
          >
            Sale Price (₹) <span className="text-muted">(Optional)</span>
          </label>
          <input
            type="number"
            id="salePrice"
            name="salePrice"
            min="0"
            step="0.01"
            value={formData.salePrice || ""}
            onChange={handleChange}
            className={`input${errors.salePrice ? " border-red-500" : ""}`}
          />
          {errors.salePrice && (
            <p className="mt-1 text-sm text-red-600">{errors.salePrice}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="categoryId"
            className="label block mb-1"
          >
            Category
          </label>
          <select
            id="categoryId"
            name="categoryId"
            value={formData.categoryId}
            onChange={handleChange}
            className={`select${errors.categoryId ? " border-red-500" : ""}`}
          >
            <option value="">Select Category</option>
            {leafCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
          {errors.categoryId && (
            <p className="mt-1 text-sm text-red-600">{errors.categoryId}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="brandId"
            className="label block mb-1"
          >
            Brand
          </label>
          <select
            id="brandId"
            name="brandId"
            value={formData.brandId}
            onChange={handleChange}
            className={`select${errors.brandId ? " border-red-500" : ""}`}
          >
            <option value="">Select Brand</option>
            {brands.map((brand) => (
              <option key={brand.id} value={String(brand.id)}>
                {brand.name}
              </option>
            ))}
          </select>
          {errors.brandId && (
            <p className="mt-1 text-sm text-red-600">{errors.brandId}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="quantity"
            className="label block mb-1"
          >
            Quantity in Stock
          </label>
          <input
            type="number"
            id="quantity"
            name="quantity"
            min="0"
            value={formData.quantity}
            onChange={handleChange}
            className={`input${errors.quantity ? " border-red-500" : ""}`}
          />
          {errors.quantity && (
            <p className="mt-1 text-sm text-red-600">{errors.quantity}</p>
          )}
        </div>

        <div className="flex items-center">
          <p className="text-sm text-muted">
            {formData.quantity > 0
              ? "Shown as in stock."
              : "Shown as out of stock while the quantity is 0."}
          </p>
        </div>
      </div>

      <div>
        <label className="label block mb-1">
          Product Images
        </label>
        {formData.images.map((image, index) => (
          <div key={index} className="flex items-center mb-2">
            <input
              type="text"
              value={image}
              onChange={(e) => handleImageChange(index, e.target.value)}
              placeholder="Image URL"
              className="input flex-grow"
            />
            <button
              type="button"
              onClick={() => removeImageField(index)}
              disabled={formData.images.length <= 1}
              className="ml-2 text-red-600 hover:text-red-800 disabled:text-muted"
            >
              Remove
            </button>
          </div>
        ))}
        {errors.images && (
          <p className="mt-1 text-sm text-red-600">{errors.images}</p>
        )}
        <button
          type="button"
          onClick={addImageField}
          className="text-brand hover:text-brand-strong text-sm font-medium"
        >
          + Add Another Image
        </button>
      </div>

      <div className="flex justify-end space-x-4">
        <button
          type="button"
          onClick={() => window.history.back()}
          className="btn btn-secondary"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary disabled:opacity-60"
        >
          {loading ? "Saving..." : product ? "Update Product" : "Add Product"}
        </button>
      </div>
    </form>
  );
};

export default ProductForm;
