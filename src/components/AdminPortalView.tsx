import {
  Check,
  ClipboardList,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  DISH_IMAGE_CHOICES,
  FILTER_OPTIONS,
  formatCurrency,
  type AdminOrder,
  type Dish,
  type DishCategory,
  type OrderStatus,
} from '../data/menu';
import type { NavSection, PageRoute } from './Header';

interface AdminPortalViewProps {
  dishes: Dish[];
  onMenuUpdated: () => Promise<void> | void;
  onNavigate: (page: PageRoute, sectionId?: NavSection) => void;
  onShowToast: (message: string) => void;
}

type AdminTab = 'orders' | 'menu';

interface AdminStatusResponse {
  configured: boolean;
  envManaged: boolean;
}

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'Preparing',
  'Out for delivery',
  'Delivered',
  'Cancelled',
];

const DISH_CATEGORIES: DishCategory[] = ['Bowls', 'Sandwiches', 'Sides', 'Mains', 'Sweets'];

const STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  Preparing: 'border-[#e59a5a]/45 bg-[#fdf5ec] text-[#9b581e]',
  'Out for delivery': 'border-[#355b48]/35 bg-[#eef4f0] text-[#263d32]',
  Delivered: 'border-[#2f6f4e]/35 bg-[#eaf5ee] text-[#21543a]',
  Cancelled: 'border-[#c45649]/35 bg-[#fdf0ee] text-[#9b3429]',
};

function formatPlacedTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Just now';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function AdminPortalView({
  dishes,
  onMenuUpdated,
  onNavigate,
  onShowToast,
}: AdminPortalViewProps) {
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [adminStatus, setAdminStatus] = useState<AdminStatusResponse>({
    configured: true,
    envManaged: false,
  });

  // Auth inputs
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  // Workspace state
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Menu manager state
  const [menuCategoryFilter, setMenuCategoryFilter] = useState<'All' | DishCategory>('All');
  const [showAddDishForm, setShowAddDishForm] = useState(false);
  const [newDishName, setNewDishName] = useState('');
  const [newDishCategory, setNewDishCategory] = useState<DishCategory>('Bowls');
  const [newDishPrice, setNewDishPrice] = useState('15.00');
  const [newDishTag, setNewDishTag] = useState('Seasonal');
  const [newDishImage, setNewDishImage] = useState(DISH_IMAGE_CHOICES[0].path);
  const [newDishDescription, setNewDishDescription] = useState('');
  const [newDishAvailable, setNewDishAvailable] = useState(true);
  const [menuBusyId, setMenuBusyId] = useState<string | null>(null);
  const [addingDish, setAddingDish] = useState(false);

  // Inline dish editing & delete confirmation
  const [editingDishId, setEditingDishId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState<DishCategory>('Bowls');
  const [editPrice, setEditPrice] = useState('');
  const [editTag, setEditTag] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadAdminStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/admin/status');
      if (res.ok) {
        const data = (await res.json()) as AdminStatusResponse;
        setAdminStatus(data);
      }
    } catch {
      // Keep default state if offline
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdminStatus();
  }, [loadAdminStatus]);

  const handleUnauthorized = useCallback(() => {
    setAdminToken(null);
    setOrders([]);
    setAuthError('Your admin session expired. Please sign in again.');
  }, []);

  const fetchOrders = useCallback(
    async (token: string) => {
      setOrdersLoading(true);
      setOrdersError('');
      try {
        const res = await fetch('/api/admin/orders', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          handleUnauthorized();
          return;
        }
        if (!res.ok) {
          throw new Error('Could not load orders.');
        }
        const data = (await res.json()) as { orders?: AdminOrder[] };
        setOrders(Array.isArray(data.orders) ? data.orders : []);
      } catch (err) {
        setOrdersError(err instanceof Error ? err.message : 'Could not load orders.');
      } finally {
        setOrdersLoading(false);
      }
    },
    [handleUnauthorized],
  );

  useEffect(() => {
    if (adminToken) {
      void fetchOrders(adminToken);
    }
  }, [adminToken, fetchOrders]);

  const handleClaimSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const trimmed = passcodeInput.trim();
    if (trimmed.length < 8) {
      setAuthError('Choose a passcode that is at least 8 characters long.');
      return;
    }
    if (trimmed !== confirmPasscodeInput.trim()) {
      setAuthError('Passcodes do not match.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: trimmed }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not save admin passcode.');
        await loadAdminStatus();
        return;
      }
      setAdminToken(data.token);
      setAdminStatus({ configured: true, envManaged: false });
      setPasscodeInput('');
      setConfirmPasscodeInput('');
      onShowToast('Admin passcode set and signed in');
    } catch {
      setAuthError('Unable to reach server. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const trimmed = passcodeInput.trim();
    if (!trimmed) {
      setAuthError('Enter your admin passcode.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: trimmed }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Invalid admin passcode.');
        return;
      }
      setAdminToken(data.token);
      setPasscodeInput('');
      onShowToast('Signed in to Kitchen Admin');
    } catch {
      setAuthError('Unable to reach server. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSignOut = () => {
    setAdminToken(null);
    setOrders([]);
    setAuthError('');
    setPasscodeInput('');
    onShowToast('Signed out of Admin Portal');
  };

  const handleOrderStatusChange = async (orderNumber: string, nextStatus: OrderStatus) => {
    if (!adminToken) return;
    setUpdatingOrderId(orderNumber);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderNumber)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      const data = (await res.json()) as { order?: AdminOrder; error?: string };
      if (!res.ok || !data.order) {
        onShowToast(data.error || 'Could not update order status.');
        return;
      }
      setOrders((prev) =>
        prev.map((item) => (item.orderNumber === orderNumber ? data.order! : item)),
      );
      onShowToast(`Order ${orderNumber} marked ${nextStatus}`);
    } catch {
      onShowToast('Network error while updating order.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleToggleAvailability = async (dish: Dish) => {
    if (!adminToken) return;
    const nextAvailable = dish.available === false;
    setMenuBusyId(dish.id);
    try {
      const res = await fetch(`/api/admin/menu/${encodeURIComponent(dish.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ available: nextAvailable }),
      });
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      if (!res.ok) {
        onShowToast('Could not update dish availability.');
        return;
      }
      await onMenuUpdated();
      onShowToast(
        nextAvailable ? `${dish.name} is back in stock` : `${dish.name} marked sold out`,
      );
    } catch {
      onShowToast('Network error updating dish.');
    } finally {
      setMenuBusyId(null);
    }
  };

  const startEditingDish = (dish: Dish) => {
    setConfirmDeleteId(null);
    setEditingDishId(dish.id);
    setEditName(dish.name);
    setEditCategory(dish.category);
    setEditPrice(dish.price.toFixed(2));
    setEditTag(dish.tag);
    setEditDescription(dish.description);
  };

  const handleSaveDishEdit = async (e: FormEvent, dishId: string) => {
    e.preventDefault();
    if (!adminToken) return;
    const numericPrice = Number(editPrice);
    if (!editName.trim() || !editDescription.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      onShowToast('Provide a valid dish name, description, and positive price.');
      return;
    }

    setMenuBusyId(dishId);
    try {
      const res = await fetch(`/api/admin/menu/${encodeURIComponent(dishId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: editName.trim(),
          category: editCategory,
          price: numericPrice,
          tag: editTag.trim() || 'Seasonal',
          description: editDescription.trim(),
        }),
      });
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        onShowToast(data.error || 'Could not update dish.');
        return;
      }
      setEditingDishId(null);
      await onMenuUpdated();
      onShowToast('Dish updated on storefront');
    } catch {
      onShowToast('Network error saving dish.');
    } finally {
      setMenuBusyId(null);
    }
  };

  const handleDeleteDish = async (dish: Dish) => {
    if (!adminToken) return;
    setMenuBusyId(dish.id);
    try {
      const res = await fetch(`/api/admin/menu/${encodeURIComponent(dish.id)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      if (!res.ok) {
        onShowToast('Could not remove dish.');
        return;
      }
      setConfirmDeleteId(null);
      await onMenuUpdated();
      onShowToast(`Removed ${dish.name} from menu`);
    } catch {
      onShowToast('Network error removing dish.');
    } finally {
      setMenuBusyId(null);
    }
  };

  const handleAddDishSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const numericPrice = Number(newDishPrice);
    if (
      !newDishName.trim() ||
      !newDishDescription.trim() ||
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0
    ) {
      onShowToast('Please fill in dish name, description, and a positive price.');
      return;
    }

    setAddingDish(true);
    try {
      const res = await fetch('/api/admin/menu', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: newDishName.trim(),
          category: newDishCategory,
          price: numericPrice,
          tag: newDishTag.trim() || 'Seasonal',
          image: newDishImage,
          description: newDishDescription.trim(),
          available: newDishAvailable,
        }),
      });
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      const data = (await res.json()) as { dish?: Dish; error?: string };
      if (!res.ok || !data.dish) {
        onShowToast(data.error || 'Could not add dish.');
        return;
      }
      setNewDishName('');
      setNewDishDescription('');
      setNewDishPrice('15.00');
      setNewDishTag('Seasonal');
      setNewDishAvailable(true);
      setShowAddDishForm(false);
      await onMenuUpdated();
      onShowToast(`${data.dish.name} added to menu`);
    } catch {
      onShowToast('Network error adding dish.');
    } finally {
      setAddingDish(false);
    }
  };

  // Derived order KPIs
  const metrics = useMemo(() => {
    const activeOrders = orders.filter(
      (o) => o.status === 'Preparing' || o.status === 'Out for delivery',
    );
    const nonCancelled = orders.filter((o) => o.status !== 'Cancelled');
    const revenue = nonCancelled.reduce((sum, o) => sum + o.total, 0);
    const avgOrder = nonCancelled.length > 0 ? revenue / nonCancelled.length : 0;
    return {
      totalCount: orders.length,
      activeCount: activeOrders.length,
      revenue,
      avgOrder,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'All' && order.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        order.orderNumber,
        order.customerName,
        order.customerEmail ?? '',
        order.addressSummary,
        ...order.items.map((i) => i.name),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [orders, orderSearch, statusFilter]);

  const filteredDishes = useMemo(() => {
    if (menuCategoryFilter === 'All') return dishes;
    return dishes.filter((d) => d.category === menuCategoryFilter);
  }, [dishes, menuCategoryFilter]);

  // Loading auth status gate
  if (statusLoading) {
    return (
      <section className="mx-auto max-w-[1120px] px-5 py-12 sm:px-[5.5vw] md:px-8">
        <div className="mx-auto max-w-md rounded-[4px] border border-[#e9e6dc] bg-[#fffefa] p-7">
          <div className="h-4 w-28 animate-pulse rounded bg-[#e6e8df]" />
          <div className="mt-3 h-8 w-56 animate-pulse rounded bg-[#e6e8df]" />
          <div className="mt-6 h-11 w-full animate-pulse rounded bg-[#efeee6]" />
          <div className="mt-4 h-11 w-full animate-pulse rounded bg-[#efeee6]" />
        </div>
      </section>
    );
  }

  // Unauthenticated Auth Gate (First-Run Claim or Passcode Login)
  if (!adminToken) {
    const isClaimFlow = !adminStatus.configured;

    return (
      <section className="mx-auto min-h-[540px] max-w-[1120px] px-5 py-10 sm:px-[5.5vw] md:px-8 md:py-14">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-[#738078]">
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
          <span className="text-[#263d32]">Admin Portal</span>
        </nav>

        <div className="mx-auto max-w-[460px] rounded-[4px] border border-[#e9e6dc] bg-[#fffefa] p-6 sm:p-8">
          <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-[3px] border border-[#d6d9ce] bg-[#f6f3eb] text-[#355b48]">
            {isClaimFlow ? <ShieldCheck className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
          </div>

          <p className="text-[10px] font-bold tracking-[0.2em] text-[#355b48] uppercase">
            Kitchen Operations
          </p>
          <h1 className="mt-2 font-serif text-[28px] leading-tight font-medium text-[#263d32]">
            {isClaimFlow ? 'Set up admin access' : 'Admin sign in'}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#5d6a62]">
            {isClaimFlow
              ? 'Create a kitchen admin passcode (at least 8 characters) to lock this portal. You can also set ADMIN_PASSCODE in Settings → Secrets to override it anytime.'
              : 'Enter the kitchen admin passcode to manage live customer orders, item availability, and pricing.'}
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-4 rounded-[3px] border border-[#c45649]/35 bg-[#fdf0ee] px-3.5 py-2.5 text-xs font-medium text-[#9b3429]"
            >
              {authError}
            </div>
          )}

          <form
            onSubmit={isClaimFlow ? handleClaimSubmit : handleLoginSubmit}
            className="mt-5 space-y-4"
            noValidate
          >
            <div>
              <label
                htmlFor="admin-passcode"
                className="mb-1.5 block text-[11px] font-semibold text-[#263d32]"
              >
                {isClaimFlow ? 'Create admin passcode' : 'Admin passcode'}
              </label>
              <div className="relative">
                <input
                  id="admin-passcode"
                  type={showPasscode ? 'text' : 'password'}
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  autoComplete={isClaimFlow ? 'new-password' : 'current-password'}
                  placeholder="At least 8 characters"
                  className="h-11 w-full rounded-[3px] border border-[#d6d9ce] bg-white pr-11 pl-3.5 text-sm text-[#263d32] outline-none transition-colors focus:border-[#355b48]"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((prev) => !prev)}
                  aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                  className="absolute inset-y-0 right-0 grid w-11 place-items-center text-[#738078] hover:text-[#263d32]"
                >
                  {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {isClaimFlow && (
              <div>
                <label
                  htmlFor="admin-passcode-confirm"
                  className="mb-1.5 block text-[11px] font-semibold text-[#263d32]"
                >
                  Confirm admin passcode
                </label>
                <input
                  id="admin-passcode-confirm"
                  type={showPasscode ? 'text' : 'password'}
                  value={confirmPasscodeInput}
                  onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Re-enter passcode"
                  className="h-11 w-full rounded-[3px] border border-[#d6d9ce] bg-white px-3.5 text-sm text-[#263d32] outline-none transition-colors focus:border-[#355b48]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[3px] bg-[#355b48] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#263d32] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>
                {authSubmitting
                  ? isClaimFlow
                    ? 'Saving passcode...'
                    : 'Verifying...'
                  : isClaimFlow
                    ? 'Claim admin access'
                    : 'Sign in to Admin Portal'}
              </span>
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between border-t border-[#e9e6dc] pt-4 text-[11px] text-[#738078]">
            <span>
              {adminStatus.envManaged
                ? 'Managed by ADMIN_PASSCODE environment secret'
                : 'Session stays active in memory only'}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('home', 'home')}
              className="font-semibold text-[#355b48] hover:text-[#263d32]"
            >
              Back to storefront
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Authenticated SaaS-style Admin Workspace
  return (
    <section className="mx-auto max-w-[1220px] px-4 py-6 sm:px-[4vw] md:px-8 md:py-8">
      <div className="overflow-hidden rounded-[4px] border border-[#e9e6dc] bg-[#fffefa]">
        <div className="grid grid-cols-1 md:grid-cols-[240px_1fr]">
          {/* Left Navigation Sidebar */}
          <aside className="flex flex-col justify-between border-b border-[#e9e6dc] bg-[#f9f7f1] p-4 md:border-r md:border-b-0 md:p-5">
            <div>
              <div className="flex items-center gap-2.5 border-b border-[#e9e6dc] pb-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[3px] bg-[#263d32] font-serif text-xs font-semibold text-[#f5eee0]">
                  S&amp;S
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold tracking-[0.06em] text-[#263d32] uppercase">
                    Kitchen Admin
                  </p>
                  <p className="truncate text-[11px] text-[#738078]">Saffron &amp; Stone</p>
                </div>
              </div>

              <nav aria-label="Admin sections" className="mt-4 flex gap-2 md:flex-col md:gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className={`flex min-h-[40px] flex-1 items-center justify-between rounded-[3px] px-3 py-2 text-left text-xs font-semibold transition-colors md:flex-none ${
                    activeTab === 'orders'
                      ? 'bg-[#263d32] text-white'
                      : 'text-[#4e5b52] hover:bg-[#efeee6] hover:text-[#263d32]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <ClipboardList className="h-4 w-4" aria-hidden="true" />
                    <span>Orders</span>
                  </span>
                  <span
                    className={`rounded-[2px] px-1.5 py-0.5 text-[10px] tabular-nums ${
                      activeTab === 'orders'
                        ? 'bg-[#355b48] text-[#f5eee0]'
                        : 'bg-[#e9e6dc] text-[#263d32]'
                    }`}
                  >
                    {metrics.activeCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('menu')}
                  className={`flex min-h-[40px] flex-1 items-center justify-between rounded-[3px] px-3 py-2 text-left text-xs font-semibold transition-colors md:flex-none ${
                    activeTab === 'menu'
                      ? 'bg-[#263d32] text-white'
                      : 'text-[#4e5b42] hover:bg-[#efeee6] hover:text-[#263d32]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                    <span>Menu Manager</span>
                  </span>
                  <span
                    className={`rounded-[2px] px-1.5 py-0.5 text-[10px] tabular-nums ${
                      activeTab === 'menu'
                        ? 'bg-[#355b48] text-[#f5eee0]'
                        : 'bg-[#e9e6dc] text-[#263d32]'
                    }`}
                  >
                    {dishes.length}
                  </span>
                </button>
              </nav>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#e9e6dc] pt-4 md:mt-10 md:flex-col md:items-stretch">
              <button
                type="button"
                onClick={() => onNavigate('home', 'home')}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-[3px] border border-[#d6d9ce] bg-white px-3 py-2 text-xs font-medium text-[#263d32] transition-colors hover:bg-[#efeee6]"
              >
                <Store className="h-3.5 w-3.5 text-[#355b48]" aria-hidden="true" />
                <span>View storefront</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-[3px] px-3 py-2 text-xs font-medium text-[#738078] transition-colors hover:bg-[#fdf0ee] hover:text-[#9b3429]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>

          {/* Main Workspace Area */}
          <div className="min-w-0">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9e6dc] px-5 py-4 sm:px-6">
              <div>
                <p className="text-[11px] text-[#738078]">
                  Saffron &amp; Stone <span className="mx-1">/</span> Admin Portal{' '}
                  <span className="mx-1">/</span>{' '}
                  <span className="font-medium text-[#263d32]">
                    {activeTab === 'orders' ? 'Orders' : 'Menu Manager'}
                  </span>
                </p>
                <h1 className="mt-0.5 font-serif text-2xl font-medium text-[#263d32]">
                  {activeTab === 'orders' ? 'Incoming Orders' : 'Menu & Availability'}
                </h1>
              </div>

              <div className="flex items-center gap-2.5">
                {activeTab === 'menu' && (
                  <button
                    type="button"
                    onClick={() => setShowAddDishForm((prev) => !prev)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[3px] bg-[#355b48] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#263d32]"
                  >
                    {showAddDishForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    <span>{showAddDishForm ? 'Close form' : 'Add dish'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (activeTab === 'orders') {
                      void fetchOrders(adminToken);
                    } else {
                      void onMenuUpdated();
                    }
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[3px] border border-[#d6d9ce] bg-white px-3 py-2 text-xs font-medium text-[#263d32] transition-colors hover:bg-[#efeee6]"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#355b48]" aria-hidden="true" />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {activeTab === 'orders' ? (
              <div className="space-y-6 p-5 sm:p-6">
                {/* KPI Cards */}
                <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                  <div className="rounded-[4px] border border-[#e9e6dc] bg-[#f9f7f1] p-4">
                    <p className="text-[11px] font-medium text-[#738078]">Total orders</p>
                    <p className="mt-1.5 font-serif text-2xl font-medium tabular-nums text-[#263d32]">
                      {metrics.totalCount}
                    </p>
                  </div>
                  <div className="rounded-[4px] border border-[#e9e6dc] bg-[#f9f7f1] p-4">
                    <p className="text-[11px] font-medium text-[#738078]">Active queue</p>
                    <p className="mt-1.5 font-serif text-2xl font-medium tabular-nums text-[#9b581e]">
                      {metrics.activeCount}
                    </p>
                  </div>
                  <div className="rounded-[4px] border border-[#e9e6dc] bg-[#f9f7f1] p-4">
                    <p className="text-[11px] font-medium text-[#738078]">Order revenue</p>
                    <p className="mt-1.5 font-serif text-2xl font-medium tabular-nums text-[#263d32]">
                      {formatCurrency(metrics.revenue)}
                    </p>
                  </div>
                  <div className="rounded-[4px] border border-[#e9e6dc] bg-[#f9f7f1] p-4">
                    <p className="text-[11px] font-medium text-[#738078]">Avg order</p>
                    <p className="mt-1.5 font-serif text-2xl font-medium tabular-nums text-[#263d32]">
                      {formatCurrency(metrics.avgOrder)}
                    </p>
                  </div>
                </div>

                {/* Search & Status Filter Toolbar */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative w-full sm:max-w-xs">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#738078]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Search order #, guest, or dish..."
                      aria-label="Search orders"
                      className="h-10 w-full rounded-[3px] border border-[#d6d9ce] bg-white pr-3 pl-9 text-xs text-[#263d32] outline-none transition-colors focus:border-[#355b48]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['All', ...ORDER_STATUS_OPTIONS] as const).map((status) => {
                      const active = statusFilter === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setStatusFilter(status)}
                          className={`min-h-[34px] rounded-[3px] border px-3 py-1 text-[11px] font-semibold transition-colors ${
                            active
                              ? 'border-[#355b48] bg-[#355b48] text-white'
                              : 'border-[#d6d9ce] bg-white text-[#5d6a62] hover:border-[#355b48] hover:text-[#263d32]'
                          }`}
                        >
                          {status}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {ordersError && (
                  <div
                    role="alert"
                    className="rounded-[3px] border border-[#c45649]/35 bg-[#fdf0ee] px-4 py-3 text-xs text-[#9b3429]"
                  >
                    {ordersError}
                  </div>
                )}

                {/* Orders Table / List */}
                {ordersLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="h-24 animate-pulse rounded-[4px] border border-[#e9e6dc] bg-[#f9f7f1]"
                      />
                    ))}
                  </div>
                ) : orders.length === 0 ? (
                  <div className="rounded-[4px] border border-[#e9e6dc] bg-[#f9f7f1] px-6 py-12 text-center">
                    <ClipboardList
                      className="mx-auto mb-3 h-7 w-7 text-[#738078]"
                      aria-hidden="true"
                    />
                    <h2 className="font-serif text-xl font-medium text-[#263d32]">
                      No customer orders yet
                    </h2>
                    <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#5d6a62]">
                      Orders placed through the storefront checkout appear here in real time so your
                      kitchen can track prep and delivery status.
                    </p>
                  </div>
                ) : filteredOrders.length === 0 ? (
                  <div className="rounded-[4px] border border-[#e9e6dc] bg-[#f9f7f1] px-6 py-10 text-center">
                    <p className="text-sm font-medium text-[#263d32]">No matching orders</p>
                    <p className="mt-1 text-xs text-[#5d6a62]">
                      Try clearing your search or selecting a different status filter.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setOrderSearch('');
                        setStatusFilter('All');
                      }}
                      className="mt-4 inline-flex min-h-[36px] items-center rounded-[3px] border border-[#d6d9ce] bg-white px-4 py-1.5 text-xs font-semibold text-[#355b48] hover:bg-[#efeee6]"
                    >
                      Clear filters
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-[#e9e6dc] rounded-[4px] border border-[#e9e6dc] bg-white">
                    {filteredOrders.map((order) => (
                      <div
                        key={order.orderNumber}
                        className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between"
                      >
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono text-xs font-bold text-[#263d32]">
                              {order.orderNumber}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-[2px] border px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE_CLASS[order.status]}`}
                            >
                              {order.status}
                            </span>
                            <span className="text-[11px] tabular-nums text-[#738078]">
                              {formatPlacedTime(order.placedAt)}
                            </span>
                          </div>

                          <div className="text-xs text-[#263d32]">
                            <span className="font-semibold">{order.customerName}</span>
                            {order.customerEmail && (
                              <span className="text-[#5d6a62]"> · {order.customerEmail}</span>
                            )}
                            {order.customerPhone && (
                              <span className="text-[#5d6a62]"> · {order.customerPhone}</span>
                            )}
                          </div>

                          <p className="text-xs text-[#5d6a62]">{order.addressSummary}</p>

                          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-[#263d32]">
                            {order.items.map((item, idx) => (
                              <span key={`${item.id}-${idx}`} className="tabular-nums">
                                <strong className="font-semibold">{item.quantity}×</strong>{' '}
                                {item.name} ({formatCurrency(item.price * item.quantity)})
                              </span>
                            ))}
                          </div>

                          {order.notes && (
                            <p className="rounded-[3px] border border-[#e9e6dc] bg-[#f9f7f1] px-2.5 py-1.5 text-[11px] text-[#4e5b52]">
                              Note: {order.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-row items-center justify-between gap-4 border-t border-[#e9e6dc] pt-3 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                          <div className="text-left lg:text-right">
                            <p className="text-[11px] text-[#738078]">Total (incl. tax)</p>
                            <p className="font-serif text-xl font-medium tabular-nums text-[#263d32]">
                              {formatCurrency(order.total)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <label
                              htmlFor={`status-${order.orderNumber}`}
                              className="sr-only"
                            >
                              Update status for {order.orderNumber}
                            </label>
                            <select
                              id={`status-${order.orderNumber}`}
                              value={order.status}
                              disabled={updatingOrderId === order.orderNumber}
                              onChange={(e) =>
                                void handleOrderStatusChange(
                                  order.orderNumber,
                                  e.target.value as OrderStatus,
                                )
                              }
                              className="h-9 rounded-[3px] border border-[#d6d9ce] bg-[#f9f7f1] px-2.5 text-xs font-semibold text-[#263d32] outline-none transition-colors focus:border-[#355b48] disabled:opacity-60"
                            >
                              {ORDER_STATUS_OPTIONS.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* Menu Manager Tab */
              <div className="space-y-6 p-5 sm:p-6">
                {showAddDishForm && (
                  <form
                    onSubmit={handleAddDishSubmit}
                    className="rounded-[4px] border border-[#d6d9ce] bg-[#f9f7f1] p-5"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <h2 className="font-serif text-xl font-medium text-[#263d32]">
                          Add a new dish
                        </h2>
                        <p className="text-xs text-[#5d6a62]">
                          New dishes publish straight to the live storefront menu.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <label
                          htmlFor="new-dish-name"
                          className="mb-1 block text-[11px] font-semibold text-[#263d32]"
                        >
                          Dish name *
                        </label>
                        <input
                          id="new-dish-name"
                          type="text"
                          required
                          value={newDishName}
                          onChange={(e) => setNewDishName(e.target.value)}
                          placeholder="e.g. Charred Harvest Bowl"
                          className="h-10 w-full rounded-[3px] border border-[#d6d9ce] bg-white px-3 text-xs text-[#263d32] outline-none focus:border-[#355b48]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="new-dish-category"
                          className="mb-1 block text-[11px] font-semibold text-[#263d32]"
                        >
                          Category *
                        </label>
                        <select
                          id="new-dish-category"
                          value={newDishCategory}
                          onChange={(e) => setNewDishCategory(e.target.value as DishCategory)}
                          className="h-10 w-full rounded-[3px] border border-[#d6d9ce] bg-white px-3 text-xs text-[#263d32] outline-none focus:border-[#355b48]"
                        >
                          {DISH_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="new-dish-price"
                          className="mb-1 block text-[11px] font-semibold text-[#263d32]"
                        >
                          Price (USD) *
                        </label>
                        <input
                          id="new-dish-price"
                          type="number"
                          step="0.5"
                          min="1"
                          required
                          value={newDishPrice}
                          onChange={(e) => setNewDishPrice(e.target.value)}
                          className="h-10 w-full rounded-[3px] border border-[#d6d9ce] bg-white px-3 text-xs tabular-nums text-[#263d32] outline-none focus:border-[#355b48]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="new-dish-tag"
                          className="mb-1 block text-[11px] font-semibold text-[#263d32]"
                        >
                          Menu label
                        </label>
                        <input
                          id="new-dish-tag"
                          type="text"
                          value={newDishTag}
                          onChange={(e) => setNewDishTag(e.target.value)}
                          placeholder="Seasonal"
                          className="h-10 w-full rounded-[3px] border border-[#d6d9ce] bg-white px-3 text-xs text-[#263d32] outline-none focus:border-[#355b48]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="new-dish-image"
                          className="mb-1 block text-[11px] font-semibold text-[#263d32]"
                        >
                          Kitchen photo
                        </label>
                        <select
                          id="new-dish-image"
                          value={newDishImage}
                          onChange={(e) => setNewDishImage(e.target.value)}
                          className="h-10 w-full rounded-[3px] border border-[#d6d9ce] bg-white px-3 text-xs text-[#263d32] outline-none focus:border-[#355b48]"
                        >
                          {DISH_IMAGE_CHOICES.map((choice) => (
                            <option key={choice.path} value={choice.path}>
                              {choice.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-end pb-1">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#263d32]">
                          <input
                            type="checkbox"
                            checked={newDishAvailable}
                            onChange={(e) => setNewDishAvailable(e.target.checked)}
                            className="h-4 w-4 accent-[#355b48]"
                          />
                          <span>Available for ordering now</span>
                        </label>
                      </div>
                    </div>

                    <div className="mt-4">
                      <label
                        htmlFor="new-dish-desc"
                        className="mb-1 block text-[11px] font-semibold text-[#263d32]"
                      >
                        Short description *
                      </label>
                      <input
                        id="new-dish-desc"
                        type="text"
                        required
                        value={newDishDescription}
                        onChange={(e) => setNewDishDescription(e.target.value)}
                        placeholder="Ingredients & tasting notes..."
                        className="h-10 w-full rounded-[3px] border border-[#d6d9ce] bg-white px-3 text-xs text-[#263d32] outline-none focus:border-[#355b48]"
                      />
                    </div>

                    <div className="mt-4 flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setShowAddDishForm(false)}
                        className="min-h-[38px] rounded-[3px] border border-[#d6d9ce] bg-white px-4 py-2 text-xs font-semibold text-[#5d6a62] hover:bg-[#efeee6]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={addingDish}
                        className="min-h-[38px] rounded-[3px] bg-[#355b48] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#263d32] disabled:opacity-60"
                      >
                        {addingDish ? 'Adding...' : 'Publish dish'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Category Filter Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {FILTER_OPTIONS.map((cat) => {
                      const active = menuCategoryFilter === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setMenuCategoryFilter(cat)}
                          className={`min-h-[34px] rounded-[3px] border px-3 py-1 text-[11px] font-semibold transition-colors ${
                            active
                              ? 'border-[#355b48] bg-[#355b48] text-white'
                              : 'border-[#d6d9ce] bg-white text-[#5d6a62] hover:border-[#355b48] hover:text-[#263d32]'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs tabular-nums text-[#738078]">
                    Showing {filteredDishes.length} of {dishes.length} dishes
                  </p>
                </div>

                {/* Dish List */}
                <div className="divide-y divide-[#e9e6dc] rounded-[4px] border border-[#e9e6dc] bg-white">
                  {filteredDishes.map((dish) => {
                    const isAvailable = dish.available !== false;
                    const isEditing = editingDishId === dish.id;
                    const isBusy = menuBusyId === dish.id;
                    const isConfirmingDelete = confirmDeleteId === dish.id;

                    return (
                      <div key={dish.id} className="p-4 sm:p-5">
                        {isEditing ? (
                          <form
                            onSubmit={(e) => void handleSaveDishEdit(e, dish.id)}
                            className="space-y-3"
                          >
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                              <input
                                type="text"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                aria-label="Dish name"
                                className="h-9 rounded-[3px] border border-[#d6d9ce] px-3 text-xs font-medium text-[#263d32] sm:col-span-2"
                              />
                              <select
                                value={editCategory}
                                onChange={(e) => setEditCategory(e.target.value as DishCategory)}
                                aria-label="Dish category"
                                className="h-9 rounded-[3px] border border-[#d6d9ce] px-2.5 text-xs text-[#263d32]"
                              >
                                {DISH_CATEGORIES.map((cat) => (
                                  <option key={cat} value={cat}>
                                    {cat}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="number"
                                step="0.5"
                                min="1"
                                value={editPrice}
                                onChange={(e) => setEditPrice(e.target.value)}
                                aria-label="Dish price"
                                className="h-9 rounded-[3px] border border-[#d6d9ce] px-3 text-xs tabular-nums text-[#263d32]"
                              />
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                              <input
                                type="text"
                                value={editTag}
                                onChange={(e) => setEditTag(e.target.value)}
                                aria-label="Dish tag"
                                placeholder="Menu tag"
                                className="h-9 rounded-[3px] border border-[#d6d9ce] px-3 text-xs text-[#263d32]"
                              />
                              <input
                                type="text"
                                value={editDescription}
                                onChange={(e) => setEditDescription(e.target.value)}
                                aria-label="Dish description"
                                className="h-9 rounded-[3px] border border-[#d6d9ce] px-3 text-xs text-[#263d32] sm:col-span-2"
                              />
                            </div>
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingDishId(null)}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-[3px] border border-[#d6d9ce] px-3 py-1.5 text-xs font-medium text-[#5d6a62] hover:bg-[#efeee6]"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={isBusy}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-[3px] bg-[#355b48] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#263d32] disabled:opacity-60"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>{isBusy ? 'Saving...' : 'Save changes'}</span>
                              </button>
                            </div>
                          </form>
                        ) : (
                          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-3.5">
                              <img
                                src={dish.image}
                                alt={dish.name}
                                className="h-16 w-20 shrink-0 rounded-[3px] bg-[#e6e8df] object-cover"
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="font-serif text-lg font-medium text-[#263d32]">
                                    {dish.name}
                                  </h3>
                                  <span className="rounded-[2px] border border-[#e9e6dc] bg-[#f9f7f1] px-2 py-0.5 text-[10px] font-semibold tracking-[0.04em] text-[#5d6a62] uppercase">
                                    {dish.category}
                                  </span>
                                  <span
                                    className={`rounded-[2px] border px-2 py-0.5 text-[10px] font-semibold ${
                                      isAvailable
                                        ? 'border-[#2f6f4e]/35 bg-[#eaf5ee] text-[#21543a]'
                                        : 'border-[#c45649]/35 bg-[#fdf0ee] text-[#9b3429]'
                                    }`}
                                  >
                                    {isAvailable ? 'In stock' : 'Sold out'}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs text-[#5d6a62]">{dish.description}</p>
                                <p className="mt-1 text-[11px] text-[#738078]">
                                  Tag: {dish.tag} ·{' '}
                                  <span className="font-semibold tabular-nums text-[#355b48]">
                                    {formatCurrency(dish.price)}
                                  </span>
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleToggleAvailability(dish)}
                                className={`min-h-[34px] rounded-[3px] border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
                                  isAvailable
                                    ? 'border-[#d6d9ce] bg-[#f9f7f1] text-[#263d32] hover:bg-[#fdf0ee] hover:text-[#9b3429]'
                                    : 'border-[#355b48] bg-[#355b48] text-white hover:bg-[#263d32]'
                                }`}
                              >
                                {isAvailable ? 'Mark sold out' : 'Mark in stock'}
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => startEditingDish(dish)}
                                aria-label={`Edit ${dish.name}`}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-[3px] border border-[#d6d9ce] bg-white px-2.5 py-1.5 text-xs font-medium text-[#263d32] hover:bg-[#efeee6]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                <span>Edit</span>
                              </button>

                              {isConfirmingDelete ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleDeleteDish(dish)}
                                    className="min-h-[34px] rounded-[3px] bg-[#9b3429] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#7d271e]"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="min-h-[34px] rounded-[3px] border border-[#d6d9ce] px-2.5 py-1.5 text-xs font-medium text-[#5d6a62]"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(dish.id)}
                                  aria-label={`Remove ${dish.name}`}
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-[3px] border border-[#e9e6dc] px-2.5 py-1.5 text-xs font-medium text-[#9b3429] hover:bg-[#fdf0ee]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
