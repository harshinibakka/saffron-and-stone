import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminPortalView } from './components/AdminPortalView';
import { CartView } from './components/CartView';
import { CheckoutView } from './components/CheckoutView';
import { CustomerPortalView } from './components/CustomerPortalView';
import { Footer } from './components/Footer';
import { Header, type NavSection, type PageRoute } from './components/Header';
import { HomeView } from './components/HomeView';
import { ThanksView } from './components/ThanksView';
import {
  getActiveCustomer,
  getCustomerOrders,
  mapSupabaseUserToProfile,
  saveCustomerOrder,
  signOutCustomer,
  updateCustomerProfile,
  type CustomerProfile,
  type StoredCustomerOrder,
} from './data/customer';
import {
  MENU_DISHES,
  type CartItem,
  type ConfirmedOrder,
  type Dish,
  type DishCategory,
} from './data/menu';
import { supabase } from './lib/supabase';

const CART_STORAGE_KEY = 'saffron-cart';
const ORDER_STORAGE_KEY = 'saffron-last-order';

function readStoredCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readStoredOrder(): ConfirmedOrder | null {
  try {
    const raw = window.sessionStorage.getItem(ORDER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ConfirmedOrder;
  } catch {
    return null;
  }
}

function getRouteFromHash(): { page: PageRoute; section: NavSection } {
  const hash = window.location.hash.replace('#', '');
  if (
    hash === 'cart' ||
    hash === 'checkout' ||
    hash === 'thanks' ||
    hash === 'account' ||
    hash === 'admin'
  ) {
    return { page: hash, section: 'home' };
  }
  if (hash === 'login') {
    return { page: 'account', section: 'home' };
  }
  if (hash === 'menu' || hash === 'story') {
    return { page: 'home', section: hash };
  }
  return { page: 'home', section: 'home' };
}

export default function App() {
  const initialRoute = getRouteFromHash();
  const [menuDishes, setMenuDishes] = useState<Dish[]>(MENU_DISHES);
  const [cart, setCart] = useState<CartItem[]>(() => readStoredCart());
  const [currentPage, setCurrentPage] = useState<PageRoute>(initialRoute.page);
  const [activeSection, setActiveSection] = useState<NavSection>(initialRoute.section);
  const [activeFilter, setActiveFilter] = useState<'All' | DishCategory>('All');
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(() =>
    readStoredOrder(),
  );
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [customerOrders, setCustomerOrders] = useState<StoredCustomerOrder[]>([]);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [toastVisible, setToastVisible] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const pendingSectionRef = useRef<NavSection | null>(
    initialRoute.page === 'home' && initialRoute.section !== 'home'
      ? initialRoute.section
      : null,
  );

  const refreshMenu = useCallback(async () => {
    try {
      const res = await fetch('/api/menu');
      if (!res.ok) return;
      const data = (await res.json()) as { dishes?: Dish[] };
      if (Array.isArray(data.dishes) && data.dishes.length > 0) {
        setMenuDishes(data.dishes);
      }
    } catch {
      // Keep bundled menu if offline
    }
  }, []);

  useEffect(() => {
    void refreshMenu();
  }, [refreshMenu]);

  // Hydrate Supabase session & subscribe to auth state changes
  useEffect(() => {
    let active = true;

    void (async () => {
      const initialCustomer = await getActiveCustomer();
      if (!active) return;
      setCustomer(initialCustomer);
      setAuthLoading(false);
      if (initialCustomer) {
        const orders = await getCustomerOrders(initialCustomer.id);
        if (active) setCustomerOrders(orders);
      }
    })();

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session?.user) {
        const profile = mapSupabaseUserToProfile(session.user);
        setCustomer(profile);
        void getCustomerOrders(profile.id).then((orders) => {
          if (active) setCustomerOrders(orders);
        });
      } else {
        setCustomer(null);
        setCustomerOrders([]);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    const handleHashChange = () => {
      const next = getRouteFromHash();
      setCurrentPage(next.page);
      setActiveSection(next.section);
      if (next.page === 'home' && (next.section === 'menu' || next.section === 'story')) {
        pendingSectionRef.current = next.section;
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (currentPage !== 'home' || !pendingSectionRef.current) return;
    const targetId = pendingSectionRef.current;
    pendingSectionRef.current = null;

    const timer = window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }, 50);

    return () => window.clearTimeout(timer);
  }, [currentPage, activeSection]);

  const showToast = (message: string) => {
    setToastMessage(message);
    setToastVisible(true);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastVisible(false);
    }, 2600);
  };

  const handleNavigate = (page: PageRoute, sectionId?: NavSection) => {
    if (page === 'home') {
      const targetSection: NavSection = sectionId ?? 'home';
      setActiveSection(targetSection);
      pendingSectionRef.current = targetSection === 'home' ? null : targetSection;

      if (window.location.hash !== `#${targetSection}`) {
        window.location.hash = targetSection;
      }

      if (currentPage === 'home') {
        pendingSectionRef.current = null;
        if (targetSection === 'home') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(targetSection)?.scrollIntoView({ behavior: 'smooth' });
        }
      } else {
        setCurrentPage('home');
      }
    } else {
      pendingSectionRef.current = null;
      setCurrentPage(page);
      if (window.location.hash !== `#${page}`) {
        window.location.hash = page;
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleAddToCart = (dish: Dish) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === dish.id);
      if (existing) {
        return prev.map((item) =>
          item.id === dish.id ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [...prev, { ...dish, quantity: 1 }];
    });
    showToast(`${dish.name} added to your bag`);
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    const target = cart.find((item) => item.id === id);
    if (!target) return;

    const nextQty = target.quantity + delta;
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((item) => item.id !== id));
      showToast(`Removed ${target.name} from your bag`);
      return;
    }

    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity: nextQty } : item)),
    );
  };

  const handleRemoveItem = (id: string) => {
    const target = cart.find((item) => item.id === id);
    setCart((prev) => prev.filter((item) => item.id !== id));
    showToast(target ? `Removed ${target.name} from your bag` : 'Removed from your bag');
  };

  const handleClearCart = () => {
    setCart([]);
    showToast('Your bag has been cleared');
  };

  const handleAuthChange = (nextCustomer: CustomerProfile | null) => {
    setCustomer(nextCustomer);
    if (nextCustomer) {
      void getCustomerOrders(nextCustomer.id).then(setCustomerOrders);
    } else {
      setCustomerOrders([]);
    }
  };

  const handleSignOut = async () => {
    await signOutCustomer();
    setCustomer(null);
    setCustomerOrders([]);
    showToast('You have signed out.');
  };

  const handleReorderItems = (items: CartItem[]) => {
    setCart((prev) => {
      const next = [...prev];
      for (const item of items) {
        const idx = next.findIndex((existing) => existing.id === item.id);
        if (idx >= 0) {
          next[idx] = { ...next[idx], quantity: next[idx].quantity + item.quantity };
        } else {
          next.push({ ...item });
        }
      }
      return next;
    });
    showToast('Added past order items to your bag');
    handleNavigate('cart');
  };

  const handleOrderConfirmed = async (
    order: ConfirmedOrder,
    deliveryDetails: {
      email: string;
      phone: string;
      address: string;
      city: string;
      zip: string;
      notes: string;
    },
  ) => {
    setConfirmedOrder(order);
    try {
      window.sessionStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(order));
    } catch {
      // Ignore storage errors
    }

    try {
      await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          customerEmail: deliveryDetails.email || customer?.email,
          customerPhone: deliveryDetails.phone,
          addressSummary: order.addressSummary,
          items: order.items.map((item) => ({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
          })),
          subtotal: order.subtotal,
          tax: order.tax,
          delivery: order.delivery,
          total: order.total,
          notes: order.notes,
        }),
      });
    } catch {
      // Do not block customer confirmation if admin queue sync is unavailable
    }

    if (customer) {
      await saveCustomerOrder(customer.id, order);
      const profileUpdate = await updateCustomerProfile({
        firstName: customer.firstName,
        lastName: customer.lastName,
        phone: customer.phone || deliveryDetails.phone,
        address: customer.address || deliveryDetails.address,
        city: customer.city || deliveryDetails.city,
        zip: customer.zip || deliveryDetails.zip,
        notes: customer.notes || deliveryDetails.notes,
      });
      if (profileUpdate.customer) {
        setCustomer(profileUpdate.customer);
      }
      const nextOrders = await getCustomerOrders(customer.id);
      setCustomerOrders(nextOrders);
    }

    setCart([]);
    handleNavigate('thanks');
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#f6f3eb] text-[#25372f]">
      <Header
        currentPage={currentPage}
        activeSection={activeSection}
        cartCount={cartCount}
        customer={customer}
        onNavigate={handleNavigate}
      />

      <main id="app" className="flex-1">
        {currentPage === 'home' && (
          <HomeView
            dishes={menuDishes}
            activeFilter={activeFilter}
            cartItems={cart}
            onSelectFilter={setActiveFilter}
            onAddToCart={handleAddToCart}
            onUpdateQuantity={handleUpdateQuantity}
            onNavigateSection={(section) => handleNavigate('home', section)}
          />
        )}
        {currentPage === 'cart' && (
          <CartView
            items={cart}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveItem}
            onClearCart={handleClearCart}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'checkout' && (
          <CheckoutView
            items={cart}
            customer={customer}
            onNavigate={handleNavigate}
            onOrderConfirmed={(order, details) => void handleOrderConfirmed(order, details)}
            onShowToast={showToast}
          />
        )}
        {currentPage === 'thanks' && (
          <ThanksView
            order={confirmedOrder}
            customer={customer}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'account' && (
          <CustomerPortalView
            customer={customer}
            authLoading={authLoading}
            orders={customerOrders}
            onAuthChange={handleAuthChange}
            onSignOut={handleSignOut}
            onReorderItems={handleReorderItems}
            onNavigate={handleNavigate}
            onShowToast={showToast}
          />
        )}
        {currentPage === 'admin' && (
          <AdminPortalView
            dishes={menuDishes}
            onMenuUpdated={refreshMenu}
            onNavigate={handleNavigate}
            onShowToast={showToast}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} onShowToast={showToast} />

      <div
        role="status"
        aria-live="polite"
        className={`fixed right-4 bottom-4 z-40 max-w-xs rounded-[3px] bg-[#263d32] px-4 py-3 text-xs font-medium text-white shadow-lg transition-all duration-200 ${
          toastVisible
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-3 opacity-0'
        }`}
      >
        {toastMessage}
      </div>
    </div>
  );
}
