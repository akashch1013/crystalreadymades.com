import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import {
  Store,
  BookOpen,
  Newspaper,
  HelpCircle,
  User,
  Package,
  Heart,
  Bell,
  Shield,
  LogOut,
  ChevronDown,
  Phone,
  MessageCircle,
  MapPin,
  School,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useProducts } from '../../contexts/ProductContext';
import { STORE } from '../../config';
import { isSchoolUniformCategory } from './navUtils';

/**
 * Three lines that fold into an X when `open` is true. Only transform/opacity
 * change, so the animation stays on the compositor.
 */
export const BurgerIcon: React.FC<{ open: boolean }> = ({ open }) => {
  const line =
    'absolute left-0 block h-[2px] w-full rounded-full bg-current transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none';
  return (
    <span className="relative block h-[14px] w-[20px]" aria-hidden="true">
      <span className={`${line} top-0 ${open ? 'translate-y-[6px] rotate-45' : ''}`} />
      <span className={`${line} top-[6px] ${open ? 'scale-x-0 opacity-0' : ''}`} />
      <span className={`${line} top-[12px] ${open ? '-translate-y-[6px] -rotate-45' : ''}`} />
    </span>
  );
};

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  /** The hamburger button; focus goes back to it when the menu closes. */
  triggerRef: React.RefObject<HTMLButtonElement>;
}

const FOCUSABLE = 'a[href], button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/**
 * Full-screen mobile navigation. It stays mounted (hidden with visibility/opacity)
 * so opening it is a pure CSS transition, and it is portalled to <body> because the
 * sticky header's backdrop-filter would otherwise trap a `position: fixed` child.
 */
