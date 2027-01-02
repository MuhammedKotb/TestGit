-- Washoo database (PostgreSQL 16). The rules that protect money and couriers live here,
-- so they hold even when two servers, or two taps, arrive at the same instant.
create type order_status   as enum ('unpaid','searching','offered','assigned','on_way','arrived','washing','done','cancelled');
create type payment_status as enum ('due','review','processing','paid','failed','expired','replaced','void','mismatch','refund_due','refunded');
create type payment_method as enum ('cash','instapay','vfcash','card','applepay','wallet','fawry');

create table cities    (id smallserial primary key, name text not null);
create table customers (id bigserial primary key, name text, phone text not null unique, created_at timestamptz not null default now());
create table couriers  (id bigserial primary key, city_id smallint not null references cities, name text not null, phone text not null unique,
                        online boolean not null default false, waiting_since timestamptz, jobs_today int not null default 0,
                        lat double precision, lng double precision, last_seen timestamptz);
create index couriers_free on couriers (city_id) where online;

create table orders (
  id bigserial primary key, idem_key text not null unique, city_id smallint not null references cities, customer_id bigint not null references customers,
  address text not null check (length(trim(address)) > 0), lat double precision not null, lng double precision not null,
  price_egp int not null check (price_egp > 0), slot_at timestamptz, status order_status not null default 'unpaid',
  courier_id bigint references couriers, offer_until timestamptz, created_at timestamptz not null default now(),
  check ((status in ('offered','assigned','on_way','arrived','washing')) <= (courier_id is not null)));
-- one courier, one open order
create unique index one_open_order_per_courier on orders (courier_id) where status in ('offered','assigned','on_way','arrived','washing');
create index orders_waiting on orders (city_id, created_at) where status = 'searching';

create table payments (
  id bigserial primary key, idem_key text not null unique, order_id bigint not null references orders, method payment_method not null,
  amount_egp int not null check (amount_egp > 0), transfer_ref text, status payment_status not null, created_at timestamptz not null default now(),
  check (method not in ('instapay','vfcash') or transfer_ref is not null));
-- one live payment per order, and a transfer reference is spent once
create unique index one_live_payment_per_order on payments (order_id) where status in ('due','review','processing','paid');
create unique index transfer_ref_once on payments (method, transfer_ref) where transfer_ref is not null and status <> 'failed';
create table gateway_events (id text primary key, payment_id bigint not null references payments, body jsonb not null, received_at timestamptz not null default now());

create table order_events (id bigserial primary key, order_id bigint not null references orders, type text not null, data jsonb not null default '{}', at timestamptz not null default now());
create index order_events_by_order on order_events (order_id, id);
create table tickets (id bigserial primary key, idem_key text not null unique, customer_id bigint not null references customers, order_id bigint references orders,
                      type text not null check (type in ('problem','idea','question')), status text not null default 'open' check (status in ('open','answered','closed')), created_at timestamptz not null default now());
create table ticket_messages (id bigserial primary key, ticket_id bigint not null references tickets, from_staff boolean not null, body text not null check (length(trim(body)) > 0), at timestamptz not null default now());

-- returns the payment for this order whichever tap got here first
create function start_payment(p_key text, p_order bigint, p_method payment_method, p_ref text default null) returns payments language plpgsql as $$
declare r payments; o orders;
begin
  select * into o from orders where id = p_order for update;
  if not found then raise exception 'NO_ORDER'; end if;
  select * into r from payments where idem_key = p_key; if found then return r; end if;
  select * into r from payments where order_id = p_order and status in ('due','review','processing','paid'); if found then return r; end if;
  if o.status in ('done','cancelled') then raise exception 'ORDER_CLOSED'; end if;
  insert into payments (idem_key, order_id, method, amount_egp, transfer_ref, status)
  values (p_key, p_order, p_method, o.price_egp, p_ref, case when p_method = 'cash' then 'due' when p_method in ('instapay','vfcash') then 'review' else 'processing' end::payment_status) returning * into r;
  if p_method = 'cash' and o.status = 'unpaid' then update orders set status = 'searching' where id = p_order; end if;
  return r;
end $$;

-- true if the courier got the order; false if the courier or the order was taken a moment earlier
create function offer_order(p_order bigint, p_courier bigint, p_seconds int default 30) returns boolean language plpgsql as $$
begin
  update orders set status = 'offered', courier_id = p_courier, offer_until = now() + make_interval(secs => p_seconds) where id = p_order and status = 'searching';
  return found;
exception when unique_violation then return false;
end $$;

-- safe to call any number of times with the same event
create function gateway_result(p_event text, p_payment bigint, p_success boolean, p_amount int, p_body jsonb default '{}') returns text language plpgsql as $$
declare p payments; o orders;
begin
  select o2.* into o from orders o2 join payments p2 on p2.order_id = o2.id where p2.id = p_payment for update of o2;
  if not found then return 'no_payment'; end if;
  insert into gateway_events (id, payment_id, body) values (p_event, p_payment, p_body) on conflict do nothing; if not found then return 'repeated'; end if;
  select * into p from payments where id = p_payment;
  if p.status in ('paid','refund_due','refunded') then return 'ignored'; end if;
  if not p_success then update payments set status = 'failed' where id = p.id and status = 'processing'; return 'failed'; end if;
  if p_amount <> p.amount_egp then update payments set status = 'mismatch' where id = p.id; return 'mismatch'; end if;
  if o.status = 'cancelled' or exists (select 1 from payments where order_id = o.id and id <> p.id and status = 'paid') then
    update payments set status = 'refund_due' where id = p.id; return 'refund_due'; end if;
  update payments set status = 'replaced' where order_id = o.id and id <> p.id and status in ('due','review','processing');
  update payments set status = 'paid' where id = p.id;
  update orders set status = 'searching' where id = o.id and status = 'unpaid';
  return 'paid';
end $$;
