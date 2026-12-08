import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { ConfirmedOrder } from './menu';

export interface CustomerProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zip: string;
  notes: string;
  createdAt: string;
}

export interface StoredCustomerOrder extends ConfirmedOrder {
  customerId: string;
  placedAt: string;
}

const ORDERS_CACHE_PREFIX = 'saffron-supabase-orders-';

function readOrderCache(customerId: string): StoredCustomerOrder[] {
  try {
    const raw = window.localStorage.getItem(`${ORDERS_CACHE_PREFIX}${customerId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeOrderCache(customerId: string, orders: StoredCustomerOrder[]): void {
  try {
    window.localStorage.setItem(
      `${ORDERS_CACHE_PREFIX}${customerId}`,
      JSON.stringify(orders),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function mapSupabaseUserToProfile(user: User): CustomerProfile {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  return {
    id: user.id,
    firstName: typeof meta.first_name === 'string' ? meta.first_name : '',
    lastName: typeof meta.last_name === 'string' ? meta.last_name : '',
    email: user.email ?? '',
    phone: typeof meta.phone === 'string' ? meta.phone : '',
    address: typeof meta.address === 'string' ? meta.address : '',
    city: typeof meta.city === 'string' ? meta.city : '',
    zip: typeof meta.zip === 'string' ? meta.zip : '',
    notes: typeof meta.notes === 'string' ? meta.notes : '',
    createdAt: user.created_at ?? new Date().toISOString(),
  };
}

export async function getActiveCustomer(): Promise<CustomerProfile | null> {
  if (!supabase || !isSupabaseConfigured) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.user) return null;
  return mapSupabaseUserToProfile(data.session.user);
}

export async function signInCustomer(
  email: string,
  password: string,
): Promise<{ customer?: CustomerProfile; error?: string }> {
  if (!supabase) {
    return { error: 'Customer portal connection is not configured.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    if (error.message.toLowerCase().includes('email not confirmed')) {
      return {
        error: 'Please check your inbox and confirm your email address before signing in.',
      };
    }
    return { error: error.message };
  }

  if (!data.user) {
    return { error: 'Unable to sign in right now.' };
  }

  return { customer: mapSupabaseUserToProfile(data.user) };
}

export async function registerCustomer(input: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<{
  customer?: CustomerProfile;
  needsEmailConfirmation?: boolean;
  error?: string;
}> {
  if (!supabase) {
    return { error: 'Customer portal connection is not configured.' };
  }

  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    options: {
      emailRedirectTo: window.location.origin,
      data: {
        first_name: input.firstName.trim(),
        last_name: input.lastName.trim(),
        phone: input.phone?.trim() ?? '',
        address: '',
        city: '',
        zip: '',
        notes: '',
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (!data.user) {
    return { error: 'Unable to create your account right now.' };
  }

  if (!data.session) {
    return { needsEmailConfirmation: true };
  }

  return { customer: mapSupabaseUserToProfile(data.user) };
}

export async function sendPasswordReset(
  email: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'Customer portal connection is not configured.' };
  }

  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    { redirectTo: window.location.origin },
  );

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function signOutCustomer(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function updateCustomerProfile(updates: {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  city: string;
  zip: string;
  notes: string;
}): Promise<{ customer?: CustomerProfile; error?: string }> {
  if (!supabase) {
    return { error: 'Customer portal connection is not configured.' };
  }

  const { data, error } = await supabase.auth.updateUser({
    data: {
      first_name: updates.firstName.trim(),
      last_name: updates.lastName.trim(),
      phone: updates.phone.trim(),
      address: updates.address.trim(),
      city: updates.city.trim(),
      zip: updates.zip.trim(),
      notes: updates.notes.trim(),
    },
  });

  if (error || !data.user) {
    return { error: error?.message ?? 'Could not save your delivery details.' };
  }

  return { customer: mapSupabaseUserToProfile(data.user) };
}

export async function getCustomerOrders(
  customerId: string,
): Promise<StoredCustomerOrder[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', customerId)
      .order('placed_at', { ascending: false })
      .limit(50);

    if (!error && Array.isArray(data)) {
      return data.map((row) => ({
        orderNumber: String(row.order_number),
        customerName: String(row.customer_name),
        addressSummary: String(row.address_summary),
        items: Array.isArray(row.items) ? row.items : [],
        subtotal: Number(row.subtotal),
        tax: Number(row.tax),
        delivery: Number(row.delivery),
        total: Number(row.total),
        notes: typeof row.notes === 'string' ? row.notes : undefined,
        customerId: String(row.user_id),
        placedAt: String(row.placed_at),
      }));
    }
  }

  return readOrderCache(customerId);
}

export async function saveCustomerOrder(
  customerId: string,
  order: ConfirmedOrder,
): Promise<StoredCustomerOrder> {
  const placedAt = new Date().toISOString();
  const entry: StoredCustomerOrder = {
    ...order,
    customerId,
    placedAt,
  };

  if (supabase) {
    const { error } = await supabase.from('orders').insert({
      user_id: customerId,
      order_number: order.orderNumber,
      customer_name: order.customerName,
      address_summary: order.addressSummary,
      items: order.items,
      subtotal: order.subtotal,
      tax: order.tax,
      delivery: order.delivery,
      total: order.total,
      notes: order.notes ?? null,
      placed_at: placedAt,
    });

    if (!error) {
      return entry;
    }
  }

  const existing = readOrderCache(customerId);
  writeOrderCache(customerId, [entry, ...existing]);
  return entry;
}