const MobileMenu: React.FC<MobileMenuProps> = ({ open, onClose, triggerRef }) => {
  const { isAuthenticated, user, logout } = useAuth();
  const { categories } = useProducts();
  const location = useLocation();

  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const [openCategoryId, setOpenCategoryId] = useState<string | null>(null);

  const parentCategories = categories.filter((c) => !c.parentId);
  const childrenByParent: Record<string, typeof categories> = {};
  categories.forEach((c) => {
    if (c.parentId) (childrenByParent[c.parentId] = childrenByParent[c.parentId] || []).push(c);
  });

  // Close whenever the route changes (covers every link inside the menu too).
  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search, location.hash]);

  // Scroll lock, Escape, focus trap, and closing if the screen grows past the mobile breakpoint.
  useEffect(() => {
    if (!open) return;
    const { body } = document;
    const previousOverflow = body.style.overflow;
    body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null,
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    const desktop = window.matchMedia('(min-width: 768px)');
    const onWiden = () => desktop.matches && onClose();
    desktop.addEventListener('change', onWiden);

    const frame = requestAnimationFrame(() => closeRef.current?.focus({ preventScroll: true }));

    return () => {
      cancelAnimationFrame(frame);
      body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      desktop.removeEventListener('change', onWiden);
    };
  }, [open, onClose]);

  // Hand focus back to the hamburger after closing.
  useEffect(() => {
    if (wasOpen.current && !open) {
      triggerRef.current?.focus({ preventScroll: true });
      setOpenCategoryId(null);
    }
    wasOpen.current = open;
  }, [open, triggerRef]);

  // Each block fades/slides up a little after the previous one.
  let step = 0;
  const stagger = (): { className: string; style: React.CSSProperties } => {
    const delay = 60 + step++ * 40;
    return {
      className: `transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none motion-reduce:transform-none ${
        open ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
      }`,
      style: { transitionDelay: open ? `${delay}ms` : '0ms' },
    };
  };

  const isActive = (to: string) => location.pathname === to;

  // Home and Cart already sit in the mobile header bar, so they are not repeated here.
  const primaryLinks = [
    { to: '/products', label: 'Shop all', icon: Store },
    { to: '/our-story', label: 'Our Story', icon: BookOpen },
    { to: '/blog', label: 'Blog', icon: Newspaper },
    { to: '/faq', label: 'FAQ', icon: HelpCircle },
  ];

  const accountLinks = [
    { to: '/account', label: 'My Account', icon: User },
    { to: '/orders', label: 'My Orders', icon: Package },
    { to: '/wishlist', label: 'Wishlist', icon: Heart },
    { to: '/notifications', label: 'Notifications', icon: Bell },
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin', icon: Shield }] : []),
  ];

  const firstName = user?.name ? user.name.split(' ')[0] : '';

  const menu = (
    <div
      id="mobile-menu"
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label="Site menu"
      aria-hidden={!open}
      // Visibility flips instantly on open (so focus can move in) but waits for the fade on close.
      className={`fixed inset-0 z-[60] flex flex-col bg-bg md:hidden duration-300 ease-out
        motion-reduce:transition-none motion-reduce:transform-none
        ${
          open
            ? 'visible translate-y-0 opacity-100 transition-[opacity,transform]'
            : 'pointer-events-none invisible -translate-y-2 opacity-0 transition-[opacity,transform,visibility]'
        }`}
      style={{
        backgroundImage:
          'radial-gradient(120% 60% at 100% 0%, rgb(var(--brand) / 0.10), transparent 60%), radial-gradient(90% 50% at 0% 100%, rgb(var(--accent) / 0.25), transparent 70%)',
      }}
    >
      {/* Top bar: lines up with the header so the burger appears to fold into the X */}
      <div className="border-b border-line/70">
        <div className="container mx-auto flex items-center justify-between py-4">
          <Link to="/" onClick={onClose} className="flex items-center">
            <img src="/Logo/Hero_Logo.png" alt="Crystal Readymade Logo" className="h-10 w-auto" />
          </Link>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="-mr-2 rounded-full p-2 text-text transition-colors hover:bg-surface-muted hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
            aria-label="Close menu"
          >
            <BurgerIcon open={open} />
          </button>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto overscroll-contain" aria-label="Mobile">
        <div className="container mx-auto space-y-6 py-5">
          {/* Primary destinations */}
          <section {...stagger()}>
            <p className="caption mb-3">Browse</p>
            <ul className="grid grid-cols-2 gap-3">
              {primaryLinks.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <Link
                    to={to}
                    onClick={onClose}
                    aria-current={isActive(to) ? 'page' : undefined}
                    className={`group flex items-center gap-3 rounded-2xl border bg-surface p-3 shadow-sm transition active:scale-[0.98] motion-reduce:active:scale-100 ${
                      isActive(to) ? 'border-brand/40 bg-brand/5' : 'border-line hover:border-brand/40'
                    }`}
                  >
                    <span className="rounded-xl bg-brand/10 p-2 text-brand">
                      <Icon size={18} />
                    </span>
                    <span className="text-sm font-medium text-text">{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {/* Categories from the catalogue (e.g. School Uniforms) */}
          {parentCategories.length > 0 && (
            <section {...stagger()}>
              <p className="caption mb-3">Shop by category</p>
              <div className="card divide-y divide-line overflow-hidden">
                {parentCategories.map((parent) => {
                  const children = childrenByParent[parent.id] || [];
                  const expanded = openCategoryId === parent.id;
                  const isUniforms = isSchoolUniformCategory(parent);
                  const chevron = (
                    <ChevronDown
                      size={18}
                      className={`text-brand transition-transform duration-200 motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`}
                    />
                  );
                  return (
                    <div key={parent.id}>
                      {isUniforms ? (
                        // School Uniforms opens the shop-by-school page; the chevron still lists its categories.
                        <div className="flex items-center">
                          <Link
                            to="/school-uniforms"
                            onClick={onClose}
                            className="flex flex-1 items-center gap-2 py-3 pl-4 text-sm font-medium text-text"
                          >
                            {parent.name}
                            <span className="text-xs font-normal text-muted">· Shop by school</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => setOpenCategoryId(expanded ? null : parent.id)}
                            aria-expanded={expanded}
                            aria-label={`${expanded ? 'Hide' : 'Show'} ${parent.name} categories`}
                            className="px-4 py-3"
                          >
                            {chevron}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setOpenCategoryId(expanded ? null : parent.id)}
                          aria-expanded={expanded}
                          className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-text"
                        >
                          {parent.name}
                          {chevron}
                        </button>
                      )}
                      {expanded && (
                        <div className="flex flex-wrap gap-2 px-4 pb-4">
                          {isUniforms && (
                            <Link
                              to="/school-uniforms"
                              onClick={onClose}
                              className="chip gap-1.5 border-brand/30 bg-brand/5 py-1.5 font-medium text-brand"
                            >
                              <School size={14} />
                              Shop by school
                            </Link>
                          )}
                          {children.map((child) => (
                            <Link
                              key={child.id}
                              to={`/products?category=${encodeURIComponent(child.slug)}`}
                              onClick={onClose}
                              className="chip py-1.5 text-text hover:border-brand/40 hover:text-brand"
                            >
                              {child.name}
                            </Link>
                          ))}
                          <Link
                            to={`/products?category=${encodeURIComponent(parent.slug)}`}
                            onClick={onClose}
                            className="chip border-brand/30 bg-brand/5 py-1.5 font-medium text-brand"
                          >
                            View all {parent.name}
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Account */}
          <section {...stagger()}>
            <p className="caption mb-3">{isAuthenticated ? `Hi, ${firstName || 'there'}` : 'Your account'}</p>
            {isAuthenticated ? (
              <div className="card overflow-hidden">
                <ul className="divide-y divide-line">
                  {accountLinks.map(({ to, label, icon: Icon }) => (
                    <li key={to}>
                      <Link
                        to={to}
                        onClick={onClose}
                        aria-current={isActive(to) ? 'page' : undefined}
                        className={`flex items-center gap-3 px-4 py-3.5 text-sm transition-colors hover:bg-surface-muted ${
                          isActive(to) ? 'font-medium text-brand' : 'text-text'
                        }`}
                      >
                        <Icon size={18} className="text-brand" />
                        {label}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        onClose();
                      }}
                      className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm text-muted transition-colors hover:bg-surface-muted hover:text-brand"
                    >
                      <LogOut size={18} />
                      Log out
                    </button>
                  </li>
                </ul>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link to="/login" onClick={onClose} className="btn btn-primary px-4">
                  Log in
                </Link>
                <Link to="/register" onClick={onClose} className="btn btn-secondary px-4">
                  Create account
                </Link>
              </div>
            )}
          </section>

          {/* Store contact */}
          <section {...stagger()} aria-label="Visit or contact the store">
            <div className="rounded-2xl border border-line bg-surface-muted p-4">
              <p className="text-sm font-semibold text-text">{STORE.name}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">{STORE.addressShort}</p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <a
                  href={STORE.phoneHref}
                  className="flex flex-col items-center gap-1 rounded-xl bg-surface py-2.5 text-xs font-medium text-text shadow-sm transition-colors hover:text-brand"
                >
                  <Phone size={18} className="text-brand" />
                  Call
                </a>
                <a
                  href={STORE.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col items-center gap-1 rounded-xl bg-surface py-2.5 text-xs font-medium text-text shadow-sm transition-colors hover:text-brand"
                >
                  <MessageCircle size={18} className="text-brand" />
                  WhatsApp
                </a>
                <a
                  href={STORE.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col items-center gap-1 rounded-xl bg-surface py-2.5 text-xs font-medium text-text shadow-sm transition-colors hover:text-brand"
                >
                  <MapPin size={18} className="text-brand" />
                  Directions
                </a>
              </div>
              <a href={STORE.phoneHref} className="mt-3 block text-center text-xs text-muted hover:text-brand">
                {STORE.phoneDisplay}
              </a>
            </div>
          </section>
        </div>
      </nav>
    </div>
  );

  return createPortal(menu, document.body);
};

export default MobileMenu;
