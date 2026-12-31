// العربية مراية: السما والمدينة مرسومين بالكود، وبينعكسوا على جنب العربية
{
const $ = i => document.getElementById(i), cv = $('c'), c = cv.getContext('2d', { alpha: false });
const mx = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = (a, o = 1) => `rgba(${a.map(Math.round)},${o})`;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// صبح، ضهر، عصر، مغرب، ليل
const SKY = [
  { a: '#6FA9D0', b: '#B4D5E6', d: '#F7E7D2', cl: '#FFFFFF', cs: '#B7CBDB', far: '#A6BFCE', near: '#5F8199', g1: '#A7998A', g2: '#4E4F55' },
  { a: '#2F7DBB', b: '#86BFE2', d: '#DDEEF2', cl: '#FFFFFF', cs: '#A9C5DA', far: '#8DB0C7', near: '#41698A', g1: '#8F8A84', g2: '#3F444D' },
  { a: '#4E8FC2', b: '#A8CFE0', d: '#FCE6BC', cl: '#FFF6E4', cs: '#B9BECB', far: '#A9B3BE', near: '#5C6A82', g1: '#968373', g2: '#45414A' },
  { a: '#3A4685', b: '#D67A74', d: '#FFC88B', cl: '#FFD9AE', cs: '#9C4C68', far: '#A55E70', near: '#46294A', g1: '#5E3A46', g2: '#21182B' },
  { a: '#080F26', b: '#17244B', d: '#38426F', cl: '#5D6CA3', cs: '#121B3D', far: '#1A2547', near: '#070B1C', g1: '#121932', g2: '#05070F' }
].map(o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, hex(v)])));
const tone = (k, t) => { const i = Math.min(3, Math.floor(t)); return mx(SKY[i][k], SKY[i + 1][k], t - i); };

// سحاب: ضوضاء متدرجة، بتتكرر أفقيًا من غير فاصل
function clouds(w, h) {
  const N = new Float32Array(w * h); let amp = .5, sum = 0;
  for (let o = 0; o < 6; o++) {
    const gw = 4 << o, gh = 5 << o, G = Float32Array.from({ length: gw * (gh + 2) }, rnd);
    for (let y = 0; y < h; y++) { const fy = y / h * gh, yi = fy | 0, v = fy - yi, vv = v * v * (3 - 2 * v);
      for (let x = 0; x < w; x++) { const fx = x / w * gw, xi = fx | 0, u = fx - xi, uu = u * u * (3 - 2 * u), a = yi * gw + xi, b = yi * gw + (xi + 1) % gw, p = G[a] + (G[b] - G[a]) * uu, q = G[a + gw] + (G[b + gw] - G[a + gw]) * uu; N[y * w + x] += amp * (p + (q - p) * vv); } }
    sum += amp; amp *= .52;
  }
  return SKY.map(s => {
    const k = document.createElement('canvas'); k.width = w; k.height = h; const x2 = k.getContext('2d'), im = x2.createImageData(w, h), D = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, n = N[i] / sum, up = N[Math.max(0, y - 7) * w + (x + w - 5) % w] / sum, L = clamp(.62 + (n - up) * 6), e = Math.min(1, y / h * 6, (1 - y / h) * 5); for (let j = 0; j < 3; j++) D[i * 4 + j] = s.cs[j] + (s.cl[j] - s.cs[j]) * L; D[i * 4 + 3] = smooth(.49, .7, n) * 245 * e; }
    x2.putImageData(im, 0, 0); return k;
  });
}
const TEX = clouds(1024, 384);

