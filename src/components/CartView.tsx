import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import {
  FREE_DELIVERY_THRESHOLD,
  calculateTotals,
  formatCurrency,
  type CartItem,
} from '../data/menu';
import type { NavSection, PageRoute } from './Header';

interface CartViewProps {
  items: CartItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onNavigate: (page: PageRoute, sectionId?: NavSection) => void;
}

export function CartView({
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onNavigate,
}: CartViewProps) {
  const { subtotal, tax, delivery, total } = calculateTotals(items);
  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  return (
    <section className="mx-auto min-h-[460px] max-w-[990px] px-4 py-10 sm:px-[5.5vw] md:px-8 md:py-14">
      <nav aria-label="Breadcrumb" className="mb-3 text-xs text-[#738078]">
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('home', 'home');
          }}
          className="hover:text-[#355b48]"
        >
          Home
        </a>
        <span className="mx-2" aria-hidden="true">›</span>
        <span>Your bag</span>
      </nav>

      {items.length === 0 ? (
        <div className="rounded-[4px] border border-[#e9e6dc] bg-[#fffefa] px-6 py-14 text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-[#f6f3eb] text-[#d78c50]">
            <ShoppingBag className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-3xl font-medium text-[#263d32]">
            Your bag is taking a little breather.
          </h1>
          <p className="mt-2 text-sm text-[#5d6a62]">
            There&apos;s plenty of good stuff waiting for you.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('home', 'menu')}
            className="mt-6 inline-flex min-h-[46px] items-center gap-2.5 rounded-[3px] bg-[#355b48] px-6 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#263d32]"
          >
            <span>Explore the menu</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <>
          <div className="mb-7">
            <p className="text-[11px] font-bold tracking-[0.18em] text-[#355b48] uppercase">
              Almost there
            </p>
            <h1 className="mt-2 font-serif text-3xl font-medium tracking-[-0.02em] text-[#263d32] sm:text-4xl">
              Your bag
            </h1>
            <p className="mt-2 text-sm text-[#5d6a62]">
              A good meal is just around the corner.
            </p>
          </div>

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_320px]">
            <div className="rounded-[4px] border border-[#e9e6dc] bg-[#fffefa] px-4 sm:px-5">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="grid grid-cols-[68px_1fr_auto] items-center gap-3.5 border-b border-[#e9e6dc] py-5 last:border-b-0 sm:grid-cols-[88px_1fr_auto] sm:gap-4"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="h-[68px] w-[68px] rounded-[3px] bg-[#dfe2d9] object-cover sm:h-[74px] sm:w-[88px]"
                  />

                  <div className="min-w-0">
                    <h2 className="font-serif text-[17px] font-medium text-[#263d32] sm:text-[18px]">
                      {item.name}
                    </h2>
                    <p className="mt-0.5 text-xs tabular-nums text-[#5d6a62]">
                      {formatCurrency(item.price)} each
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <div className="inline-flex items-center gap-2 rounded-[3px] border border-[#e1e4dc] px-1.5 py-0.5">
                        <button
                          type="button"
                          aria-label={
                            item.quantity <= 1
                              ? `Remove ${item.name} from bag`
                              : `Decrease quantity of ${item.name}`
                          }
                          onClick={() => onUpdateQuantity(item.id, -1)}
                          className="grid h-8 w-8 place-items-center text-[#355b48] transition-colors hover:text-[#263d32]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[18px] text-center text-xs font-semibold tabular-nums text-[#25372f]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${item.name}`}
                          onClick={() => onUpdateQuantity(item.id, 1)}
                          className="grid h-8 w-8 place-items-center text-[#355b48] transition-colors hover:text-[#263d32]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remove ${item.name} from bag`}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-[3px] px-2 text-xs font-medium text-[#738078] transition-colors hover:bg-[#f6f3eb] hover:text-[#b85f50]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-sm font-bold tabular-nums text-[#263d32]">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                </article>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#e9e6dc] py-4">
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'menu')}
                  className="inline-flex min-h-[36px] items-center gap-1.5 border-b border-[#8da092] pb-0.5 text-xs font-semibold text-[#355b48] transition-colors hover:border-[#263d32] hover:text-[#263d32]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Keep browsing</span>
                </button>

                <button
                  type="button"
                  onClick={onClearCart}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[3px] px-2.5 py-1.5 text-xs font-medium text-[#738078] transition-colors hover:bg-[#f6f3eb] hover:text-[#b85f50]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear bag</span>
                </button>
              </div>
            </div>

            <aside className="rounded-[4px] border border-[#e9e6dc] bg-[#fffefa] p-6">
              <h2 className="font-serif text-[22px] font-medium text-[#263d32]">Your order</h2>

              <div className="mt-4 space-y-2.5 text-xs text-[#5d6a62]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-[#25372f]">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax (8%)</span>
                  <span className="tabular-nums text-[#25372f]">{formatCurrency(tax)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery</span>
                  <span className="tabular-nums text-[#25372f]">
                    {delivery === 0 ? 'On us' : formatCurrency(delivery)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#e9e6dc] pt-3.5 text-[15px] font-bold text-[#263d32]">
                  <span>Total</span>
                  <span className="tabular-nums">{formatCurrency(total)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('checkout')}
                className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[3px] bg-[#355b48] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#263d32]"
              >
                <span>Continue to checkout</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="mt-3 text-center text-[11px] text-[#738078]">
                {remainingForFreeDelivery > 0
                  ? `Add ${formatCurrency(remainingForFreeDelivery)} more for free delivery`
                  : 'You unlocked free delivery on this order'}
              </p>
            </aside>
          </div>
        </>
      )}
    </section>
  );
}
