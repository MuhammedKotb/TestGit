-- Washoo database (PostgreSQL 16). The rules that protect money and couriers live here,
-- so they hold even when two servers, or two taps, arrive at the same instant.
create type order_status   as enum ('unpaid','searching','offered','assigned','on_way','arrived','washing','done','cancelled');
create type payment_status as enum ('due','review','processing','paid','failed','expired','replaced','void','mismatch','refund_due','refunded');
create type payment_method as enum ('cash','instapay','vfcash','card','applepay','wallet','fawry');

create table cities    (id smallserial primary key, name text not null);
create table customers (id bigserial primary key, name text, phone text, email text, login text unique, created_at timestamptz not null default now(), deleted_at timestamptz,
                        check (email is null or email = lower(email)));   -- `login` is the number or email they confirmed; null once the account is deleted
-- every yes and every no to marketing, with its exact wording. The newest row is the current answer; no row means no
create table consents  (id bigserial primary key, customer_id bigint not null references customers, purpose text not null check (purpose in ('marketing')), granted boolean not null, wording text not null, at timestamptz not null default now());
create index consents_latest on consents (customer_id, purpose, id desc);
create table login_codes (id bigserial primary key, target text not null, code_hash text not null, expires_at timestamptz not null, tries int not null default 0, used_at timestamptz, created_at timestamptz not null default now());
create index login_codes_latest on login_codes (target, id desc);
create table couriers  (id bigserial primary key, city_id smallint not null references cities, name text not null, phone text not null unique,
                        online boolean not null default false, waiting_since timestamptz, jobs_today int not null default 0,
                        lat double precision, lng double precision, last_seen timestamptz);
create index couriers_free on couriers (city_id) where online;

-- what is sold. A service cannot be switched on without a price and a time
create table services (id text primary key, kind text not null check (kind in ('wash','pickup','oil')), name text not null, price_egp int check (price_egp > 0), minutes int check (minutes > 0),
                       needs_access boolean not null default false, active boolean not null default false, includes text[] not null default '{}', excludes text[] not null default '{}', checks text[] not null default '{}',
                       check (not active or (price_egp is not null and minutes is not null)));
create table addons   (id text primary key, name text not null, price_egp int check (price_egp > 0), active boolean not null default false, check (not active or price_egp is not null));
create table cars      (id bigserial primary key, customer_id bigint not null references customers, label text not null, size text not null check (size in ('sedan','suv','van')), make text, model text, year smallint check (year between 1950 and 2100));
create table addresses (id bigserial primary key, customer_id bigint not null references customers, city_id smallint not null references cities, label text not null, address text not null, notes text not null default '', lat double precision not null, lng double precision not null);
-- one row per bookable window; its capacity is the limit, however many people tap at once
create table slots     (city_id smallint not null references cities, starts_at timestamptz not null, ends_at timestamptz not null check (ends_at > starts_at), capacity int not null check (capacity >= 0), primary key (city_id, starts_at));

create table orders (
  id bigserial primary key, idem_key text not null unique, city_id smallint not null references cities, customer_id bigint not null references customers,
  address text not null check (length(trim(address)) > 0), lat double precision not null, lng double precision not null,
  price_egp int not null check (price_egp > 0), slot_at timestamptz, promised_by timestamptz,
  service_id text references services, car_id bigint references cars, notes text not null default '', access text check (access in ('me','other')), price_lines jsonb not null default '[]', cancel_by text, cancel_reason text, status order_status not null default 'unpaid',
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

create table order_checks (order_id bigint not null references orders, n smallint not null, name text not null, done boolean, skipped_why text, primary key (order_id, n), check (done is distinct from false or skipped_why is not null));
create table order_photos (id bigserial primary key, order_id bigint not null references orders, taken text not null check (taken in ('before','after')), file_key text not null, at timestamptz not null default now());
-- carpets later: every piece carries its own number from the door and back
create table order_items  (id bigserial primary key, order_id bigint not null references orders, tag text not null unique, type text not null, width_cm int check (width_cm > 0), length_cm int check (length_cm > 0), condition_in text not null,
                           stage text not null default 'collected' check (stage in ('collected','washing','drying','packed','returned')));
-- oil later: exactly what went into the car
create table order_parts  (id bigserial primary key, order_id bigint not null references orders, kind text not null check (kind in ('oil','filter','other')), product text not null, spec text not null, quantity numeric not null check (quantity > 0), price_egp int not null check (price_egp >= 0), fit_source text not null);

create table order_events (id bigserial primary key, order_id bigint not null references orders, type text not null, data jsonb not null default '{}', at timestamptz not null default now());
create index order_events_by_order on order_events (order_id, id);
create table tickets (id bigserial primary key, idem_key text not null unique, customer_id bigint not null references customers, order_id bigint references orders,
                      type text not null check (type in ('problem','idea','question')), about text, status text not null default 'open' check (status in ('open','answered','closed')), created_at timestamptz not null default now());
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

-- takes a place in a window, or moves a booking to it. 'full' means someone else got the last one
create function take_slot(p_order bigint, p_at timestamptz) returns text language plpgsql as $$
declare o orders; s slots;
begin
  select * into o from orders where id = p_order for update;
  if not found then return 'no_order'; end if;
  if o.status not in ('unpaid','searching','offered','assigned') then return 'too_late'; end if;
  select * into s from slots where city_id = o.city_id and starts_at = p_at for update;
  if not found or s.starts_at <= now() then return 'bad_slot'; end if;
  if o.slot_at = p_at then return 'ok'; end if;
  if (select count(*) from orders where city_id = o.city_id and slot_at = p_at and status <> 'cancelled') >= s.capacity then return 'full'; end if;
  update orders set slot_at = p_at, promised_by = s.ends_at, courier_id = null, offer_until = null, status = case when status = 'unpaid' then status else 'searching' end where id = o.id;
  return 'ok';
end $$;
create index orders_by_slot on orders (city_id, slot_at) where status <> 'cancelled';

-- one code works once; wrong guesses are counted under a lock, so guessing in parallel does not help
create function verify_login(p_target text, p_hash text) returns text language plpgsql as $$
declare l login_codes;
begin
  select * into l from login_codes where target = p_target order by id desc limit 1 for update;
  if not found or l.used_at is not null then return 'no_code'; end if;
  if l.expires_at < now() then return 'expired'; end if;
  if l.tries >= 5 then return 'locked'; end if;
  if l.code_hash <> p_hash then update login_codes set tries = tries + 1 where id = l.id; return 'wrong'; end if;
  update login_codes set used_at = now() where id = l.id;
  insert into customers (login, phone, email) values (p_target, case when p_target like '%@%' then null else p_target end, case when p_target like '%@%' then p_target end) on conflict (login) do nothing;
  return 'ok';
end $$;

-- who may receive offers today, and how they use the service
create view customer_summary as
  select c.id, c.name, c.phone, c.email, c.created_at, count(o.id) filter (where o.status = 'done') as washes, coalesce(sum(o.price_egp) filter (where o.status = 'done'), 0) as spent_egp, max(o.created_at) as last_order_at,
         coalesce((select granted from consents k where k.customer_id = c.id and purpose = 'marketing' order by k.id desc limit 1), false) as may_receive_offers
  from customers c left join orders o on o.customer_id = c.id where c.deleted_at is null group by c.id;
