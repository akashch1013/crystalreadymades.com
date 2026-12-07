import React from 'react';
import { Link } from 'react-router-dom';
import { X, Plus, Minus } from 'lucide-react';
import { CartItem as CartItemType } from '../../types';
import { useCart } from '../../contexts/CartContext';
import { useToast } from '../../contexts/ToastContext';
import { formatPrice } from '../../config';
import { useProducts } from '../../contexts/ProductContext';
import { productSizes } from '../../utils/sizes';

interface CartItemProps {
  item: CartItemType;
}

const CartItem: React.FC<CartItemProps> = ({ item }) => {
  const { items, updateQuantity, removeItem } = useCart();
  const { products } = useProducts();
  const { info } = useToast();
  
  const handleQuantityChange = (newQuantity: number) => {
    updateQuantity(item.id, newQuantity);
  };
  
  const handleRemove = () => {
    removeItem(item.id);
    info(`${item.name}${item.size ? ` (${item.size})` : ''} removed from cart`);
  };
  
  // Calculate the price (use sale price if available)
  const price = item.salePrice || item.price;
  const totalPrice = price * item.quantity;
  // Stock is per product, so other sizes of this product in the cart use up part of it.
  const heldByOtherSizes = items
    .filter(other => other.id !== item.id && String(other.productId) === String(item.productId))
    .reduce((sum, other) => sum + other.quantity, 0);
  const maxQuantity =
    typeof item.availableQuantity === 'number' ? Math.max(0, item.availableQuantity - heldByOtherSizes) : undefined;
  const hasStockLimit = typeof maxQuantity === 'number';
  const reachedStockLimit = hasStockLimit && item.quantity >= maxQuantity;
  
  const product = products.find(p => String(p.id) === String(item.productId));
  // Older lines have no slug; fall back to the catalogue, then to a guess from the name.
  const productSlug = item.slug || product?.slug || item.name.toLowerCase().replace(/\s+/g, '-');
  // Carts saved before sizes existed can hold a sized product without a size; checkout needs one.
  const needsSize = !item.size && productSizes(product).length > 0;

  return (
    <div className="flex flex-col sm:flex-row py-5 sm:py-6 border-b border-line gap-4 sm:gap-0">
      {/* Image and Product Info */}
      <div className="flex w-full sm:flex-grow sm:w-3/4">
        <div className="w-20 h-20 sm:w-24 sm:h-24 flex-shrink-0 overflow-hidden rounded-xl border border-line">
          <img
            src={item.image}
            alt={item.name}
            className="h-full w-full object-cover object-center"
          />
        </div>
        
        <div className="ml-3 sm:ml-4 flex flex-1 flex-col justify-between">
          <div>
            <div className="flex justify-between items-start">
              <Link to={`/product/${productSlug}`} className="text-base sm:text-lg font-medium text-text hover:text-brand line-clamp-2 pr-2">
                {item.name}
              </Link>
              <button
                onClick={handleRemove}
                type="button"
                className="text-muted hover:text-red-500 sm:hidden flex-shrink-0 mt-1"
                aria-label={`Remove ${item.name}${item.size ? `, size ${item.size}` : ''}`}
              >
                <X size={18} />
              </button>
            </div>
            {item.size && (
              <p className="mt-1 text-sm text-muted">
                Size: <span className="font-medium text-text">{item.size}</span>
              </p>
            )}
            {needsSize && (
              <p className="mt-1 text-sm text-red-600">
                No size chosen. Remove this item and{' '}
                <Link to={`/product/${productSlug}`} className="font-medium underline hover:text-red-700">
                  add it again in your size
                </Link>
                .
              </p>
            )}
            {/* Using hidden on mobile for price row inside details instead we show it at bottom */}
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mt-2 sm:mt-0 gap-2 sm:gap-0">
            <div className="flex items-center">
              <button
                onClick={() => handleQuantityChange(item.quantity - 1)}
                className="text-muted hover:text-text border border-line rounded-l-lg sm:rounded-l-xl p-1 sm:p-1.5 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={item.quantity <= 1}
                aria-label="Decrease quantity"
              >
                <Minus size={14} className="sm:w-4 sm:h-4" />
              </button>
              <span className="w-8 sm:w-10 text-center border-y border-line py-1.5 text-sm sm:text-base">
                {item.quantity}
              </span>
              <button
                onClick={() => handleQuantityChange(item.quantity + 1)}
                className="text-muted hover:text-text border border-line rounded-r-lg sm:rounded-r-xl p-1 sm:p-1.5 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={reachedStockLimit}
                aria-label="Increase quantity"
              >
                <Plus size={14} className="sm:w-4 sm:h-4" />
              </button>
            </div>
            {hasStockLimit && (
              <p className="text-xs text-muted">
                {reachedStockLimit ? `Only ${maxQuantity} available` : `${maxQuantity} available`}
              </p>
            )}
            
            <div className="flex items-baseline">
              <p className="text-base sm:text-lg font-medium text-text">
                {formatPrice(totalPrice)}
              </p>
              {item.salePrice && (
                <p className="ml-1.5 sm:ml-2 text-xs sm:text-sm text-muted line-through">
                  {formatPrice((item.price * item.quantity))}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* Remove - Desktop */}
      <div className="hidden sm:flex items-center justify-center ml-4">
        <button
          onClick={handleRemove}
          type="button"
          className="text-muted hover:text-text"
          aria-label={`Remove ${item.name}${item.size ? `, size ${item.size}` : ''}`}
        >
          <X size={20} />
        </button>
      </div>
    </div>
  );
};

export default CartItem;
