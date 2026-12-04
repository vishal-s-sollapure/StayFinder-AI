import { useEffect, useState } from 'react';
import {
  Building2,
  CalendarCheck2,
  Compass,
  Heart,
  Home,
  LogOut,
  Menu,
  Palmtree,
  Sparkles,
  Trees,
  User,
  X,
} from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useWishlist } from '../hooks/useWishlist';
import { BrandMark } from './BrandMark';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { wishlistCount } = useWishlist();
  const { user, profile, isAuthenticated, isLoading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const currentParams = new URLSearchParams(location.search);
  const activeCategory = currentParams.get('category') ?? '';

  const displayName =
    profile?.fullName?.trim() ||
    user?.fullName?.trim() ||
    user?.email?.split('@')[0] ||
    'Account';

  const initial = displayName.slice(0, 1).toUpperCase();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  const navItems = [
    {
      label: 'Stays',
      to: '/search',
      icon: Compass,
      isActive: location.pathname === '/search' && !activeCategory,
    },
    {
      label: 'Villas',
      to: '/search?category=Coastal+Villa',
      icon: Palmtree,
      isActive:
        location.pathname === '/search' && activeCategory === 'Coastal Villa',
    },
    {
      label: 'Apartments',
      to: '/search?category=Boutique+Loft',
      icon: Building2,
      isActive:
        location.pathname === '/search' && activeCategory === 'Boutique Loft',
    },
    {
      label: 'Homestays',
      to: '/search?category=Estate+Cottage',
      icon: Trees,
      isActive:
        location.pathname === '/search' && activeCategory === 'Estate Cottage',
    },
    {
      label: 'AI Assistant',
      to: '/assistant',
      icon: Sparkles,
      isActive: location.pathname === '/assistant',
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-sand bg-ivory/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand Identity */}
        <Link
          to="/"
          className="group flex shrink-0 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
          onClick={() => setMobileOpen(false)}
        >
          <BrandMark className="h-9 w-9 transition-transform duration-200 group-hover:scale-105" />
          <div className="flex flex-col">
            <span className="font-display text-xl font-semibold leading-none tracking-tight text-charcoal sm:text-2xl">
              StayFinder AI
            </span>
            <span className="mt-0.5 hidden text-[11px] font-medium tracking-wide text-charcoal-muted sm:block">
              Discover better stays
            </span>
          </div>
        </Link>

        {/* Center Category & AI Navigation (Desktop) */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 xl:flex"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                  item.isActive
                    ? 'bg-charcoal text-ivory'
                    : 'text-charcoal-soft hover:bg-ivory-muted hover:text-charcoal'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${
                    item.label === 'AI Assistant' && !item.isActive
                      ? 'text-terracotta'
                      : ''
                  }`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Account & Saved Controls (Tablet/Desktop) */}
        <div className="hidden items-center gap-2 md:flex">
          <NavLink
            to="/assistant"
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta xl:hidden ${
                isActive
                  ? 'border-charcoal bg-charcoal text-ivory'
                  : 'border-sand bg-ivory-soft text-terracotta-dark hover:border-charcoal'
              }`
            }
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>AI Assistant</span>
          </NavLink>

          <NavLink
            to="/wishlist"
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                isActive
                  ? 'border-terracotta bg-terracotta-light text-terracotta-dark'
                  : 'border-sand bg-ivory-soft text-charcoal hover:border-charcoal'
              }`
            }
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                wishlistCount > 0 ? 'fill-terracotta text-terracotta' : ''
              }`}
              aria-hidden="true"
            />
            <span>Saved ({wishlistCount})</span>
          </NavLink>

          {!isLoading && isAuthenticated ? (
            <>
              <NavLink
                to="/my-bookings"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                    isActive
                      ? 'border-terracotta bg-terracotta-light text-terracotta-dark'
                      : 'border-sand bg-ivory-soft text-charcoal hover:border-charcoal'
                  }`
                }
              >
                <CalendarCheck2
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>My Bookings</span>
              </NavLink>

              <NavLink
                to="/profile"
                className={({ isActive }) =>
                  `inline-flex max-w-[165px] items-center gap-2 rounded-full border py-1 pl-1.5 pr-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                    isActive
                      ? 'border-terracotta bg-terracotta-light text-terracotta-dark'
                      : 'border-sand bg-ivory-soft text-charcoal hover:border-charcoal'
                  }`
                }
              >
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-charcoal text-[11px] font-semibold text-ivory">
                  {initial}
                </span>
                <span className="truncate">{displayName}</span>
              </NavLink>

              <button
                type="button"
                onClick={handleLogout}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="btn-secondary px-3.5 py-1.5 text-xs">
                Sign in
              </NavLink>
              <NavLink
                to="/register"
                className="btn-terracotta px-4 py-1.5 text-xs"
              >
                Register
              </NavLink>
            </>
          )}
        </div>

        {/* Mobile Quick Saved + Drawer Toggle */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            to="/wishlist"
            aria-label={`Saved stays (${wishlistCount})`}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-sand bg-ivory-soft px-3 py-1.5 text-xs font-medium text-charcoal"
            onClick={() => setMobileOpen(false)}
          >
            <Heart
              className={`h-4 w-4 ${
                wishlistCount > 0 ? 'fill-terracotta text-terracotta' : ''
              }`}
              aria-hidden="true"
            />
            <span>{wishlistCount}</span>
          </Link>

          <button
            type="button"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-sand bg-ivory-soft p-2 text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            aria-expanded={mobileOpen}
            aria-label={
              mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
            }
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Tablet Compact Category Bar (md to xl) */}
      <div className="hidden border-t border-sand/70 bg-ivory-soft/80 md:block xl:hidden">
        <nav
          aria-label="Stay categories"
          className="mx-auto flex max-w-7xl items-center justify-center gap-1.5 overflow-x-auto px-6 py-2 scrollbar-none"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  item.isActive
                    ? 'bg-charcoal text-ivory'
                    : 'text-charcoal-soft hover:bg-ivory-muted hover:text-charcoal'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-sand bg-ivory px-4 py-4 md:hidden">
          <nav
            aria-label="Mobile navigation"
            className="flex flex-col gap-1.5"
          >
            <Link
              to="/"
              className="flex min-h-[42px] items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-charcoal hover:bg-ivory-muted"
              onClick={() => setMobileOpen(false)}
            >
              <Home className="h-4 w-4 text-terracotta-dark" aria-hidden="true" />
              Home
            </Link>

            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  className={`flex min-h-[42px] items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium ${
                    item.isActive
                      ? 'bg-terracotta-light text-terracotta-dark'
                      : 'text-charcoal-soft hover:bg-ivory-muted hover:text-charcoal'
                  }`}
                  onClick={() => setMobileOpen(false)}
                >
                  <Icon
                    className="h-4 w-4 text-terracotta-dark"
                    aria-hidden="true"
                  />
                  {item.label}
                </Link>
              );
            })}

            <Link
              to="/wishlist"
              className="flex min-h-[42px] items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-charcoal-soft hover:bg-ivory-muted hover:text-charcoal"
              onClick={() => setMobileOpen(false)}
            >
              <Heart className="h-4 w-4 text-terracotta-dark" aria-hidden="true" />
              Saved Stays ({wishlistCount})
            </Link>

            {!isLoading && isAuthenticated && (
              <Link
                to="/my-bookings"
                className="flex min-h-[42px] items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-charcoal-soft hover:bg-ivory-muted hover:text-charcoal"
                onClick={() => setMobileOpen(false)}
              >
                <CalendarCheck2
                  className="h-4 w-4 text-terracotta-dark"
                  aria-hidden="true"
                />
                My Bookings
              </Link>
            )}

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-sand/60 pt-3">
              {!isLoading && isAuthenticated ? (
                <>
                  <Link
                    to="/profile"
                    className="inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold text-charcoal"
                    onClick={() => setMobileOpen(false)}
                  >
                    <User
                      className="h-4 w-4 text-terracotta-dark"
                      aria-hidden="true"
                    />
                    {displayName}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn-secondary px-4 py-2 text-xs"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="btn-secondary flex-1 px-4 py-2 text-xs"
                    onClick={() => setMobileOpen(false)}
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className="btn-terracotta flex-1 px-4 py-2 text-xs"
                    onClick={() => setMobileOpen(false)}
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
