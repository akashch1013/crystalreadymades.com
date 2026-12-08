import React, { useCallback, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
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
  const location = useLocation();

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

  const isActiveParent = (parent: (typeof categories)[number]) => {
    if (isSchoolUniformCategory(parent) && location.pathname.startsWith('/school-uniforms')) return true;
    if (location.pathname !== '/products') return false;
    const current = new URLSearchParams(location.search).get('category');
    if (!current) return false;
    return current === parent.slug || (childrenByParent[parent.id] || []).some((c) => c.slug === current);
  };

  const navItem = (active: boolean) =>
    `relative inline-flex h-11 items-center gap-1 px-4 text-sm font-medium transition-colors
     after:absolute after:inset-x-4 after:bottom-0 after:h-0.5 after:rounded-full after:transition-colors
     ${active ? 'text-brand after:bg-brand' : 'text-text/75 hover:text-brand after:bg-transparent'}`;

  const dropdownPanel =
    `absolute top-full z-50 min-w-[15rem] rounded-2xl border border-line bg-surface py-2 shadow-soft
     opacity-0 invisible translate-y-1 transition-all duration-200
     group-hover:visible group-hover:opacity-100 group-hover:translate-y-0
     group-focus-within:visible group-focus-within:opacity-100 group-focus-within:translate-y-0`;

  const dropdownLink = 'flex items-center gap-2 px-4 py-2.5 text-sm text-muted hover:bg-surface-muted hover:text-brand';

  return (
    <header className="sticky top-0 bg-surface/90 backdrop-blur border-b border-line z-50 transition-all duration-300">
      <div className="container mx-auto">
        <div className="flex items-center gap-6 py-4 md:py-3">
          {/* Logo */}
          <Link to="/" className="flex shrink-0 items-center">
            <img
              src="/Logo/Hero_Logo.png"
              alt="Crystal Readymade Logo"
              className="h-10 md:h-11 w-auto"
            />
          </Link>

          {/* Search Bar - Desktop */}
          <div className="hidden md:flex flex-1 justify-center">
            <form onSubmit={handleSearch} className="relative w-full max-w-xl" role="search">
              <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="search"
                placeholder="Search products or your school…"
                aria-label="Search products"
                className="input h-11 rounded-full border-transparent bg-surface-muted pl-11 pr-4 focus:bg-surface"
                value={searchQuery}
                onChange={handleSearchChange}
                onBlur={() => setTimeout(() => setShowSearchResults(false), 200)}
              />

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

          {/* Actions - Desktop */}
          <div className="hidden md:flex shrink-0 items-center gap-2">
            {/* The cart is open to everyone; login is asked for at checkout. */}
            <Link
              to="/cart"
              className="relative grid h-11 w-11 place-items-center rounded-full text-text/80 transition-colors hover:bg-surface-muted hover:text-brand"
              aria-label={cartItemCount > 0 ? `Cart, ${cartItemCount} items` : 'Cart'}
            >
              <ShoppingCart size={21} />
              {cartItemCount > 0 && (
                <span className="absolute right-0 top-0 bg-brand flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none tabular-nums text-white ring-2 ring-surface">
                  {cartItemCount}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <div className="relative group">
                <button
                  type="button"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-line pl-1.5 pr-3 text-sm font-medium text-text transition-colors hover:border-brand/50 hover:text-brand"
                  aria-haspopup="menu"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-brand/10 text-brand">
                    <User size={16} />
                  </span>
                  {user?.name ? user.name.split(' ')[0] : 'Account'}
                  <ChevronDown size={14} className="text-muted transition-transform group-hover:rotate-180" />
                </button>
                <div className={`${dropdownPanel} right-0 min-w-[12rem]`}>
                  <Link to="/account" className={dropdownLink}><User size={16} /> My Account</Link>
                  <Link to="/orders" className={dropdownLink}><ShoppingBag size={16} /> My Orders</Link>
                  <Link to="/wishlist" className={dropdownLink}><Heart size={16} /> Wishlist</Link>
                  {user?.role === 'admin' && (
                    <Link to="/admin" className={dropdownLink}><Shield size={16} /> Admin Dashboard</Link>
                  )}
                </div>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 text-sm font-medium text-text transition-colors hover:border-brand/50 hover:text-brand"
              >
                <User size={18} />
                Login
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden ml-auto flex items-center">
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
                <span className="absolute -top-2 -right-2 bg-brand flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none tabular-nums text-white ring-2 ring-surface">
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

      {/* Navigation - Desktop: its own row, centred under the search */}
      <nav aria-label="Main" className="hidden md:block border-t border-line/70">
        <ul className="container mx-auto flex items-center justify-center">
          <li>
            <NavLink to="/" end className={({ isActive }) => navItem(isActive)}>Home</NavLink>
          </li>
          {parentCategories.map((parent) => {
            const children = childrenByParent[parent.id] || [];
            const isUniforms = isSchoolUniformCategory(parent);
            return (
              <li key={parent.id} className="relative group">
                <button type="button" className={navItem(isActiveParent(parent))} aria-haspopup="menu">
                  {parent.name}
                  <ChevronDown size={14} className="transition-transform group-hover:rotate-180" />
                </button>
                <div className={`${dropdownPanel} left-1/2 -translate-x-1/2`}>
                  {isUniforms && (
                    <>
                      <Link to="/school-uniforms" className={`${dropdownLink} font-medium text-brand`}>
                        <School size={16} /> Shop by school
                      </Link>
                      <hr className="my-1 border-line" />
                    </>
                  )}
                  {children.length > 0 ? (
                    children.map((child) => (
                      <Link
                        key={child.id}
                        to={`/products?category=${encodeURIComponent(child.slug)}`}
                        className={dropdownLink}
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
                    className={`${dropdownLink} font-medium text-brand`}
                  >
                    View all {parent.name}
                  </Link>
                </div>
              </li>
            );
          })}
          <li>
            <NavLink to="/our-story" className={({ isActive }) => navItem(isActive)}>Our Story</NavLink>
          </li>
          <li>
            <NavLink to="/blog" className={({ isActive }) => navItem(isActive)}>Blog</NavLink>
          </li>
        </ul>
      </nav>

      {/* Mobile Menu: full-screen overlay, portalled to <body> */}
      <MobileMenu open={showMobileMenu} onClose={closeMobileMenu} triggerRef={menuButtonRef} />
    </header>
  );
};

export default Header;
