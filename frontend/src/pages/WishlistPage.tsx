import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { Heart, ShoppingBag } from "lucide-react";
import { useWishlist } from "../contexts/WishlistContext";
import { useProducts } from "../contexts/ProductContext";
import { useCart } from "../contexts/CartContext";
import { Product } from "../types";
import { formatPrice } from '../config';
import { useConfirm } from '../contexts/ConfirmContext';

const WishlistPage: React.FC = () => {
  const { items, removeItem, clearWishlist } = useWishlist();
  const confirm = useConfirm();
  const { getProductById } = useProducts();
  const { addItem } = useCart();

  useEffect(() => {
    document.title = "My Wishlist | CrystalReadymade";
  }, []);

  const wishlistProducts = items
    .map((item) => getProductById(item.productId))
    .filter((product): product is Product => product !== undefined);

  const handleRemoveFromWishlist = (productId: string) => {
    removeItem(productId);
  };

  const handleAddToCart = (product: Product) => {
    addItem(product, 1);
  };

  const handleClearWishlist = async () => {
    if (await confirm({ title: 'Clear your wishlist?', message: 'All saved items will be removed.', confirmText: 'Clear wishlist', danger: true })) {
      clearWishlist();
    }
  };

  return (
    <div className="page">
      <div className="section">
        <div className="container mx-auto">
      <h1 className="h1 mb-6">My Wishlist</h1>

      {wishlistProducts.length > 0 ? (
        <>
          <div className="flex justify-between mb-6">
            <p className="text-muted">
              {wishlistProducts.length}{" "}
              {wishlistProducts.length === 1 ? "item" : "items"}
            </p>
            <button
              onClick={handleClearWishlist}
              className="text-red-600 hover:text-red-700"
            >
              Clear Wishlist
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {wishlistProducts.map((product) => (
              <div
                key={product.id}
                className="card overflow-hidden"
              >
                <div className="relative pt-[60%]">
                  <img
                    src={product.images?.[0] || "/fallback.jpg"}
                    alt={product.name || "Product"}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                </div>

                <div className="p-4">
                  <Link
                    to={`/product/${product.slug}`}
                    className="text-lg font-medium text-text hover:text-brand mb-2 block"
                  >
                    {product.name}
                  </Link>

                  <div className="flex items-center justify-between mb-4">
                    <div>
                      {product.salePrice != null ? (
                        <div className="flex items-center">
                          <span className="text-lg font-semibold text-text">
                            {formatPrice(product.salePrice)}
                          </span>
                          {product.price != null && (
                            <span className="ml-2 text-sm text-muted line-through">
                              {formatPrice(product.price)}
                            </span>
                          )}
                        </div>
                      ) : product.price != null ? (
                        <span className="text-lg font-semibold text-text">
                          {formatPrice(product.price)}
                        </span>
                      ) : (
                        <span className="text-sm text-muted">Price not available</span>
                      )}
                    </div>

                    <div className="flex items-center">
                      <span className="text-yellow-400 mr-1">★</span>
                      <span className="text-sm text-muted">
                        {product.ratings != null ? product.ratings.toFixed(1) : "N/A"}
                      </span>
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleAddToCart(product)}
                      disabled={!product.stock}
                      className={`flex-1 flex items-center justify-center px-4 py-2 rounded-full ${
                        product.stock
                          ? "bg-brand text-white hover:bg-brand-strong"
                          : "bg-surface-muted text-muted cursor-not-allowed"
                      } transition-colors`}
                    >
                      <ShoppingBag size={16} className="mr-2" />
                      {product.stock ? "Add to Cart" : "Out of Stock"}
                    </button>

                    <button
                      onClick={() => handleRemoveFromWishlist(product.id)}
                      className="p-2 rounded-full border border-red-500 text-red-500 hover:bg-red-50"
                      aria-label="Remove from wishlist"
                    >
                      <Heart size={16} className="fill-current" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="text-center py-16 bg-surface-muted rounded-2xl border border-line">
          <div className="flex justify-center mb-4">
            <Heart size={48} className="text-muted" />
          </div>
          <h2 className="h3 mb-2">
            Your wishlist is empty
          </h2>
          <p className="text-muted mb-6">
            Items added to your wishlist will be saved here.
          </p>
          <Link
            to="/products"
            className="btn btn-primary"
          >
            Start Shopping
          </Link>
        </div>
      )}
        </div>
      </div>
    </div>
  );
};

export default WishlistPage;

