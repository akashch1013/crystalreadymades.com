import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { useWishlist } from "../contexts/WishlistContext";
import { useProducts } from "../contexts/ProductContext";
import { Product } from "../types";
import ProductCard from '../components/products/ProductCard';
import { useConfirm } from '../contexts/ConfirmContext';

const WishlistPage: React.FC = () => {
  const { items, clearWishlist } = useWishlist();
  const confirm = useConfirm();
  const { getProductById } = useProducts();

  useEffect(() => {
    document.title = "My Wishlist | CrystalReadymade";
  }, []);

  const wishlistProducts = items
    .map((item) => getProductById(item.productId))
    .filter((product): product is Product => product !== undefined);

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

          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {wishlistProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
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

