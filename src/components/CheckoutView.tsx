import { ArrowRight, Lock, ShoppingBag, Sparkles, User } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { CustomerProfile } from '../data/customer';
import {
  calculateTotals,
  formatCurrency,
  type CartItem,
  type ConfirmedOrder,
} from '../data/menu';
import type { NavSection, PageRoute } from './Header';

interface CheckoutViewProps {
  items: CartItem[];
  customer: CustomerProfile | null;
  onNavigate: (page: PageRoute, sectionId?: NavSection) => void;
  onOrderConfirmed: (
    order: ConfirmedOrder,
    deliveryDetails: {
      email: string;
      phone: string;
      address: string;
      city: string;
      zip: string;
      notes: string;
    },
  ) => void;
  onShowToast: (message: string) => void;
}

interface FormValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zip: string;
  notes: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

function validateField(name: keyof FormValues, rawValue: string): string {
  if (name === 'notes') return '';
  const value = rawValue.trim();
  if (!value) return 'This field is required.';
  if (name === 'firstName' || name === 'lastName') {
    if (value.length < 2) return 'Please enter at least 2 characters.';
  }
  if (name === 'email') {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return 'Enter a valid email address.';
    }
  }
  if (name === 'phone') {
    const digits = value.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      return 'Enter a valid phone number.';
    }
  }
  if (name === 'address') {
    if (value.length < 5) return 'Please enter a complete street address.';
  }
  if (name === 'zip') {
    if (!/^[A-Za-z0-9\s-]{3,10}$/.test(value)) {
      return 'Enter a valid ZIP or postal code.';
    }
  }
  return '';
}

