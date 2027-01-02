const test = require('node:test'), assert = require('node:assert/strict');
const W = require('./core.js'), Sim = require('./sim.js');
// couriers stand on a line; one unit = one minute
function setup(n = 3, config) {
  const k = W.create({ config, eta: (c, o) => Math.abs(c.pos - o.place) });
  for (let i = 0; i < n; i++) { k.addCourier({ id: 'C' + i, name: 'n' + i, phone: '0', pos: 1 + i * 2 }, 0); k.setOnline('C' + i, true, 0); }
  return k;
}
const order = (k, key = 'a', t = 0, x = {}) => k.placeOrder({ key, customer: 'u', place: 0.5, price: 150, ...x }, t).order;
const cash = (k, o, t = 0) => k.pay({ key: 'k' + o.id, order: o.id, method: 'cash' }, t).payment;
const alive = (k, t) => { for (const c of k.state.couriers.keys()) k.ping(c, t); };
const finish = (k, o, t) => { for (const s of ['on_way', 'arrived', 'washing', 'done']) assert.ok(k.advance(o.courier, o.id, s, { cashCollected: true }, t).ok); };

test('double tap on order creates one order', () => { const k = setup(); assert.equal(order(k).id, order(k).id); assert.equal(k.state.orders.size, 1); });
test('double tap on pay creates one payment, same key or not', () => {
  const k = setup(), o = order(k);
  const a = k.pay({ key: '1', order: o.id, method: 'card' }), b = k.pay({ key: '1', order: o.id, method: 'card' }), c = k.pay({ key: '2', order: o.id, method: 'applepay' });
  assert.equal(a.payment.id, b.payment.id); assert.equal(a.payment.id, c.payment.id); assert.ok(b.repeated && c.repeated); assert.equal(k.state.payments.size, 1);
});
test('gateway calling twice counts once; failure after success is ignored', () => {
  const k = setup(), o = order(k), p = k.pay({ key: '1', order: o.id, method: 'card' }).payment;
  assert.ok(k.gateway({ event: 'e1', payment: p.id, result: 'success', amount: 150 }).ok);
  assert.ok(k.gateway({ event: 'e1', payment: p.id, result: 'success', amount: 150 }).repeated);
  k.gateway({ event: 'e0', payment: p.id, result: 'failed', amount: 150 }); assert.equal(p.status, 'paid');
  assert.equal(k.state.log.filter(e => e.type === 'payment_paid').length, 1);
});
test('wrong amount never marks an order paid', () => { const k = setup(), o = order(k), p = k.pay({ key: '1', order: o.id, method: 'card' }).payment; assert.equal(k.gateway({ event: 'e', payment: p.id, result: 'success', amount: 15 }).code, 'AMOUNT_MISMATCH'); assert.equal(o.status, 'unpaid'); });
test('late success after paying another way becomes a refund', () => {
  const k = setup(), o = order(k), p = k.pay({ key: '1', order: o.id, method: 'card' }).payment; k.abandon(p.id);
  const q = k.pay({ key: '2', order: o.id, method: 'applepay' }).payment; k.gateway({ event: 'a', payment: q.id, result: 'success', amount: 150 });
  k.gateway({ event: 'b', payment: p.id, result: 'success', amount: 150 }); assert.equal(q.status, 'paid'); assert.equal(p.status, 'refund_due'); assert.deepEqual(k.check(), []);
});
test('late success replaces a cash promise instead of charging twice', () => {
  const k = setup(), o = order(k), p = k.pay({ key: '1', order: o.id, method: 'card' }).payment; k.abandon(p.id); const c = cash(k, o);
  k.gateway({ event: 'b', payment: p.id, result: 'success', amount: 150 }); assert.equal(c.status, 'replaced'); assert.equal(p.status, 'paid'); assert.deepEqual(k.check(), []);
});
test('late success after cash was collected is refunded', () => {
  const k = setup(), o = order(k), p = k.pay({ key: '1', order: o.id, method: 'card' }).payment; k.abandon(p.id); cash(k, o); k.tick(1); k.answer(o.courier, o.id, true, 2); finish(k, o, 3);
  k.gateway({ event: 'b', payment: p.id, result: 'success', amount: 150 }, 4); assert.equal(p.status, 'refund_due'); assert.deepEqual(k.check(), []);
});
test('transfer: needs a reference, a reference works once, missing transfer can be retried', () => {
  const k = setup(), o = order(k), o2 = order(k, 'b');
  assert.equal(k.pay({ key: '0', order: o.id, method: 'instapay' }).code, 'NO_REF');
  const p = k.pay({ key: '1', order: o.id, method: 'instapay', ref: '12 34' }).payment; assert.equal(o.status, 'unpaid');
  assert.equal(k.pay({ key: '2', order: o2.id, method: 'instapay', ref: '1234' }).code, 'REF_USED');
  k.reviewTransfer(p.id, false); assert.equal(p.status, 'failed');
  const q = k.pay({ key: '3', order: o.id, method: 'vfcash', ref: '99' }).payment; k.reviewTransfer(q.id, true); assert.equal(o.status, 'searching');
  assert.equal(k.reviewTransfer(q.id, true).code, 'NOT_IN_REVIEW');
});
test('a courier never gets two orders, and is locked from the offer until done', () => {
  const k = setup(1), a = order(k, 'a'), b = order(k, 'b'); cash(k, a); cash(k, b); k.tick(1);
  assert.equal(a.status, 'offered'); assert.equal(b.status, 'searching'); k.answer('C0', a.id, true, 2); k.tick(3); assert.equal(b.status, 'searching');
  finish(k, a, 10); k.tick(11); assert.equal(b.status, 'offered'); assert.deepEqual(k.check(), []);
});
test('double tap on a courier button never skips a step', () => {
  const k = setup(1), o = order(k); cash(k, o); k.tick(1); k.answer('C0', o.id, true, 2); k.advance('C0', o.id, 'on_way', {}, 3);
  assert.ok(k.advance('C0', o.id, 'on_way', {}, 3).repeated); assert.equal(o.status, 'on_way'); assert.equal(k.advance('C0', o.id, 'done', {}, 4).code, 'WRONG_STEP');
});
test('only the assigned courier can move an order', () => { const k = setup(2), o = order(k); cash(k, o); k.tick(1); k.answer(o.courier, o.id, true, 2); assert.equal(k.advance(o.courier === 'C0' ? 'C1' : 'C0', o.id, 'on_way', {}, 3).code, 'NOT_YOURS'); });
test('no answer and decline both move the order on', () => {
  const k = setup(2), o = order(k); cash(k, o); k.tick(1); const first = o.courier; k.tick(40); assert.notEqual(o.courier, first);
  const second = o.courier; k.answer(second, o.id, false, 41); k.tick(42); k.tick(43); assert.ok(o.courier); assert.equal(k.answer(second, o.id, true, 44).ok, second === o.courier); assert.deepEqual(k.check(), []);
});
test('late acceptance is refused', () => { const k = setup(1), o = order(k); cash(k, o); k.tick(1); assert.equal(k.answer('C0', o.id, true, 60).code, 'OFFER_GONE'); assert.equal(k.state.couriers.get('C0').lock, null); });
test('lost signal: warned, then order is taken back before arrival', () => {
  const k = setup(2), o = order(k); cash(k, o); k.tick(1); const c = o.courier, other = c === 'C0' ? 'C1' : 'C0'; k.answer(c, o.id, true, 2);
  for (let t = 10; t < 400; t += 10) { k.ping(other, t); k.tick(t); } assert.equal(o.courier, other); assert.ok(k.state.log.some(e => e.type === 'signal_lost')); assert.equal(k.advance(c, o.id, 'on_way', {}, 401).code, 'NOT_YOURS');
});
test('lost signal while washing keeps the courier on the job', () => { const k = setup(2), o = order(k); cash(k, o); k.tick(1); const c = o.courier; k.answer(c, o.id, true, 2); k.advance(c, o.id, 'on_way', {}, 3); k.advance(c, o.id, 'arrived', {}, 4); k.advance(c, o.id, 'washing', {}, 5); k.tick(3000); assert.equal(o.courier, c); });
test('cancel frees the courier and refunds; not while washing', () => {
  const k = setup(1), o = order(k), p = k.pay({ key: '1', order: o.id, method: 'card' }).payment; k.gateway({ event: 'e', payment: p.id, result: 'success', amount: 150 }); k.tick(1); k.answer('C0', o.id, true, 2);
  assert.ok(k.cancel(o.id).ok); assert.equal(p.status, 'refund_due'); assert.equal(k.state.couriers.get('C0').lock, null); assert.ok(k.cancel(o.id).repeated);
  const b = order(k, 'b'); cash(k, b); k.tick(3); k.answer('C0', b.id, true, 4); k.advance('C0', b.id, 'on_way', {}, 5); k.advance('C0', b.id, 'arrived', {}, 5); k.advance('C0', b.id, 'washing', {}, 5); assert.equal(k.cancel(b.id).code, 'TOO_LATE');
});
test('courier cannot finish without the money, nor go offline mid-job', () => { const k = setup(1), o = order(k); cash(k, o); k.tick(1); k.answer('C0', o.id, true, 2); for (const s of ['on_way', 'arrived', 'washing']) k.advance('C0', o.id, s, {}, 3); assert.equal(k.advance('C0', o.id, 'done', {}, 4).code, 'COLLECT_CASH'); assert.equal(k.setOnline('C0', false).code, 'HAS_ORDER'); assert.ok(k.advance('C0', o.id, 'done', { cashCollected: true }, 5).ok); });
test('fairness: the idle courier wins over a slightly nearer busy one, never beyond the cap', () => {
  const k = setup(0); k.addCourier({ id: 'near', pos: 1 }, 0); k.addCourier({ id: 'idle', pos: 4 }, 0); k.addCourier({ id: 'far', pos: 20 }, 0); ['near', 'idle', 'far'].forEach(c => k.setOnline(c, true, 0)); k.state.couriers.get('near').jobs = 3; alive(k, 3600);
  const r = k.rank({ place: 0, passed: [] }); assert.equal(r[0].courier, 'idle'); assert.equal(r[2].courier, 'far'); assert.ok(r[2].tooFar);
});
test('booked order waits for its time', () => { const k = setup(1), o = order(k, 'a', 0, { at: 7200 }); cash(k, o); k.tick(60); assert.equal(o.status, 'searching'); alive(k, 4850); k.tick(4850); assert.equal(o.status, 'offered'); });
test('courier phone is visible only during the job', () => { const k = setup(1), o = order(k); cash(k, o); k.tick(1); assert.equal(k.courierCard(o.id), null); k.answer('C0', o.id, true, 2); assert.equal(k.courierCard(o.id).phone, '0'); finish(k, o, 3); assert.equal(k.courierCard(o.id), null); });
test('tickets: one per tap, threaded, closable', () => { const k = setup(), a = k.openTicket({ key: 'x', customer: 'u', type: 'problem', text: 'hi' }).ticket; assert.ok(k.openTicket({ key: 'x', customer: 'u', type: 'problem', text: 'hi' }).repeated); k.reply(a.id, 'staff', 'ok'); assert.equal(a.status, 'answered'); k.closeTicket(a.id); assert.equal(a.status, 'closed'); assert.equal(k.openTicket({ key: 'y', customer: 'u', type: 'idea', text: ' ' }).code, 'EMPTY'); });
test('random abuse: 40,000 random actions never break the rules', () => {
  let s = 7; const r = n => { s = (s * 48271) % 2147483647; return Math.floor(s / 2147483647 * n); }, k = setup(5); let t = 0; const M = Object.keys(W.METHODS), ST = ['on_way', 'arrived', 'washing', 'done'];
  for (let i = 0; i < 40000; i++) {
    t += r(12); const all = [...k.state.orders.values()], os = [...all.filter(o => o.status !== 'cancelled' && o.status !== 'done').slice(0, 8), ...all.slice(-1)], ps = [...k.state.payments.values()].slice(-20), o = os[r(os.length || 1)], p = ps[r(ps.length || 1)], c = 'C' + r(5);
    switch (r(13)) {
      case 0: if (!r(4)) order(k, 'o' + r(600), t); break; case 1: case 2: if (o) k.pay({ key: 'k' + r(900), order: o.id, method: M[r(M.length)], ref: String(r(60)) }, t); break;
      case 3: case 4: if (p) k.gateway({ event: 'e' + r(3000), payment: p.id, result: r(4) ? 'success' : 'failed', amount: r(20) ? 150 : 1 }, t); break; case 5: if (p) k.reviewTransfer(p.id, !!r(3), t); break; case 6: if (p && !r(4)) k.abandon(p.id, t); break;
      case 7: for (const x of os) if (x && r(3)) k.answer(r(9) ? x.courier : c, x.id, !!r(4), t); break; case 8: case 9: if (o) k.advance(r(6) ? o.courier : c, o.id, ST[r(4)], { cashCollected: !!r(2) }, t); break; case 10: if (o && !r(60)) k.cancel(o.id, r(2) ? 'staff' : 'customer', t); break;
      case 11: if (!r(5)) k.setOnline(c, !!r(3), t); else alive(k, t); break; default: k.tick(t);
    }
    const bad = k.check(); if (bad.length) assert.fail(i + ' ' + bad.join('; '));
  }
  const done = [...k.state.orders.values()].filter(o => o.status === 'done').length; assert.ok(done > 20, 'finished ' + done);
});
test('a full day with phones dying and couriers refusing still serves everyone', () => { for (let seed = 1; seed <= 6; seed++) { const d = Sim.day({ seed, flaky: .25 }); assert.deepEqual(d.errors, []); assert.equal(d.done, 40); } });
test('fair mode spreads work with little extra waiting', () => { const c = Sim.compare(10); assert.ok(c.fair.max - c.fair.min < (c.nearest.max - c.nearest.min) / 3); assert.ok(c.fair.wait - c.nearest.wait < 1); });
