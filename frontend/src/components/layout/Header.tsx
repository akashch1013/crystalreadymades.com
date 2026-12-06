import React, { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, ShoppingBag, Heart, User, Shield, ChevronDown, Home, School } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { useProducts } from '../../contexts/ProductContext';
import { formatPrice } from '../../config';
import MobileMenu, { BurgerIcon } from './MobileMenu';
import { isSchoolUniformCategory } from './navUtils';

const Header: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const { itemCount: cartItemCount } = useCart();
  const { searchProducts, categories } = useProducts();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeMobileMenu = useCallback(() => setShowMobileMenu(false), []);

  // All root-level categories (no parent) become dropdown headers
  const parentCategories = categories.filter((c) => !c.parentId);

  // Map from parent id → its children
  const childrenByParent: Record<string, typeof categories> = {};
  categories.forEach((c) => {
    if (c.parentId) {
      if (!childrenByParent[c.parentId]) childrenByParent[c.parentId] = [];
      childrenByParent[c.parentId].push(c);
    }
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery)}`);
      setShowSearchResults(false);
      setSearchQuery('');
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);

    if (query.trim().length > 2) {
      const results = searchProducts(query);
      setSearchResults((results || []).slice(0, 5));// Limit to 5 results
      setShowSearchResults(true);
    } else {
      setShowSearchResults(false);
    }
  };

  const handleSearchResultClick = (slug: string) => {
    setShowSearchResults(false);
    setSearchQuery('');
    navigate(`/product/${slug}`);
  };

  const toggleMobileMenu = () => {
    setShowMobileMenu((open) => !open);
  };

  return (
    <header className="sticky top-0 bg-surface/90 backdrop-blur border-b border-line z-50 transition-all duration-300">
      <div className="container mx-auto">
        <div className="flex items-center justify-between py-4">
          <div className="flex items-center">
            {/* Logo */}
            <Link to="/" className="flex items-center">
              <img
                src="/Logo/Hero_Logo.png"
                alt="Crystal Readymade Logo"
                className="h-10 md:h-12 w-auto"
              />
            </Link>
          </div>

          {/* Search Bar - Desktop */}
          <div className="hidden md:block relative flex-grow max-w-md mx-8">
            <form onSubmit={handleSearch} className="relative">
              <input
                type="text"
                placeholder="Search products..."
                className="input rounded-full pr-10"
                value={searchQuery}
                onChange={handleSearchChange}
                onBlur={() => setTimeout(() => setShowSearchResults(false), 200)}
              />
              <button
                type="submit"
                className="absolute right-0 top-0 mt-2.5 mr-4 text-muted hover:text-brand"
              >
                <Search size={20} />
              </button>

              {/* Search Results Dropdown */}
              {showSearchResults && searchResults.length > 0 && (
                <div className="absolute z-50 w-full mt-2 bg-surface border border-line rounded-2xl shadow-soft overflow-hidden">
                  {searchResults.map(product => (
                    <div
                      key={product.id}
                      className="px-4 py-3 hover:bg-surface-muted cursor-pointer flex items-center"
                      onClick={() => handleSearchResultClick(product.slug)}
                    >
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-10 h-10 object-cover rounded-lg mr-3"
                      />
                      <div>
                        <div className="font-medium text-text">{product.name}</div>
                        <div className="text-sm text-muted">
                          {formatPrice(product.salePrice || product.price)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </form>
          </div>

          {/* Navigation Links - Desktop */}
          <nav className="hidden md:flex items-center text-sm">
            {/* Home */}
            <Link to="/" className="px-3 py-2 text-muted hover:text-brand transition-colors font-medium">
              Home
            </Link>

            {/* Divider */}
            <div className="w-px h-4 bg-line mx-1" />

            {/* Dynamic Category Dropdowns */}
            {parentCategories.map((parent) => {
              const children = childrenByParent[parent.id] || [];
              const isUniforms = isSchoolUniformCategory(parent);
              return (
                <div key={parent.id} className="relative group py-2 px-3">
                  <button className="flex items-center text-muted hover:text-brand transition-colors">
                    {parent.name}
                    <ChevronDown size={16} className="ml-1" />
                  </button>
                  <div className="absolute left-0 mt-0 w-64 bg-surface rounded-lg shadow-soft py-2 z-50
                                  opacity-0 invisible group-hover:opacity-100 group-hover:visible
                                  transition-all duration-200 border border-line">
                    {isUniforms && (
                      <>
                        <Link
                          to="/school-uniforms"
                          className="flex items-center px-4 py-2.5 text-sm font-medium text-brand hover:bg-surface-muted"
                        >
                          <School size={16} className="mr-2" /> Shop by school
                        </Link>
                        <hr className="my-1 border-line" />
                      </>
                    )}
                    {children.length > 0 ? (
                      children.map((child) => (
                        <Link
                          key={child.id}
                          to={`/products?category=${encodeURIComponent(child.slug)}`}
                          className="block px-4 py-2.5 text-sm text-muted hover:bg-surface-muted hover:text-brand"
                        >
                          {child.name}
                        </Link>
                      ))
                    ) : (
                      <div className="px-4 py-2.5 text-sm text-muted italic">No sub-categories yet</div>
                    )}
                    <hr className="my-1 border-line" />
                    <Link
                      to={`/products?category=${encodeURIComponent(parent.slug)}`}
                      className="block px-4 py-2.5 text-sm font-medium text-brand hover:bg-surface-muted"
                    >
                      View All {parent.name}
                    </Link>
                  </div>
                </div>
              );
            })}

            {/* Divider */}
            <div className="w-px h-4 bg-line mx-2" />

            <Link to="/our-story" className="px-3 py-2 text-muted hover:text-brand transition-colors">
              Our Story
            </Link>
            <Link to="/blog" className="px-3 py-2 text-muted hover:text-brand transition-colors">
              Blog
            </Link>
          </nav>

          {/* Icons - Desktop */}
          <div className="hidden md:flex items-center space-x-4">
            {/* The cart is open to everyone; login is asked for at checkout. */}
            <Link to="/cart" className="relative text-muted hover:text-brand" aria-label="Cart">
              <ShoppingCart size={22} />
              {cartItemCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-brand text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {cartItemCount}
                </span>
              )}
            </Link>
            {isAuthenticated ? (
              <>
                {/* Desktop wishlist icon moved into the account dropdown menu */}
                {/* <Link to="/wishlist" className="relative text-muted hover:text-brand">
                  <Heart size={22} />
                  {wishlistItemCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-brand text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {wishlistItemCount}
                    </span>
                  )}
                </Link> */}
                {/* Top notification icon hidden on desktop */}
                {/* <Link to="/notifications" className="relative text-muted hover:text-brand">
                  <Bell size={22} />
                  {notificationCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-brand text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {notificationCount}
                    </span>
                  )}
                </Link> */}
                <div className="relative group py-2"> {/* Added padding to bridge the gap for hover */}
                  <button className="flex items-center text-muted hover:text-brand transition-all duration-200">
                    <User size={22} />
                    <span className="ml-1 font-medium text-sm">{user?.name ? user.name.split(' ')[0] : 'Guest'}</span>
                  </button>

                  {/* Dropdown Menu with improved hover behavior */}
                  <div className="absolute right-0 mt-0 w-48 bg-surface rounded-lg shadow-soft py-2 z-50 
                                  opacity-0 invisible group-hover:opacity-100 group-hover:visible 
                                  transition-all duration-200 border border-line shadow-soft bg-surface">
                    <Link to="/account" className="flex items-center px-4 py-2.5 text-sm text-muted hover:bg-surface-muted hover:text-brand">
                      <User size={16} className="mr-2" /> My Account
                    </Link>
                    <Link to="/orders" className="flex items-center px-4 py-2.5 text-sm text-muted hover:bg-surface-muted hover:text-brand">
                      <ShoppingBag size={16} className="mr-2" /> My Orders
                    </Link>
                    <Link to="/wishlist" className="flex items-center px-4 py-2.5 text-sm text-muted hover:bg-surface-muted hover:text-brand">
                      <Heart size={16} className="mr-2" /> Wishlist
                    </Link>
                    {user?.role === 'admin' && (
                      <Link to="/admin" className="flex items-center px-4 py-2.5 text-sm text-muted hover:bg-surface-muted hover:text-brand">
                        <Shield size={16} className="mr-2" /> Admin Dashboard
                      </Link>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <Link
                to="/login"
                className="flex items-center text-muted hover:text-brand"
              >
                <User size={22} />
                <span className="ml-1 text-sm">Login</span>
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            {/* Home icon — mobile only */}
            <Link
              to="/"
              className="rounded-full p-2 text-muted hover:text-brand transition-colors"
              aria-label="Home"
            >
              <Home size={22} />
            </Link>

            {isAuthenticated && (
              <Link
                to="/account"
                className="rounded-full p-2 text-muted hover:text-brand transition-colors md:hidden"
                aria-label="My Account"
              >
                <User size={22} />
              </Link>
            )}

            <Link to="/cart" className="relative mr-4 text-muted" aria-label="Cart">
              <ShoppingCart size={22} />
              {cartItemCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-brand text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {cartItemCount}
                </span>
              )}
            </Link>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={toggleMobileMenu}
              className="-mr-2 rounded-full p-2 text-muted transition-colors hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
              aria-label={showMobileMenu ? 'Close menu' : 'Open menu'}
              aria-expanded={showMobileMenu}
              aria-controls="mobile-menu"
            >
              <BurgerIcon open={showMobileMenu} />
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden pb-4">
          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              placeholder="Search products..."
              className="input rounded-full pr-10"
              value={searchQuery}
              onChange={handleSearchChange}
              onBlur={() => setTimeout(() => setShowSearchResults(false), 200)}
            />
            <button
              type="submit"
              className="absolute right-0 top-0 mt-2.5 mr-4 text-muted hover:text-brand"
            >
              <Search size={20} />
            </button>

            {/* Mobile Search Results Dropdown */}
            {showSearchResults && searchResults.length > 0 && (
              <div className="absolute z-50 w-full mt-2 bg-surface border border-line rounded-2xl shadow-soft overflow-hidden">
                {searchResults.map(product => (
                  <div
                    key={product.id}
                    className="px-4 py-3 hover:bg-surface-muted cursor-pointer flex items-center"
                    onClick={() => handleSearchResultClick(product.slug)}
                  >
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-10 h-10 object-cover rounded-lg mr-3"
                    />
                    <div>
                      <div className="font-medium text-text">{product.name}</div>
                      <div className="text-sm text-muted">
                        {formatPrice(product.salePrice || product.price)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      </div>

      {/* Mobile Menu: full-screen overlay, portalled to <body> */}
      <MobileMenu open={showMobileMenu} onClose={closeMobileMenu} triggerRef={menuButtonRef} />
    </header>
  );
};

export default Header;
