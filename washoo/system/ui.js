(() => {
  const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const ar = s => String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]), put = (el, html) => { if (el._h !== html) { el._h = html; el.innerHTML = html; } };
  const g = WashooMap.build(), R = WashooMap.router(g), rnd = n => Math.floor(Math.random() * n);
  const PAY = { instapay: ['إنستاباي', 'تحوّل وتكتب رقم العملية'], vfcash: ['فودافون كاش', 'تحوّل وتكتب رقم العملية'], cash: ['كاش', 'للمندوب بعد الغسيل'], card: ['بطاقة بنكية', 'فيزا أو ماستركارد أو ميزة'], applepay: ['Apple Pay', 'من الآيفون'], wallet: ['محفظة تانية', 'أورنج أو اتصالات أو وي'], fawry: ['فوري', 'كود وتدفعه من أي فرع'] };
  const STEP = { assigned: 'اتقبل', on_way: 'في الطريق', arrived: 'وصل', washing: 'بيغسل', done: 'خلص' };
  const START = 10 * 3600; let T = START, speed = 20, auto = false, view = 'C0', follow = true;
  const k = Washoo.create({ eta: (c, o) => R.minutes(c.node, o.place) });
  k.tick(T);
  ['كريم', 'محمود', 'أحمد', 'مصطفى', 'يوسف', 'إسلام', 'عمرو'].forEach((name, i) => { k.addCourier({ id: 'C' + i, name, phone: 'رقم تجريبي ' + ar('0' + (i + 1)), node: rnd(g.nodes.length) }, T); k.setOnline('C' + i, true, T); });
  const C = id => k.state.couriers.get(id), O = id => k.state.orders.get(id), name = id => C(id).name;

  /* ---- movement ---- */
  function depart(c, o) { const path = R.path(c.node, o.place), cum = [0]; for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + g.adj[path[i - 1]].find(e => e[0] === path[i])[1] * 60); c.route = { order: o.id, path, cum, t0: T }; }
  function where(c) {
    const r = c.route; if (!r) return g.nodes[c.node];
    const t = (c.dead > T ? c.deadAt : T) - r.t0, n = r.cum.length - 1; if (t >= r.cum[n]) return g.nodes[r.path[n]];
    let i = 1; while (r.cum[i] < t) i++; const a = g.nodes[r.path[i - 1]], b = g.nodes[r.path[i]], f = Math.max(0, (t - r.cum[i - 1]) / (r.cum[i] - r.cum[i - 1])); return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  }
  const left = c => c.route ? Math.max(0, c.route.cum[c.route.cum.length - 1] - (T - c.route.t0)) : 0;
  const there = c => c.route && left(c) === 0;

  /* ---- the customer being played ---- */
  const me = { screen: 'book', node: R.nearest(2300, 1500), key: 'me1', order: null, method: 'instapay', ref: '', err: '', pays: 1, ticket: null, type: 'problem', text: '' }; let n = 1;
  const mine = () => me.order && O(me.order);
  const manual = o => o.id === me.order && !auto;

  /* ---- time ---- */
  let nextOrder = T + 120, wash = new Map(), muteNext = false;
  function world() {
    if (T > nextOrder && T < START + 11 * 3600) { nextOrder = T + 300 + rnd(700); newOrder('cash'); }
    for (const c of k.state.couriers.values()) { if (c.dead && c.dead <= T) { c.dead = 0; if (c.route) c.route.t0 += T - c.deadAt; } if (!c.dead) k.ping(c.id, T); if (c.route && (c.lock !== c.route.order)) { const p = where(c); c.node = R.nearest(p.x, p.y); c.route = null; } }
    k.tick(T);
    for (const o of k.state.orders.values()) {
      if (!o.courier || o.status === 'done') continue; const c = C(o.courier); if (c.dead) continue;
      if (o.status === 'offered' && muteNext && !manual(o)) { muteNext = false; o.mute = c.id; }
      if (manual(o)) continue;
      if (o.status === 'offered' && o.mute !== c.id && T > o.offer.until - 24) k.answer(c.id, o.id, true, T);
      if (o.status === 'assigned') { k.advance(c.id, o.id, 'on_way', {}, T); depart(c, o); }
      else if (o.status === 'on_way' && there(c)) { arrive(c, o); k.advance(c.id, o.id, 'washing', {}, T); wash.set(o.id, T + (o.id === me.order ? 300 : 1800 + rnd(1500))); }
      else if (o.status === 'washing' && T >= (wash.get(o.id) || 0)) { k.advance(c.id, o.id, 'done', { cashCollected: true }, T); }
    }
  }
  const arrive = (c, o) => { k.advance(c.id, o.id, 'arrived', {}, T); c.node = o.place; c.route = null; };
  const newOrder = (method, place = rnd(g.nodes.length)) => { const o = k.placeOrder({ key: 'x' + (++n), customer: 'عميل ' + ar(n), place, price: 150 }, T).order; if (method) k.pay({ key: 'xp' + n, order: o.id, method }, T); return o; };

  /* ---- customer screen ---- */
  function customer() {
    const o = mine(); let h = '';
    if (me.screen === 'support') return support();
    if (!o) {
      const free = k.rank({ place: me.node, passed: [] }), e = free.length ? Math.max(1, Math.round(Math.min(...free.map(r => r.eta)))) : 0;
      h = `<h2>العربية فين؟</h2><p>دوس على الخريطة وحط العلامة عند عربيتك.</p><p class="card">${free.length ? `أقرب مندوب فاضي على بُعد <b>${ar(e)} دقيقة</b> منك.` : 'كل المناديب مشغولين دلوقتي. تقدر تطلب، وأول واحد يفضى هياخد أوردرك.'}</p><p class="price"><span>غسيل داخلي وخارجي</span><b>١٥٠ جنيه</b></p><button class="big" data-a="order">اطلب واشو</button>`;
    } else if (o.status === 'unpaid') {
      const p = k.payOf(o.id).find(p => p.status === 'processing' || p.status === 'review');
      if (p && p.status === 'processing') h = `<h2>صفحة البنك (تجريبية)</h2><p>هنا بتفتح صفحة شركة الدفع. بيانات البطاقة ما بتعدّيش على واشو أصلًا.</p><button class="big" data-a="bankok" data-p="${p.id}">الدفع نجح</button><div class="row"><button class="alt" data-a="bankno" data-p="${p.id}">البطاقة اترفضت</button><button class="alt" data-a="bankx" data-p="${p.id}">قفلت الصفحة</button></div>`;
      else if (p) h = `<h2>بنراجع التحويل</h2><p>رقم العملية: <b>${esc(p.ref)}</b></p><p>أول ما نتأكد إنه وصل، هندوّر لك على مندوب. التأكيد من غرفة التحكم.</p>`;
      else {
        const t = Washoo.METHODS[me.method].kind === 'transfer';
        h = `<h2>هتدفع إزاي؟</h2>${me.err ? `<p class="err" role="alert">${me.err}</p>` : ''}<div class="pay" role="radiogroup" aria-label="طريقة الدفع">${Object.entries(PAY).map(([m, [a, b]]) => `<label><input type="radio" name="pm" value="${m}" ${m === me.method ? 'checked' : ''}><span>${a}<small>${b}</small></span></label>`).join('')}</div>${t ? `<p>حوّل <b>١٥٠ جنيه</b> على حساب واشو، وبعدها اكتب رقم العملية. (الحساب لسه هيتحدد)</p><input class="field" id="ref" inputmode="numeric" placeholder="رقم العملية" aria-label="رقم العملية" value="${esc(me.ref)}">` : ''}<button class="big" data-a="pay">${me.method === 'cash' ? 'أكّد، وهدفع كاش' : t ? 'حوّلت، راجعوا' : 'ادفع ١٥٠ جنيه'}</button><button class="alt" data-a="cancel">إلغاء</button>`;
      }
    } else if (o.status === 'searching' || o.status === 'offered') h = `<h2>${o.status === 'offered' ? 'لقينا مندوب، مستنيين يقبل' : o.alerted ? 'كل المناديب مشغولين' : 'بندوّر على مندوب'}</h2><p>${o.alerted ? 'أوردرك محفوظ، وأول مندوب يفضى هيتعرض عليه.' : manual(o) && o.status === 'offered' ? 'الأوردر ظاهر دلوقتي عند المندوب. اقبله من شاشته عشان تكمّل التجربة.' : 'مش محتاج تعمل حاجة.'}</p><button class="alt" data-a="cancel">إلغاء الأوردر</button>`;
    else if (o.status === 'done') h = `<h2>عربيتك نضيفة.</h2>${o.stars ? `<p>شكرًا. تقييمك: ${ar(o.stars)} من ٥</p>` : `<p>الغسيل كان عامل إزاي؟ (٥ أحسن حاجة)</p><div class="row">${[1, 2, 3, 4, 5].map(s => `<button class="alt" data-a="rate" data-s="${s}">${ar(s)}</button>`).join('')}</div>`}<button class="big" data-a="again">أوردر جديد</button>`;
    else if (o.status === 'cancelled') h = `<h2>الأوردر اتلغى.</h2><p>${k.payOf(o.id).some(p => p.status === 'refund_due') ? 'فلوسك هترجعلك، والطلب ظاهر عند الإدارة.' : k.payOf(o.id).some(p => p.status === 'refunded') ? 'فلوسك رجعت.' : 'ما دفعتش حاجة.'}</p><button class="big" data-a="again">أوردر جديد</button>`;
    else {
      const c = C(o.courier), card = k.courierCard(o.id), m = Math.ceil(left(c) / 60), L = ['assigned', 'on_way', 'arrived', 'washing'];
      const t = c.silent ? 'النت ضعيف عند المندوب' : o.status === 'assigned' ? `${card.name} بيجهّز ويتحرك` : o.status === 'on_way' ? (m ? `${card.name} يوصل بعد ${ar(m)} دقيقة` : `${card.name} وصل عندك`) : o.status === 'arrived' ? `${card.name} عند العربية` : 'بنغسل عربيتك';
      h = `<h2>${t}</h2>${c.silent ? '<p>ده آخر مكان وصلنا منه. لو فضل قاطع، الأوردر هيروح لمندوب تاني لوحده.</p>' : ''}<ol class="steps">${L.map((s, i) => `<li class="${i <= L.indexOf(o.status) ? 'on' : ''}">${STEP[s]}</li>`).join('')}</ol><div class="card"><h3>${card.name}</h3><p>${card.phone}</p>${me.call ? '<p class="err">مكالمة تجريبية شغالة. في التطبيق الحقيقي هتتصل بجد.</p>' : ''}<div class="row"><button class="alt" data-a="call">${me.call ? 'اقفل المكالمة' : 'اتصل بالمندوب'}</button><button class="alt" data-a="support">كلّم الدعم</button></div></div>${o.status === 'washing' ? '' : '<button class="alt" data-a="cancel">إلغاء الأوردر</button>'}`;
    }
    return h;
  }
  function support() {
    const t = me.ticket && k.state.tickets.get(me.ticket), ST = { open: 'مستنية رد', answered: 'اترد عليك', closed: 'مقفولة' }, TY = { problem: 'مشكلة', idea: 'اقتراح', question: 'سؤال' };
    if (t) return `<button class="alt" data-a="tback">كل التذاكر</button><h2>تذكرة ${ar(t.id.slice(1))}</h2><p>${TY[t.type]}، ${ST[t.status]}</p><div class="msgs">${t.messages.map(m => `<p class="msg ${m.from === 'customer' ? 'me' : ''}">${esc(m.text)}</p>`).join('')}</div>${t.status === 'closed' ? '' : '<input class="field" id="tx" placeholder="اكتب رسالتك" aria-label="اكتب رسالتك"><button class="big" data-a="treply">ابعت</button>'}`;
    const all = [...k.state.tickets.values()].filter(t => t.customer === 'me');
    return `<button class="alt" data-a="sback">رجوع</button><h2>نقدر نساعدك في إيه؟</h2><div class="row" role="group" aria-label="النوع">${Object.entries(TY).map(([v, l]) => `<button class="alt" data-a="ttype" data-v="${v}" aria-pressed="${v === me.type}" style="${v === me.type ? 'background:#DFFF3D' : ''}">${l}</button>`).join('')}</div>${me.err ? `<p class="err" role="alert">${me.err}</p>` : ''}<textarea class="field" id="tx" placeholder="اكتب اللي حصل" aria-label="اكتب اللي حصل"></textarea><button class="big" data-a="topen">افتح تذكرة</button>${all.length ? `<h3>تذاكرك</h3><div class="row">${all.map(t => `<button class="alt" data-a="tsee" data-t="${t.id}">تذكرة ${ar(t.id.slice(1))}: ${ST[t.status]}</button>`).join('')}</div>` : ''}`;
  }

  /* ---- courier screen ---- */
  function courier() {
    const c = C(view), o = c.lock && O(c.lock), head = `<select id="pick" aria-label="اختار المندوب">${[...k.state.couriers.values()].map(x => `<option value="${x.id}" ${x.id === view ? 'selected' : ''}>${x.name}${x.lock ? ' (معاه أوردر)' : ''}</option>`).join('')}</select><label class="ck"><input type="checkbox" id="auto" ${auto ? 'checked' : ''}>خلّي المندوب يرد لوحده</label>`;
    if (c.dead) return head + '<h2>النت قاطع</h2><p>التطبيق هيكمّل لوحده أول ما النت يرجع.</p>';
    if (!o) return head + `<h2>${c.online ? 'مستني أوردر' : 'مش متاح'}</h2>${c.jobs ? `<p class="num">${ar(c.jobs)}</p><p>أوردرات خلصتها النهارده</p>` : '<p>لسه ما خلصتش أوردرات النهارده.</p>'}${c.online ? `<p class="muted">فاضي من ${ar(Math.floor((T - c.waitingSince) / 60))} دقيقة. كل ما تستنى أكتر، دورك بيقرّب.</p>` : ''}<button class="alt" data-c="${c.online ? 'off' : 'on'}">${c.online ? 'خد راحة' : 'ابدأ الشغل'}</button>`;
    const p = k.payOf(o.id).find(p => p.status === 'paid'), money = p ? 'مدفوع. ما تاخدش فلوس.' : 'كاش: ١٥٠ جنيه من العميل', man = manual(o);
    if (o.status === 'offered') return head + `<h2>أوردر جديد</h2><p class="num" id="count">${ar(Math.max(0, Math.ceil(o.offer.until - T)))}</p><p>العربية على بُعد ${ar(Math.max(1, Math.round(o.why.eta)))} دقيقة</p><p>${money}</p>${man ? '<button class="big" data-c="yes">اقبل الأوردر</button><button class="alt" data-c="no">مش هقدر</button><p class="muted">الرفض مش بينقص من دورك. لو ما رديتش، هيروح لغيرك.</p>' : '<p class="muted">بيرد لوحده</p>'}`;
    const B = { assigned: ['on_way', 'اتحركت'], on_way: ['arrived', 'وصلت'], arrived: ['washing', 'بدأت الغسيل'], washing: ['done', 'خلصت'] }[o.status], far = o.status === 'on_way' && !there(c);
    return head + `<h2>${o.status === 'on_way' ? (far ? `فاضل ${ar(Math.ceil(left(c) / 60))} دقيقة` : 'وصلت للعربية') : STEP[o.status]}</h2><div class="card"><p>أوردر ${ar(o.id.slice(1))}</p><p>${money}</p></div><p class="muted">مقفول على الأوردر ده. مفيش أوردر تاني هيجيلك غير لما تدوس «خلصت».</p>${man ? `${o.status === 'washing' && !p ? '<label class="ck"><input type="checkbox" id="cash">استلمت ١٥٠ جنيه كاش</label>' : ''}${me.cerr ? `<p class="card" role="alert">${me.cerr}</p>` : ''}<button class="big" data-c="step" data-to="${B[0]}" ${far ? 'disabled' : ''}>${B[1]}</button>` : '<p class="muted">شغال لوحده</p>'}`;
  }

  /* ---- control room ---- */
  let lastWhy = null;
  const mins = v => ar(v.toFixed(1)).replace('.', '٫');
  function control() {
    if (lastWhy) {
      const { o, list, why } = lastWhy, near = why.nearest;
      put($('why'), `<p class="say">أوردر ${ar(o.slice(1))} راح لـ${name(why.courier)}. ${why.courier === near.courier ? 'هو الأقرب والدور عليه.' : `${name(near.courier)} أقرب منه بـ${mins(why.eta - near.eta)} دقيقة، بس ${name(why.courier)} ${why.wait - near.wait > why.owed - near.owed ? `مستني من ${ar(Math.round(why.waited))} دقيقة` : 'نصيبه من الأوردرات أقل'}.`}</p><div class="scroll"><table><thead><tr><th>المندوب</th><th>المشوار (دقيقة)</th><th>فاضي من (دقيقة)</th><th>تعويض الانتظار</th><th>تعويض النصيب</th><th>الترتيب</th></tr></thead><tbody>${list.slice(0, 5).map((r, i) => `<tr class="${i ? '' : 'win'}"><td>${name(r.courier)}</td><td>${mins(r.eta)}</td><td>${ar(Math.round(r.waited))}</td><td>${mins(r.wait)}</td><td dir="ltr" style="text-align:right">${mins(r.owed)}</td><td>${r.tooFar ? 'بعيد زيادة' : ar(i + 1)}</td></tr>`).join('')}</tbody></table></div>`);
    } else put($('why'), '<p>أول أوردر جاي حالًا.</p>');
    const cs = [...k.state.couriers.values()], mx = Math.max(1, ...cs.map(c => c.jobs));
    put($('team'), `<table><thead><tr><th>المندوب</th><th>الحالة</th><th>خلّص</th><th style="width:34%"></th></tr></thead><tbody>${cs.map(c => `<tr><td>${c.name}</td><td>${!c.online ? 'راحة' : c.dead ? 'النت قاطع' : c.lock ? 'مقفول على ' + ar(c.lock.slice(1)) : 'فاضي'}</td><td>${c.jobs ? ar(c.jobs) : 'لسه'}</td><td><div class="bar" style="width:${c.jobs / mx * 100}%"></div></td></tr>`).join('')}</tbody></table>`);
    const ps = [...k.state.payments.values()], A = [];
    ps.filter(p => p.status === 'review').forEach(p => A.push(`<div class="card"><p><b>${PAY[p.method][0]}</b>: ١٥٠ جنيه، رقم العملية ${esc(p.ref)}</p><div class="row"><button class="alt" data-k="in" data-p="${p.id}">وصل</button><button class="alt" data-k="miss" data-p="${p.id}">ما وصلش</button></div></div>`));
    ps.filter(p => p.status === 'refund_due').forEach(p => A.push(`<div class="card"><p>فلوس لازم ترجع لعميل: ١٥٠ جنيه، أوردر ${ar(p.order.slice(1))}</p><div class="row"><button class="alt" data-k="back" data-p="${p.id}">رجّعتها</button></div></div>`));
    ps.filter(p => p.status === 'mismatch').forEach(p => A.push(`<div class="card"><p>مبلغ مش مطابق في أوردر ${ar(p.order.slice(1))}. راجعه مع شركة الدفع.</p></div>`));
    k.state.tickets.forEach(t => { if (t.status === 'open') A.push(`<div class="card"><p>تذكرة ${ar(t.id.slice(1))}: ${esc(t.messages[t.messages.length - 1].text)}</p><input class="field" id="r${t.id}" placeholder="اكتب الرد" aria-label="اكتب الرد"><div class="row"><button class="alt" data-k="ans" data-t="${t.id}">ابعت الرد</button><button class="alt" data-k="close" data-t="${t.id}">اقفلها</button></div></div>`); });
    put($('todo'), A.join('') || '<p class="muted">مفيش حاجة مستنياك.</p>');
    const E = { order_placed: 'أوردر جديد', searching: 'بندوّر على مندوب', offered: 'اتعرض على', assigned: 'قبله', on_way: 'اتحرك', arrived: 'وصل', washing: 'بدأ الغسيل', done: 'خلص', declined: 'اعتذر', missed: 'ما ردش، راح لغيره', taken_back: 'النت فضل قاطع، الأوردر اتسحب منه', signal_lost: 'النت قطع عند', signal_back: 'النت رجع عند', cancelled: 'الأوردر اتلغى', no_courier: 'كله مشغول، الأوردر مستني دوره', payment_due: 'هيدفع كاش', payment_review: 'تحويل مستني مراجعة', payment_processing: 'فتح صفحة الدفع', payment_paid: 'الفلوس وصلت', payment_failed: 'الدفع فشل', payment_expired: 'صفحة الدفع اتقفلت', payment_mismatch: 'مبلغ مش مطابق، وقفناه', payment_replaced: 'غيّر طريقة الدفع', transfer_missing: 'التحويل ما وصلش', refund_due: 'لازم نرجّع الفلوس', refunded: 'الفلوس رجعت', ticket_open: 'تذكرة جديدة', ticket_reply: 'رد على تذكرة', ticket_closed: 'تذكرة اتقفلت', rated: 'تقييم جديد' };
    put($('log'), k.state.log.filter(e => E[e.type]).slice(-40).reverse().map(e => `<li><time>${hm(e.at)}</time><span>${e.order ? `أوردر ${ar(e.order.slice(1))}: ` : ''}${E[e.type]}${e.courier ? ` ${name(e.courier)}` : ''}</span></li>`).join(''));
  }
  const hm = t => ar(`${(Math.floor(t / 3600) + 11) % 12 + 1}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}`) + (t % 86400 < 43200 ? ' ص' : ' م');

  /* ---- maps ---- */
  const cam = { m1: null, m2: null };
  function draw(id, dark, pts, paint) {
    const cv = $(id), w = cv.clientWidth, h = cv.clientHeight; if (!w) return; const q = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * q) || cv.height !== Math.round(h * q)) { cv.width = Math.round(w * q); cv.height = Math.round(h * q); cam[id] = null; }
    const x0 = Math.min(...pts.map(p => p.x)), x1 = Math.max(...pts.map(p => p.x)), y0 = Math.min(...pts.map(p => p.y)), y1 = Math.max(...pts.map(p => p.y));
    const s = Math.min(.42, (w - 80) / Math.max(1, x1 - x0), (h - 80) / Math.max(1, y1 - y0)), goal = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, s }, v = cam[id] || (cam[id] = goal), f = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : .08;
    v.x += (goal.x - v.x) * f; v.y += (goal.y - v.y) * f; v.s += (goal.s - v.s) * f;
    const c = cv.getContext('2d'); c.setTransform(q, 0, 0, q, 0, 0); c.fillStyle = dark ? '#111' : '#F3F4EC'; c.fillRect(0, 0, w, h);
    const P = p => [(p.x - v.x) * v.s + w / 2, (p.y - v.y) * v.s + h / 2]; c.lineCap = c.lineJoin = 'round';
    for (const big of [false, true]) { c.beginPath(); for (const e of g.edges) if (e.big === big) { c.moveTo(...P(g.nodes[e.a])); c.lineTo(...P(g.nodes[e.b])); } c.strokeStyle = dark ? (big ? '#5a5c52' : '#33342e') : (big ? '#b9bbae' : '#d9dacf'); c.lineWidth = Math.max(big ? 4 : 2, v.s * (big ? 42 : 24)); c.stroke(); }
    c.font = '600 14px "Readex Pro",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; paint(c, P);
    c.textAlign = 'left'; c.font = '400 13px "Readex Pro",sans-serif'; c.fillStyle = dark ? '#b9bbae' : '#5b5d52'; c.fillText('خريطة تجريبية', 12 + c.measureText('خريطة تجريبية').width * 0, h - 14);
  }
  const pin = (c, [x, y], a, b) => { c.fillStyle = a; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 13, y - 20); c.lineTo(x - 13, y - 42); c.lineTo(x + 13, y - 42); c.lineTo(x + 13, y - 20); c.fill(); c.fillStyle = b; c.fillRect(x - 5, y - 35, 10, 10); };
  function rider(c, [x, y], t, fill, ink, edge) { const w = c.measureText(t).width + 18; c.fillStyle = edge; c.fillRect(x - w / 2 - 2, y - 15, w + 4, 30); c.fillStyle = fill; c.fillRect(x - w / 2, y - 13, w, 26); c.fillStyle = ink; c.fillText(t, x, y + 1); }
  function route(c, P, r, col, from) { const i = r.cum.findIndex(v => v > T - r.t0); if (i < 0) return; c.beginPath(); c.moveTo(...P(from)); for (const n of r.path.slice(i)) c.lineTo(...P(g.nodes[n])); c.strokeStyle = col; c.lineWidth = 5; c.stroke(); }
  function maps() {
    const o = mine(), at = g.nodes[o ? o.place : me.node], c = o && o.courier && o.status !== 'offered' && o.status !== 'done' ? C(o.courier) : null;
    const near = [...k.state.couriers.values()].filter(c => c.online && !c.lock && !c.dead), pts = c ? [at, where(c)] : [{ x: at.x - 650, y: at.y - 450 }, { x: at.x + 650, y: at.y + 450 }];
    draw('m1', false, pts, (x, P) => { if (c && c.route) route(x, P, c.route, '#111', where(c)); if (!o || o.status === 'searching') near.forEach(r => { const [a, b] = P(where(r)); x.fillStyle = '#111'; x.fillRect(a - 8, b - 8, 16, 16); x.fillStyle = '#DFFF3D'; x.fillRect(a - 4, b - 4, 8, 8); }); pin(x, P(at), '#111', '#DFFF3D'); if (c && o.status !== 'arrived' && o.status !== 'washing') rider(x, P(where(c)), c.name, '#DFFF3D', '#111', '#111'); });
    draw('m2', true, [{ x: 0, y: 0 }, { x: g.width, y: g.height }], (x, P) => {
      const live = [...k.state.orders.values()].filter(o => !['done', 'cancelled', 'unpaid'].includes(o.status));
      k.state.couriers.forEach(c => { if (c.route) route(x, P, c.route, '#DFFF3D', where(c)); });
      live.forEach(o => { const [a, b] = P(g.nodes[o.place]); x.fillStyle = '#fff'; x.fillRect(a - 6, b - 6, 12, 12); });
      k.state.couriers.forEach(c => { if (c.online) rider(x, P(where(c)), c.name + (c.dead ? ' ×' : ''), c.lock ? '#DFFF3D' : '#111', c.lock ? '#111' : '#DFFF3D', '#DFFF3D'); });
    });
  }

  /* ---- input ---- */
  /* the second half of a double tap must not land on whatever the first half just opened */
  let swapped = 0; const guard = e => { if (performance.now() - swapped < 350) { e.preventDefault(); e.stopPropagation(); } };
  ['v1', 'v2'].forEach(i => $(i).addEventListener('click', guard, true));
  const val = i => { const e = $(i); return e ? e.value : ''; };
  const ERR = { NO_REF: 'اكتب رقم العملية الأول.', REF_USED: 'رقم العملية ده اتستخدم قبل كده.', EMPTY: 'اكتب رسالتك الأول.' };
  $('cu').addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, o = mine(); me.err = '';
    if (a === 'order') { me.order = k.placeOrder({ key: me.key, customer: 'me', place: me.node, price: 150 }, T).order.id; }
    else if (a === 'pay') { me.ref = val('ref'); const r = k.pay({ key: me.order + '-' + k.payOf(me.order).length, order: me.order, method: me.method, ref: me.ref }, T); if (!r.ok) me.err = ERR[r.code] || 'حصلت مشكلة. جرّب تاني.'; else me.ref = ''; }
    else if (a === 'bankok') k.gateway({ event: 'ok' + b.dataset.p, payment: b.dataset.p, result: 'success', amount: 150 }, T);
    else if (a === 'bankno') { k.gateway({ event: 'no' + b.dataset.p, payment: b.dataset.p, result: 'failed', amount: 150 }, T); me.err = 'البطاقة اترفضت وما اتخصمش حاجة. جرّب طريقة تانية.'; }
    else if (a === 'bankx') k.abandon(b.dataset.p, T);
    else if (a === 'cancel') { k.cancel(me.order, 'customer', T); me.call = false; }
    else if (a === 'rate') k.rate(me.order, +b.dataset.s, T);
    else if (a === 'again') { me.order = null; me.key = 'me' + (++n); me.call = false; }
    else if (a === 'call') me.call = !me.call;
    else if (a === 'support') { me.screen = 'support'; me.ticket = null; }
    else if (a === 'sback') me.screen = 'book';
    else if (a === 'tback') me.ticket = null;
    else if (a === 'tsee') me.ticket = b.dataset.t;
    else if (a === 'ttype') { const t = val('tx'); me.type = b.dataset.v; paint(); $('tx').value = t; return; }
    else if (a === 'topen') { const r = k.openTicket({ key: 't' + k.state.tickets.size, customer: 'me', type: me.type, order: me.order, text: val('tx') }, T); if (r.ok) me.ticket = r.ticket.id; else me.err = ERR[r.code]; }
    else if (a === 'treply') { if (k.reply(me.ticket, 'customer', val('tx'), T).ok) $('tx').value = ''; }
    paint();
  });
  $('v1').addEventListener('change', e => { if (e.target.name === 'pm') { me.method = e.target.value; me.err = ''; paint(); swapped = 0; const r = document.querySelector('[name=pm]:checked'); if (r) r.focus(); } });
  $('m1').addEventListener('click', e => { if (mine() || me.screen !== 'book') return; const r = e.currentTarget.getBoundingClientRect(), v = cam.m1; me.node = R.nearest((e.clientX - r.left - r.width / 2) / v.s + v.x, (e.clientY - r.top - r.height / 2) / v.s + v.y); paint(); });
  $('co').addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return; const a = b.dataset.c, c = C(view), o = c.lock && O(c.lock); me.cerr = '';
    if (a === 'on' || a === 'off') k.setOnline(view, a === 'on', T);
    else if (a === 'yes' || a === 'no') { k.answer(view, o.id, a === 'yes', T); if (a === 'no') follow = true; }
    else if (a === 'step') { const to = b.dataset.to; if (to === 'arrived') arrive(c, o); else { const r = k.advance(view, o.id, to, { cashCollected: !!($('cash') && $('cash').checked) }, T); if (r.ok && to === 'on_way' && !r.repeated) depart(c, o); if (r.code === 'COLLECT_CASH') me.cerr = 'علّم إنك استلمت الكاش الأول.'; } }
    paint();
  });
  $('co').addEventListener('change', e => { if (e.target.id === 'pick') { view = e.target.value; follow = false; } if (e.target.id === 'auto') auto = e.target.checked; if (e.target.id !== 'cash') paint(); });
  $('todo').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const { k: a, p, t } = b.dataset; if (a === 'in') k.reviewTransfer(p, true, T); if (a === 'miss') { k.reviewTransfer(p, false, T); if (mine() && k.state.payments.get(p).order === me.order) me.err = 'التحويل ما وصلش عندنا. راجع رقم العملية أو اختار طريقة تانية.'; } if (a === 'back') k.refunded(p, T); if (a === 'ans') k.reply(t, 'staff', val('r' + t), T); if (a === 'close') k.closeTicket(t, T); paint(); });
  $('lab').addEventListener('click', e => {
    const f = (e.target.closest('[data-f]') || { dataset: {} }).dataset.f; if (!f) return; let s = '';
    const online = (o, key, m = 'card') => k.pay({ key, order: o.id, method: m }, T).payment, ok = (p, ev, amount = 150) => k.gateway({ event: ev, payment: p.id, result: 'success', amount }, T), id = 'f' + (++n);
    if (f === 'tap') { const o = newOrder(); let p; for (let i = 0; i < 10; i++) p = online(o, id + i); ok(p, id); s = `١٠ ضغطات، واتسجل ${ar(k.payOf(o.id).length)} دفعة بس.`; }
    if (f === 'bank') { const o = newOrder(), p = online(o, id); ok(p, id); const r = ok(p, id); s = r.repeated ? 'الرد التاني اتعرف إنه مكرر واتجاهلناه. الأوردر مدفوع مرة واحدة.' : 'خطأ: الرد اتحسب مرتين.'; }
    if (f === 'amount') { const o = newOrder(), p = online(o, id), r = ok(p, id, 15); s = r.code === 'AMOUNT_MISMATCH' ? 'البنك قال ١٥ جنيه والمفروض ١٥٠. الأوردر وقف وراح لـ«محتاج قرار منك».' : 'خطأ: المبلغ عدّى.'; }
    if (f === 'late') { const o = newOrder(), p = online(o, id); k.abandon(p.id, T); const q = online(o, id + 'b', 'applepay'); ok(q, id + 'b'); ok(p, id); s = `الدفعة الأولى وصلت متأخر، فاتحولت لـ${p.status === 'refund_due' ? '«لازم ترجع للعميل»' : p.status}. الأوردر ماشي عادي.`; }
    if (f === 'ten') { for (let i = 0; i < 10; i++) newOrder('cash'); k.tick(T); const bad = k.check(); const w = [...k.state.orders.values()].filter(o => o.status === 'searching').length; s = bad.length ? 'خطأ: ' + bad[0] : `مفيش مندوب معاه أوردرين. ${ar(w)} أوردر مستنيين دورهم بالترتيب.`; }
    if (f === 'net') { const o = [...k.state.orders.values()].find(o => o.status === 'on_way' && !C(o.courier).dead); if (!o) s = 'مفيش مندوب في الطريق دلوقتي. استنى شوية وجرّب تاني.'; else { const c = C(o.courier); c.deadAt = T; c.dead = T + 700; s = `النت قطع عند ${c.name}. لو فضل قاطع ٥ دقايق، أوردر ${ar(o.id.slice(1))} هيروح لغيره لوحده. تابع السجل.`; } }
    if (f === 'mute') { muteNext = true; newOrder('cash'); s = 'أول مندوب يتعرض عليه مش هيرد. بعد ٣٠ ثانية الأوردر هيروح للي بعده. تابع السجل.'; }
    if (f === 'refund') { const o = newOrder(), p = online(o, id); ok(p, id); k.cancel(o.id, 'customer', T); s = p.status === 'refund_due' ? 'الأوردر اتلغى، والمبلغ ظهر في «محتاج قرار منك» لحد ما يرجع.' : 'خطأ: الفلوس ما اتسجلتش.'; }
    $('labout').textContent = s; paint();
  });
  $('cmp').addEventListener('click', () => { const b = $('cmp'); b.disabled = true; $('cmpout').innerHTML = '<p>بيحسب…</p>'; setTimeout(() => { const r = WashooSim.compare(20), row = (t, x) => `<tr class="${t[1] ? 'win' : ''}"><td>${t[0]}</td><td>${mins(x.min)}</td><td>${mins(x.max)}</td><td>${mins(x.wait)}</td></tr>`; $('cmpout').innerHTML = `<table><thead><tr><th>الطريقة</th><th>أقل مندوب خد</th><th>أكتر مندوب خد</th><th>انتظار العميل (دقيقة)</th></tr></thead><tbody>${row(['الأقرب بس'], r.nearest)}${row(['العادل', 1], r.fair)}</tbody></table>`; b.disabled = false; }, 60); });
  $('speed').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { speed = +b.dataset.v;[...$('speed').children].forEach(x => x.setAttribute('aria-pressed', x === b)); } });
  $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;[...$('tabs').children].forEach(x => x.setAttribute('aria-pressed', x === b)); ['cu', 'co', 'ct'].forEach(i => $(i).classList.toggle('on', i === b.dataset.t)); scrollTo(0, 0); });

  /* ---- loop ---- */
  const typing = el => el.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && document.activeElement.type !== 'radio' && document.activeElement.type !== 'checkbox';
  function paint(soft) {
    const o = mine(); if (follow && o && o.courier) view = o.courier; if (o && o.status === 'done') follow = true;
    const a = $('v1')._h, b = $('v2')._h; if (!soft || !typing($('v1'))) put($('v1'), customer());
    if (!soft || !(typing($('v2')) || ($('cash') && $('cash').checked))) put($('v2'), courier());
    if (!soft && (a !== $('v1')._h || b !== $('v2')._h)) swapped = performance.now();
    const last = [...k.state.log].reverse().find(e => e.type === 'offered'); if (last && O(last.order).offer && O(last.order).courier) { const w = O(last.order); lastWhy = { o: w.id, list: w.offer.ranking, why: w.why }; }
    if (!soft || !typing($('todo'))) control();
    const tab = (t, base, mark) => { const b = document.querySelector(`[data-t=${t}]`), x = base + (mark ? ` (${mark})` : ''); if (b.textContent !== x) b.textContent = x; };
    tab('co', 'المندوب', o && o.courier && manual(o) && o.status !== 'done' ? 'دورك' : ''); tab('ct', 'التحكم', $('todo').querySelector('.card') ? 'قرار' : '');
    $('clock').textContent = hm(T);
  }
  let prev = 0, slow = 0;
  function frame(t) {
    const dt = Math.min(.1, (t - prev) / 1000 || 0); prev = t; const o = mine(), wait = o && o.status === 'offered' && manual(o);
    T += dt * (wait ? Math.min(1, speed) : speed); world(); maps(); if (t - slow > 250) { slow = t; paint(true); } requestAnimationFrame(frame);
  }
  window.WashooDemo = { k, me, get T() { return T; }, skip(s) { for (let i = 0; i < s; i += 5) { T += 5; world(); } paint(); } };
  WashooDemo.skip(1500); requestAnimationFrame(frame);
})();
