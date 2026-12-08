import { Menu, ShoppingBag, User, X } from 'lucide-react';
import { useState } from 'react';
import type { CustomerProfile } from '../data/customer';

export type PageRoute = 'home' | 'cart' | 'checkout' | 'thanks' | 'account' | 'admin';
export type NavSection = 'home' | 'menu' | 'story';

interface HeaderProps {
  currentPage: PageRoute;
  activeSection: NavSection;
  cartCount: number;
  customer: CustomerProfile | null;
  onNavigate: (page: PageRoute, sectionId?: NavSection) => void;
}

export function Header({
  currentPage,
  activeSection,
  cartCount,
  customer,
  onNavigate,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (page: PageRoute, section?: NavSection) => {
    setMobileMenuOpen(false);
    onNavigate(page, section);
  };

  const navLinkClass = (section: NavSection) => {
    const isActive = currentPage === 'home' && activeSection === section;
    return `shrink-0 whitespace-nowrap transition-colors ${
      isActive
        ? 'font-semibold text-[#e59a5a]'
        : 'text-[#55655c] hover:text-[#e59a5a]'
    }`;
  };

  return (
    <>
      <div className="flex min-h-[34px] items-center justify-center gap-2.5 bg-[#263d32] px-4 py-1.5 text-center text-[11px] tracking-[0.04em] text-[#f5eee0]">
        <span className="text-[#e7aa71]" aria-hidden="true">✦</span>
        <span>A little joy, delivered. Free delivery on orders over $35</span>
        <span className="text-[#e7aa71]" aria-hidden="true">✦</span>
      </div>

      <header className="sticky top-0 z-30 border-b border-[#e9e6dc]/70 bg-[#f6f3eb]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[72px] max-w-[1180px] items-center justify-between gap-4 px-4 sm:px-[5.5vw] md:h-[78px] md:gap-8 md:px-8">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('home', 'home');
            }}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap"
            aria-label="Saffron and Stone home"
          >
            <span className="flex h-[36px] w-[36px] shrink-0 flex-col items-center justify-center rounded-full border-[1.25px] border-[#355b48] font-serif text-[10px] leading-[0.82] font-semibold text-[#355b48] sm:h-[39px] sm:w-[39px] sm:text-[11px]">
              <span>S</span>
              <span className="text-[7px] text-[#e59a5a] sm:text-[8px]">&amp;</span>
              <span>S</span>
            </span>
            <span className="font-sans text-[11px] leading-[1.15] font-bold tracking-[0.11em] text-[#355b48] uppercase sm:text-[12px]">
              Saffron <span className="text-[#e59a5a]">&amp;</span> Stone
              <small className="mt-1 block text-[6.5px] font-medium tracking-[0.21em] text-[#55655c] sm:text-[7px] sm:tracking-[0.23em]">
                Good food, good mood
              </small>
            </span>
          </a>

          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-9 text-[13px] font-medium md:flex"
          >
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('home', 'home');
              }}
              className={navLinkClass('home')}
            >
              Home
            </a>
            <a
              href="#menu"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('home', 'menu');
              }}
              className={navLinkClass('menu')}
            >
              Our menu
            </a>
            <a
              href="#story"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('home', 'story');
              }}
              className={navLinkClass('story')}
            >
              Our story
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => handleLinkClick('account')}
              aria-label={customer ? `Customer portal for ${customer.firstName}` : 'Customer sign in'}
              className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 px-1.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${
                currentPage === 'account'
                  ? 'font-semibold text-[#e59a5a]'
                  : 'text-[#55655c] hover:text-[#263d32]'
              }`}
            >
              <User className="h-4 w-4 text-[#355b48]" aria-hidden="true" />
              <span className="hidden sm:inline">
                {customer ? customer.firstName : 'Sign in'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleLinkClick('cart')}
              aria-label={`View bag with ${cartCount} items`}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 px-1.5 py-1 text-[12px] font-semibold text-[#25372f] whitespace-nowrap transition-colors hover:text-[#355b48]"
            >
              <ShoppingBag className="h-4 w-4 text-[#355b48]" aria-hidden="true" />
              <span className="hidden sm:inline">Your bag</span>
              <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-[#355b48] px-1 text-[10px] font-semibold tabular-nums text-white">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="grid h-10 w-10 place-items-center rounded-[3px] border border-[#d6d9ce] text-[#355b48] transition-colors hover:bg-[#efeee6] md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="border-t border-[#e9e6dc] bg-[#fffefa] px-5 py-3 md:hidden"
          >
            <div className="flex flex-col divide-y divide-[#e9e6dc] text-sm font-medium">
              <a
                href="#home"
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick('home', 'home');
                }}
                className={`flex min-h-[44px] items-center justify-between py-2 ${
                  currentPage === 'home' && activeSection === 'home'
                    ? 'font-semibold text-[#e59a5a]'
                    : 'text-[#25372f]'
                }`}
              >
                <span>Home</span>
              </a>
              <a
                href="#menu"
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick('home', 'menu');
                }}
                className={`flex min-h-[44px] items-center justify-between py-2 ${
                  currentPage === 'home' && activeSection === 'menu'
                    ? 'font-semibold text-[#e59a5a]'
                    : 'text-[#25372f]'
                }`}
              >
                <span>Our menu</span>
              </a>
              <a
                href="#story"
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick('home', 'story');
                }}
                className={`flex min-h-[44px] items-center justify-between py-2 ${
                  currentPage === 'home' && activeSection === 'story'
                    ? 'font-semibold text-[#e59a5a]'
                    : 'text-[#25372f]'
                }`}
              >
                <span>Our story</span>
              </a>
              <button
                type="button"
                onClick={() => handleLinkClick('account')}
                className={`flex min-h-[44px] w-full items-center justify-between py-2 text-left ${
                  currentPage === 'account' ? 'font-semibold text-[#e59a5a]' : 'text-[#25372f]'
                }`}
              >
                <span>{customer ? `Account (${customer.firstName})` : 'Customer sign in'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('cart')}
                className="flex min-h-[44px] w-full items-center justify-between py-2 text-left text-[#355b48]"
              >
                <span>Your bag</span>
                <span className="tabular-nums font-semibold">{cartCount} items</span>
              </button>
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
