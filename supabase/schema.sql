-- REXER: run this once in Supabase > SQL Editor > New query > Run.
-- Row Level Security is ON with no policies, so the public "anon" key cannot read or write anything.
-- Only the server functions (using the service_role key stored in Vercel) can access these tables.

create table if not exists public.leads (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  site        text not null default 'rexer',      -- 'rexer' or the demo folder name, e.g. 'salon'
  subject     text,
  name        text,
  contact     text,
  fields      jsonb not null default '{}'::jsonb, -- everything the visitor typed
  user_agent  text,
  handled     boolean not null default false      -- tick this in the Table Editor once you've replied
);

create table if not exists public.orders (
  id                  bigint generated always as identity primary key,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  order_id            text not null unique,
  plan                text not null,              -- starter | business | pro
  billing             text not null,              -- once | month
  payment             text not null,              -- deposit | full | monthly
  method              text not null default 'payhere', -- payhere | paypal | bank
  currency            text not null,              -- LKR | USD
  amount              numeric(12,2) not null,     -- charged today (or per month)
  list_price          numeric(12,2) not null,     -- full package price at checkout time
  sale                boolean not null default false,
  first_name          text, last_name text, email text, phone text, business text,
  status              text not null default 'pending', -- pending | awaiting_transfer | paid | active | completed | failed | canceled | chargedback | subscription_canceled
  payhere_payment_id  text,
  subscription_id     text
);

create table if not exists public.payments (
  id                bigint generated always as identity primary key,
  created_at        timestamptz not null default now(),
  order_id          text not null references public.orders(order_id) on delete cascade,
  payment_id        text unique,
  status            text not null,
  amount            numeric(12,2),
  currency          text,
  method            text,
  subscription_id   text,
  recurring_status  int,
  next_charge       text,
  raw_custom        text
);

create index if not exists leads_created_idx    on public.leads (created_at desc);
create index if not exists orders_status_idx    on public.orders (status);
create index if not exists payments_order_idx   on public.payments (order_id);

alter table public.leads    enable row level security;
alter table public.orders   enable row level security;
alter table public.payments enable row level security;

-- Belt and braces: make sure the public roles have no table privileges at all.
revoke all on public.leads, public.orders, public.payments from anon, authenticated;

-- If you created the tables before PayPal / bank transfer were added, this adds the new column:
alter table public.orders add column if not exists method text not null default 'payhere';
