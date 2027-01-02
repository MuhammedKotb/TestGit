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
    const S = { couriers: new Map(), orders: new Map(), payments: new Map(), tickets: new Map(), log: [] };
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
      const top = list[0], c = S.couriers.get(top.courier);
      if (c.lock) return false;
      c.lock = o.id;                                         // locked from the offer, not from the acceptance
      o.status = 'offered'; o.courier = c.id; o.offer = { until: now + cfg.offerSeconds, ranking: list };
      o.why = { ...top, nearest: list.reduce((a, b) => b.eta < a.eta ? b : a) };
      say('offered', { order: o.id, courier: c.id, eta: top.eta, nearest: o.why.nearest.courier });
      return true;
    }
    function takeBack(o, type) {
      const c = S.couriers.get(o.courier);
      o.passed.push(c.id); o.status = 'searching'; o.courier = null; o.offer = null;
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
      o.status = 'assigned'; o.times.assigned = now; o.alerted = false; say('assigned', { order: oid, courier: cid });
      return yes({ order: o });
    }
    /* `to` is the state the courier's button names, so a double tap can never skip a step */
    function advance(cid, oid, to, { cashCollected = false } = {}, t = now) {
      clock(t); const o = S.orders.get(oid), c = S.couriers.get(cid);
      if (!o || !c || o.courier !== cid) return no('NOT_YOURS');
      if (o.status === to) return yes({ repeated: true });
      if (NEXT[o.status] !== to) return no('WRONG_STEP');
      if (to === 'done') {
        let p = livePay(oid);
        if (!p) { if (!cashCollected) return no('COLLECT_CASH'); p = pay({ key: 'cash-' + oid, order: oid, method: 'cash' }, now).payment; }
        if (p.status === 'due') { if (!cashCollected) return no('COLLECT_CASH'); p.status = 'paid'; p.paidAt = now; p.collectedBy = cid; say('payment_paid', { order: oid, payment: p.id, method: 'cash', how: 'courier' }); }
        else if (p.status !== 'paid') return no('NOT_PAID');
      }
      c.lastSeen = now; o.status = to; o.times[to] = now; say(to, { order: oid, courier: cid });
      if (to === 'done') { c.jobs++; release(c); }
      return yes({ order: o });
    }
    function cancel(oid, by = 'customer', t = now) {
      clock(t); const o = S.orders.get(oid); if (!o) return no('NO_ORDER');
      if (o.status === 'cancelled') return yes({ repeated: true });
      if (o.status === 'done' || (o.status === 'washing' && by !== 'staff')) return no('TOO_LATE');
      if (o.courier) { const c = S.couriers.get(o.courier); if (c.lock === oid) release(c); }
      o.status = 'cancelled'; o.offer = null; say('cancelled', { order: oid, by });
      payOf(oid).forEach(p => { if (p.status === 'paid') { p.status = 'refund_due'; say('refund_due', { order: oid, payment: p.id, why: 'order_cancelled' }); } else if (p.status === 'due') p.status = 'void'; });
      return yes();
    }
    function rate(oid, stars, t = now) { clock(t); const o = S.orders.get(oid); if (!o || o.status !== 'done') return no('NOT_DONE'); if (o.stars) return yes({ repeated: true }); if (![1, 2, 3, 4, 5].includes(stars)) return no('BAD_STARS'); o.stars = stars; say('rated', { order: oid, stars }); return yes(); }

    /* ---- support ---- */
    function openTicket({ key, customer, type, order = null, text }, t = now) {
      clock(t); text = String(text || '').trim();
      if (!text) return no('EMPTY'); if (!['problem', 'idea', 'question'].includes(type)) return no('BAD_TYPE');
      if (ticketKeys.has(key)) return yes({ ticket: S.tickets.get(ticketKeys.get(key)), repeated: true });
      const k = { id: id('T'), customer, type, order, status: 'open', messages: [{ from: 'customer', text, at: now }], created: now };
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
      [...S.orders.values()].filter(o => o.status === 'searching' && (o.at === null || now >= o.at - cfg.leadMinutes * 60))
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
      return bad;
    }
    return { state: S, cfg, addCourier, setOnline, ping, placeOrder, pay, abandon, gateway, reviewTransfer, refunded, rank, answer, advance, cancel, rate, openTicket, reply, closeTicket, courierCard, tick, check, hours, payOf, get now() { return now; } };
  }
  return { create, CONFIG, METHODS };
});
