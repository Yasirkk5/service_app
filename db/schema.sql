-- service_app schema for Supabase (Postgres)
-- Maps to lib/types.ts Ticket and CustomerRecord

-- Recommended extension (usually enabled by default on Supabase)
create extension if not exists pgcrypto;

-- Schema
create schema if not exists service_app;

-- Enums
-- Ticket primary status (per request)
do $$ begin
  create type service_app.ticket_status as enum ('open','pending','submited to cancel','cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type service_app.ticket_priority as enum ('LOW','MEDIUM','HIGH','URGENT');
exception when duplicate_object then null; end $$;

-- Ticket substatus (per request)
do $$ begin
  create type service_app.ticket_substatus as enum ('allocated','part pendind','customer reschedul');
exception when duplicate_object then null; end $$;

-- Tables
create table if not exists service_app.customers (
  id              uuid primary key default gen_random_uuid(),
  phone           text not null,
  customer        text not null,
  secondary_phone text,
  place           text,
  pin             text,
  address         text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint customers_phone_unique unique (phone)
);

create table if not exists service_app.tickets (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  description      text,
  status           service_app.ticket_status not null default 'open',
  substatus        service_app.ticket_substatus,
  priority         service_app.ticket_priority not null default 'MEDIUM',
  assignee         text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  -- Extended fields mirroring frontend
  ticket_number    text,
  service_type     text,
  -- Keep both a reference and snapshot fields for flexibility
  customer_id      uuid references service_app.customers(id) on delete set null,
  customer         text,
  place            text,
  pin              text,
  address          text,
  phone            text,
  secondary_phone  text,
  service_date     date,
  product_type     text,
  product_brand    text,
  settlement_status boolean not null default false,
  partner_status    boolean not null default false,
  constraint tickets_ticket_number_unique unique (ticket_number)
);

-- Helpful indexes
create index if not exists idx_tickets_service_date on service_app.tickets(service_date);
create index if not exists idx_tickets_created_at on service_app.tickets(created_at desc);
create index if not exists idx_tickets_phone on service_app.tickets(phone);
create index if not exists idx_customers_phone on service_app.customers(phone);

-- updated_at trigger
create or replace function service_app.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists set_updated_at on service_app.tickets;
create trigger set_updated_at
before update on service_app.tickets
for each row execute function service_app.set_updated_at();

drop trigger if exists set_updated_at on service_app.customers;
create trigger set_updated_at
before update on service_app.customers
for each row execute function service_app.set_updated_at();

-- RLS (liberal defaults for client-side prototyping)
alter table service_app.tickets enable row level security;
alter table service_app.customers enable row level security;

-- Read policies
do $$ begin
  create policy "tickets_select_all" on service_app.tickets
    for select using (true);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "customers_select_all" on service_app.customers
    for select using (true);
exception when duplicate_object then null; end $$;

-- Insert policies
do $$ begin
  create policy "tickets_insert_all" on service_app.tickets
    for insert with check (true);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "customers_insert_all" on service_app.customers
    for insert with check (true);
exception when duplicate_object then null; end $$;

-- Update policies
do $$ begin
  create policy "tickets_update_all" on service_app.tickets
    for update using (true) with check (true);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "customers_update_all" on service_app.customers
    for update using (true) with check (true);
exception when duplicate_object then null; end $$;

-- Delete policies (optional; keep or remove as needed)
do $$ begin
  create policy "tickets_delete_all" on service_app.tickets
    for delete using (true);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "customers_delete_all" on service_app.customers
    for delete using (true);
exception when duplicate_object then null; end $$;

-- Notes:
-- - The above policies allow anon and authenticated clients to read/write.
--   Tighten policies for production (e.g., auth.uid() ownership checks).
-- - Use service_app.tickets and service_app.customers from the Supabase client.
-- - Consider removing duplicate snapshot fields once the UI uses customer_id consistently.

-- Cleanup (optional): drop views/RPC in non-service_app schemas to ensure writes are only via service_app
drop view if exists public.service_app_tickets;
drop view if exists public.service_app_customers;
drop view if exists tally.service_app_tickets;
drop view if exists tally.service_app_customers;
drop function if exists tally.create_ticket_with_customer(
  text, text, service_app.ticket_status, service_app.ticket_substatus, service_app.ticket_priority, text, text, text,
  text, text, text, text, text, text, date, text, text, boolean, boolean
);

-- Privileges: allow API roles to use schema and tables
grant usage on schema service_app to anon, authenticated;
grant select, insert, update, delete on service_app.tickets to anon, authenticated;
grant select, insert, update, delete on service_app.customers to anon, authenticated;

-- Ensure future tables in service_app get the same privileges
alter default privileges in schema service_app grant select, insert, update, delete on tables to anon, authenticated;
