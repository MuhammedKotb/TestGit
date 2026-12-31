// نفس الدايرتين طول الصفحة: ساعتين حيطة، ثم عجلتين، ثم الواوين في كلمة واشو
{
const $ = i => document.getElementById(i), cv = $('c'), c = cv.getContext('2d', { alpha: false }), { F, L, R, O, at } = brush(c), TAU = Math.PI * 2;
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]), tw = (a, b, t) => a + (b - a) * t;
let P = {}, vw = 0, vh = 0, floor = 0, floor2 = 0, dpr = 1, s = 0, last = 0, run = true, t0 = 0;
const CUT = [[0, 0, 20, 'طريق'], [0, 20, 60, 'طابور'], [1, 0, 40, 'غسيل'], [1, 40, 60, 'رجوع']];
// خطوط الموتسيكل اللي بتترسم قبل ما يتملي
const LINES = [[0, 0, 'M118-52L72-112'], [0, 0, 'M-126-52L-88-182'], [0, 0, 'M-58-126H40L56-62C52-46 40-42 24-42H-34C-50-42-58-52-60-66Z'], [0, 0, 'M-92-172C-70-192-18-190 2-164L26-138H-60C-82-140-96-154-92-172Z'], [0, 0, 'M-12-142C10-156 96-156 124-148C132-144 130-130 120-128H8C-6-128-16-134-12-142Z'], [0, 0, 'M-88-182L-76-216L-52-222'], [0, 0, 'M70-288H192Q204-288 204-276V-164Q204-152 192-152H70Q58-152 58-164V-276Q58-288 70-288Z'],
  [30, -146, 'M-24 8C-34-24-46-62-40-88C-34-104-8-106 4-92C22-68 26-26 22 10C8 18-12 18-24 8Z'], [30, -146, 'M0 0L-64 6L-42 78'], [30, -146, 'M-14-78L-50-38L-82-62'], [30, -146, 'M-54-124C-60-158-34-180-6-176C22-172 34-148 26-122C24-112 14-108 2-108H-42C-50-108-53-114-54-124Z']].map(l => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', l[2]); return [...l, e.getTotalLength()]; });

function hand(a, len, w, col) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(-Math.sin(a) * len * .16, Math.cos(a) * len * .16); c.lineTo(Math.sin(a) * len, -Math.cos(a) * len); c.stroke(); }
function draw(p, now) {
  const small = vw < 821, D = new Date(), mn = D.getMinutes() + D.getSeconds() / 60, hr = D.getHours() + mn / 60;
  // ألوان الخلفية: وقت ضايع، ثم وقتك
  const mine = ease(seg(p, .425, .485)), back = mix(P.bg, mix(P.hi, P.paper, .25), mine); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = back; c.fillRect(0, 0, vw, vh);
  const free = vh - floor, r0 = small ? Math.min(vw * .222, (free - 76) / 2) : Math.min(vw * .112, vh * .25), gap = r0 * (small ? 1.09 : 1.13), cx = small ? vw / 2 : vw * .285, cy = small ? floor + (free - 26) / 2 : vh * .52;
  const bs = small ? Math.min(vw / 440, (vh * .88 - floor2 - 16) / 332) : Math.min(vw * .4 / 400, vh * .56 / 330), bx = cx + (small ? 0 : 10), by = small ? vh * .88 : vh * .75;   // الموتسيكل
  const ls = small ? vw / 512 : Math.min(vw * .44 / 482, vh * .62 / 250), lx = cx + 161 * ls, ly = small ? floor + (vh - floor) * .64 : vh * .62;                  // اللوجو
  const q = ease(seg(p, .58, .66)), e = ease(seg(p, .85, .93)), m = p < .42 ? 120 * seg(p, .1, .34) : 120 * (1 - ease(seg(p, .45, .59))), spin = -(p - .6) * 60;
  const solid = ease(seg(p, .69, .73)) * (1 - seg(p, .84, .87)), lines = ease(seg(p, .625, .71)) * (1 - seg(p, .72, .745));
  if (q && e < 1) { c.globalAlpha = q * (1 - e); c.strokeStyle = P.ink; c.lineWidth = Math.max(3, 4 * bs); c.lineCap = 'round'; const y = by + 5 * bs; c.beginPath(); c.moveTo(0, y); c.lineTo(vw * q, y); c.stroke(); c.globalAlpha = 1; }
  if (lines) at(bx, by, () => { c.strokeStyle = P.ink; c.lineWidth = 4; c.lineCap = c.lineJoin = 'round'; LINES.forEach(([x, y, d, n], i) => { const k = clamp(lines * 1.7 - i * .06); if (!k) return; c.save(); c.translate(x, y); c.setLineDash([n, n + 9]); c.lineDashOffset = n * (1 - k); c.stroke(path(d)); c.restore(); }); }, bs);
  for (const i of [0, 1]) {
    let x = cx + (i ? -gap : gap), y = cy, r = r0; const wx = bx + WHEELS[i] * bs, wy = by - 52 * bs, gx = lx - 330 * i * ls, gy = ly - 45 * ls;
    x = tw(tw(x, wx, q), gx, e); y = tw(tw(y, wy, q), gy, e) - Math.sin(q * Math.PI) * r0 * .12; r = tw(tw(r, 53 * bs, q), 62 * ls, e); const th = tw(tw(.115, .27, q), .55, e);
    O(x, y, r, P.ink); O(x, y, r * (1 - th), mix(mix(P.paper, P.dark, seg(q, .55, 1)), back, e));
    c.save(); c.translate(x, y); const f = r * (1 - th), a = 1 - seg(q, .3, .75);
    if (a) {
      c.save(); c.beginPath(); c.arc(0, 0, f, 0, TAU); c.clip(); c.globalAlpha = a;
      for (const [d, from, to, name] of CUT) if (d === i) {
        const got = clamp(m - i * 60, 0, 60); if (got <= from) continue; const z = Math.min(got, to), A = from / 60 * TAU - Math.PI / 2, B = z / 60 * TAU - Math.PI / 2, wash = name === 'غسيل', dim = name === 'طابور';
        c.fillStyle = wash ? P.hi : dim ? P.pop === P.ink ? mix(P.ink, P.bg, .22) : P.pop : mix(P.bg, P.pop === P.ink ? P.ink : P.pop, .3); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, f, A, B); c.fill();
        const on = clamp((z - from) / (to - from) * 2 - 1); if (on) { const M = (from + to) / 120 * TAU, rr = f * .56; c.globalAlpha = a * on; c.fillStyle = dim ? P.paper : P.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; const fs = Math.max(13, f * .17); c.font = `700 ${fs}px Alexandria`; c.fillText(name, Math.sin(M) * rr, -Math.cos(M) * rr - fs * .42); c.font = `400 ${fs * .92}px Alexandria`; c.fillText(ar(to - from) + ' د', Math.sin(M) * rr, -Math.cos(M) * rr + fs * .78); c.globalAlpha = a; }
      }
      c.restore(); c.globalAlpha = a; for (let k = 0; k < 12; k++) { c.save(); c.rotate(k * Math.PI / 6); R(-f * (k % 3 ? .012 : .02), -f * .95, f * (k % 3 ? .024 : .04), f * (k % 3 ? .07 : .12), f * .012, P.ink); c.restore(); }
    }
    const live = 1 - ease(seg(p, .03, .1)), boot = calm ? 1 : outQ(clamp((now - 250) / 1500)), wind = (1 - boot) * -9;
    const H = (hr + i * 2) / 12 * TAU, M = mn / 60 * TAU, got = clamp(m - i * 60, 0, 60) / 60 * TAU, logo = seg(p, .9, .95);
    if (a) { c.globalAlpha = a * live; if (live) hand(H + wind / 12, f * .54, f * .07, P.ink); c.globalAlpha = a; hand(tw(got, (M % TAU) + wind, live), f * .8, f * .045, P.pop === P.ink ? mix(P.ink, P.bg2, .15) : P.pop); O(0, 0, f * .07, P.ink); }
    const sp = seg(q, .5, 1) * (1 - seg(e, 0, .35)); if (sp) { c.globalAlpha = sp; c.rotate(spin); for (let k = 0; k < 5; k++) { c.rotate(Math.PI * .4); R(-r * .066, -r * .7, r * .132, r * .66, r * .05, P.paper); } O(0, 0, r * .22, mix(P.paper, P.ink, .34)); O(0, 0, r * .09, P.dark); }
    c.restore();
    if (logo) { c.save(); c.translate(x, y); c.globalAlpha = logo; hand(0, r * .4, r * .15, P.pop === P.ink ? P.ink : P.pop); hand(TAU / 6 * outQ(logo), r * .3, r * .15, P.pop === P.ink ? P.ink : P.pop); c.restore(); }
    c.globalAlpha = 1;
    if (live) { const T = new Date(+D + i * 72e5), h12 = T.getHours() % 12 || 12, y2 = y + r * 1.36; c.globalAlpha = live; c.fillStyle = P.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; const fs = small ? 15 : Math.max(16, r * .115); c.font = `500 ${fs}px Alexandria`; c.fillText(`${i ? 'بعد ساعتين' : 'دلوقتي'} ${ar(h12)}:${ar(String(T.getMinutes()).padStart(2, '0'))}`, x, y2 + 4); c.globalAlpha = 1; }
  }
  if (solid) { c.globalAlpha = solid; at(bx, by, () => rider(c, P, { wheels: false, box: P.paper, bob: calm ? 0 : Math.sin(p * 420) * 1.6 }), bs); c.globalAlpha = 1; }
  const w = seg(p, .885, .97); if (w) at(lx, ly, () => { c.setLineDash([360, 420]); c.lineDashOffset = 360 * (1 - ease(w)); L(P.ink, 34, WORD); L(P.ink, 34, TAIL); c.setLineDash([]); [[-229, -117], [-179, -117], [-204, -161]].forEach(([x, y], i) => { const k = outQ(clamp(w * 4 - 2.4 - i * .35)); if (k) O(x, y, 16 * k, P.ink); }); }, ls);
  $('n').textContent = ar(Math.round(clamp(p < .42 ? m : 120, 0, 120)));
}
const ride = $('ride'), says = [...document.querySelectorAll('.say')], wins = [[-1, -.5, .05, .09], [.1, .14, .41, .45], [.46, .5, .58, .61], [.66, .7, .82, .85], [.91, .95, 2, 3]];
function frame(t) {
  t0 ||= t; const dt = Math.min(60, t - last || 16), g = clamp(-ride.getBoundingClientRect().top / (ride.offsetHeight - innerHeight)); last = t; s = calm || Math.abs(g - s) < .00002 ? g : s + (g - s) * (1 - Math.exp(-dt / 130));
  if (run) { draw(s, t - t0); says.forEach((el, i) => { const [a, b, d, e] = wins[i], on = seg(s, a, b) * (1 - seg(s, d, e)); el.style.visibility = on > .01 ? 'visible' : 'hidden'; el.style.opacity = on; el.style.transform = calm ? '' : `translateY(${(1 - outQ(seg(s, a, b))) * 30 - outQ(seg(s, d, e)) * 30}px)`; }); }
  requestAnimationFrame(frame);
}
new IntersectionObserver(e => run = e[0].isIntersecting).observe(ride);
const size = () => { const r = cv.getBoundingClientRect(); vw = r.width; vh = r.height; floor = below([says[0]]); floor2 = below([says[3]]); dpr = Math.min(devicePixelRatio || 1, 2); cv.width = vw * dpr; cv.height = vh * dpr; };
addEventListener('resize', size); addEventListener('pal', () => P = colours()); P = colours(); size(); requestAnimationFrame(frame); document.fonts.ready.then(size);
}