const { far, near, TW } = CITY;
const HZ = -122; let bikeX = 640, Q = {}; const toHex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
function world(x, t, sh) {
  let g = x.createLinearGradient(0, -420, 0, HZ); g.addColorStop(0, rgb(tone('a', t))); g.addColorStop(.6, rgb(tone('b', t))); g.addColorStop(1, rgb(tone('d', t))); x.fillStyle = g; x.fillRect(-1500, -1500, 4000, 1500 + HZ + 2);
  const nt = seg(t, 3.35, 4), sun = seg(t, 2.1, 2.7) * (1 - seg(t, 3.1, 3.5));
  if (nt) { x.fillStyle = rgb([255, 255, 255], nt * .8); for (let i = 0; i < 90; i++) x.fillRect((i * 613) % 1700 - 350, -430 + (i * 379) % 290, .5 + i % 3 * .25, .5 + i % 3 * .25); }
  if (sun > 0) { const sx = 505, sy = HZ - 24 + (t - 3) * 46; g = x.createRadialGradient(sx, sy, 0, sx, sy, 230); g.addColorStop(0, `rgba(255,226,170,${.95 * sun})`); g.addColorStop(.1, `rgba(255,190,120,${.6 * sun})`); g.addColorStop(1, 'rgba(255,150,100,0)'); x.fillStyle = g; x.fillRect(200, -420, 620, 420 + HZ); x.fillStyle = `rgba(255,240,208,${sun})`; x.beginPath(); x.arc(sx, sy, 17, 0, 7); x.fill(); }
  const i = Math.min(3, Math.floor(t)), W = 1150, ox = ((sh * .3) % W + W) % W;
  for (const [tx, al] of [[TEX[i], 1], [TEX[i + 1], t - i]]) if (al > .01) { x.globalAlpha = al; for (let k = -2; k < 2; k++) x.drawImage(tx, ox + k * W, -425, W + .5, 312); }
  x.globalAlpha = 1;
  for (const [L, sp, col, h, w] of [[far, .5, 'far', 1, .5], [near, .9, 'near', 1, 1]]) for (let k = -2; k < 2; k++) { const o = ((sh * sp) % TW + TW) % TW + k * TW; if (o > 1900 || o + TW < -900) continue; x.save(); x.translate(o, HZ + 1); x.fillStyle = rgb(tone(col, t)); x.fill(L.p); if (nt || sun > .3) { x.fillStyle = `rgba(255,205,120,${Math.max(nt, sun * .55) * (.45 + w * .5)})`; x.fill(L.win); } x.restore(); }
  g = x.createLinearGradient(0, HZ, 0, -30); g.addColorStop(0, rgb(tone('g1', t))); g.addColorStop(1, rgb(tone('g2', t))); x.fillStyle = g; x.fillRect(-1500, HZ, 4000, 1500);
  x.fillStyle = rgb(mx(tone('g1', t), tone('d', t), .35)); x.fillRect(-1500, HZ, 4000, 1.6); x.fillStyle = rgb(mx(tone('g2', t), tone('d', t), .3)); for (let k = -30; k < 60; k++) x.fillRect(k * 44 + ((sh * 1.4) % 44), HZ + 24, 20, 1.1);
  // واشو ماشي في الانعكاس
  x.save(); x.translate(bikeX, HZ + 17); x.scale(.118, .118); const T = Q[Math.round(clamp(t, 0, 4) * 8)] ||= Object.fromEntries(Object.entries(K.P).map(([n, v]) => [n, mix(v, toHex(tone('near', t)), t < 2 ? .06 : Math.min(.5, .06 + (t - 2) * .3))])); rider(x, T, { spin: bikeX / 6, light: nt }); x.restore();
}

