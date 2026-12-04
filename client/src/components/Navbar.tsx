import { useEffect, useState } from 'react';
import { LogOut, Menu, User, X } from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useWishlist } from '../hooks/useWishlist';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { wishlistCount } = useWishlist();
  const { user, profile, isAuthenticated, isLoading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isHeroOverlay = location.pathname === '/';

  const displayName =
    profile?.fullName?.trim() ||
    user?.fullName?.trim() ||
    user?.email?.split('@')[0] ||
    'Account';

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

  const navLinks = [
    { label: 'STAYS', to: '/search' },
    { label: 'AI CURATED', to: '/assistant' },
    { label: 'RETREATS', to: '/search?category=Estate+Cottage' },
  ];

  return (
    <header
      className={
        isHeroOverlay
          ? 'absolute inset-x-0 top-0 z-40 bg-gradient-to-b from-[#F6F4EF]/85 via-[#F6F4EF]/40 to-transparent'
          : 'sticky top-0 z-40 border-b border-[#1F2720]/10 bg-[#F6F4EF]/95 backdrop-blur-md'
      }
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8 lg:px-10">
        {/* Minimalist Wide-Tracked Brand Wordmark */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="text-xs font-medium uppercase tracking-[0.28em] text-[#1F2720] transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A5D4E] sm:text-sm"
        >
          STAYFINDER
        </Link>

        {/* Right-Aligned Spaced Uppercase Links (Desktop & Tablet) */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 md:flex lg:gap-8"
        >
          {navLinks.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              className={({ isActive }) =>
                `text-[11px] font-medium uppercase tracking-[0.2em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A5D4E] ${
                  isActive
                    ? 'text-[#1F2720] underline underline-offset-8'
                    : 'text-[#1F2720]/75 hover:text-[#1F2720]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}

          <NavLink
            to="/wishlist"
            className={({ isActive }) =>
              `text-[11px] font-medium uppercase tracking-[0.2em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A5D4E] ${
                isActive
                  ? 'text-[#1F2720] underline underline-offset-8'
                  : 'text-[#1F2720]/75 hover:text-[#1F2720]'
              }`
            }
          >
            SAVED{wishlistCount > 0 ? ` (${wishlistCount})` : ''}
          </NavLink>

          {!isLoading && isAuthenticated ? (
            <div className="flex items-center gap-5 border-l border-[#1F2720]/15 pl-5">
              <NavLink
                to="/my-bookings"
                className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#1F2720]/75 transition-colors hover:text-[#1F2720]"
              >
                BOOKINGS
              </NavLink>
              <NavLink
                to="/profile"
                className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[#1F2720]"
              >
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="max-w-[110px] truncate">{displayName}</span>
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                className="text-[#1F2720]/65 transition-colors hover:text-[#1F2720]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-5 border-l border-[#1F2720]/15 pl-5">
              <NavLink
                to="/login"
                className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#1F2720]/75 transition-colors hover:text-[#1F2720]"
              >
                SIGN IN
              </NavLink>
              <NavLink
                to="/register"
                className="border border-[#2E3A2F] bg-[#2E3A2F] px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-[#F6F4EF] transition-colors hover:bg-[#1F2720]"
              >
                JOIN
              </NavLink>
            </div>
          )}
        </nav>

        {/* Mobile Quick Controls */}
        <div className="flex items-center gap-3 md:hidden">
          <Link
            to="/wishlist"
            aria-label={`Saved stays (${wishlistCount})`}
            className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#1F2720]"
            onClick={() => setMobileOpen(false)}
          >
            SAVED ({wishlistCount})
          </Link>

          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center border border-[#1F2720]/20 bg-[#F6F4EF]/85 text-[#1F2720] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A5D4E]"
            aria-expanded={mobileOpen}
            aria-label={
              mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
            }
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-y border-[#1F2720]/15 bg-[#F6F4EF] px-5 py-5 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-xs font-medium uppercase tracking-[0.2em] text-[#1F2720]"
            >
              HOME
            </Link>
            {navLinks.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="py-1.5 text-xs font-medium uppercase tracking-[0.2em] text-[#1F2720]/80"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/wishlist"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-xs font-medium uppercase tracking-[0.2em] text-[#1F2720]/80"
            >
              SAVED STAYS ({wishlistCount})
            </Link>

            <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-[#1F2720]/10 pt-4">
              {!isLoading && isAuthenticated ? (
                <>
                  <Link
                    to="/my-bookings"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary flex-1 py-2 text-[11px]"
                  >
                    Bookings
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary flex-1 py-2 text-[11px]"
                  >
                    {displayName}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn-primary w-full py-2.5 text-[11px]"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary flex-1 py-2.5 text-[11px]"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary flex-1 py-2.5 text-[11px]"
                  >
                    Join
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
