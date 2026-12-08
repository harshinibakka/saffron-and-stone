import { ArrowRight, Check } from 'lucide-react';
import type { CustomerProfile } from '../data/customer';
import { formatCurrency, type ConfirmedOrder } from '../data/menu';
import type { NavSection, PageRoute } from './Header';

interface ThanksViewProps {
  order: ConfirmedOrder | null;
  customer: CustomerProfile | null;
  onNavigate: (page: PageRoute, sectionId?: NavSection) => void;
}

export function ThanksView({ order, customer, onNavigate }: ThanksViewProps) {
  return (
    <section className="mx-auto min-h-[460px] max-w-[720px] px-4 py-12 text-center sm:px-[5.5vw] md:px-8 md:py-16">
      <div className="rounded-[4px] border border-[#e9e6dc] bg-[#fffefa] px-5 py-10 sm:px-10 sm:py-12">
        <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-full bg-[#e4ecdf] text-[#355b48]">
          <Check className="h-7 w-7" aria-hidden="true" />
        </div>

        <p className="text-[11px] font-bold tracking-[0.18em] text-[#355b48] uppercase">
          Made fresh, on its way
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-[#263d32] sm:text-4xl">
          Thanks for your order!
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#5d6a62]">
          We&apos;re getting your good food ready now.
          <br />
          Your order is in good hands (and good company).
        </p>

        {order && (
          <div className="mx-auto mt-8 max-w-md rounded-[4px] border border-[#e9e6dc] bg-[#f6f3eb]/60 p-5 text-left text-xs text-[#5d6a62]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e9e6dc] pb-3">
              <span className="font-semibold text-[#263d32]">
                Order #{order.orderNumber}
              </span>
              <span className="font-medium text-[#355b48]">Preparing · 25–35 mins</span>
            </div>

            <div className="mt-3 space-y-1.5">
              <p>
                <span className="text-[#738078]">Delivering to:</span>{' '}
                <strong className="font-medium text-[#25372f]">{order.customerName}</strong>
              </p>
              <p>{order.addressSummary}</p>
            </div>

            <div className="mt-4 space-y-1.5 border-t border-[#e9e6dc] pt-3">
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between gap-2">
                  <span>
                    <strong className="font-semibold tabular-nums text-[#25372f]">
                      {item.quantity} ×
                    </strong>{' '}
                    {item.name}
                  </span>
                  <span className="shrink-0 tabular-nums text-[#25372f]">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between border-t border-[#e9e6dc] pt-2">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#25372f]">
                  {formatCurrency(order.subtotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Tax (8%)</span>
                <span className="tabular-nums text-[#25372f]">{formatCurrency(order.tax)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery</span>
                <span className="tabular-nums text-[#25372f]">
                  {order.delivery === 0 ? 'On us' : formatCurrency(order.delivery)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#e9e6dc] pt-2.5 text-sm font-bold text-[#263d32]">
                <span>Total</span>
                <span className="tabular-nums">{formatCurrency(order.total)}</span>
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => onNavigate('home', 'home')}
            className="inline-flex min-h-[46px] items-center gap-2.5 rounded-[3px] bg-[#355b48] px-6 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#263d32]"
          >
            <span>Back to home</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          {customer && (
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="inline-flex min-h-[46px] items-center rounded-[3px] border border-[#d6d9ce] bg-[#fffefa] px-5 py-3 text-xs font-semibold text-[#355b48] transition-colors hover:border-[#355b48]"
            >
              View order history
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
