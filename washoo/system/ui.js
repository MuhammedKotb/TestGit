(() => {
  const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const ar = s => String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]), put = (el, html) => {
    if (el._h === html) return; const f = el.contains(document.activeElement) && document.activeElement.id, at = el.scrollTop; el._h = html; el.innerHTML = html; el.scrollTop = at;
    el.querySelectorAll('[data-d]').forEach(i => { i.value = ({ ref: me.ref, tx: me.tx, name: me.login.name, phone: me.login.phone, to: me.login.to, code: me.login.typed })[i.dataset.d] ?? me.d[i.dataset.d] ?? ''; });
    if (f && $(f)) $(f).focus({ preventScroll: true });
  };
  const g = WashooMap.build(), R = WashooMap.router(g), rnd = n => Math.floor(Math.random() * n);
  const PAY = { instapay: ['إنستاباي', 'تحوّل وتكتب رقم العملية'], vfcash: ['فودافون كاش', 'تحوّل وتكتب رقم العملية'], cash: ['كاش', 'للمندوب بعد الغسيل'], card: ['بطاقة بنكية', 'فيزا أو ماستركارد أو ميزة'], applepay: ['Apple Pay', 'من الآيفون'], wallet: ['محفظة تانية', 'أورنج أو اتصالات أو وي'], fawry: ['فوري', 'كود وتدفعه من أي فرع'] };
  const STEP = { assigned: 'اتقبل', on_way: 'في الطريق', arrived: 'وصل', washing: 'بيغسل', done: 'خلص' };
  const START = 10 * 3600; let T = START, speed = 20, auto = false, view = 'C0', follow = true;
  const k = Washoo.create({ catalog: WashooCatalog, config: { requireLogin: true }, eta: (c, o) => R.minutes(c.node, o.place) });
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
  const draft = () => ({ service: '', addons: [], size: 'sedan', car: '', zone: (k.state.catalog.zones.find(z => z.on) || {}).id, place: R.nearest(2300, 1500), address: '', notes: '', label: '', access: null, at: null });
  const me = { screen: 'book', step: 'service', day: 0, d: draft(), uid: null, login: {}, key: 'me1', order: null, method: 'instapay', ref: '', err: '', ticket: null, type: 'problem', tx: '', ab: '4', why: '0' }; let n = 1;
  const acc = () => k.state.customers.get(me.uid) || null, who = () => me.uid || 'guest';
  const mine = () => me.order && O(me.order);
  const manual = o => o.id === me.order && !auto;

  /* ---- time ---- */
  let nextOrder = T + 120, wash = new Map(), muteNext = false;
  function world() {
    if (T > nextOrder) { nextOrder = T + 300 + rnd(700); if (k.openNow()) { const s = rnd(4) ? [] : k.slots(rnd(2)).filter(x => x.left > 1); newOrder('cash', undefined, s.length ? s[rnd(s.length)].at : null); } }
    for (const c of k.state.couriers.values()) { if (c.dead && c.dead <= T) { c.dead = 0; if (c.route) c.route.t0 += T - c.deadAt; } if (!c.dead) k.ping(c.id, T); if (c.route && (c.lock !== c.route.order)) { const p = where(c); c.node = R.nearest(p.x, p.y); c.route = null; } }
    k.tick(T);
    for (const o of k.state.orders.values()) {
      if (!o.courier || o.status === 'done') continue; const c = C(o.courier); if (c.dead) continue;
      if (o.status === 'offered' && muteNext && !manual(o)) { muteNext = false; o.mute = c.id; }
      if (manual(o)) continue;
      if (o.status === 'offered' && o.mute !== c.id && T > o.offer.until - 24) k.answer(c.id, o.id, true, T);
      if (o.status === 'assigned') { k.advance(c.id, o.id, 'on_way', {}, T); depart(c, o); }
      else if (o.status === 'on_way' && there(c)) { arrive(c, o); k.advance(c.id, o.id, 'washing', {}, T); wash.set(o.id, T + (o.id === me.order ? 300 : 1800 + rnd(1500))); }
      else if (o.status === 'washing' && T >= (wash.get(o.id) || 0)) { o.checks.forEach((x, i) => x.state || k.mark(c.id, o.id, i, 'ok', T)); k.advance(c.id, o.id, 'done', { cashCollected: true }, T); }
    }
  }
  const arrive = (c, o) => { k.advance(c.id, o.id, 'arrived', {}, T); c.node = o.place; c.route = null; };
  const CARS = ['لانسر أسود', 'إلنترا فضي', 'فيرنا أبيض', 'كورولا رمادي', 'تيجو أزرق'];
  const newOrder = (method, place = rnd(g.nodes.length), at = null) => {
    const sv = k.state.catalog.services.find(s => s.on) ? k.state.catalog.services.find(s => s.on).id : null, z = k.state.catalog.zones.find(z => z.on); if (!sv || !z) return null;
    const o = k.book({ key: 'x' + (++n), customer: 'عميل تجريبي ' + ar(n), staff: true, service: sv, size: 'sedan', car: CARS[n % 5], zone: z.id, place, address: 'عنوان تجريبي ' + ar(n), access: 'me', at }, T).order;
    if (o && method) k.pay({ key: 'xp' + n, order: o.id, method }, T); return o;
  };

  /* ---- customer screen ---- */
  const cat = k.state.catalog, egp = n => `${ar(n).replace('-', '−')} جنيه`, hhmm = t => hm(t).replace(/ [صم]$/, '');
  const dayName = at => { const d = Math.floor(at / 86400) - Math.floor(T / 86400); return ['النهارده', 'بكرة', 'بعد بكرة'][d] || (d < 0 ? 'يوم سابق' : `بعد ${ar(d)} أيام`); };
  const win = o => o.at === null ? 'أقرب وقت' : `${dayName(o.at)}، من ${hm(o.at)} لـ ${hm(o.at + 7200)}`;
  const sel = () => cat.services.find(s => s.id === me.d.service && s.on), on = a => a.filter(x => x.on), q = () => k.quote(me.d);
  const radio = (name, v, cur, label, small = '') => `<label><input type="radio" id="${name}-${v}" name="${name}" value="${v}" ${v === cur ? 'checked' : ''}><span>${label}${small ? `<small>${small}</small>` : ''}</span></label>`;
  const head = (n, t) => `<div class="row tight"><button class="alt" data-a="back">رجوع</button><p class="muted">خطوة ${ar(n)} من ٤</p></div><h2>${t}</h2>`;
  const warn = () => me.err ? `<p class="err" role="alert">${me.err}</p>` : '';
  const access = { me: 'هكون موجود وأفتحها', other: 'حد تاني هيفتحها' };
  const field = (id, label, ph, extra = '') => `<label class="lb" for="${id}">${label}</label><input class="field" id="${id}" data-d="${id}" placeholder="${ph}" ${extra}>`;
  const bill = (lines, total) => `<table class="bill"><tbody>${lines.map(l => `<tr><td>${esc(l.name)}</td><td>${egp(l.amount)}</td></tr>`).join('')}<tr class="sum"><td>المطلوب منك</td><td>${egp(total)}</td></tr></tbody></table>`;
  const facts = o => [['الخدمة', esc(o.serviceName)], ['العربية', `${esc(o.car)}، ${cat.sizes.find(z => z.id === o.size).name}`], ['المكان', esc(o.address) + (o.notes ? `<br>${esc(o.notes)}` : '')], ...(o.access ? [['العربية تتفتح', access[o.access]]] : []), ['الميعاد', win(o)]];
  const dl = rows => `<dl>${rows.map(([a, b, go]) => `<div><dt>${a}</dt><dd>${b}</dd>${go ? `<button class="link" data-a="go" data-v="${go}">غيّر</button>` : ''}</div>`).join('')}</dl>`;
  const payOptions = () => `<div class="pay" role="radiogroup" aria-label="طريقة الدفع">${Object.entries(PAY).map(([m, [a, b]]) => radio('pm', m, me.method, a, b)).join('')}</div>`;
  const ticketButton = '<button class="alt" data-a="support">كلّم الدعم</button>';

  function stepService() {
    const list = on(cat.services), s = sel() || list[0];
    if (!s) return '<h2>الحجز واقف دلوقتي.</h2><p>مفيش خدمة متاحة في الوقت ده. جرّب بعدين، أو كلّم الدعم.</p>';
    me.d.service = s.id; const adds = on(cat.addons), p = q(), zones = on(cat.zones), busy = k.rank({ place: me.d.place, passed: [] }).length;
    return `<h2>${list.length > 1 ? 'اختار الخدمة' : s.name}</h2>${list.length > 1 ? `<div class="pay">${list.map(x => radio('sv', x.id, s.id, x.name, `${egp(x.price)}، حوالي ${ar(x.minutes)} دقيقة`)).join('')}</div>` : ''}
      <p>${zones.length ? `بنيجي لعربيتك في البيت أو الشغل في ${zones.map(z => z.name).join(' و')}. الغسيل بياخد حوالي ${ar(s.minutes)} دقيقة.` : 'الخدمة واقفة في كل المناطق دلوقتي.'}${zones.length && busy ? ` ${ar(busy)} مناديب فاضيين حالًا.` : ''}</p>
      <h3>هتاخد إيه</h3><ul class="ticks">${s.includes.map(x => `<li>${x}</li>`).join('')}</ul><p class="muted">مش داخل في السعر: ${s.excludes.join('، ')}.</p>
      ${adds.length ? `<h3>تحب تزوّد؟</h3><div class="pay">${adds.map(a => `<label><input type="checkbox" id="ad-${a.id}" name="ad" value="${a.id}" ${me.d.addons.includes(a.id) ? 'checked' : ''}><span>${a.name}<small>${egp(a.price)}</small></span></label>`).join('')}</div>` : ''}
      <h3>عربيتك</h3>${chips('car', acc() ? acc().cars.map(c => c.car) : [])}<div class="pick" role="radiogroup" aria-label="حجم العربية">${cat.sizes.map(z => radio('sz', z.id, me.d.size, z.name, z.extra ? `+ ${egp(z.extra)}` : '')).join('')}</div>${field('car', 'النوع واللون', 'مثلًا: إلنترا فضي')}
      ${warn()}<p class="price"><span>السعر</span><b>${egp(p.total || s.price)}</b></p><button class="big" data-a="next" ${zones.length ? '' : 'disabled'}>كمّل: المكان</button>`;
  }
  const chips = (kind, list) => list.length ? `<div class="row chips">${list.map((t, i) => `<button class="alt" data-a="use${kind}" data-i="${i}">${esc(t)}</button>`).join('')}</div>` : '';
  function stepPlace(edit) {
    const zones = on(cat.zones), places = acc() ? acc().places.map(p => p.label || p.address) : [];
    return `${edit ? '<h2>تغيير المكان</h2>' : head(2, 'العربية فين؟')}<p>دوس على الخريطة وحط العلامة عند عربيتك، واكتب العنوان.</p>${chips('place', places)}
      ${zones.length > 1 ? `<div class="pick">${zones.map(z => radio('zn', z.id, me.d.zone, z.name)).join('')}</div>` : `<p class="muted">بنغطي ${zones.map(z => z.name).join('')} بس دلوقتي.</p>`}
      ${field('address', 'العنوان', 'الشارع ورقم العمارة')}${field('notes', 'حاجة تسهّل الوصول (اختياري)', 'البوابة، الجراج، أو علامة قريبة')}
      ${edit ? '' : `${field('label', 'اسم للمكان ده (اختياري)', 'البيت، الشغل')}${sel() && sel().inside ? `<h3>مين هيفتح العربية؟</h3><div class="pay">${Object.entries(access).map(([v, l]) => radio('ac', v, me.d.access, l)).join('')}</div>` : ''}`}
      ${warn()}<button class="big" data-a="${edit ? 'saveplace' : 'next'}">${edit ? 'احفظ المكان' : 'كمّل: الميعاد'}</button>${edit ? '<button class="alt" data-a="noedit">سيبه زي ما هو</button>' : ''}`;
  }
  function stepTime(edit) {
    const list = k.slots(me.day), e = k.rank({ place: me.d.place, passed: [] }), now = k.openNow();
    return `${edit ? '<h2>تغيير الميعاد</h2>' : head(3, 'نيجي إمتى؟')}${edit ? '' : `<div class="pay">${now ? radio('at', 'now', me.d.at === null ? 'now' : '', 'أقرب وقت', e.length ? `أقرب مندوب على بُعد حوالي ${ar(Math.max(1, Math.round(Math.min(...e.map(r => r.eta)))))} دقيقة` : 'كله مشغول دلوقتي، وهتاخد أول واحد يفضى') : '<p class="muted">الحجز الفوري من ١٠ الصبح لـ ٨ بالليل. احجز ميعاد:</p>'}</div>`}
      <div class="pick" role="group" aria-label="اليوم">${[0, 1, 2].map(d => `<button class="alt" data-a="day" data-v="${d}" aria-pressed="${d === me.day}">${['النهارده', 'بكرة', 'بعد بكرة'][d]}</button>`).join('')}</div>
      <div class="pay">${list.filter(s => !s.past).map(s => s.left || (me.edit && mine().at === s.at) ? radio('at', s.at, me.d.at, `من ${hm(s.at)} لـ ${hm(s.until)}`, s.left === 1 ? 'مكان واحد فاضل' : '') : `<p class="full">من ${hm(s.at)} لـ ${hm(s.until)}<small>اتملى</small></p>`).join('') || '<p>مواعيد اليوم ده خلصت. اختار يوم تاني.</p>'}</div>
      <p class="muted">المندوب بيوصلك جوه الساعتين دول. لو هيتأخر، هتعرف قبلها.</p>${warn()}<button class="big" data-a="${edit ? 'savetime' : 'next'}">${edit ? 'احفظ الميعاد' : 'راجع الطلب'}</button>${edit ? '<button class="alt" data-a="noedit">سيبه زي ما هو</button>' : ''}`;
  }
  function stepReview() {
    const p = q(), f = facts({ ...me.d, serviceName: sel() ? sel().name : '', access: sel() && sel().inside ? me.d.access : null }).map((r, i) => [...r, ['service', 'service', 'place', 'place', 'time'][r[0] === 'الميعاد' ? 4 : i]]);
    return `${head(4, 'راجع طلبك')}${dl(f)}${p.ok ? bill(p.lines, p.total) : ''}<h3>هتدفع إزاي؟</h3>${payOptions()}<p class="muted">تغيّر الميعاد أو المكان ببلاش لحد ما المندوب يتحرك، وتلغي ببلاش لحد ما الغسيل يبدأ.</p>${warn()}<button class="big" data-a="confirm">${acc() ? `أكّد الطلب، ${egp(p.total || 0)}` : 'كمّل برقمك'}</button>`;
  }
  /* ---- login: a code, then a name. Asked for only when it is needed ---- */
  function login() {
    const L = me.login, c = acc(), back = '<button class="alt" data-a="lback">رجوع</button>';
    if (c && (!c.name || !c.phone)) return `<h2>نناديك بإيه؟</h2>${field('name', 'اسمك', 'الاسم', 'autocomplete="name"')}${c.verified === c.phone ? '' : field('phone', 'رقم موبايلك', 'عشان المندوب يعرف يوصلك', 'inputmode="tel" autocomplete="tel"')}<label class="ck"><input type="checkbox" id="mk" ${me.mk ? 'checked' : ''}>ابعتولي عروض واشو (اختياري)</label><p class="muted">بنستخدم بياناتك عشان ننفّذ طلبك بس. العروض مش هتوصلك غير لو علّمت هنا، وتقدر تلغيها من حسابك.</p>${warn()}<button class="big" data-a="profile">كمّل</button>`;
    if (L.target) return `${back}<h2>اكتب الكود</h2><p>الكود من ٦ أرقام لـ <bdi dir="ltr">${esc(L.target)}</bdi>، وصالح ٥ دقايق.</p><p class="card">كود تجريبي: <b>${ar(L.code)}</b><br>الرسايل لسه مش متوصلة، فالكود ظاهر هنا بدل ما يتبعتلك.</p>${field('code', 'الكود', '٦ أرقام', 'inputmode="numeric" autocomplete="one-time-code" maxlength="6"')}${warn()}<button class="big" data-a="verify">ادخل</button><button class="alt" data-a="resend">ابعت كود جديد</button>`;
    return `${back}<h2>ادخل برقمك</h2><p>من غير كلمة سر. هنديك كود وتكمّل على طول.</p>${field('to', 'موبايلك أو إيميلك', '01xxxxxxxxx', 'autocomplete="username"')}${warn()}<button class="big" data-a="sendcode">هات الكود</button>`;
  }
  function account() {
    const c = acc(); if (!c) return login();
    return `<button class="alt" data-a="sback">رجوع</button><h2>${esc(c.name)}</h2><p><bdi dir="ltr">${esc(c.phone)}</bdi>${c.email ? `<br><bdi dir="ltr">${esc(c.email)}</bdi>` : ''}</p>
      <h3>أماكنك</h3>${c.places.length ? dl(c.places.map(p => [esc(p.label || 'عنوان'), esc(p.address)])) : '<p class="muted">هتتحفظ مع أول طلب.</p>'}<h3>عربياتك</h3>${c.cars.length ? `<p>${c.cars.map(x => esc(x.car)).join('، ')}</p>` : '<p class="muted">هتتحفظ مع أول طلب.</p>'}
      <label class="ck"><input type="checkbox" id="mk2" ${c.marketing ? 'checked' : ''}>ابعتولي عروض واشو</label>${warn()}<div class="row"><button class="alt" data-a="logout">اخرج</button><button class="alt" data-a="forget">${me.sure ? 'متأكد؟ امسح حسابي' : 'امسح حسابي وبياناتي'}</button></div>`;
  }
  const state = o => ({ unpaid: 'مستني الدفع', searching: 'محجوز', offered: 'محجوز', assigned: 'المندوب اتحدد', on_way: 'في الطريق', arrived: 'المندوب وصل', washing: 'بيتغسل', done: 'خلص', cancelled: 'اتلغى' })[o.status];
  function orders() {
    const list = me.uid ? [...k.state.orders.values()].filter(o => o.customer === me.uid).reverse() : [];
    return `<button class="alt" data-a="sback">رجوع</button><h2>طلباتك</h2>${list.length ? list.map(o => `<div class="card"><p><b>${o.serviceName}</b>، ${egp(o.price)}</p><p>${win(o)}<br>${esc(o.car)}، ${esc(o.address)}</p><p class="muted">طلب ${ar(o.id.slice(1))}، ${state(o)}</p><div class="row"><button class="alt" data-a="see" data-o="${o.id}">التفاصيل</button>${['done', 'cancelled'].includes(o.status) ? `<button class="alt" data-a="repeat" data-o="${o.id}">احجز زيه</button>` : ''}</div></div>`).join('') : '<p>لسه مفيش طلبات. أول طلب هيظهر هنا.</p><button class="big" data-a="sback">احجز دلوقتي</button>'}`;
  }
  const NEWS = { order_placed: 'الطلب اتسجل', payment_paid: 'الفلوس وصلت', payment_due: 'هتدفع كاش بعد الغسيل', payment_review: 'بنراجع التحويل', assigned: 'المندوب قبل الطلب', on_way: 'المندوب اتحرك', arrived: 'المندوب وصل', washing: 'الغسيل بدأ', done: 'الغسيل خلص', rescheduled: 'الميعاد اتغيّر', moved: 'المكان اتغيّر', late: 'عرفنا إننا هنتأخر', delay_reported: 'المندوب بلّغ عن تأخير', taken_back: 'بندوّر على مندوب تاني', cancelled: 'الطلب اتلغى', refund_due: 'فلوسك هترجع', refunded: 'فلوسك رجعت' };
  const news = o => `<h3>اللي حصل لحد دلوقتي</h3><ol class="log">${k.state.log.filter(e => e.order === o.id && NEWS[e.type]).map(e => `<li><time>${hm(e.at)}</time><span>${NEWS[e.type]}</span></li>`).join('')}</ol>`;
  const shots = (o, when, t) => { const p = o.photos.filter(x => x.when === when); return p.length ? `<p>${t}</p><div class="shots">${p.map(x => `<img src="${x.src}" alt="${t}">`).join('')}</div>` : ''; };
  const report = o => `<h3>اتفحص إيه</h3><ul class="ticks">${o.checks.map(c => `<li class="${c.state === 'ok' ? '' : 'not'}">${esc(c.name)}${c.state === 'ok' ? '' : `: ما اتعملش (${esc(c.state)})`}</li>`).join('')}</ul>${shots(o, 'before', 'قبل الغسيل')}${shots(o, 'after', 'بعد الغسيل')}`;
  const extra = o => `<button class="alt" data-a="more" aria-expanded="${!!me.more}">${me.more ? 'اخفي التفاصيل' : 'تفاصيل الطلب'}</button>${me.more ? dl(facts(o)) + bill(o.lines, o.price) + news(o) : ''}`;
  const movable = o => ['unpaid', 'searching', 'offered', 'assigned'].includes(o.status);
  const change = o => `<div class="row">${movable(o) ? '<button class="alt" data-a="edit" data-v="time">غيّر الميعاد</button><button class="alt" data-a="edit" data-v="place">غيّر المكان</button>' : ''}<button class="alt" data-a="askcancel">إلغاء الطلب</button>${ticketButton}</div>`;
  const WHY = ['غيّرت رأيي', 'الميعاد ما بقاش مناسب', 'اتأخرتوا', 'السعر'];
  function lateNote(o) {
    if (!['searching', 'offered', 'assigned', 'on_way'].includes(o.status)) return '';
    const a = o.slip ? `المندوب بلّغ: ${esc(o.slip.why)}. ممكن يتأخر حوالي ${ar(o.slip.minutes)} دقيقة.` : '', b = o.late ? (o.late.known ? `هنتأخر عن ميعادك حوالي ${ar(o.late.minutes)} دقيقة. آسفين.` : 'لسه ما لقيناش مندوب لميعادك، وممكن نتأخر. آسفين.') : '';
    return a || b ? `<div class="err" role="status"><p>${b || a}</p>${movable(o) ? '<p>تقدر تستنى، أو تغيّر الميعاد، أو تلغي ببلاش.</p>' : ''}</div>` : '';
  }
  function customer() {
    const o = mine(); if (me.screen === 'support') return support(); if (me.screen === 'orders') return orders(); if (me.screen === 'account') return account(); if (me.screen === 'login') return login();
    if (!o) return { service: stepService, place: stepPlace, time: stepTime, review: stepReview }[me.step](false);
    if (me.edit && movable(o)) return me.edit === 'time' ? stepTime(true) : stepPlace(true);
    if (me.asking) return `<h2>تلغي الطلب؟</h2><p>الإلغاء ببلاش. ${k.payOf(o.id).some(p => p.status === 'paid') ? 'واللي دفعته هيرجعلك.' : ''}</p><div class="pay">${WHY.map((w, i) => radio('why', String(i), me.why, w)).join('')}</div>${warn()}<button class="big" data-a="cancel">إلغاء الطلب</button><button class="alt" data-a="keep">لأ، سيبه</button>`;
    const ps = k.payOf(o.id);
    if (o.status === 'unpaid') {
      const p = ps.find(p => p.status === 'processing' || p.status === 'review');
      if (p && p.status === 'processing') return `<h2>صفحة البنك (تجريبية)</h2><p>هنا بتفتح صفحة شركة الدفع بمبلغ ${egp(o.price)}. بيانات البطاقة ما بتعدّيش على واشو أصلًا.</p><button class="big" data-a="bankok" data-p="${p.id}">الدفع نجح</button><div class="row"><button class="alt" data-a="bankno" data-p="${p.id}">البطاقة اترفضت</button><button class="alt" data-a="bankx" data-p="${p.id}">قفلت الصفحة</button></div>`;
      if (p) return `<h2>بنراجع التحويل</h2><p>رقم العملية: <b>${esc(p.ref)}</b></p><p>أول ما نتأكد إنه وصل، طلبك يتأكد. التأكيد من غرفة التحكم.</p>${extra(o)}${change(o)}`;
      const t = Washoo.METHODS[me.method].kind === 'transfer';
      return `<h2>فاضل الدفع</h2><p>مكانك محجوز نص ساعة.</p>${warn()}${payOptions()}${t ? `<p>حوّل <b>${egp(o.price)}</b> على حساب واشو، وبعدها اكتب رقم العملية. (الحساب لسه هيتحدد)</p><input class="field" id="ref" data-d="ref" inputmode="numeric" placeholder="رقم العملية" aria-label="رقم العملية">` : ''}<button class="big" data-a="pay">${me.method === 'cash' ? 'أكّد، وهدفع كاش' : t ? 'حوّلت، راجعوا' : `ادفع ${egp(o.price)}`}</button><button class="alt" data-a="askcancel">إلغاء الطلب</button>`;
    }
    if (o.status === 'searching' || o.status === 'offered') {
      const later = o.at !== null && T < o.at - o.lead * 60;
      return later ? `<h2>طلبك محجوز.</h2><p class="card"><b>${win(o)}</b><br>المندوب بيتحدد قبل الميعاد بربع ساعة، وهيظهرلك اسمه ورقمه هنا.</p><button class="alt" data-a="jump">للتجربة: قدّم الوقت للميعاد</button>${extra(o)}${change(o)}`
        : `<h2>${o.status === 'offered' ? 'لقينا مندوب، مستنيين يقبل' : o.alerted ? 'كل المناديب مشغولين' : 'بندوّر على مندوب'}</h2>${lateNote(o)}<p>${o.alerted ? 'طلبك محفوظ، وأول مندوب يفضى هيتعرض عليه.' : manual(o) && o.status === 'offered' ? 'الطلب ظاهر دلوقتي عند المندوب. اقبله من شاشته عشان تكمّل التجربة.' : 'مش محتاج تعمل حاجة.'}</p>${extra(o)}${change(o)}`;
    }
    if (o.status === 'done') return `<h2>عربيتك نضيفة.</h2>${report(o)}${o.stars ? `<p>شكرًا. تقييمك: ${ar(o.stars)} من ٥</p>` : `<h3>الغسيل كان عامل إزاي؟</h3><p class="muted">٥ أحسن حاجة</p><div class="row">${[1, 2, 3, 4, 5].map(s => `<button class="alt" data-a="rate" data-s="${s}">${ar(s)}</button>`).join('')}</div>`}<button class="alt" data-a="problem">في مشكلة في الغسيل</button><h3>إيصال طلب ${ar(o.id.slice(1))}</h3>${bill(o.lines, o.price)}<p class="muted">اتدفع ${PAY[ps.find(p => p.status === 'paid').method][0]}.</p><div class="row"><button class="alt" data-a="repeat" data-o="${o.id}">احجز زيه تاني</button><button class="alt" data-a="again">طلب جديد</button></div>`;
    if (o.status === 'cancelled') return `<h2>الطلب اتلغى.</h2><p>${o.cancel.why === 'no_payment' ? 'عدّت نص ساعة من غير دفع، فالميعاد اتفتح لغيرك.' : o.cancel.by === 'staff' ? `الإدارة لغته${o.cancel.why ? `: ${esc(o.cancel.why)}` : ''}.` : ''} ${ps.some(p => p.status === 'refund_due') ? 'فلوسك هترجعلك، والطلب ظاهر عند الإدارة.' : ps.some(p => p.status === 'refunded') ? 'فلوسك رجعت.' : ps.some(p => p.status === 'review') ? 'لو التحويل وصلنا، هيرجعلك.' : 'ما دفعتش حاجة.'}</p><button class="big" data-a="repeat" data-o="${o.id}">احجز تاني بنفس البيانات</button>${ticketButton}`;
    const c = C(o.courier), card = k.courierCard(o.id), m = Math.ceil(left(c) / 60), L = ['assigned', 'on_way', 'arrived', 'washing'];
    const t = c.silent ? 'النت ضعيف عند المندوب' : o.status === 'assigned' ? `${card.name} بيجهّز ويتحرك` : o.status === 'on_way' ? (m ? `${card.name} يوصل بعد ${ar(m)} دقيقة` : `${card.name} وصل عندك`) : o.status === 'arrived' ? `${card.name} عند العربية` : 'بنغسل عربيتك';
    return `<h2>${t}</h2>${o.status === 'assigned' && o.until ? `<p>هيوصلك قبل ${hm(o.until)}.</p>` : ''}${lateNote(o)}${c.silent ? '<p>ده آخر مكان وصلنا منه. لو فضل قاطع، الطلب هيروح لمندوب تاني لوحده.</p>' : ''}<ol class="steps">${L.map((s, i) => `<li class="${i <= L.indexOf(o.status) ? 'on' : ''}">${STEP[s]}</li>`).join('')}</ol>${o.status === 'washing' ? `<p>${ar(o.checks.filter(x => x.state).length)} من ${ar(o.checks.length)} خطوات فحص خلصت.</p>` : ''}<div class="card"><h3>${card.name}</h3><p>${card.phone}</p>${me.call ? '<p class="err">مكالمة تجريبية. في التطبيق الحقيقي هتتصل بجد.</p>' : ''}<div class="row"><button class="alt" data-a="call">${me.call ? 'اقفل المكالمة' : 'اتصل بالمندوب'}</button>${o.status === 'washing' ? ticketButton : ''}</div></div>${extra(o)}${o.status === 'washing' ? '' : change(o)}`;
  }
  const ABOUT = ['جزء ما اتنضفش', 'خدش أو تلف', 'حاجة ناقصة من العربية', 'الفلوس', 'حاجة تانية'];
  function support() {
    const t = me.ticket && k.state.tickets.get(me.ticket), ST = { open: 'مستنية رد', answered: 'اترد عليك', closed: 'مقفولة' }, TY = { problem: 'مشكلة', idea: 'اقتراح', question: 'سؤال' }, o = me.about && O(me.about);
    if (t) return `<button class="alt" data-a="tback">كل التذاكر</button><h2>تذكرة ${ar(t.id.slice(1))}</h2><p>${TY[t.type]}${t.about ? `: ${t.about}` : ''}${t.order ? `، طلب ${ar(t.order.slice(1))}` : ''}<br>${ST[t.status]}</p><div class="msgs">${t.messages.map(m => `<p class="msg ${m.from === 'customer' ? 'me' : ''}">${esc(m.text)}</p>`).join('')}</div>${warn()}${t.status === 'closed' ? '' : '<input class="field" id="tx" data-d="tx" placeholder="اكتب رسالتك" aria-label="اكتب رسالتك"><button class="big" data-a="treply">ابعت</button>'}`;
    const all = [...k.state.tickets.values()].filter(t => t.customer === who());
    return `<button class="alt" data-a="sback">رجوع</button><h2>نقدر نساعدك في إيه؟</h2>${o ? `<p>بخصوص طلب ${ar(o.id.slice(1))}، ${o.serviceName}.</p>` : ''}<div class="pick" role="group" aria-label="النوع">${Object.entries(TY).map(([v, l]) => `<button class="alt" data-a="ttype" data-v="${v}" aria-pressed="${v === me.type}">${l}</button>`).join('')}</div>${me.type === 'problem' && o ? `<div class="pay">${ABOUT.map((a, i) => radio('ab', String(i), me.ab, a)).join('')}</div>` : ''}${warn()}<textarea class="field" id="tx" data-d="tx" placeholder="اكتب اللي حصل" aria-label="اكتب اللي حصل"></textarea><button class="big" data-a="topen">افتح تذكرة</button>${all.length ? `<h3>تذاكرك</h3><div class="row">${all.map(t => `<button class="alt" data-a="tsee" data-t="${t.id}">تذكرة ${ar(t.id.slice(1))}: ${ST[t.status]}</button>`).join('')}</div>` : ''}`;
  }

  /* ---- courier screen ---- */
  const SKIP = ['مقفولة', 'العميل مش عايزها', 'ناقص خامة'], SLOW = ['زحمة', 'الموتسيكل عطل', 'مش لاقي العنوان', 'العميل مش بيرد'];
  function courier() {
    const c = C(view), o = c.lock && O(c.lock), head = `<select id="pick" aria-label="اختار المندوب">${[...k.state.couriers.values()].map(x => `<option value="${x.id}" ${x.id === view ? 'selected' : ''}>${x.name}${x.lock ? ' (معاه أوردر)' : ''}</option>`).join('')}</select><label class="ck"><input type="checkbox" id="auto" ${auto ? 'checked' : ''}>خلّي المندوب يرد لوحده</label>`;
    if (c.dead) return head + '<h2>النت قاطع</h2><p>التطبيق هيكمّل لوحده أول ما النت يرجع.</p>';
    if (!o) return head + `<h2>${c.online ? 'مستني أوردر' : 'مش متاح'}</h2>${c.jobs ? `<p class="num">${ar(c.jobs)}</p><p>أوردرات خلصتها النهارده</p>` : '<p>لسه ما خلصتش أوردرات النهارده.</p>'}${c.online ? `<p class="muted">فاضي من ${ar(Math.floor((T - c.waitingSince) / 60))} دقيقة. كل ما تستنى أكتر، دورك بيقرّب.</p>` : ''}<button class="alt" data-c="${c.online ? 'off' : 'on'}">${c.online ? 'خد راحة' : 'ابدأ الشغل'}</button>`;
    const p = k.payOf(o.id).find(p => p.status === 'paid'), money = p ? 'مدفوع. ما تاخدش فلوس.' : `كاش: ${egp(o.price)} من العميل`, man = manual(o);
    const job = `<div class="card"><p><b>أوردر ${ar(o.id.slice(1))}: ${o.serviceName}</b></p>${o.addons.length ? `<p>زيادة: ${o.addons.map(a => cat.addons.find(x => x.id === a).name).join('، ')}</p>` : ''}<p>${esc(o.car)}، ${cat.sizes.find(z => z.id === o.size).name}</p><p>${esc(o.address)}</p>${o.notes ? `<p>${esc(o.notes)}</p>` : ''}${o.access ? `<p>العميل قال: ${access[o.access]}</p>` : ''}<p>${o.at === null ? `وصّل قبل ${hm(o.until || T + 1800)}` : `الميعاد من ${hm(o.at)} لـ ${hm(o.until)}`}</p><p>${money}</p></div>`;
    if (o.status === 'offered') return head + `<h2>أوردر جديد</h2><p class="num" id="count">${ar(Math.max(0, Math.ceil(o.offer.until - T)))}</p><p>العربية على بُعد ${ar(Math.max(1, Math.round(o.why.eta)))} دقيقة</p>${job}${man ? '<button class="big" data-c="yes">اقبل الأوردر</button><button class="alt" data-c="no">مش هقدر</button><p class="muted">الرفض مش بينقص من دورك. لو ما رديتش، هيروح لغيرك.</p>' : '<p class="muted">بيرد لوحده</p>'}`;
    const B = { assigned: ['on_way', 'اتحركت'], on_way: ['arrived', 'وصلت'], arrived: ['washing', 'بدأت الغسيل'], washing: ['done', 'خلصت'] }[o.status], far = o.status === 'on_way' && !there(c);
    const pics = when => `<label class="alt file">صوّر ${when} (${ar(o.photos.filter(x => x.when === (o.status === 'arrived' ? 'before' : 'after')).length)} من ٤)<input type="file" id="shot" accept="image/*" capture="environment"></label>`;
    return head + `<h2>${o.status === 'on_way' ? (far ? `فاضل ${ar(Math.ceil(left(c) / 60))} دقيقة` : 'وصلت للعربية') : STEP[o.status]}</h2>${job}${!man ? '<p class="muted">شغال لوحده</p>' : `${me.ccall ? '<p class="card">مكالمة تجريبية مع العميل.</p>' : ''}<button class="alt" data-c="call">${me.ccall ? 'اقفل المكالمة' : 'اتصل بالعميل'}</button>
      ${o.status === 'assigned' || o.status === 'on_way' ? `<div class="row"><select id="slow" aria-label="سبب التأخير">${SLOW.map(x => `<option>${x}</option>`).join('')}</select><button class="alt" data-c="slow">بلّغ إني هتأخر ١٠ دقايق</button></div>${o.slip ? `<p class="muted">العميل عرف: ${o.slip.why}، ${ar(o.slip.minutes)} دقيقة.</p>` : ''}` : ''}
      ${o.status === 'arrived' ? `<p>صوّر العربية قبل ما تبدأ. الصور بتحميك لو العميل سأل عن خدش.</p>${pics('قبل')}` : ''}
      ${o.status === 'washing' ? `<h3>قايمة الفحص</h3><ul class="checks">${o.checks.map((x, i) => `<li><label class="ck"><input type="checkbox" id="ck${i}" data-i="${i}" ${x.state === 'ok' ? 'checked' : ''}>${esc(x.name)}</label><select ${x.state === 'ok' ? 'hidden' : ''} data-skip="${i}" id="sk${i}" aria-label="ليه ${esc(x.name)} ما اتعملش"><option value="">ما اتعملش؟</option>${SKIP.map(r => `<option ${x.state === r ? 'selected' : ''}>${r}</option>`).join('')}</select></li>`).join('')}</ul>${pics('بعد')}${p ? '' : `<label class="ck"><input type="checkbox" id="cash" ${me.cash ? 'checked' : ''}>استلمت ${egp(o.price)} كاش</label>`}` : ''}
      ${me.cerr ? `<p class="card" role="alert">${me.cerr}</p>` : ''}<button class="big" data-c="step" data-to="${B[0]}" ${far ? 'disabled' : ''}>${B[1]}</button>`}<p class="muted">مفيش أوردر تاني هيجيلك غير لما تدوس «خلصت».</p>`;
  }

  /* ---- control room ---- */
  let lastWhy = null; const ui = { filter: 'live', open: null }, PS = { due: 'هيدفع كاش', review: 'تحويل بيتراجع', processing: 'صفحة الدفع مفتوحة', paid: 'مدفوع', failed: 'فشل', expired: 'ما كملش', replaced: 'اتغيّر', void: 'اتلغى', mismatch: 'مبلغ مش مطابق', refund_due: 'لازم يرجع', refunded: 'رجع' };
  const mins = v => ar(v.toFixed(1)).replace('.', '٫');
  function control() {
    if (lastWhy) {
      const { o, list, why } = lastWhy, near = why.nearest;
      put($('why'), `<p class="say">أوردر ${ar(o.slice(1))} راح لـ${name(why.courier)}. ${why.by === 'staff' ? 'الإدارة اختارته بنفسها.' : why.courier === near.courier ? 'هو الأقرب والدور عليه.' : `${name(near.courier)} أقرب منه بـ${mins(why.eta - near.eta)} دقيقة، بس ${name(why.courier)} ${why.wait - near.wait > why.owed - near.owed ? `مستني من ${ar(Math.round(why.waited))} دقيقة` : 'نصيبه من الأوردرات أقل'}.`}</p><div class="scroll"><table><thead><tr><th>المندوب</th><th>المشوار (دقيقة)</th><th>فاضي من (دقيقة)</th><th>تعويض الانتظار</th><th>تعويض النصيب</th><th>الترتيب</th></tr></thead><tbody>${list.slice(0, 5).map((r, i) => `<tr class="${i ? '' : 'win'}"><td>${name(r.courier)}</td><td>${mins(r.eta)}</td><td>${ar(Math.round(r.waited))}</td><td>${mins(r.wait)}</td><td dir="ltr" style="text-align:right">${mins(r.owed)}</td><td>${r.tooFar ? 'بعيد زيادة' : ar(i + 1)}</td></tr>`).join('')}</tbody></table></div>`);
    } else put($('why'), '<p>أول أوردر جاي حالًا.</p>');
    const all = [...k.state.orders.values()], F = { live: o => !['done', 'cancelled'].includes(o.status), booked: o => o.at !== null && movable(o), done: o => o.status === 'done', cancelled: o => o.status === 'cancelled' }, count = f => all.filter(F[f]).length;
    put($('ofilter'), Object.entries({ live: 'شغالة', booked: 'بميعاد', done: 'خلصت', cancelled: 'اتلغت' }).map(([f, t]) => `<button class="alt" data-k="filter" data-v="${f}" aria-pressed="${f === ui.filter}">${t} (${ar(count(f))})</button>`).join(''));
    const rows = all.filter(F[ui.filter]).sort((a, b) => ui.filter === 'booked' ? a.at - b.at : b.created - a.created).slice(0, 12), nm = o => { const c = k.state.customers.get(o.customer); return esc(c ? c.name : o.customer || 'حساب ممسوح'); };
    put($('orders'), rows.length ? `<table><thead><tr><th>أوردر</th><th>العميل</th><th>الميعاد</th><th>الحالة</th><th>المندوب</th><th></th></tr></thead><tbody>${rows.map(o => `<tr class="${o.late && F.live(o) ? 'win' : ''}"><td>${ar(o.id.slice(1))}</td><td>${nm(o)}</td><td>${o.at === null ? 'فوري' : `${dayName(o.at)} ${hm(o.at)}`}</td><td>${state(o)}${o.late && F.live(o) ? '، متأخر' : ''}</td><td>${o.courier ? name(o.courier) : 'لسه'}</td><td><button class="link" data-k="open" data-o="${o.id}">افتح</button></td></tr>`).join('')}</tbody></table>` : '<p class="muted">مفيش أوردرات هنا.</p>');
    const s = ui.open && O(ui.open);
    put($('odetail'), s ? `<div class="card"><h3>أوردر ${ar(s.id.slice(1))}: ${state(s)}</h3>${dl([['العميل', nm(s)], ...facts(s).map(r => r.slice(0, 2)), ['السعر', egp(s.price)], ['الدفع', k.payOf(s.id).map(p => `${PAY[p.method][0]}: ${PS[p.status]}`).join('<br>') || 'لسه'], ...(s.slip ? [['تأخير', `${esc(s.slip.why)}، ${ar(s.slip.minutes)} دقيقة`]] : []), ...(s.cancel ? [['الإلغاء', `${{ customer: 'العميل', staff: 'الإدارة', system: 'النظام' }[s.cancel.by]}${s.cancel.why ? `: ${s.cancel.why === 'no_payment' ? 'ما دفعش في نص ساعة' : esc(s.cancel.why)}` : ''}`]] : []), ...(s.stars ? [['التقييم', `${ar(s.stars)} من ٥`]] : [])])}${s.status === 'done' ? report(s) : shots(s, 'before', 'قبل الغسيل')}
      ${s.status === 'searching' ? `<div class="row"><select id="asel" aria-label="اختار مندوب">${[...k.state.couriers.values()].filter(c => c.online && !c.lock).map(c => `<option value="${c.id}">${c.name}</option>`).join('')}</select><button class="alt" data-k="assign">ابعته للمندوب ده</button></div>` : ''}${F.live(s) ? '<div class="row"><select id="csel" aria-label="سبب الإلغاء"><option>العميل طلب</option><option>مفيش مندوب</option><option>مشكلة في العنوان</option><option>الجو</option></select><button class="alt" data-k="kill">الغي الأوردر</button></div>' : ''}${ui.oerr ? `<p class="err" role="alert">${ui.oerr}</p>` : ''}<button class="alt" data-k="shut">اقفل التفاصيل</button></div>` : '');
    put($('slots'), [0, 1].map(d => `<h4>${['النهارده', 'بكرة'][d]}</h4><div class="slots">${k.slots(d).map(x => `<p class="${x.past ? 'past' : x.left ? '' : 'none'}">${hhmm(x.at)} – ${hm(x.until)}<b>${x.past ? 'فات' : x.left ? `فاضل ${ar(x.left)}` : 'اتملى'}</b></p>`).join('')}</div>`).join(''));
    const num = (id, v, l) => `<input class="nb" type="number" min="1" inputmode="numeric" id="${id}" value="${v ?? ''}" aria-label="${l}">`, tog = (id, on) => `<label class="ck"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}>شغّالة</label>`;
    put($('shop'), `<div class="scroll"><table><thead><tr><th>الخدمة</th><th>السعر</th><th>الدقايق</th><th></th></tr></thead><tbody>${cat.services.map(x => `<tr><td>${x.name}${x.needs ? `<small>محتاجة الأول: ${x.needs}</small>` : ''}</td>${x.kind === 'wash' ? `<td>${num('sp-' + x.id, x.price, 'سعر ' + x.name)}</td><td>${num('sm-' + x.id, x.minutes, 'دقايق ' + x.name)}</td><td>${tog('so-' + x.id, x.on)}</td>` : '<td colspan="3">لسه مش جاهزة</td>'}</tr>`).join('')}${cat.addons.map(x => `<tr><td>إضافة: ${x.name}</td><td>${num('ap-' + x.id, x.price, 'سعر ' + x.name)}</td><td></td><td>${tog('ao-' + x.id, x.on)}</td></tr>`).join('')}${cat.sizes.slice(1).map(x => `<tr><td>فرق حجم: ${x.name}</td><td>${num('ze-' + x.id, x.extra, 'فرق ' + x.name)}</td><td></td><td></td></tr>`).join('')}<tr><td>خصم على كل الطلبات</td><td>${num('disc', cat.discount, 'الخصم')}</td><td></td><td></td></tr>${cat.zones.map(x => `<tr><td>منطقة: ${x.name}</td><td></td><td></td><td>${tog('zo-' + x.id, x.on)}</td></tr>`).join('')}</tbody></table></div>${ui.serr ? `<p class="err" role="alert">${ui.serr}</p>` : ''}`);
    const people = [...k.state.customers.values()];
    put($('people'), people.length ? `<div class="scroll"><table><thead><tr><th>العميل</th><th>الموبايل</th><th>غسلات</th><th>دفع</th><th>آخر طلب</th><th>العروض</th></tr></thead><tbody>${people.map(c => { const os = all.filter(o => o.customer === c.id), d = os.filter(o => o.status === 'done'); return `<tr><td>${esc(c.name || 'لسه ما كتبش اسمه')}</td><td><bdi dir="ltr">${esc(c.phone)}</bdi></td><td>${ar(d.length)}</td><td>${egp(d.reduce((a, o) => a + o.price, 0))}</td><td>${os.length ? dayName(os[os.length - 1].created) : 'لسه'}</td><td>${c.marketing ? 'موافق' : 'لأ'}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="muted">لسه محدش سجّل دخول. ادخل من شاشة العميل وهتظهر هنا.</p>');
    const cs = [...k.state.couriers.values()], mx = Math.max(1, ...cs.map(c => c.jobs));
    put($('team'), `<table><thead><tr><th>المندوب</th><th>الحالة</th><th>خلّص</th><th style="width:34%"></th></tr></thead><tbody>${cs.map(c => `<tr><td>${c.name}</td><td>${!c.online ? 'راحة' : c.dead ? 'النت قاطع' : c.lock ? 'مقفول على ' + ar(c.lock.slice(1)) : 'فاضي'}</td><td>${c.jobs ? ar(c.jobs) : 'لسه'}</td><td><div class="bar" style="width:${c.jobs / mx * 100}%"></div></td></tr>`).join('')}</tbody></table>`);
    const ps = [...k.state.payments.values()], A = [];
    ps.filter(p => p.status === 'review').forEach(p => A.push(`<div class="card"><p><b>${PAY[p.method][0]}</b>: ${egp(p.amount)}، رقم العملية ${esc(p.ref)}</p><div class="row"><button class="alt" data-k="in" data-p="${p.id}">وصل</button><button class="alt" data-k="miss" data-p="${p.id}">ما وصلش</button></div></div>`));
    ps.filter(p => p.status === 'refund_due').forEach(p => A.push(`<div class="card"><p>فلوس لازم ترجع لعميل: ${egp(p.amount)}، أوردر ${ar(p.order.slice(1))}</p><div class="row"><button class="alt" data-k="back" data-p="${p.id}">رجّعتها</button></div></div>`));
    ps.filter(p => p.status === 'mismatch').forEach(p => A.push(`<div class="card"><p>مبلغ مش مطابق في أوردر ${ar(p.order.slice(1))}. راجعه مع شركة الدفع.</p></div>`));
    k.state.tickets.forEach(t => { if (t.status === 'open') A.push(`<div class="card"><p>تذكرة ${ar(t.id.slice(1))}${t.order ? `، أوردر ${ar(t.order.slice(1))}` : ''}${t.about ? `، ${t.about}` : ''}: ${esc(t.messages[t.messages.length - 1].text)}</p><input class="field" id="r${t.id}" placeholder="اكتب الرد" aria-label="اكتب الرد"><div class="row"><button class="alt" data-k="ans" data-t="${t.id}">ابعت الرد</button><button class="alt" data-k="close" data-t="${t.id}">اقفلها</button></div></div>`); });
    put($('todo'), A.join('') || '<p class="muted">مفيش حاجة مستنياك.</p>');
    const E = { order_placed: 'أوردر جديد', searching: 'بندوّر على مندوب', offered: 'اتعرض على', assigned: 'قبله', on_way: 'اتحرك', arrived: 'وصل', washing: 'بدأ الغسيل', done: 'خلص', declined: 'اعتذر', missed: 'ما ردش، راح لغيره', taken_back: 'النت فضل قاطع، الأوردر اتسحب منه', signal_lost: 'النت قطع عند', signal_back: 'النت رجع عند', cancelled: 'الأوردر اتلغى', no_courier: 'كله مشغول، الأوردر مستني دوره', payment_due: 'هيدفع كاش', payment_review: 'تحويل مستني مراجعة', payment_processing: 'فتح صفحة الدفع', payment_paid: 'الفلوس وصلت', payment_failed: 'الدفع فشل', payment_expired: 'صفحة الدفع اتقفلت', payment_mismatch: 'مبلغ مش مطابق، وقفناه', payment_replaced: 'غيّر طريقة الدفع', transfer_missing: 'التحويل ما وصلش', refund_due: 'لازم نرجّع الفلوس', refunded: 'الفلوس رجعت', ticket_open: 'تذكرة جديدة', ticket_reply: 'رد على تذكرة', ticket_closed: 'تذكرة اتقفلت', rated: 'تقييم جديد', late: 'هيتأخر عن ميعاده', delay_reported: 'تأخير بلّغ عنه', rescheduled: 'الميعاد اتغيّر', moved: 'المكان اتغيّر', photo: 'صورة جديدة', customer_new: 'عميل جديد', customer_deleted: 'عميل مسح حسابه', service_changed: 'الخدمات أو الأسعار اتعدّلت' };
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
    const o = mine(), at = g.nodes[o && me.edit !== 'place' ? o.place : me.d.place], c = o && o.courier && o.status !== 'offered' && o.status !== 'done' ? C(o.courier) : null;
    const near = [...k.state.couriers.values()].filter(c => c.online && !c.lock && !c.dead), pts = c ? [at, where(c)] : [{ x: at.x - 650, y: at.y - 450 }, { x: at.x + 650, y: at.y + 450 }];
    $('m1').hidden = !(me.screen === 'book' && (o ? me.edit === 'place' || (!me.edit && !me.asking && ['searching', 'offered', 'assigned', 'on_way', 'arrived', 'washing'].includes(o.status)) : me.step === 'place'));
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
  const ERR = { NO_REF: 'اكتب رقم العملية الأول.', REF_USED: 'رقم العملية ده اتستخدم قبل كده.', EMPTY: 'اكتب رسالتك الأول.', NO_CAR: 'اكتب نوع العربية ولونها عشان المندوب يعرفها.', NO_ADDRESS: 'اكتب العنوان الأول.', NO_ACCESS: 'اختار مين هيفتح العربية.', NO_ZONE: 'المنطقة دي مش متاحة دلوقتي.', BAD_SLOT: 'الميعاد ده فات. اختار ميعاد تاني.', SLOT_FULL: 'الميعاد ده لسه متملي حالًا. اختار ميعاد تاني.', CLOSED: 'الحجز الفوري قفل النهارده. اختار ميعاد.', NO_SERVICE: 'الخدمة دي وقفت. اختار خدمة تانية.', NO_ADDON: 'واحدة من الإضافات وقفت، فشيلناها.', TOO_LATE: 'المندوب اتحرك خلاص. كلّمه أو كلّم الدعم.',
    BAD_CONTACT: 'اكتب رقم موبايل مصري من ١١ رقم، أو إيميل صحيح.', BAD_PHONE: 'اكتب رقم موبايل مصري من ١١ رقم.', NO_NAME: 'اكتب اسمك الأول.', EXPIRED: 'الكود انتهى. اطلب كود جديد.', LOCKED: 'جرّبت ٥ مرات. اطلب كود جديد.', NO_CODE: 'الكود ده اتستخدم. اطلب كود جديد.', TOO_MANY: 'طلبت أكواد كتير. جرّب بعد ساعة.', HAS_ORDER: 'عندك طلب أو فلوس لسه ما خلصتش. استنى لما تخلص.' };
  const say = r => r.code === 'WAIT' ? `استنى ${ar(r.seconds)} ثانية واطلب كود جديد.` : r.code === 'WRONG_CODE' ? `الكود غلط. فاضل ${ar(r.left)} محاولات.` : ERR[r.code] || 'حصلت مشكلة. جرّب تاني.';
  const STEPS = ['service', 'place', 'time', 'review'], WHERE = { NO_CAR: 'service', NO_SERVICE: 'service', NO_SIZE: 'service', NO_ADDON: 'service', NO_ADDRESS: 'place', NO_ACCESS: 'place', NO_ZONE: 'place', BAD_SLOT: 'time', SLOT_FULL: 'time', CLOSED: 'time' };
  const top = () => { $('cu').scrollTop = 0; if (innerWidth < 1100) scrollTo(0, 0); };
  const go = step => { me.step = step; top(); };
  function confirm() {
    const p = q(); if (!acc() || !acc().name || !acc().phone) { me.screen = 'login'; me.after = 'confirm'; top(); return; }
    if (!p.ok) { me.err = say(p); if (p.code === 'NO_ADDON') me.d.addons = me.d.addons.filter(a => cat.addons.some(x => x.id === a && x.on)); go(WHERE[p.code] || 'service'); return; }
    const r = k.book({ ...me.d, key: me.key, customer: me.uid, expect: me.seen }, T); me.screen = 'book';
    if (r.code === 'PRICE_CHANGED') { me.err = `السعر اتغيّر وبقى ${egp(r.total)}. راجعه وأكّد تاني.`; me.seen = r.total; go('review'); return; }
    if (!r.ok) { me.err = say(r); go(WHERE[r.code] || 'review'); return; }
    me.order = r.order.id; me.more = false; if (Washoo.METHODS[me.method].kind !== 'transfer') payNow(); top();
  }
  function payNow() { const r = k.pay({ key: me.order + '-' + k.payOf(me.order).length, order: me.order, method: me.method, ref: me.ref }, T); if (!r.ok) me.err = say(r); else me.ref = ''; }
  function after() { const c = me.after; me.after = null; me.screen = 'book'; if (c === 'confirm') confirm(); else if (c) me.screen = c; }
  function fresh(o) { me.order = null; me.key = 'me' + (++n); me.call = me.edit = me.asking = false; me.screen = 'book'; me.err = ''; const d = draft(); me.d = o ? { ...d, service: o.service, addons: o.addons.filter(a => cat.addons.some(x => x.id === a && x.on)), size: o.size, car: o.car, zone: o.zone, place: o.place, address: o.address, notes: o.notes, access: o.access } : { ...d, size: me.d.size, car: me.d.car }; me.day = 0; go(o ? 'time' : 'service'); }
  $('cu').addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, o = mine(), d = me.d; me.err = '';
    if (a !== 'forget') me.sure = false;
    if (a === 'next') {
      const bad = me.step === 'service' ? !d.car.trim() && 'NO_CAR' : me.step === 'place' ? (!d.address.trim() ? 'NO_ADDRESS' : sel() && sel().inside && !d.access && 'NO_ACCESS') : d.at === null && !k.openNow() && 'CLOSED';
      if (bad) me.err = say({ code: bad }); else { go(STEPS[STEPS.indexOf(me.step) + 1]); if (me.step === 'review') me.seen = q().total; }
    }
    else if (a === 'back') go(STEPS[STEPS.indexOf(me.step) - 1]);
    else if (a === 'go') go(b.dataset.v);
    else if (a === 'usecar') { const c = acc().cars[+b.dataset.i]; d.car = c.car; d.size = c.size; $('v1')._h = ''; }
    else if (a === 'useplace') { const p = acc().places[+b.dataset.i]; Object.assign(d, { place: p.place, zone: p.zone, address: p.address, notes: p.notes, label: p.label }); $('v1')._h = ''; }
    else if (a === 'day') me.day = +b.dataset.v;
    else if (a === 'confirm') confirm();
    else if (a === 'pay') payNow();
    else if (a === 'bankok') k.gateway({ event: 'ok' + b.dataset.p, payment: b.dataset.p, result: 'success', amount: o.price }, T);
    else if (a === 'bankno') { k.gateway({ event: 'no' + b.dataset.p, payment: b.dataset.p, result: 'failed', amount: o.price }, T); me.err = 'البطاقة اترفضت وما اتخصمش حاجة. جرّب طريقة تانية.'; }
    else if (a === 'bankx') k.abandon(b.dataset.p, T);
    else if (a === 'askcancel') me.asking = true;
    else if (a === 'keep') me.asking = false;
    else if (a === 'cancel') { const r = k.cancel(me.order, 'customer', T, WHY[+me.why]); if (!r.ok) me.err = 'الغسيل بدأ، فمش هينفع يتلغي من هنا. كلّم الدعم.'; else { me.asking = me.call = false; } }
    else if (a === 'edit') { me.edit = b.dataset.v; Object.assign(d, { place: o.place, zone: o.zone, address: o.address, notes: o.notes, at: o.at }); me.day = o.at === null ? 0 : Math.max(0, Math.min(2, Math.floor(o.at / 86400) - Math.floor(T / 86400))); top(); }
    else if (a === 'noedit') me.edit = null;
    else if (a === 'savetime' || a === 'saveplace') { const r = a === 'savetime' ? (d.at === null ? { code: 'BAD_TIME' } : k.reschedule(o.id, d.at, T)) : k.relocate(o.id, d, T); if (r.ok) me.edit = null; else me.err = r.code === 'BAD_TIME' ? 'اختار ميعاد الأول.' : say(r); if (r.code === 'TOO_LATE') me.edit = null; }
    else if (a === 'jump') { let i = 0; const until = o.at - o.lead * 60; while (o.status === 'searching' && T < until + 900 && i++ < 20000) { T += T < until - 120 ? 20 : 5; world(); } }
    else if (a === 'more') me.more = !me.more;
    else if (a === 'rate') k.rate(me.order, +b.dataset.s, T);
    else if (a === 'again') fresh();
    else if (a === 'repeat') fresh(O(b.dataset.o));
    else if (a === 'see') { me.order = b.dataset.o; me.screen = 'book'; me.edit = me.asking = null; me.more = true; top(); }
    else if (a === 'orders') { me.screen = acc() ? 'orders' : 'login'; if (!acc()) me.after = 'orders'; top(); }
    else if (a === 'account') { me.screen = acc() ? 'account' : 'login'; if (!acc()) me.after = 'account'; top(); }
    else if (a === 'call') me.call = !me.call;
    else if (a === 'support' || a === 'problem') { me.screen = 'support'; me.ticket = null; me.about = me.order; me.tx = ''; me.type = 'problem'; me.ab = a === 'problem' ? '0' : '4'; top(); }
    else if (a === 'sback') me.screen = 'book';
    else if (a === 'tback') me.ticket = null;
    else if (a === 'tsee') { me.ticket = b.dataset.t; me.tx = ''; }
    else if (a === 'ttype') me.type = b.dataset.v;
    else if (a === 'topen') { const r = k.openTicket({ key: 't' + k.state.tickets.size, customer: who(), type: me.type, order: me.about, about: me.type === 'problem' && me.about ? ABOUT[+me.ab] : null, text: me.tx }, T); if (r.ok) { me.ticket = r.ticket.id; me.tx = ''; } else me.err = say(r); }
    else if (a === 'treply') { const r = k.reply(me.ticket, 'customer', me.tx, T); if (r.ok) { me.tx = ''; $('v1')._h = ''; } else me.err = say(r); }
    else if (a === 'sendcode' || a === 'resend') { const r = k.requestCode(a === 'resend' ? me.login.target : me.login.to, T); if (r.ok) me.login = { to: me.login.to, target: r.target, code: r.code, typed: '' }; else me.err = say(r); $('v1')._h = ''; }
    else if (a === 'verify') { const r = k.verifyCode(me.login.target, me.login.typed, T); if (!r.ok) me.err = say(r); else { k.state.tickets.forEach(t => { if (t.customer === 'guest') t.customer = r.customer.id; }); me.uid = r.customer.id; me.login = {}; me.mk = false; if (r.customer.name && r.customer.phone) after(); } }
    else if (a === 'profile') { const r = k.saveProfile(me.uid, me.login, T); if (!r.ok) me.err = say(r); else { k.setMarketing(me.uid, me.mk, T); me.login = {}; after(); } }
    else if (a === 'lback') { if (me.login.target) me.login = { to: me.login.to }; else { me.screen = 'book'; me.after = null; } }
    else if (a === 'logout') { me.uid = null; me.d = draft(); fresh(); }
    else if (a === 'forget') { if (!me.sure) me.sure = true; else { const r = k.forget(me.uid, T); me.sure = false; if (r.ok) { me.uid = null; me.d = draft(); fresh(); } else me.err = say(r); } }
    paint();
  });
  $('cu').addEventListener('input', e => { const f = e.target.dataset.d; if (!f) return; if (f === 'ref' || f === 'tx') me[f] = e.target.value; else if (['name', 'phone', 'to'].includes(f)) me.login[f] = e.target.value; else if (f === 'code') me.login.typed = e.target.value; else me.d[f] = e.target.value; });
  $('v1').addEventListener('change', e => {
    const { name: f, value: v, checked } = e.target, d = me.d;
    if (f === 'pm') me.method = v; else if (f === 'sv') { d.service = v; } else if (f === 'sz') d.size = v; else if (f === 'zn') d.zone = v; else if (f === 'ac') d.access = v; else if (f === 'at') d.at = v === 'now' ? null : +v; else if (f === 'why') me.why = v; else if (f === 'ab') me.ab = v;
    else if (f === 'ad') d.addons = checked ? [...d.addons, v] : d.addons.filter(x => x !== v); else if (e.target.id === 'mk') me.mk = checked; else if (e.target.id === 'mk2') k.setMarketing(me.uid, checked, T); else return;
    me.err = ''; paint(); swapped = 0;
  });
  $('v1').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.dataset.d) { const b = $('v1').querySelector('.big:not([disabled])'); if (b) { swapped = 0; b.click(); } } });
  $('m1').addEventListener('click', e => { if (me.screen !== 'book' || (mine() ? me.edit !== 'place' : me.step !== 'place')) return; const r = e.currentTarget.getBoundingClientRect(), v = cam.m1; me.d.place = R.nearest((e.clientX - r.left - r.width / 2) / v.s + v.x, (e.clientY - r.top - r.height / 2) / v.s + v.y); paint(); });
  $('co').addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return; const a = b.dataset.c, c = C(view), o = c.lock && O(c.lock); me.cerr = '';
    if (a === 'on' || a === 'off') k.setOnline(view, a === 'on', T);
    else if (a === 'yes' || a === 'no') { k.answer(view, o.id, a === 'yes', T); me.cash = me.ccall = false; if (a === 'no') follow = true; }
    else if (a === 'call') me.ccall = !me.ccall;
    else if (a === 'slow') k.delay(view, o.id, 10, val('slow'), T);
    else if (a === 'step') { const to = b.dataset.to; if (to === 'arrived') arrive(c, o); else { const r = k.advance(view, o.id, to, { cashCollected: !!me.cash }, T); if (r.ok && to === 'on_way' && !r.repeated) depart(c, o); if (r.ok) me.ccall = false; me.cerr = { COLLECT_CASH: 'علّم إنك استلمت الكاش الأول.', CHECKLIST: 'كمّل قايمة الفحص الأول. لو حاجة ما اتعملتش، اختار السبب.' }[r.code] || ''; } }
    paint();
  });
  /* phone photos are large: keep a small copy only */
  async function shrink(file) { const i = await createImageBitmap(file), s = Math.min(1, 800 / Math.max(i.width, i.height)), v = document.createElement('canvas'); v.width = i.width * s; v.height = i.height * s; v.getContext('2d').drawImage(i, 0, 0, v.width, v.height); return v.toDataURL('image/jpeg', .75); }
  $('co').addEventListener('change', e => {
    const x = e.target, c = C(view), o = c.lock && O(c.lock); me.cerr = '';
    if (x.id === 'pick') { view = x.value; follow = false; } else if (x.id === 'auto') auto = x.checked; else if (x.id === 'cash') me.cash = x.checked; else if (x.dataset.i) k.mark(view, o.id, +x.dataset.i, x.checked ? 'ok' : null, T); else if (x.dataset.skip) k.mark(view, o.id, +x.dataset.skip, x.value || null, T);
    else if (x.id === 'shot' && x.files[0]) { const cid = view; shrink(x.files[0]).then(src => { const r = k.photo(cid, o.id, src, T); if (!r.ok) me.cerr = r.code === 'ENOUGH_PHOTOS' ? '٤ صور كفاية.' : 'الصورة اتأخرت والخطوة عدّت.'; }, () => { me.cerr = 'الصورة ما اتفتحتش. جرّب صورة تانية.'; }).then(() => { $('v2')._h = ''; paint(); }); return; } else return;
    paint(); swapped = 0;
  });
  $('ct').addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return; const a = b.dataset.k; ui.oerr = '';
    if (a === 'filter') ui.filter = b.dataset.v; else if (a === 'open') ui.open = b.dataset.o; else if (a === 'shut') ui.open = null; else if (a === 'kill') k.cancel(ui.open, 'staff', T, val('csel'));
    else if (a === 'assign') { const r = k.assign(ui.open, val('asel'), T); if (!r.ok) ui.oerr = { TOO_EARLY: 'لسه بدري. المندوب بيتحدد قبل الميعاد بربع ساعة عشان ما يتقفلش من بدري.', COURIER_BUSY: 'المندوب ده مش متاح دلوقتي.' }[r.code] || 'الأوردر ده مش مستني مندوب.'; } else return;
    paint(); if (a === 'open') $('odetail').scrollIntoView({ block: 'nearest' });
  });
  $('shop').addEventListener('change', e => {
    const x = e.target, [f, id] = x.id.split('-'), v = x.type === 'checkbox' ? x.checked : x.value === '' ? null : Number(x.value);
    const r = f === 'sp' ? k.setService(id, { price: v, ...(v ? {} : { on: false }) }, T) : f === 'sm' ? k.setService(id, { minutes: v, ...(v ? {} : { on: false }) }, T) : f === 'so' ? k.setService(id, { on: v }, T) : f === 'ap' ? k.setAddon(id, { price: v, ...(v ? {} : { on: false }) }, T) : f === 'ao' ? k.setAddon(id, { on: v }, T) : f === 'ze' ? k.setExtra(id, v || 0, T) : f === 'zo' ? k.setZone(id, v, T) : k.setDiscount(v || 0, T);
    ui.serr = r.ok ? '' : { NOT_READY: 'حدد السعر والوقت الأول، وبعدها شغّلها.', BAD_NUMBER: 'اكتب رقم صحيح أكبر من صفر.' }[r.code] || 'مش هينفع.'; $('shop')._h = ''; x.blur(); paint();
  });
  $('todo').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const { k: a, p, t } = b.dataset; if (a === 'in') k.reviewTransfer(p, true, T); if (a === 'miss') { k.reviewTransfer(p, false, T); if (mine() && k.state.payments.get(p).order === me.order) me.err = 'التحويل ما وصلش عندنا. راجع رقم العملية أو اختار طريقة تانية.'; } if (a === 'back') k.refunded(p, T); if (a === 'ans') k.reply(t, 'staff', val('r' + t), T); if (a === 'close') k.closeTicket(t, T); paint(); });
  $('lab').addEventListener('click', e => {
    const f = (e.target.closest('[data-f]') || { dataset: {} }).dataset.f; if (!f) return; let s = '';
    const probe = k.state.catalog.services.some(x => x.on) && k.state.catalog.zones.some(x => x.on); if (!probe) { $('labout').textContent = 'شغّل خدمة ومنطقة واحدة على الأقل الأول.'; return; }
    const online = (o, key, m = 'card') => k.pay({ key, order: o.id, method: m }, T).payment, ok = (p, ev, amount = O(p.order).price) => k.gateway({ event: ev, payment: p.id, result: 'success', amount }, T), id = 'f' + (++n);
    if (f === 'tap') { const o = newOrder(); let p; for (let i = 0; i < 10; i++) p = online(o, id + i); ok(p, id); s = `١٠ ضغطات، واتسجل ${ar(k.payOf(o.id).length)} دفعة بس.`; }
    if (f === 'bank') { const o = newOrder(), p = online(o, id); ok(p, id); const r = ok(p, id); s = r.repeated ? 'الرد التاني اتعرف إنه مكرر واتجاهلناه. الأوردر مدفوع مرة واحدة.' : 'خطأ: الرد اتحسب مرتين.'; }
    if (f === 'amount') { const o = newOrder(), p = online(o, id), r = ok(p, id, 15); s = r.code === 'AMOUNT_MISMATCH' ? `البنك قال ١٥ جنيه والمفروض ${egp(o.price)}. الأوردر وقف وراح لـ«محتاج قرار منك».` : 'خطأ: المبلغ عدّى.'; }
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
    if (soft && down) return;                     // never swap a button from under a finger
    const o = mine(); if (follow && o && o.courier) view = o.courier; if (o && o.status === 'done') follow = true;
    const a = $('v1')._h, b = $('v2')._h; if (!soft || !typing($('v1'))) put($('v1'), customer());
    if (!soft || !typing($('v2'))) put($('v2'), courier());
    if (!soft && (a !== $('v1')._h || b !== $('v2')._h)) swapped = performance.now();
    const last = [...k.state.log].reverse().find(e => e.type === 'offered'); if (last && O(last.order).offer && O(last.order).courier) { const w = O(last.order); lastWhy = { o: w.id, list: w.offer.ranking, why: w.why }; }
    if (!soft || !typing($('ct'))) control();
    const tab = (t, base, mark) => { const b = document.querySelector(`[data-t=${t}]`), x = base + (mark ? ` (${mark})` : ''); if (b.textContent !== x) b.textContent = x; };
    tab('co', 'المندوب', o && o.courier && manual(o) && o.status !== 'done' ? 'دورك' : ''); tab('ct', 'التحكم', $('todo').querySelector('.card') ? 'قرار' : '');
    $('clock').textContent = hm(T); $('acct').textContent = acc() && acc().name ? 'حسابي' : 'دخول';
  }
  let prev = 0, slow = 0, down = false; addEventListener('pointerdown', () => { down = true; }, true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => { down = false; }, 60), true);
  function frame(t) {
    const dt = Math.min(.1, (t - prev) / 1000 || 0); prev = t; const o = mine(), wait = o && o.status === 'offered' && manual(o);
    T += dt * (wait ? Math.min(1, speed) : speed); world(); maps(); if (t - slow > 250) { slow = t; paint(true); } requestAnimationFrame(frame);
  }
  window.WashooDemo = { k, me, get T() { return T; }, skip(s) { for (let i = 0; i < s; i += 5) { T += 5; world(); } paint(); } };
  WashooDemo.skip(1500); requestAnimationFrame(frame);
})();