// العربية، ووشّها ناحية الشمال
const B = Object.fromEntries(Object.entries(CAR).map(([k, d]) => [k, new Path2D(d)]));
const refl = document.createElement('canvas'), rx = refl.getContext('2d');
const pan = document.createElement('canvas'), px = pan.getContext('2d'), PS = 2; pan.width = 1060 * PS; pan.height = refl.height = 320 * PS; refl.width = 1000 * PS;
const hump = (x, m, w) => Math.exp(-(((x - m) / w) ** 2));
const lift = x => -20 * hump(x, 193, 105) - 22 * hump(x, 812, 112) + 13 * hump(x, 20, 70) + 13 * hump(x, 985, 60), slip = x => 46 * hump(x, 120, 90) - 46 * hump(x, 890, 95);
let K = {};
function bend() { rx.clearRect(0, 0, refl.width, refl.height); for (let x = 4; x < 996; x += 2) rx.drawImage(pan, (x + slip(x) + 30) * PS, 0, 2 * PS + 1, pan.height, x * PS, lift(x) * PS, 2 * PS + 1, pan.height); }
function strips(a) { c.globalAlpha = a; c.drawImage(refl, 0, -340, 1000, 320); c.globalAlpha = 1; }
function wheel(x) {
  const g = c.createRadialGradient(x, -74, 40, x, -74, 74); g.addColorStop(0, '#0b0f16'); g.addColorStop(1, '#1b2029'); c.fillStyle = g; c.beginPath(); c.arc(x, -74, 74, 0, 7); c.fill();
  c.fillStyle = '#2a3038'; c.beginPath(); c.arc(x, -74, 56, 0, 7); c.fill(); c.fillStyle = '#7d858f'; c.beginPath(); c.arc(x, -74, 34, 0, 7); c.fill(); c.fillStyle = '#4a515b'; c.beginPath(); c.arc(x, -74, 31, 0, 7); c.fill();
  c.save(); c.translate(x, -74); const s = c.createLinearGradient(0, -56, 0, 56); s.addColorStop(0, '#f1f4f7'); s.addColorStop(1, '#8b949f'); c.fillStyle = s; c.rotate(.3);
  for (let i = 0; i < 5; i++) { c.rotate(Math.PI * .4); c.beginPath(); c.moveTo(-9, -6); c.lineTo(-13, -54); c.lineTo(-5, -55.5); c.lineTo(0, -20); c.lineTo(5, -55.5); c.lineTo(13, -54); c.lineTo(9, -6); c.fill(); }
  c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = s; c.beginPath(); c.arc(0, 0, 55, 0, 7); c.stroke(); c.fillStyle = '#39414b'; c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fill(); c.restore();
}
function car(t, sh, wash, night) {
  px.setTransform(PS, 0, 0, PS, 30 * PS, 340 * PS); world(px, t, sh); bend();
  // ضل على الأرض
  c.save(); c.scale(1, .05); let g = c.createRadialGradient(500, 0, 120, 500, 0, 560); g.addColorStop(0, rgb(K.shade, .62)); g.addColorStop(.75, rgb(K.shade, .3)); g.addColorStop(1, rgb(K.shade, 0)); c.fillStyle = g; c.beginPath(); c.arc(500, 0, 560, 0, 7); c.fill(); c.restore();
  c.fillStyle = '#0a0d14'; c.beginPath(); c.arc(193, -74, 91, Math.PI, 0); c.arc(795, -74, 91, Math.PI, 0); c.fill(); c.fillRect(102, -78, 784, 42);
  c.fillStyle = '#11151d'; c.fill(B.sill); wheel(193); wheel(795);
  c.save(); c.clip(B.body); c.fillStyle = '#101a2b'; c.fillRect(0, -340, 1000, 300); strips(.94);
  // تفاصيل الصاج
  g = c.createLinearGradient(0, -206, 0, -50); g.addColorStop(0, 'rgba(8,14,26,0)'); g.addColorStop(.5, 'rgba(8,14,26,.1)'); g.addColorStop(1, 'rgba(8,14,26,.72)'); c.fillStyle = g; c.fillRect(0, -206, 1000, 160);
  c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = 'rgba(8,14,26,.2)'; c.save(); c.translate(0, 6); c.stroke(B.crease); c.restore(); c.lineWidth = 2.6; c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke(B.crease); c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke(B.low);
  c.lineWidth = 2; c.strokeStyle = 'rgba(8,14,26,.62)'; c.stroke(B.seams); c.save(); c.translate(1.8, 0); c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke(B.seams); c.restore();
  c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.28)'; for (const x of [193, 795]) { c.beginPath(); c.arc(x, -74, 95, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
  c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,.55)'; c.stroke(B.body);
  c.restore();
  c.fillStyle = '#0a101b'; c.fill(B.glass); c.save(); c.clip(B.glass); strips(.42); g = c.createLinearGradient(340, 0, 780, 0); g.addColorStop(.18, 'rgba(255,255,255,.2)'); g.addColorStop(.3, 'rgba(255,255,255,.04)'); g.addColorStop(.62, 'rgba(255,255,255,.14)'); g.addColorStop(.8, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(300, -340, 500, 130); c.fillStyle = '#080c14'; c.beginPath(); c.moveTo(556, -330); c.lineTo(574, -330); c.lineTo(578, -220); c.lineTo(556, -220); c.fill(); c.beginPath(); c.moveTo(700, -330); c.lineTo(706, -330); c.lineTo(728, -230); c.lineTo(719, -230); c.fill(); c.restore();
  c.lineWidth = 3; c.strokeStyle = 'rgba(214,224,232,.85)'; c.stroke(B.glass);
  for (const [x, y] of [[508, -190], [690, -197]]) { c.fillStyle = 'rgba(8,14,26,.45)'; c.beginPath(); c.roundRect(x, y + 3, 44, 7, 3.5); c.fill(); c.fillStyle = 'rgba(236,243,248,.92)'; c.beginPath(); c.roundRect(x, y, 44, 6, 3); c.fill(); }
  c.fillStyle = '#16202f'; c.fill(B.mirror); c.save(); c.clip(B.mirror); c.fillStyle = rgb(tone('a', t), .75); c.fillRect(340, -260, 70, 18); c.restore();
  c.fillStyle = night > .3 ? '#fff6dc' : '#eef5fa'; c.fill(B.lampF); c.lineWidth = 2; c.strokeStyle = 'rgba(8,14,26,.55)'; c.stroke(B.lampF); c.fillStyle = night > .3 ? '#ff4433' : '#b3271f'; c.fill(B.lampR);
  if (wash < 1) { // قبل الغسيل: مطفية، والنور بيعدّي عليها
    const e = lerp(1180, -180, wash); c.save(); c.clip(B.body); g = c.createLinearGradient(e - 130, 0, e, 0); g.addColorStop(0, rgb(K.dust, .95)); g.addColorStop(.7, rgb(K.dust, .8)); g.addColorStop(.86, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, -340, 1000, 300); c.globalAlpha = clamp((e - 0) / 200) * .5; c.lineWidth = 3; c.strokeStyle = rgb(mx(K.dust, [20, 20, 30], .4)); c.beginPath(); c.rect(0, -340, Math.max(0, e - 100), 320); c.clip(); c.stroke(B.seams); c.stroke(B.crease); c.fillStyle = rgb(mx(K.dust, [20, 24, 34], .62)); c.globalAlpha = .8; c.fill(B.glass); c.restore();
  }
}

