import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LogOut,
  MapPin,
  Package,
  RotateCcw,
  Save,
  User,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  registerCustomer,
  sendPasswordReset,
  signInCustomer,
  updateCustomerProfile,
  type CustomerProfile,
  type StoredCustomerOrder,
} from '../data/customer';
import { formatCurrency, type CartItem } from '../data/menu';
import type { NavSection, PageRoute } from './Header';

interface CustomerPortalViewProps {
  customer: CustomerProfile | null;
  authLoading: boolean;
  orders: StoredCustomerOrder[];
  onAuthChange: (customer: CustomerProfile | null) => void;
  onSignOut: () => Promise<void>;
  onReorderItems: (items: CartItem[]) => void;
  onNavigate: (page: PageRoute, sectionId?: NavSection) => void;
  onShowToast: (message: string) => void;
}

export function CustomerPortalView({
  customer,
  authLoading,
  orders,
  onAuthChange,
  onSignOut,
  onReorderItems,
  onNavigate,
  onShowToast,
}: CustomerPortalViewProps) {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Profile editor state
  const [firstName, setFirstName] = useState(customer?.firstName ?? '');
  const [lastName, setLastName] = useState(customer?.lastName ?? '');
  const [phone, setPhone] = useState(customer?.phone ?? '');
  const [address, setAddress] = useState(customer?.address ?? '');
  const [city, setCity] = useState(customer?.city ?? '');
  const [zip, setZip] = useState(customer?.zip ?? '');
  const [notes, setNotes] = useState(customer?.notes ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setFirstName(customer?.firstName ?? '');
    setLastName(customer?.lastName ?? '');
    setPhone(customer?.phone ?? '');
    setAddress(customer?.address ?? '');
    setCity(customer?.city ?? '');
    setZip(customer?.zip ?? '');
    setNotes(customer?.notes ?? '');
  }, [customer]);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');

    if (!loginEmail.trim() || !loginPassword) {
      setAuthError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    const result = await signInCustomer(loginEmail, loginPassword);
    setSubmitting(false);

    if (result.error || !result.customer) {
      setAuthError(result.error ?? 'Unable to sign in.');
      return;
    }

    onAuthChange(result.customer);
    onShowToast(
      result.customer.firstName
        ? `Welcome back, ${result.customer.firstName}!`
        : 'Welcome back!',
    );
  };

  const handleForgotPassword = async () => {
    setAuthError('');
    setAuthInfo('');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail.trim())) {
      setAuthError('Enter your email address first so we can send a reset link.');
      return;
    }

    setSubmitting(true);
    const res = await sendPasswordReset(loginEmail);
    setSubmitting(false);

    if (!res.ok) {
      setAuthError(res.error ?? 'Could not send reset email.');
      return;
    }

    setAuthInfo(`Password reset link sent to ${loginEmail.trim()}.`);
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');

    if (regFirstName.trim().length < 2 || regLastName.trim().length < 2) {
      setAuthError('Please enter your first and last name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (regPassword.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    const result = await registerCustomer({
      firstName: regFirstName,
      lastName: regLastName,
      email: regEmail,
      password: regPassword,
      phone: regPhone,
    });
    setSubmitting(false);

    if (result.error) {
      setAuthError(result.error);
      return;
    }

    if (result.needsEmailConfirmation) {
      setAuthTab('login');
      setLoginEmail(regEmail.trim());
      setAuthInfo(
        `Account created! Check ${regEmail.trim()} to confirm your email address, then sign in.`,
      );
      onShowToast('Verification email sent.');
      return;
    }

    if (result.customer) {
      onAuthChange(result.customer);
      onShowToast(`Welcome to Saffron & Stone, ${result.customer.firstName}!`);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!customer || savingProfile) return;

    if (firstName.trim().length < 2 || lastName.trim().length < 2) {
      onShowToast('Please enter at least 2 characters for your name.');
      return;
    }

    setSavingProfile(true);
    const result = await updateCustomerProfile({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      zip: zip.trim(),
      notes: notes.trim(),
    });
    setSavingProfile(false);

    if (result.error || !result.customer) {
      onShowToast(result.error ?? 'Could not save your delivery details.');
      return;
    }

    onAuthChange(result.customer);
    onShowToast('Saved your delivery details.');
  };

  if (authLoading) {
    return (
      <section className="mx-auto flex min-h-[460px] max-w-[990px] items-center justify-center px-4 py-12">
        <p className="text-xs font-medium text-[#5d6a62]">Loading your customer portal…</p>
      </section>
    );
  }

  if (!customer) {
    return (
      <section className="mx-auto min-h-[480px] max-w-[990px] px-4 py-10 sm:px-[5.5vw] md:px-8 md:py-14">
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
          <span>Customer portal</span>
        </nav>

        <div className="mx-auto max-w-[460px]">
          <div className="mb-6 text-center">
            <p className="text-[11px] font-bold tracking-[0.18em] text-[#355b48] uppercase">
              Customer portal
            </p>
            <h1 className="mt-2 font-serif text-3xl font-medium tracking-[-0.02em] text-[#263d32] sm:text-4xl">
              {authTab === 'login' ? 'Welcome back.' : 'Join our table.'}
            </h1>
            <p className="mt-2 text-sm text-[#5d6a62]">
              {authTab === 'login'
                ? 'Sign in for saved delivery details and quick re-orders.'
                : 'Create an account to save your favorite orders and address.'}
            </p>
          </div>

          <div className="rounded-[4px] border border-[#e9e6dc] bg-[#fffefa] p-6 sm:p-7">
            <div
              role="tablist"
              aria-label="Account mode"
              className="mb-6 grid grid-cols-2 gap-1 rounded-[4px] bg-[#efeee6] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'login'}
                onClick={() => {
                  setAuthTab('login');
                  setAuthError('');
                }}
                className={`min-h-[38px] rounded-[3px] text-xs font-semibold transition-colors ${
                  authTab === 'login'
                    ? 'bg-[#fffefa] text-[#263d32] shadow-xs'
                    : 'text-[#5d6a62] hover:text-[#263d32]'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'register'}
                onClick={() => {
                  setAuthTab('register');
                  setAuthError('');
                  setAuthInfo('');
                }}
                className={`min-h-[38px] rounded-[3px] text-xs font-semibold transition-colors ${
                  authTab === 'register'
                    ? 'bg-[#fffefa] text-[#263d32] shadow-xs'
                    : 'text-[#5d6a62] hover:text-[#263d32]'
                }`}
              >
                Create account
              </button>
            </div>

            {authInfo && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-[3px] border border-[#355b48]/30 bg-[#eef3ec] px-3.5 py-2.5 text-xs text-[#263d32]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#355b48]" aria-hidden="true" />
                <span>{authInfo}</span>
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="mb-4 rounded-[3px] border border-[#ce7665]/40 bg-[#fdf3f1] px-3.5 py-2.5 text-xs text-[#9c4234]"
              >
                {authError}
              </div>
            )}

            {authTab === 'login' ? (
              <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-1.5 block text-xs font-semibold text-[#56655c]"
                  >
                    Email address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="jamie@example.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full rounded-[3px] border border-[#e1e4dc] bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none transition-colors focus:border-[#355b48] sm:text-xs"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold text-[#56655c]"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      disabled={submitting}
                      className="text-[11px] font-medium text-[#355b48] underline underline-offset-2 hover:text-[#263d32]"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full rounded-[3px] border border-[#e1e4dc] bg-[#fffefa] py-2.5 pr-10 pl-3 text-sm text-[#25372f] outline-none transition-colors focus:border-[#355b48] sm:text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-[#738078] hover:text-[#263d32]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[3px] bg-[#355b48] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#263d32] disabled:cursor-wait disabled:opacity-75"
                >
                  <span>{submitting ? 'Signing in…' : 'Sign in'}</span>
                  {!submitting && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} noValidate className="space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-firstName"
                      className="mb-1.5 block text-xs font-semibold text-[#56655c]"
                    >
                      First name *
                    </label>
                    <input
                      id="reg-firstName"
                      autoComplete="given-name"
                      placeholder="Jamie"
                      value={regFirstName}
                      onChange={(e) => setRegFirstName(e.target.value)}
                      className="w-full rounded-[3px] border border-[#e1e4dc] bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none transition-colors focus:border-[#355b48] sm:text-xs"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-lastName"
                      className="mb-1.5 block text-xs font-semibold text-[#56655c]"
                    >
                      Last name *
                    </label>
                    <input
                      id="reg-lastName"
                      autoComplete="family-name"
                      placeholder="Parker"
                      value={regLastName}
                      onChange={(e) => setRegLastName(e.target.value)}
                      className="w-full rounded-[3px] border border-[#e1e4dc] bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none transition-colors focus:border-[#355b48] sm:text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="mb-1.5 block text-xs font-semibold text-[#56655c]"
                  >
                    Email address *
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    placeholder="jamie@example.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="w-full rounded-[3px] border border-[#e1e4dc] bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none transition-colors focus:border-[#355b48] sm:text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-phone"
                    className="mb-1.5 block text-xs font-semibold text-[#56655c]"
                  >
                    Phone number <span className="font-normal text-[#738078]">(optional)</span>
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="(503) 555-0123"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="w-full rounded-[3px] border border-[#e1e4dc] bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none transition-colors focus:border-[#355b48] sm:text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="mb-1.5 block text-xs font-semibold text-[#56655c]"
                  >
                    Password * <span className="font-normal text-[#738078]">(6+ characters)</span>
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Create a password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="w-full rounded-[3px] border border-[#e1e4dc] bg-[#fffefa] py-2.5 pr-10 pl-3 text-sm text-[#25372f] outline-none transition-colors focus:border-[#355b48] sm:text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-[#738078] hover:text-[#263d32]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-1 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[3px] bg-[#355b48] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#263d32] disabled:cursor-wait disabled:opacity-75"
                >
                  <span>{submitting ? 'Creating account…' : 'Create account'}</span>
                  {!submitting && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>
            )}

            <p className="mt-5 border-t border-[#e9e6dc] pt-4 text-center text-[11px] text-[#738078]">
              You can also{' '}
              <button
                type="button"
                onClick={() => onNavigate('home', 'menu')}
                className="font-semibold text-[#355b48] underline underline-offset-2 hover:text-[#263d32]"
              >
                order as a guest
              </button>{' '}
              anytime.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto min-h-[480px] max-w-[1040px] px-4 py-10 sm:px-[5.5vw] md:px-8 md:py-14">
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
        <span>Customer portal</span>
      </nav>

      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#e9e6dc] pb-6">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] text-[#355b48] uppercase">
            Customer portal
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium tracking-[-0.02em] text-[#263d32] sm:text-4xl">
            Welcome back{customer.firstName ? `, ${customer.firstName}` : ''}.
          </h1>
          <p className="mt-1.5 flex items-center gap-2 text-xs text-[#5d6a62]">
            <User className="h-3.5 w-3.5 text-[#e59a5a]" aria-hidden="true" />
            <span>{customer.email}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onSignOut()}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-[3px] border border-[#d6d9ce] bg-[#fffefa] px-4 py-2 text-xs font-semibold text-[#55655c] transition-colors hover:border-[#263d32] hover:text-[#263d32]"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[1fr_1.15fr]">
        {/* Saved Delivery Profile */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-[4px] border border-[#e9e6dc] bg-[#fffefa] p-6"
        >
          <div className="mb-5 flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#e59a5a]" aria-hidden="true" />
            <h2 className="font-serif text-[22px] font-medium text-[#263d32]">
              Saved delivery details
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prof-firstName"
                className="mb-1.5 block text-xs font-semibold text-[#56655c]"
              >
                First name
              </label>
              <input
                id="prof-firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full rounded-[3px] border border-[#e1e4dc] bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none focus:border-[#355b48] sm:text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="prof-lastName"
                className="mb-1.5 block text-xs font-semibold text-[#56655c]"
              >
                Last name
              </label>
              <input
                id="prof-lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full rounded-[3px] border border-[#e1e4dc] bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none focus:border-[#355b48] sm:text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="prof-phone"
                className="mb-1.5 block text-xs font-semibold text-[#56655c]"
              >
                Phone number
              </label>
              <input
                id="prof-phone"
                type="tel"
                placeholder="(503) 555-0123"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-[3px] border border-[#e1e4dc] bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none focus:border-[#355b48] sm:text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="prof-address"
                className="mb-1.5 block text-xs font-semibold text-[#56655c]"
              >
                Street address
              </label>
              <input
                id="prof-address"
                placeholder="123 Garden Lane"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-[3px] border border-[#e1e4dc] bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none focus:border-[#355b48] sm:text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="prof-city"
                className="mb-1.5 block text-xs font-semibold text-[#56655c]"
              >
                City
              </label>
              <input
                id="prof-city"
                placeholder="Portland"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-[3px] border border-[#e1e4dc] bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none focus:border-[#355b48] sm:text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="prof-zip"
                className="mb-1.5 block text-xs font-semibold text-[#56655c]"
              >
                ZIP / Postal code
              </label>
              <input
                id="prof-zip"
                placeholder="97205"
                value={zip}
                onChange={(e) => setZip(e.target.value)}
                className="w-full rounded-[3px] border border-[#e1e4dc] bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none focus:border-[#355b48] sm:text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="prof-notes"
                className="mb-1.5 block text-xs font-semibold text-[#56655c]"
              >
                Default delivery notes
              </label>
              <textarea
                id="prof-notes"
                rows={2}
                placeholder="Gate code, drop-off instructions"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-[3px] border border-[#e1e4dc] bg-[#fffefa] px-3 py-2.5 text-sm text-[#25372f] outline-none focus:border-[#355b48] sm:text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-[3px] bg-[#355b48] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#263d32] disabled:cursor-wait disabled:opacity-75"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{savingProfile ? 'Saving…' : 'Save details'}</span>
          </button>
        </form>

        {/* Order History */}
        <div className="rounded-[4px] border border-[#e9e6dc] bg-[#fffefa] p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-[#e59a5a]" aria-hidden="true" />
              <h2 className="font-serif text-[22px] font-medium text-[#263d32]">
                Order history
              </h2>
            </div>
            <span className="text-xs font-medium tabular-nums text-[#738078]">
              {orders.length} {orders.length === 1 ? 'order' : 'orders'}
            </span>
          </div>

          {orders.length === 0 ? (
            <div className="rounded-[4px] bg-[#f6f3eb] px-5 py-10 text-center">
              <p className="font-serif text-lg text-[#263d32]">No orders yet.</p>
              <p className="mt-1.5 text-xs text-[#5d6a62]">
                Once you place an order while signed in, it will appear right here for easy
                re-ordering.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('home', 'menu')}
                className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-[3px] bg-[#355b48] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#263d32]"
              >
                <span>Explore the menu</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <article
                  key={order.orderNumber}
                  className="rounded-[4px] border border-[#e9e6dc] bg-[#f6f3eb]/50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e9e6dc] pb-2.5 text-xs">
                    <div>
                      <span className="font-semibold text-[#263d32]">
                        Order #{order.orderNumber}
                      </span>
                      <span className="mx-2 text-[#8da092]" aria-hidden="true">·</span>
                      <span className="text-[#738078]">
                        {new Date(order.placedAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <span className="font-bold tabular-nums text-[#355b48]">
                      {formatCurrency(order.total)}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-[#5d6a62]">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between gap-2">
                        <span>
                          <strong className="font-semibold tabular-nums text-[#25372f]">
                            {item.quantity} ×
                          </strong>{' '}
                          {item.name}
                        </span>
                        <span className="tabular-nums">
                          {formatCurrency(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#e9e6dc] pt-3">
                    <span className="text-[11px] text-[#738078]">{order.addressSummary}</span>
                    <button
                      type="button"
                      onClick={() => onReorderItems(order.items)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[3px] border border-[#355b48] px-3 py-1.5 text-[11px] font-semibold text-[#355b48] transition-colors hover:bg-[#355b48] hover:text-white"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Reorder</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