export function CheckoutView({
  items,
  customer,
  onNavigate,
  onOrderConfirmed,
  onShowToast,
}: CheckoutViewProps) {
  const [values, setValues] = useState<FormValues>({
    firstName: customer?.firstName ?? '',
    lastName: customer?.lastName ?? '',
    email: customer?.email ?? '',
    phone: customer?.phone ?? '',
    address: customer?.address ?? '',
    city: customer?.city ?? '',
    zip: customer?.zip ?? '',
    notes: customer?.notes ?? '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!customer) return;
    setValues((prev) => ({
      firstName: prev.firstName || customer.firstName,
      lastName: prev.lastName || customer.lastName,
      email: prev.email || customer.email,
      phone: prev.phone || customer.phone,
      address: prev.address || customer.address,
      city: prev.city || customer.city,
      zip: prev.zip || customer.zip,
      notes: prev.notes || customer.notes,
    }));
  }, [customer]);

  const { subtotal, tax, delivery, total } = calculateTotals(items);

  if (items.length === 0) {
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
          <span>Checkout</span>
        </nav>

        <div className="rounded-[4px] border border-[#e9e6dc] bg-[#fffefa] px-6 py-14 text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-[#f6f3eb] text-[#d78c50]">
            <ShoppingBag className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-3xl font-medium text-[#263d32]">
            Your next favorite meal is waiting.
          </h1>
          <p className="mt-2 text-sm text-[#5d6a62]">
            Add something delicious to your bag before checking out.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('home', 'menu')}
            className="mt-6 inline-flex min-h-[46px] items-center gap-2.5 rounded-[3px] bg-[#355b48] px-6 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#263d32]"
          >
            <span>Browse the menu</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    );
  }

  const handleChange = (name: keyof FormValues, nextVal: string) => {
    setValues((prev) => ({ ...prev, [name]: nextVal }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, nextVal) }));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const requiredKeys: Array<keyof FormValues> = [
      'firstName',
      'lastName',
      'email',
      'phone',
      'address',
      'city',
      'zip',
    ];

    const nextErrors: FormErrors = {};
    let firstInvalidKey: keyof FormValues | null = null;

    for (const key of requiredKeys) {
      const msg = validateField(key, values[key]);
      if (msg) {
        nextErrors[key] = msg;
        if (!firstInvalidKey) firstInvalidKey = key;
      }
    }

    setErrors(nextErrors);

    if (firstInvalidKey) {
      document.getElementById(`field-${firstInvalidKey}`)?.focus();
      onShowToast('A couple of details need your attention.');
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      const orderNumber = `SS-${Math.floor(1020 + Math.random() * 8900)}`;
      onOrderConfirmed(
        {
          orderNumber,
          customerName: `${values.firstName.trim()} ${values.lastName.trim()}`,
          addressSummary: `${values.address.trim()}, ${values.city.trim()} ${values.zip.trim()}`,
          items: items.map((item) => ({ ...item })),
          subtotal,
          tax,
          delivery,
          total,
          notes: values.notes.trim() || undefined,
        },
        {
          email: values.email.trim(),
          phone: values.phone.trim(),
          address: values.address.trim(),
          city: values.city.trim(),
          zip: values.zip.trim(),
          notes: values.notes.trim(),
        },
      );
      setSubmitting(false);
    }, 550);
  };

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
        <a
          href="#cart"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('cart');
          }}
          className="hover:text-[#355b48]"
        >
          Your bag
        </a>
        <span className="mx-2" aria-hidden="true">›</span>
        <span>Checkout</span>
      </nav>

      <div className="mb-7">
        <p className="text-[11px] font-bold tracking-[0.18em] text-[#355b48] uppercase">
          The best part is almost here
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium tracking-[-0.02em] text-[#263d32] sm:text-4xl">
          Delivery details
        </h1>
        <p className="mt-2 text-sm text-[#5d6a62]">
          Where should we bring all that goodness?
        </p>
      </div>

      <form
        id="checkout-form"
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_325px]"
      >
        <div className="rounded-[4px] border border-[#e9e6dc] bg-[#fffefa] p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-[22px] font-medium text-[#263d32]">
              Let&apos;s get it to you
            </h2>
            {customer ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#355b48]">
                <User className="h-3.5 w-3.5 text-[#e59a5a]" aria-hidden="true" />
                <span>Signed in as {customer.firstName}</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('account')}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#355b48] underline underline-offset-4 hover:text-[#263d32]"
              >
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign in to save order</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="field-firstName"
                className="mb-1.5 block text-xs font-semibold text-[#56655c]"
              >
                First name *
              </label>
              <input
                id="field-firstName"
                name="firstName"
                autoComplete="given-name"
                placeholder="Jamie"
                value={values.firstName}
                onChange={(e) => handleChange('firstName', e.target.value)}
                className={`w-full rounded-[3px] border bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none transition-colors sm:text-xs ${
                  errors.firstName
                    ? 'border-[#ce7665]'
                    : 'border-[#e1e4dc] focus:border-[#355b48]'
                }`}
              />
              <span className="mt-1 block min-h-[14px] text-[11px] text-[#b85f50]">
                {errors.firstName}
              </span>
            </div>

            <div>
              <label
                htmlFor="field-lastName"
                className="mb-1.5 block text-xs font-semibold text-[#56655c]"
              >
                Last name *
              </label>
              <input
                id="field-lastName"
                name="lastName"
                autoComplete="family-name"
                placeholder="Parker"
                value={values.lastName}
                onChange={(e) => handleChange('lastName', e.target.value)}
                className={`w-full rounded-[3px] border bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none transition-colors sm:text-xs ${
                  errors.lastName
                    ? 'border-[#ce7665]'
                    : 'border-[#e1e4dc] focus:border-[#355b48]'
                }`}
              />
              <span className="mt-1 block min-h-[14px] text-[11px] text-[#b85f50]">
                {errors.lastName}
              </span>
            </div>

            <div>
              <label
                htmlFor="field-email"
                className="mb-1.5 block text-xs font-semibold text-[#56655c]"
              >
                Email address *
              </label>
              <input
                id="field-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="jamie@example.com"
                value={values.email}
                onChange={(e) => handleChange('email', e.target.value)}
                className={`w-full rounded-[3px] border bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none transition-colors sm:text-xs ${
                  errors.email
                    ? 'border-[#ce7665]'
                    : 'border-[#e1e4dc] focus:border-[#355b48]'
                }`}
              />
              <span className="mt-1 block min-h-[14px] text-[11px] text-[#b85f50]">
                {errors.email}
              </span>
            </div>

            <div>
              <label
                htmlFor="field-phone"
                className="mb-1.5 block text-xs font-semibold text-[#56655c]"
              >
                Phone number *
              </label>
              <input
                id="field-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="(503) 555-0123"
                value={values.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                className={`w-full rounded-[3px] border bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none transition-colors sm:text-xs ${
                  errors.phone
                    ? 'border-[#ce7665]'
                    : 'border-[#e1e4dc] focus:border-[#355b48]'
                }`}
              />
              <span className="mt-1 block min-h-[14px] text-[11px] text-[#b85f50]">
                {errors.phone}
              </span>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="field-address"
                className="mb-1.5 block text-xs font-semibold text-[#56655c]"
              >
                Street address *
              </label>
              <input
                id="field-address"
                name="address"
                autoComplete="street-address"
                placeholder="123 Garden Lane"
                value={values.address}
                onChange={(e) => handleChange('address', e.target.value)}
                className={`w-full rounded-[3px] border bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none transition-colors sm:text-xs ${
                  errors.address
                    ? 'border-[#ce7665]'
                    : 'border-[#e1e4dc] focus:border-[#355b48]'
                }`}
              />
              <span className="mt-1 block min-h-[14px] text-[11px] text-[#b85f50]">
                {errors.address}
              </span>
            </div>

            <div>
              <label
                htmlFor="field-city"
                className="mb-1.5 block text-xs font-semibold text-[#56655c]"
              >
                City *
              </label>
              <input
                id="field-city"
                name="city"
                autoComplete="address-level2"
                placeholder="Portland"
                value={values.city}
                onChange={(e) => handleChange('city', e.target.value)}
                className={`w-full rounded-[3px] border bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none transition-colors sm:text-xs ${
                  errors.city
                    ? 'border-[#ce7665]'
                    : 'border-[#e1e4dc] focus:border-[#355b48]'
                }`}
              />
              <span className="mt-1 block min-h-[14px] text-[11px] text-[#b85f50]">
                {errors.city}
              </span>
            </div>

            <div>
              <label
                htmlFor="field-zip"
                className="mb-1.5 block text-xs font-semibold text-[#56655c]"
              >
                ZIP / Postal code *
              </label>
              <input
                id="field-zip"
                name="zip"
                autoComplete="postal-code"
                placeholder="97205"
                value={values.zip}
                onChange={(e) => handleChange('zip', e.target.value)}
                className={`w-full rounded-[3px] border bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none transition-colors sm:text-xs ${
                  errors.zip
                    ? 'border-[#ce7665]'
                    : 'border-[#e1e4dc] focus:border-[#355b48]'
                }`}
              />
              <span className="mt-1 block min-h-[14px] text-[11px] text-[#b85f50]">
                {errors.zip}
              </span>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="field-notes"
                className="mb-1.5 block text-xs font-semibold text-[#56655c]"
              >
                Delivery notes <span className="font-normal text-[#738078]">(optional)</span>
              </label>
              <textarea
                id="field-notes"
                name="notes"
                rows={3}
                placeholder="Apartment number, gate code, or anything else we should know"
                value={values.notes}
                onChange={(e) => handleChange('notes', e.target.value)}
                className="w-full rounded-[3px] border border-[#e1e4dc] bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none transition-colors focus:border-[#355b48] sm:text-xs"
              />
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-[3px] bg-[#f2f3ec] p-3.5 text-xs leading-relaxed text-[#55655c]">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#d78c50]" aria-hidden="true" />
            <div>
              Estimated delivery: <strong className="text-[#263d32]">25–35 minutes</strong>
              <br />
              We&apos;ll send kitchen updates straight to your phone.
            </div>
          </div>
        </div>

        <aside className="rounded-[4px] border border-[#e9e6dc] bg-[#fffefa] p-6">
          <h2 className="font-serif text-[22px] font-medium text-[#263d32]">Order summary</h2>

          <div className="mt-4 space-y-2.5 border-b border-[#e9e6dc] pb-4 text-xs text-[#5d6a62]">
            {items.map((item) => (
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
          </div>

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
            type="submit"
            disabled={submitting}
            className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[3px] bg-[#355b48] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#263d32] disabled:cursor-wait disabled:opacity-75"
          >
            <span>{submitting ? 'Placing your order…' : 'Place your order'}</span>
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#738078]">
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>Pay on delivery · Your details are safe with us</span>
          </p>
        </aside>
      </form>
    </section>
  );
}
