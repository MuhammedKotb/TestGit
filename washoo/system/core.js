/* Washoo core: orders, courier locks, fair dispatch, payments, support.
   No framework, no network, no clock of its own: the caller passes `now` (seconds).
   Every public call either succeeds or returns {ok:false, code}. It never half-applies. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.Washoo = make(); })(typeof self !== 'undefined' ? self : this, () => {
  const CONFIG = {
    offerSeconds: 30,       // how long one courier has to answer
    maxExtraMinutes: 6,     // the customer never waits more than this beyond the nearest courier
    waitCredit: 0.12,       // minutes of advantage per minute spent waiting for work
    waitCreditMax: 5,
    shareCredit: 4,         // minutes of advantage per job below the courier's fair share
    shareCreditMax: 6,
    staleSeconds: 90,       // no signal: stop offering new work
    lostSeconds: 300,       // no signal before arrival: take the order back
    leadMinutes: 40,        // booked orders start looking this long before the slot
    payTimeout: 600,        // an online payment left open this long is closed
    openHour: 10, closeHour: 22, windowHours: 2,
    slotShare: 0.7,         // part of the team that may be booked ahead; the rest covers "now" orders and delays
    slotLead: 15,           // a booked window starts looking for a courier this long before it opens
    holdSeconds: 1800,      // an unpaid booking gives its place back after this
    graceMinutes: 10,       // added to the first arrival time we promise on a "now" order
    maxPhotos: 4,
    codeSeconds: 300, codeTries: 5, codeGap: 60, codesPerHour: 5,
    requireLogin: false,    // the live service turns this on: no booking without a confirmed number or email
    mode: 'fair'            // 'nearest' exists only to compare against
  };
  const METHODS = {
    cash:     { kind: 'cash' },
    instapay: { kind: 'transfer' },
    vfcash:   { kind: 'transfer' },
    card:     { kind: 'online' },
    applepay: { kind: 'online' },
    wallet:   { kind: 'online' },
    fawry:    { kind: 'online' }
  };
  const NEXT = { assigned: 'on_way', on_way: 'arrived', arrived: 'washing', washing: 'done' };
  const ACTIVE = new Set(['offered', 'assigned', 'on_way', 'arrived', 'washing']);
  const LIVE_PAY = new Set(['processing', 'review', 'due', 'paid']);
  const no = (code, extra) => ({ ok: false, code, ...extra });
  const yes = extra => ({ ok: true, ...extra });

  function create(opts = {}) {
    const cfg = { ...CONFIG, ...opts.config };
    const eta = opts.eta;                       // (courier, order) => minutes, or Infinity
    const cat = JSON.parse(JSON.stringify(opts.catalog || { services: [], addons: [], sizes: [], zones: [], discount: 0 }));
    const S = { catalog: cat, couriers: new Map(), orders: new Map(), payments: new Map(), tickets: new Map(), customers: new Map(), log: [] };
    const orderKeys = new Map(), payKeys = new Map(), refs = new Map(), gatewayEvents = new Set(), ticketKeys = new Map();
    let seq = 0, now = 0;
    const id = p => p + (++seq);
    const say = (type, data = {}) => { S.log.push({ n: S.log.length + 1, at: now, type, ...data }); if (opts.onEvent) opts.onEvent(S.log[S.log.length - 1]); };
    const clock = t => { if (t > now) now = t; };

    /* ---- couriers ---- */
    function addCourier(c, t = now) {
      clock(t);
      S.couriers.set(c.id, { online: false, onlineSince: null, onlineSeconds: 0, waitingSince: null, jobs: 0, declines: 0, missed: 0, lock: null, lastSeen: now, ...c });
      return S.couriers.get(c.id);
    }
    function setOnline(cid, on, t = now) {
      clock(t); const c = S.couriers.get(cid); if (!c) return no('NO_COURIER');
      if (c.online === on) return yes({ courier: c });
      if (!on && c.lock) return no('HAS_ORDER');
      c.online = on; c.lastSeen = now;
      if (on) { c.onlineSince = now; c.waitingSince = now; } else { c.onlineSeconds += now - c.onlineSince; c.onlineSince = null; c.waitingSince = null; }
      say(on ? 'courier_online' : 'courier_offline', { courier: cid });
      return yes({ courier: c });
    }
    function ping(cid, t = now) { clock(t); const c = S.couriers.get(cid); if (!c) return no('NO_COURIER'); c.lastSeen = now; if (c.silent) { c.silent = false; say('signal_back', { courier: cid }); } return yes(); }
    const hours = c => (c.onlineSeconds + (c.onlineSince === null ? 0 : now - c.onlineSince)) / 3600;
    function release(c) { c.lock = null; c.waitingSince = now; }

    /* ---- orders ---- */
    function placeOrder({ key, customer, place, price, at = null }, t = now) {
      clock(t);
      if (!key) return no('NO_KEY');
      if (orderKeys.has(key)) return yes({ order: S.orders.get(orderKeys.get(key)), repeated: true });
      if (place === undefined || place === null || place === '') return no('NO_PLACE');
      if (!(Number.isInteger(price) && price > 0)) return no('BAD_PRICE');
      const o = { id: id('W'), customer, place, price, at, created: now, status: 'unpaid', courier: null, offer: null, passed: [], rounds: 0, times: {} };
      S.orders.set(o.id, o); orderKeys.set(key, o.id);
      say('order_placed', { order: o.id });
      return yes({ order: o });
    }


    /* ---- customers: a code instead of a password, and only the details the service needs ---- */
    const logins = new Map(), people = new Map();                // target -> its latest code; target -> customer id
    const digits = v => String(v || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
    function phoneOf(v) { const p = digits(v).replace(/[\s()-]/g, '').replace(/^(\+|00)?20(?=1)/, '0'); return /^01[0125]\d{8}$/.test(p) ? p : null; }
    function emailOf(v) { const e = digits(v).trim().toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? e : null; }
    /* returns the code to whoever sends it (SMS, WhatsApp, email). The real server must never pass it back to the browser */
    function requestCode(to, t = now) {
      clock(t); const target = String(to || '').includes('@') ? emailOf(to) : phoneOf(to); if (!target) return no('BAD_CONTACT');
      const old = logins.get(target), sent = old ? old.sent.filter(x => now - x < 3600) : [];
      if (sent.length && now - sent[sent.length - 1] < cfg.codeGap) return no('WAIT', { seconds: Math.ceil(cfg.codeGap - (now - sent[sent.length - 1])) });
      if (sent.length >= cfg.codesPerHour) return no('TOO_MANY');
      const code = String(opts.code ? opts.code() : crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
      logins.set(target, { code, until: now + cfg.codeSeconds, tries: 0, sent: [...sent, now] }); return yes({ target, code });
    }
    function verifyCode(target, code, t = now) {
      clock(t); const l = logins.get(target); if (!l || !l.code) return no('NO_CODE'); if (now > l.until) return no('EXPIRED'); if (l.tries >= cfg.codeTries) return no('LOCKED');
      if (digits(code).trim() !== l.code) { l.tries++; return no(l.tries >= cfg.codeTries ? 'LOCKED' : 'WRONG_CODE', { left: cfg.codeTries - l.tries }); }
      l.code = null; let c = S.customers.get(people.get(target)); const fresh = !c;
      if (!c) { const mail = target.includes('@'); c = { id: id('U'), name: '', phone: mail ? '' : target, email: mail ? target : '', verified: target, created: now, marketing: false, consents: [], cars: [], places: [] }; S.customers.set(c.id, c); people.set(target, c.id); say('customer_new', { customer: c.id }); }
      return yes({ customer: c, fresh });
    }
    /* the contact they log in with cannot be edited here, or anyone could take over another person's account */
    function saveProfile(uid, { name, phone }, t = now) {
      clock(t); const c = S.customers.get(uid); if (!c) return no('LOGIN'); name = String(name || '').trim(); if (!name) return no('NO_NAME');
      const p = c.verified === c.phone ? c.phone : phoneOf(phone); if (!p) return no('BAD_PHONE'); c.name = name; c.phone = p; return yes({ customer: c });
    }
    function setMarketing(uid, on, t = now) { clock(t); const c = S.customers.get(uid); if (!c) return no('LOGIN'); if (c.marketing !== !!on) { c.marketing = !!on; c.consents.push({ on: !!on, at: now }); } return yes(); }
    /* orders stay for the accounts, without the person */
    function forget(uid, t = now) {
      clock(t); const c = S.customers.get(uid); if (!c) return no('LOGIN'); const mine = [...S.orders.values()].filter(o => o.customer === uid);
      if (mine.some(o => !['done', 'cancelled'].includes(o.status) || payOf(o.id).some(p => ['refund_due', 'mismatch', 'review'].includes(p.status)))) return no('HAS_ORDER');
      mine.forEach(o => { o.customer = null; o.address = o.notes = o.car = ''; o.photos = []; }); S.tickets.forEach(k => { if (k.customer === uid) { k.customer = null; k.messages = []; k.status = 'closed'; } });
      people.delete(c.verified); logins.delete(c.verified); S.customers.delete(uid); say('customer_deleted', {}); return yes();
    }

    /* ---- catalogue: prices are worked out here, never by a screen ---- */
    const whole = v => Number.isInteger(v) && v > 0;
    function setService(sid, patch, t = now) {
      clock(t); const s = cat.services.find(x => x.id === sid); if (!s) return no('NO_SERVICE');
      const n = { ...s, ...patch };
      for (const f of ['price', 'minutes']) if (n[f] !== null && !whole(n[f])) return no('BAD_NUMBER');
      if (n.on && s.kind !== 'wash') return no('NO_FLOW');               // carpets and oil have no working path yet
      if (n.on && !(n.price && n.minutes)) return no('NOT_READY');
      s.price = n.price; s.minutes = n.minutes; s.on = !!n.on; say('service_changed', { service: sid }); return yes({ service: s });
    }
    function setAddon(aid, patch, t = now) {
      clock(t); const a = cat.addons.find(x => x.id === aid); if (!a) return no('NO_ADDON');
      const n = { ...a, ...patch }; if (n.price !== null && !whole(n.price)) return no('BAD_NUMBER'); if (n.on && !n.price) return no('NOT_READY');
      a.price = n.price; a.on = !!n.on; say('service_changed', { service: aid }); return yes({ addon: a });
    }
    function setExtra(size, extra, t = now) { clock(t); const z = cat.sizes.find(x => x.id === size); if (!z) return no('NO_SIZE'); if (!(extra === 0 || whole(extra))) return no('BAD_NUMBER'); z.extra = extra; say('service_changed', { service: size }); return yes(); }
    function setDiscount(v, t = now) { clock(t); if (!(v === 0 || whole(v))) return no('BAD_NUMBER'); cat.discount = v; say('service_changed', { service: 'discount' }); return yes(); }
    function setZone(zid, on, t = now) { clock(t); const z = cat.zones.find(x => x.id === zid); if (!z) return no('NO_ZONE'); z.on = !!on; say('service_changed', { service: zid }); return yes(); }
    function quote({ service, size, addons = [] }) {
      const s = cat.services.find(x => x.id === service && x.on), z = cat.sizes.find(x => x.id === size);
      if (!s) return no('NO_SERVICE'); if (!z) return no('NO_SIZE');
      const lines = [{ name: s.name, amount: s.price }]; if (z.extra) lines.push({ name: 'فرق حجم: ' + z.name, amount: z.extra });
      for (const aid of new Set(addons)) { const a = cat.addons.find(x => x.id === aid && x.on); if (!a) return no('NO_ADDON'); lines.push({ name: a.name, amount: a.price }); }
      const sum = lines.reduce((n, l) => n + l.amount, 0), off = Math.min(cat.discount, sum - 1);
      if (off > 0) lines.push({ name: 'خصم', amount: -off });
      return yes({ lines, total: sum - Math.max(0, off), minutes: s.minutes, service: s });
    }

    /* ---- appointments: two-hour windows with a real limit ---- */
    const DAY = 86400, span = cfg.windowHours * 3600;
    const taken = at => { let n = 0; for (const o of S.orders.values()) if (o.at === at && o.until && o.status !== 'cancelled') n++; return n; };
    const room = () => S.couriers.size ? Math.max(1, Math.floor(S.couriers.size * cfg.slotShare)) : 0;
    function slots(day = 0) {
      const base = (Math.floor(now / DAY) + day) * DAY, out = [];
      for (let h = cfg.openHour; h + cfg.windowHours <= cfg.closeHour; h += cfg.windowHours) { const at = base + h * 3600; out.push({ at, until: at + span, left: at <= now ? 0 : Math.max(0, room() - taken(at)), past: at <= now }); }
      return out;
    }
    const openNow = () => { const h = now % DAY / 3600; return h >= cfg.openHour && h <= cfg.closeHour - cfg.windowHours; };
    function slotProblem(at) { const d = Math.floor(at / DAY) - Math.floor(now / DAY), s = d >= 0 && slots(d).find(x => x.at === at); return !s || s.past ? 'BAD_SLOT' : s.left ? null : 'SLOT_FULL'; }

    /* the customer's booking. `expect` is the total they saw: if the price moved meanwhile we ask again instead of surprising them */
    function book(b, t = now) {
      clock(t); if (!b.key) return no('NO_KEY');
      if (orderKeys.has(b.key)) return yes({ order: S.orders.get(orderKeys.get(b.key)), repeated: true });
      const q = quote(b), text = v => String(v || '').trim(); if (!q.ok) return q;
      if (cfg.requireLogin && !b.staff) { const c = S.customers.get(b.customer); if (!c) return no('LOGIN'); if (!c.name) return no('NO_NAME'); if (!c.phone) return no('BAD_PHONE'); }
      if (!text(b.car)) return no('NO_CAR');
      if (!cat.zones.some(z => z.id === b.zone && z.on)) return no('NO_ZONE');
      if (!text(b.address)) return no('NO_ADDRESS');
      if (q.service.inside && !['me', 'other'].includes(b.access)) return no('NO_ACCESS');
      const at = b.at ?? null, bad = at === null ? (b.staff || openNow() ? null : 'CLOSED') : slotProblem(at); if (bad) return no(bad);
      if (b.expect !== undefined && b.expect !== q.total) return no('PRICE_CHANGED', { total: q.total });
      const r = placeOrder({ key: b.key, customer: b.customer, place: b.place, price: q.total, at }, now); if (!r.ok) return r;
      const names = [...new Set(b.addons || [])].map(a => cat.addons.find(x => x.id === a).name);
      Object.assign(r.order, { service: q.service.id, serviceName: q.service.name, size: b.size, addons: [...new Set(b.addons || [])], car: text(b.car), zone: b.zone, address: text(b.address), notes: text(b.notes), access: q.service.inside ? b.access : null,
        lines: q.lines, minutes: q.minutes, until: at === null ? null : at + span, lead: cfg.slotLead, late: null, slip: null, photos: [], checks: [...q.service.checks, ...names].map(name => ({ name, state: null })) });
      const c = S.customers.get(b.customer);                  // remembered for the next booking
      if (c) {
        c.cars = [{ car: r.order.car, size: b.size }, ...c.cars.filter(x => x.car !== r.order.car)].slice(0, 5);
        const old = c.places.find(x => x.address === r.order.address);
        c.places = [{ label: text(b.label) || (old && old.label) || '', place: b.place, zone: b.zone, address: r.order.address, notes: r.order.notes }, ...c.places.filter(x => x !== old)].slice(0, 6);
      }
      return yes({ order: r.order });
    }
    const MOVABLE = new Set(['unpaid', 'searching', 'offered', 'assigned']);
    function detach(o) { if (!o.courier) return; const c = S.couriers.get(o.courier), since = c.waitingSince; release(c); c.waitingSince = since ?? now; o.courier = null; o.offer = null; o.status = 'searching'; }
    function reschedule(oid, at, t = now) {
      clock(t); const o = S.orders.get(oid); if (!o) return no('NO_ORDER'); if (!MOVABLE.has(o.status)) return no('TOO_LATE');
      if (o.at === at) return yes({ repeated: true }); const bad = slotProblem(at); if (bad) return no(bad);
      detach(o); Object.assign(o, { at, until: at + span, late: null, slip: null, passed: [], alerted: false }); say('rescheduled', { order: oid }); return yes({ order: o });
    }
    function relocate(oid, { place, address, notes = '', zone }, t = now) {
      clock(t); const o = S.orders.get(oid); if (!o) return no('NO_ORDER'); if (!MOVABLE.has(o.status)) return no('TOO_LATE');
      if (!String(address || '').trim()) return no('NO_ADDRESS'); if (!cat.zones.some(z => z.id === zone && z.on)) return no('NO_ZONE');
      if (place !== o.place) { detach(o); o.passed = []; }
      Object.assign(o, { place, zone, address: address.trim(), notes: String(notes).trim() }); say('moved', { order: oid }); return yes({ order: o });
    }

    const byOrder = new Map(), payOf = oid => byOrder.get(oid) || [];
    const livePay = oid => payOf(oid).find(p => LIVE_PAY.has(p.status));
    const ready = o => { if (o.status === 'unpaid') { o.status = 'searching'; o.searchingSince = now; say('searching', { order: o.id }); } };

    /* ---- payments: one live payment per order, whatever the customer taps ---- */
    function pay({ key, order, method, ref = null }, t = now) {
      clock(t);
      const o = S.orders.get(order), m = METHODS[method];
      if (!o) return no('NO_ORDER'); if (!m) return no('BAD_METHOD'); if (!key) return no('NO_KEY');
      if (payKeys.has(key)) return yes({ payment: S.payments.get(payKeys.get(key)), repeated: true });
      const live = livePay(order);
      const swap = live && live.status === 'due' && m.kind !== 'cash';       // cash is only a promise, so it may be swapped
      if (live && !swap) return yes({ payment: live, repeated: true });
      if (o.status === 'cancelled' || o.status === 'done') return no('ORDER_CLOSED');
      if (m.kind === 'transfer') {
        ref = String(ref || '').replace(/\s/g, '');
        if (!ref) return no('NO_REF');
        if (refs.has(method + ref)) return no('REF_USED');
      }
      if (swap) { live.status = 'replaced'; say('payment_replaced', { order, payment: live.id }); }
      const p = { id: id('P'), order, method, amount: o.price, ref, created: now, status: { cash: 'due', transfer: 'review', online: 'processing' }[m.kind] };
      S.payments.set(p.id, p); byOrder.set(order, [...payOf(order), p]); payKeys.set(key, p.id);
      if (m.kind === 'transfer') refs.set(method + ref, p.id);
      say('payment_' + p.status, { order, payment: p.id, method });
      if (m.kind === 'cash') ready(o);
      return yes({ payment: p });
    }
    function settle(p, how) {
      const o = S.orders.get(p.order), other = payOf(p.order).find(q => q !== p && (q.status === 'paid' || (q.status === 'due' && o.status === 'done')));
      if (other || o.status === 'cancelled') { p.status = 'refund_due'; say('refund_due', { order: o.id, payment: p.id, why: other ? 'paid_twice' : 'order_cancelled' }); return; }
      // a late success replaces any other payment that is still only an intention
      payOf(p.order).forEach(q => { if (q !== p && LIVE_PAY.has(q.status)) { q.status = 'replaced'; say('payment_replaced', { order: o.id, payment: q.id }); } });
      p.status = 'paid'; p.paidAt = now; say('payment_paid', { order: o.id, payment: p.id, method: p.method, how });
      ready(o);
    }
    /* the gateway may call twice, late, or in the wrong order */
    function gateway({ event, payment, result, amount }, t = now) {
      clock(t);
      if (gatewayEvents.has(event)) return yes({ repeated: true });
      const p = S.payments.get(payment); if (!p) return no('NO_PAYMENT');
      gatewayEvents.add(event);
      if (p.status === 'paid' || p.status === 'refund_due' || p.status === 'refunded') return yes({ ignored: true });
      if (result !== 'success') { if (p.status === 'processing') { p.status = 'failed'; say('payment_failed', { order: p.order, payment: p.id }); } return yes(); }
      if (amount !== p.amount) { p.status = 'mismatch'; say('payment_mismatch', { order: p.order, payment: p.id, amount }); return no('AMOUNT_MISMATCH'); }
      settle(p, 'gateway'); return yes();
    }
    /* the customer closed the bank page: free the order for another method. A late success is still handled by settle() */
    function abandon(pid, t = now) { clock(t); const p = S.payments.get(pid); if (!p || p.status !== 'processing') return no('NOT_OPEN'); p.status = 'expired'; say('payment_expired', { order: p.order, payment: pid }); return yes(); }
    function reviewTransfer(pid, arrived, t = now) {
      clock(t); const p = S.payments.get(pid); if (!p) return no('NO_PAYMENT');
      if (p.status !== 'review') return no('NOT_IN_REVIEW');
      if (arrived) settle(p, 'staff');
      else { p.status = 'failed'; refs.delete(p.method + p.ref); say('transfer_missing', { order: p.order, payment: p.id }); }
      return yes({ payment: p });
    }
    function refunded(pid, t = now) { clock(t); const p = S.payments.get(pid); if (!p || p.status !== 'refund_due') return no('NOT_REFUNDABLE'); p.status = 'refunded'; say('refunded', { order: p.order, payment: pid }); return yes(); }

    /* ---- dispatch ---- */
    function rank(o) {
      const team = [...S.couriers.values()].filter(c => c.online);
      const h = team.reduce((s, c) => s + hours(c), 0), jobs = team.reduce((s, c) => s + c.jobs, 0);
      const free = team.filter(c => !c.lock && now - c.lastSeen <= cfg.staleSeconds && !o.passed.includes(c.id))
        .map(c => ({ c, eta: eta(c, o) })).filter(r => Number.isFinite(r.eta));
      if (!free.length) return [];
      const best = Math.min(...free.map(r => r.eta));
      return free.map(r => {
        const waited = (now - r.c.waitingSince) / 60, share = h > 0 ? jobs * hours(r.c) / h : 0;
        const wait = Math.min(cfg.waitCreditMax, waited * cfg.waitCredit);
        const owed = Math.max(-cfg.shareCreditMax, Math.min(cfg.shareCreditMax, (share - r.c.jobs) * cfg.shareCredit));
        const tooFar = r.eta > best + cfg.maxExtraMinutes;
        return { courier: r.c.id, eta: r.eta, waited, wait, owed, tooFar, score: cfg.mode === 'nearest' ? r.eta : r.eta - wait - owed };
      }).sort((a, b) => a.tooFar - b.tooFar || a.score - b.score || a.eta - b.eta || (a.courier < b.courier ? -1 : 1));
    }
    function offer(o) {
      const list = rank(o);
      if (!list.length) {
        if (o.passed.length) { o.passed = []; o.rounds++; }
        if (!o.alerted) { o.alerted = true; say('no_courier', { order: o.id }); }
        return false;
      }
      return give(o, list[0], list);
    }
    function give(o, top, list, by) {
      const c = S.couriers.get(top.courier);
      if (c.lock) return false;
      c.lock = o.id;                                         // locked from the offer, not from the acceptance
      o.status = 'offered'; o.courier = c.id; o.offer = { until: now + cfg.offerSeconds, ranking: list };
      o.why = { ...top, by, nearest: list.reduce((a, b) => b.eta < a.eta ? b : a) };
      say('offered', { order: o.id, courier: c.id, eta: top.eta, nearest: o.why.nearest.courier });
      return true;
    }
    /* staff may pick the courier by hand; the same lock still applies */
    function assign(oid, cid, t = now) {
      clock(t); const o = S.orders.get(oid), c = S.couriers.get(cid); if (!o || !c) return no('NOT_FOUND');
      if (o.status !== 'searching') return no('NOT_WAITING');
      if (o.at !== null && now < o.at - (o.lead ?? cfg.leadMinutes) * 60) return no('TOO_EARLY');
      if (!c.online || c.lock || now - c.lastSeen > cfg.staleSeconds) return no('COURIER_BUSY');
      o.passed = o.passed.filter(x => x !== cid); const list = rank(o), top = list.find(r => r.courier === cid); if (!top) return no('COURIER_BUSY');
      give(o, top, [top, ...list.filter(r => r !== top)], 'staff'); return yes({ order: o });
    }
    function takeBack(o, type) {
      const c = S.couriers.get(o.courier);
      o.passed.push(c.id); o.status = 'searching'; o.courier = null; o.offer = null; o.slip = null;
      const since = c.waitingSince; release(c);
      if (type === 'declined') c.waitingSince = since === null ? now : since;   // saying no is allowed and costs nothing
      say(type, { order: o.id, courier: c.id });
    }
    function answer(cid, oid, accept, t = now) {
      clock(t); const o = S.orders.get(oid), c = S.couriers.get(cid);
      if (!o || !c) return no('NOT_FOUND');
      if (o.courier === cid && o.status === 'assigned' && accept) return yes({ repeated: true });
      if (o.status !== 'offered' || o.courier !== cid) return no('OFFER_GONE');
      if (now > o.offer.until) { c.missed++; takeBack(o, 'missed'); return no('OFFER_GONE'); }
      c.lastSeen = now;
      if (!accept) { c.declines++; takeBack(o, 'declined'); return yes(); }
      o.status = 'assigned'; o.times.assigned = now; o.alerted = false;
      if (o.service && !o.until) o.until = now + (eta(c, o) + cfg.graceMinutes) * 60;       // the promise a "now" order is held to say('assigned', { order: oid, courier: cid });
      return yes({ order: o });
    }
    /* the courier says they will be late, before the customer has to ask */
    function delay(cid, oid, minutes, why, t = now) {
      clock(t); const o = S.orders.get(oid); if (!o || o.courier !== cid) return no('NOT_YOURS');
      if (!['assigned', 'on_way'].includes(o.status)) return no('WRONG_STEP'); if (!whole(minutes)) return no('BAD_NUMBER');
      o.slip = { minutes, why, at: now }; say('delay_reported', { order: oid, courier: cid, minutes, why }); return yes();
    }
    function mark(cid, oid, i, state, t = now) {
      clock(t); const o = S.orders.get(oid); if (!o || o.courier !== cid) return no('NOT_YOURS'); if (o.status !== 'washing') return no('WRONG_STEP');
      const c = (o.checks || [])[i]; if (!c) return no('NOT_FOUND'); c.state = state || null; return yes();       // 'ok', or why it was not done
    }
    /* arrived = before, washing = after. The server will store the file; `src` is whatever the screen can show */
    function photo(cid, oid, src, t = now) {
      clock(t); const o = S.orders.get(oid); if (!o || o.courier !== cid) return no('NOT_YOURS');
      const when = { arrived: 'before', washing: 'after' }[o.status]; if (!when || !o.photos) return no('WRONG_STEP');
      if (o.photos.filter(p => p.when === when).length >= cfg.maxPhotos) return no('ENOUGH_PHOTOS');
      o.photos.push({ when, src, at: now }); say('photo', { order: oid, when }); return yes();
    }
    /* `to` is the state the courier's button names, so a double tap can never skip a step */
    function advance(cid, oid, to, { cashCollected = false } = {}, t = now) {
      clock(t); const o = S.orders.get(oid), c = S.couriers.get(cid);
      if (!o || !c || o.courier !== cid) return no('NOT_YOURS');
      if (o.status === to) return yes({ repeated: true });
      if (NEXT[o.status] !== to) return no('WRONG_STEP');
      if (to === 'done') {
        if (o.checks && o.checks.some(x => !x.state)) return no('CHECKLIST');
        let p = livePay(oid);
        if (!p) { if (!cashCollected) return no('COLLECT_CASH'); p = pay({ key: 'cash-' + oid, order: oid, method: 'cash' }, now).payment; }
        if (p.status === 'due') { if (!cashCollected) return no('COLLECT_CASH'); p.status = 'paid'; p.paidAt = now; p.collectedBy = cid; say('payment_paid', { order: oid, payment: p.id, method: 'cash', how: 'courier' }); }
        else if (p.status !== 'paid') return no('NOT_PAID');
      }
      c.lastSeen = now; o.status = to; o.times[to] = now; say(to, { order: oid, courier: cid });
      if (to === 'done') { c.jobs++; release(c); }
      return yes({ order: o });
    }
    function cancel(oid, by = 'customer', t = now, why = null) {
      clock(t); const o = S.orders.get(oid); if (!o) return no('NO_ORDER');
      if (o.status === 'cancelled') return yes({ repeated: true });
      if (o.status === 'done' || (o.status === 'washing' && by !== 'staff')) return no('TOO_LATE');
      if (o.courier) { const c = S.couriers.get(o.courier); if (c.lock === oid) release(c); }
      o.status = 'cancelled'; o.offer = null; o.cancel = { by, why, at: now }; say('cancelled', { order: oid, by, why });
      payOf(oid).forEach(p => { if (p.status === 'paid') { p.status = 'refund_due'; say('refund_due', { order: oid, payment: p.id, why: 'order_cancelled' }); } else if (p.status === 'due') p.status = 'void'; });
      return yes();
    }
    function rate(oid, stars, t = now) { clock(t); const o = S.orders.get(oid); if (!o || o.status !== 'done') return no('NOT_DONE'); if (o.stars) return yes({ repeated: true }); if (![1, 2, 3, 4, 5].includes(stars)) return no('BAD_STARS'); o.stars = stars; say('rated', { order: oid, stars }); return yes(); }

    /* ---- support ---- */
    function openTicket({ key, customer, type, order = null, about = null, text }, t = now) {
      clock(t); text = String(text || '').trim();
      if (!text) return no('EMPTY'); if (!['problem', 'idea', 'question'].includes(type)) return no('BAD_TYPE');
      if (ticketKeys.has(key)) return yes({ ticket: S.tickets.get(ticketKeys.get(key)), repeated: true });
      const k = { id: id('T'), customer, type, order, about, status: 'open', messages: [{ from: 'customer', text, at: now }], created: now };
      S.tickets.set(k.id, k); ticketKeys.set(key, k.id); say('ticket_open', { ticket: k.id, order }); return yes({ ticket: k });
    }
    function reply(tid, from, text, t = now) {
      clock(t); const k = S.tickets.get(tid); text = String(text || '').trim();
      if (!k) return no('NO_TICKET'); if (!text) return no('EMPTY');
      k.messages.push({ from, text, at: now }); k.status = from === 'staff' ? 'answered' : 'open'; say('ticket_reply', { ticket: tid, from }); return yes({ ticket: k });
    }
    function closeTicket(tid, t = now) { clock(t); const k = S.tickets.get(tid); if (!k) return no('NO_TICKET'); k.status = 'closed'; say('ticket_closed', { ticket: tid }); return yes(); }

    /* what the customer is allowed to see about the courier, and only while the job is on */
    function courierCard(oid) {
      const o = S.orders.get(oid); if (!o || !o.courier || !['assigned', 'on_way', 'arrived', 'washing'].includes(o.status)) return null;
      const c = S.couriers.get(o.courier); return { id: c.id, name: c.name, phone: c.phone, jobs: c.jobs };
    }

    function tick(t) {
      clock(t);
      for (const p of S.payments.values()) if (p.status === 'processing' && now - p.created > cfg.payTimeout) { p.status = 'expired'; say('payment_expired', { order: p.order, payment: p.id }); }
      for (const o of S.orders.values()) {
        if (o.status === 'offered' && now > o.offer.until) { S.couriers.get(o.courier).missed++; takeBack(o, 'missed'); }
        if (o.status === 'done' || o.status === 'cancelled' || !o.courier) continue;
        const c = S.couriers.get(o.courier), quiet = now - c.lastSeen;
        if (quiet > cfg.staleSeconds && !c.silent) { c.silent = true; say('signal_lost', { order: o.id, courier: c.id }); }
        if (quiet > cfg.lostSeconds && (o.status === 'assigned' || o.status === 'on_way')) takeBack(o, 'taken_back');
      }
      for (const o of S.orders.values()) {
        if (!o.service) continue;
        if (o.status === 'unpaid') {                          // an abandoned booking must not keep someone else out
          const ps = payOf(o.id), last = ps.length ? ps[ps.length - 1].created : 0;
          if (!livePay(o.id) && !ps.some(p => p.status === 'mismatch') && now - Math.max(o.created, last) > cfg.holdSeconds) cancel(o.id, 'system', now, 'no_payment');
          continue;
        }
        if (!o.until || !['searching', 'offered', 'assigned', 'on_way'].includes(o.status)) continue;
        const c = o.courier && S.couriers.get(o.courier), left = c ? Math.max(0, eta(c, o) - (o.status === 'on_way' ? (now - o.times.on_way) / 60 : 0)) : 10;
        const over = Math.ceil((now + left * 60 - o.until) / 60);
        if (over > 0) { const first = !o.late; o.late = { minutes: over, known: !!c }; if (first) say('late', { order: o.id, minutes: over }); }
      }
      [...S.orders.values()].filter(o => o.status === 'searching' && (o.at === null || now >= o.at - (o.lead ?? cfg.leadMinutes) * 60))
        .sort((a, b) => (a.at ?? a.searchingSince) - (b.at ?? b.searchingSince)).forEach(offer);
    }
    /* rules that must hold at every moment; tests and the demo call this constantly */
    function check() {
      const bad = [];
      for (const c of S.couriers.values()) {
        const mine = [...S.orders.values()].filter(o => o.courier === c.id && ACTIVE.has(o.status));
        if (mine.length > 1) bad.push(`${c.id} holds ${mine.length} orders`);
        if ((c.lock || null) !== (mine[0] ? mine[0].id : null)) bad.push(`${c.id} lock ${c.lock} but active ${mine[0] && mine[0].id}`);
      }
      for (const o of S.orders.values()) {
        const ps = payOf(o.id);
        if (ps.filter(p => LIVE_PAY.has(p.status)).length > 1) bad.push(`${o.id} has two live payments`);
        if (o.status === 'done' && ps.filter(p => p.status === 'paid').length !== 1) bad.push(`${o.id} done without exactly one payment`);
      }
      const per = {}; for (const o of S.orders.values()) if (o.service && o.at !== null && o.status !== 'cancelled') per[o.at] = (per[o.at] || 0) + 1;
      for (const at in per) if (per[at] > room()) bad.push(`window ${at} has ${per[at]} bookings for ${room()} places`);
      for (const o of S.orders.values()) if (o.lines && o.lines.reduce((n, l) => n + l.amount, 0) !== o.price) bad.push(`${o.id} price does not match its lines`);
      return bad;
    }
    return { requestCode, verifyCode, saveProfile, setMarketing, forget, setService, setAddon, setExtra, setDiscount, setZone, quote, slots, openNow, book, reschedule, relocate, assign, delay, mark, photo, state: S, cfg, addCourier, setOnline, ping, placeOrder, pay, abandon, gateway, reviewTransfer, refunded, rank, answer, advance, cancel, rate, openTicket, reply, closeTicket, courierCard, tick, check, hours, payOf, get now() { return now; } };
  }
  return { create, CONFIG, METHODS };
});
