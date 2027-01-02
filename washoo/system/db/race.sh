#!/bin/bash
# Starts a throwaway Postgres, fires simultaneous requests at it, removes it. Usage: bash db/race.sh
set -e; here=$(cd "$(dirname "$0")" && pwd); B=$(ls -d /usr/lib/postgresql/*/bin | tail -1); D=$(mktemp -d); 
if [ "$(id -u)" = 0 ]; then chown postgres "$D"; as="runuser -u postgres --"; else as=""; fi
trap '$as $B/pg_ctl -D $D/d -m immediate stop >/dev/null 2>&1 || true; rm -rf "$D"' EXIT
cd "$D"; $as $B/initdb -D $D/d -A trust -U postgres >/dev/null; $as $B/pg_ctl -D $D/d -o "-k $D -c listen_addresses='' -c max_connections=120" -w start >/dev/null
q() { psql -h "$D" -U postgres -qAt -v ON_ERROR_STOP=1 "$@"; }
q -f - < "$here/schema.sql"
q -c "insert into cities(name) values('دمياط الجديدة'); insert into customers(phone) values('x'); insert into couriers(city_id,name,phone,online) values(1,'a','1',true);
insert into orders(idem_key,city_id,customer_id,address,lat,lng,price_egp) select 'o'||g,1,1,'x',31.4,31.7,150 from generate_series(1,61) g; update orders set status='searching' where id>1;"
ok() { [ "$2" = "$3" ] && echo "ok   $1" || { echo "FAIL $1: got '$2' want '$3'"; exit 1; }; }
par() { for i in $(seq 1 60); do q -c "$(echo "$1" | sed "s/#/$i/g")" & done; wait; }
par "select (start_payment('tap#',1,'card')).id" > ids;                 ok "60 simultaneous pay taps make one payment" "$(sort -u ids | wc -l)/$(q -c 'select count(*) from payments')" "1/1"
par "select gateway_result('evt',1,true,150)" > g;                      ok "60 copies of one bank reply count once" "$(grep -c paid g)/$(grep -c repeated g)" "1/59"
par "select offer_order(1+#,1)" > of;                                   ok "60 orders race for one courier, one wins" "$(grep -c t of)/$(q -c "select count(*) from orders where courier_id=1")" "1/1"
par "insert into orders(idem_key,city_id,customer_id,address,lat,lng,price_egp) values('same',1,1,'x',1,1,150) on conflict(idem_key) do nothing"; ok "60 copies of one booking make one order" "$(q -c "select count(*) from orders where idem_key='same'")" "1"