let vw = 0, vh = 0, floor = 0, dpr = 1, s = 0, last = 0, run = true, t0 = 0;
const ride = $('ride'), says = [...document.querySelectorAll('.say')], wins = [[-1, -.5, .035, .085], [.21, .25, .35, .39], [.42, .46, .56, .6], [.63, .67, .76, .8], [.915, .955, 2, 3]];
function draw(p, now) {
  const small = vw < 821, zi = Math.min(small ? Math.max(vh * .001, vw / 640) : vw * .84 / 1000, (vh * (small ? .96 : .945) - floor - 16) / 336), zf = small ? vw / 170 : vw / 330;
  const inn = ease(seg(p, .05, .21)), out = ease(seg(p, .8, .93)), d = inn * (1 - out), z = zi * Math.pow(zf / zi, d), t = p < .5 ? lerp(.2, 1.7, seg(p, .06, .5)) : lerp(1.7, 3.95, seg(p, .5, .9)), sh = p * 900 + now / 130, night = out > 0 ? 1 : 0; bikeX = lerp(lerp(648, 380, seg(p, 0, .12)), small ? 440 : 330, d) + (small ? 1 : 2.1) * lerp(150, -150, seg(p, .19, .82)) * (inn * (1 - out)) + (out ? lerp(0, 160, out) : 0);
  const tx = 470, ty = small ? -215 : -178, ax = lerp(small ? 14 + 0 * zi : (vw - 1000 * zi) / 2, vw / 2 - tx * z, d), ox = d ? lerp(small ? 14 : (vw - 1000 * zi) / 2, vw / 2 - tx * z, Math.min(1, d * 1.6)) : ax, gy = lerp(vh * (small ? .96 : .945), vh / 2 - ty * z, d);
  const bgA = night ? K.night : K.bg, bgB = night ? mx(K.night, [0, 0, 0], .35) : K.bg2; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const fl = gy - 62 * z; c.fillStyle = rgb(bgA); c.fillRect(0, 0, vw, vh); c.fillStyle = rgb(bgB); c.fillRect(0, fl, vw, vh);
  c.setTransform(dpr * z, 0, 0, dpr * z, ox * dpr, gy * dpr);
  const al = smooth(.52, .9, d); if (al < 1) car(t, sh, calm ? 1 : clamp((now - 500) / 1700), night);
  if (al > 0) { c.globalAlpha = 1; if (al < 1) { const l = $('c').layer ||= document.createElement('canvas'); if (l.width !== cv.width || l.height !== cv.height) { l.width = cv.width; l.height = cv.height; } const q = l.getContext('2d'); q.setTransform(dpr * z, 0, 0, dpr * z, ox * dpr, gy * dpr); world(q, t, sh); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = al; c.drawImage(l, 0, 0); c.globalAlpha = 1; } else world(c, t, sh); }
  document.body.classList.toggle('dark', p > .6 && scrollY < ride.offsetHeight - 60);
}
function frame(t) {
  t0 ||= t; const dt = Math.min(60, t - last || 16), g = clamp(-ride.getBoundingClientRect().top / (ride.offsetHeight - innerHeight)); last = t; s = calm || Math.abs(g - s) < .00002 ? g : s + (g - s) * (1 - Math.exp(-dt / 130));
  if (run) { draw(s, calm ? 9e3 : t - t0); says.forEach((el, i) => { const [a, b, d, e] = wins[i], on = seg(s, a, b) * (1 - seg(s, d, e)); el.style.visibility = on > .01 ? 'visible' : 'hidden'; el.style.opacity = on; el.style.transform = calm ? '' : `translateY(${(1 - outQ(seg(s, a, b))) * 34 - outQ(seg(s, d, e)) * 34}px)`; }); }
  requestAnimationFrame(frame);
}
new IntersectionObserver(e => run = e[0].isIntersecting).observe(ride);
const size = () => { const r = cv.getBoundingClientRect(); vw = r.width; vh = r.height; floor = below([says[0], says[4]]); dpr = Math.min(devicePixelRatio || 1, 2); cv.width = vw * dpr; cv.height = vh * dpr; };
const pal = () => { K = { bg: hex(css('--bg')), bg2: hex(css('--bg2')), ink: hex(css('--ink')), dust: hex(css('--dust')) }; K.shade = mx(K.ink, [0, 0, 0], .3); K.night = mx(K.ink, [0, 0, 0], .45); K.P = colours(); Q = {}; };
addEventListener('resize', size); addEventListener('pal', pal); pal(); size(); requestAnimationFrame(frame); document.fonts.ready.then(size);
}
