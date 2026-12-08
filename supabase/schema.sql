-- Optional SQL schema for storing customer orders in Supabase Postgres
-- Run this in your Supabase SQL Editor if you want order history synced across devices.
-- Delivery profile details (name, phone, address) are already stored in Supabase Auth user metadata.

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  order_number text not null,
  customer_name text not null,
  address_summary text not null,
  items jsonb not null,
  subtotal numeric(10, 2) not null,
  tax numeric(10, 2) not null,
  delivery numeric(10, 2) not null,
  total numeric(10, 2) not null,
  notes text,
  placed_at timestamptz not null default now()
);

alter table public.orders enable row level security;

create policy "Customers can read their own orders"
  on public.orders
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Customers can insert their own orders"
  on public.orders
  for insert
  to authenticated
  with check (auth.uid() = user_id);
