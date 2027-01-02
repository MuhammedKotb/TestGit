/* One simulated working day, used by the tests and by the demo's comparison. All inputs are assumptions. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./core.js'), require('./map.js')); else root.WashooSim = make(root.Washoo, root.WashooMap); })(typeof self !== 'undefined' ? self : this, (Core, Map_) => {
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function day({ seed = 1, mode = 'fair', couriers = 8, orders = 40, hours = 10, flaky = 0 } = {}) {
    const g = Map_.build(), R = Map_.router(g), r = rng(seed), rc = rng(seed * 7919);
    const core = Core.create({ config: { mode }, eta: (c, o) => R.minutes(c.node, o.place) });
    for (let i = 0; i < couriers; i++) { core.addCourier({ id: 'C' + i, node: Math.floor(r() * g.nodes.length) }, 0); core.setOnline('C' + i, true, 0); }
    // demand leans to one side of town, which is exactly what makes nearest-only unfair
    const plan = Array.from({ length: orders }, () => ({ t: r() * (hours - 1.5) * 3600, place: R.nearest((r() ** 1.9) * g.width, r() * g.height), wash: 1800 + r() * 1500 })).sort((a, b) => a.t - b.t);
    const due = new Map(), etas = [], waits = [], errors = []; let k = 0;
    const end = hours * 3600;
    for (let t = 0; t <= end + 7200; t += 10) {
      while (k < plan.length && plan[k].t <= t) { const p = plan[k], o = core.placeOrder({ key: 'o' + k, customer: 'x', place: p.place, price: 150 }, t).order; o.wash = p.wash; core.pay({ key: 'p' + k, order: o.id, method: 'cash' }, t); k++; }
      for (const c of core.state.couriers.values()) if (!(flaky && c.dead > t)) core.ping(c.id, t);
      core.tick(t);
      for (const o of core.state.orders.values()) {
        if (!o.courier) continue; const c = core.state.couriers.get(o.courier);
        if (flaky && rc() < flaky / 400) c.dead = t + rc() * 900;
        if (c.dead > t) continue;
        if (o.status === 'offered') { if (flaky && rc() < flaky) { if (rc() < .5) core.answer(c.id, o.id, false, t); } else { const e = R.minutes(c.node, o.place); core.answer(c.id, o.id, true, t); if (o.status === 'assigned') { etas.push(e); waits.push((t - o.created) / 60 + e); core.advance(c.id, o.id, 'on_way', {}, t); due.set(o.id, t + e * 60); } } }
        else if (o.status === 'on_way' && t >= due.get(o.id)) { core.advance(c.id, o.id, 'arrived', {}, t); core.advance(c.id, o.id, 'washing', {}, t); c.node = o.place; due.set(o.id, t + o.wash); }
        else if (o.status === 'washing' && t >= due.get(o.id)) { core.advance(c.id, o.id, 'done', { cashCollected: true }, t); }
      }
      const bad = core.check(); if (bad.length) errors.push(t + ': ' + bad[0]);
    }
    const jobs = [...core.state.couriers.values()].map(c => c.jobs).sort((a, b) => a - b), sum = a => a.reduce((x, y) => x + y, 0);
    return { jobs, min: jobs[0], max: jobs[jobs.length - 1], done: sum(jobs), eta: sum(etas) / etas.length, wait: sum(waits) / waits.length, errors, core };
  }
  function compare(days = 20, o = {}) {
    const run = mode => { const d = Array.from({ length: days }, (_, i) => day({ ...o, seed: i + 1, mode })), avg = f => d.reduce((s, x) => s + f(x), 0) / days; return { min: avg(x => x.min), max: avg(x => x.max), eta: avg(x => x.eta), wait: avg(x => x.wait), done: avg(x => x.done), zero: avg(x => x.jobs.filter(j => j === 0).length), errors: d.flatMap(x => x.errors).length }; };
    return { nearest: run('nearest'), fair: run('fair') };
  }
  return { day, compare };
});
