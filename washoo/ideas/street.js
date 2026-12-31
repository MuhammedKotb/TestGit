// شارع واشو: كل الرسم هنا كود على canvas، والحركة كلها من مكان الـ scroll
{
const $ = i => document.getElementById(i), cv = $('c'), c = cv.getContext('2d');
const { F, L, R, O, at } = brush(c), D = path;
let P = {}, vw = 0, vh = 0, k = 1, dpr = 1, now = 0, night = 0;
function pal() {
  P = colours();
  Object.assign(P, { popL: mix(P.pop, '#ffffff', .4), popD: mix(P.pop, P.ink, .38), wallA: mix(P.paper, P.hi, .24), wallB: mix(P.paper, P.pop, .2), wallC: mix(P.paper, P.bg2, .6), stone: mix(P.paper, P.ink, .16), glass: mix(P.bg, P.ink, .52), road: mix(P.ink, P.bg2, .2), kerb: mix(P.paper, P.ink, .2), leaf: mix('#4F7F55', P.ink, .3), leaf2: mix('#6E9C62', P.ink, .14), wood: '#7E5A3C', warm: mix(P.sun, '#E0683F', .5) });
}
const lit = a => mix(a, P.sun, night * .85);

/* العربية المركونة: مطفية، والنور بيعدّي عليها فتلمع */
function parked(col, wash) {
  at(0, 0, () => {
    c.save(); c.scale(1, .05); let g = c.createRadialGradient(500, 0, 120, 500, 0, 540); g.addColorStop(0, 'rgba(8,12,20,.6)'); g.addColorStop(1, 'rgba(8,12,20,0)'); c.fillStyle = g; c.beginPath(); c.arc(500, 0, 540, 0, 7); c.fill(); c.restore();
    c.fillStyle = P.dark; c.beginPath(); c.arc(193, -74, 89, Math.PI, 0); c.arc(795, -74, 89, Math.PI, 0); c.fill(); c.fillRect(105, -76, 780, 40); F(P.dark, CAR.sill);
    for (const x of [193, 795]) at(x, -74, () => { O(0, 0, 74, '#0c1016'); O(0, 0, 56, '#c9d0d6'); O(0, 0, 49, '#20262e'); c.rotate(.3); for (let i = 0; i < 5; i++) { c.rotate(Math.PI * .4); F('#dfe5ea', 'M-9-6L-13-52H-4L0-20L4-52H13L9-6Z'); } O(0, 0, 13, '#dfe5ea'); });
    c.save(); c.clip(D(CAR.body)); g = c.createLinearGradient(0, -335, 0, -50); g.addColorStop(0, mix(col, '#ffffff', .5)); g.addColorStop(.42, mix(col, '#ffffff', .16)); g.addColorStop(.62, col); g.addColorStop(1, mix(col, P.dark, .72)); c.fillStyle = g; c.fillRect(0, -340, 1000, 300);
    c.globalAlpha = .22; F(P.dark, 'M0-112C60-126 110-150 193-152C290-150 330-124 460-122C600-122 660-126 720-146C770-160 850-160 900-146C940-136 970-122 1000-116V-40H0Z'); c.globalAlpha = 1; L('rgba(255,255,255,.6)', 4, CAR.crease); L('rgba(8,14,26,.5)', 3, CAR.seams); L('rgba(255,255,255,.4)', 7, CAR.body); c.restore();
    F(P.dark, CAR.glass); c.save(); c.clip(D(CAR.glass)); c.globalAlpha = .26; F('#ffffff', 'M470-330H560L480-215H380ZM620-330H650L570-215H540Z'); c.globalAlpha = 1; F('#070a10', 'M556-330H574L578-220H556ZM700-330H706L728-230H719Z'); c.restore(); L('rgba(226,234,240,.8)', 4, CAR.glass);
    F(P.dark, CAR.mirror); F('#FFF3D6', CAR.lampF); F('#C8342A', CAR.lampR); for (const [x, y] of [[508, -190], [690, -197]]) R(x, y, 44, 7, 3.5, 'rgba(240,246,250,.9)');
    if (wash < 1) { const e = lerp(1180, -160, wash), d = mix(P.dust, P.ink, .12); c.save(); c.clip(D(CAR.body)); g = c.createLinearGradient(e - 150, 0, e, 0); g.addColorStop(0, d); g.addColorStop(.72, d); g.addColorStop(.88, '#ffffff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.globalAlpha = .94; c.fillStyle = g; c.fillRect(0, -340, 1000, 300); c.beginPath(); c.rect(0, -340, Math.max(0, e - 110), 320); c.clip(); c.globalAlpha = .5; F(P.dark, CAR.glass); c.globalAlpha = .22; F(P.dark, 'M0-112C60-126 110-150 193-152C290-150 330-124 460-122C600-122 660-126 720-146C770-160 850-160 900-146C940-136 970-122 1000-116V-40H0Z'); L(P.dark, 3, CAR.seams); c.restore(); c.globalAlpha = 1; }
  }, .375);
}

/* الشارع */
function tree(h = 250) { L(P.wood, 11, `M0 0V${-h + 110}`); R(-62, -h - 36, 124, 152, 46, P.leaf); c.save(); c.beginPath(); c.roundRect(-62, -h - 36, 124, 152, 46); c.clip(); R(-78, -h - 48, 112, 140, 50, P.leaf2); c.restore(); R(-30, -8, 60, 8, 3, P.kerb); }
function lamp() { L(P.ink, 9, 'M0 0V-318C0-344-18-352-44-352'); R(-84, -360, 46, 14, 7, P.ink); if (night > .1) { c.globalAlpha = night * .26; F(P.hi, 'M-82-346H-40L22 0H-150Z'); c.globalAlpha = 1; R(-80, -348, 38, 7, 3, P.hi); } }
function shutter(x, y, open = 1) { R(x - 37, y - 50, 74, 100, 5, P.paper); R(x - 30, y - 43, 60, 86, 3, lit(P.glass)); L(P.paper, 5, `M${x} ${y - 42}V${y + 42}`); const w = 32; for (const s of open ? [-1, 1] : []) { const X = s < 0 ? x - 37 - w : x + 37; R(X, y - 50, w, 100, 4, P.pop); c.globalAlpha = .35; for (let i = 0; i < 8; i++) R(X + 5, y - 42 + i * 11, w - 10, 4, 2, P.popD); c.globalAlpha = 1; } }
function balcony(x, y) { R(x - 40, y - 62, 80, 116, 5, P.paper); R(x - 32, y - 54, 64, 108, 3, lit(mix(P.ink, P.bg, .35))); F(P.paper, `M${x - 32} ${y - 54}H${x - 4}C${x - 6} ${y - 10} ${x - 22} ${y + 20} ${x - 32} ${y + 34}Z`); }
function rail(x, y, w = 172) { R(x - w / 2, y + 46, w, 12, 4, P.stone); L(P.ink, 5, `M${x - w / 2 + 6} ${y + 2}H${x + w / 2 - 6}`); for (let i = 0; i <= 10; i++) L(P.ink, 3, `M${x - w / 2 + 9 + i * (w - 18) / 10} ${y + 2}V${y + 48}`); }
function person(x, y, w = 1) { c.globalAlpha = .82; R(x - 19 * w, y - 8, 38 * w, 62, 17, P.dark); O(x, y - 26, 15, P.dark); c.globalAlpha = 1; }
function home() {
  R(-300, -404, 600, 404, 0, P.wallA); c.globalAlpha = .07; R(170, -404, 130, 404, 0, P.ink); c.globalAlpha = 1; R(-312, -418, 624, 18, 5, P.paper); R(-300, -196, 600, 9, 0, P.stone);
  R(-232, -462, 74, 46, 8, mix(P.bg2, P.ink, .25)); L(P.ink, 6, 'M150-418V-446'); F(P.paper, 'M126-470C126-440 156-428 180-438Z'); L(P.ink, 4, 'M150-452L170-466');
  shutter(-206, -304); shutter(206, -304); balcony(0, -304); person(-14, -296); rail(0, -304);
  L(P.ink, 3, 'M-94-246H94'); F(P.pop, 'M-84-246H-48V-206H-60V-196H-72V-206H-84Z'); F(P.paper, 'M-36-246H-2V-200H-36Z'); F(mix(P.pop, P.hi, .6), 'M12-246H54V-226L46-222V-196H20V-222L12-226Z'); F(P.bg2, 'M66-246H88V-208H66Z');
  shutter(-206, -104); shutter(206, -104, 0); R(-52, -138, 104, 138, [52, 52, 0, 0], P.paper); R(-42, -128, 84, 128, [42, 42, 0, 0], P.popD); L(P.hi, 5, 'M0-122V0'); O(14, -58, 5, P.hi);
  L(P.wood, 3, 'M80-254V-86'); F(P.wood, 'M58-86H102L96-52H64Z'); F(P.hi, 'M64-88C68-104 92-104 96-88Z');                                       // السَّبَت
}
function office() {
  R(-300, -420, 600, 420, 0, mix(P.paper, P.ink, .42)); R(-312, -434, 624, 20, 4, P.ink); c.globalAlpha = .12; R(180, -414, 120, 414, 0, P.ink); c.globalAlpha = 1;
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const x = -272 + i * 112, y = -396 + r * 98; R(x, y, 96, 80, 5, (r * 5 + i) % 4 == 1 ? lit(P.paper) : lit(P.glass)); c.globalAlpha = .4; F('#fff', `M${x + 14} ${y + 80}L${x + 54} ${y}H${x + 70}L${x + 30} ${y + 80}Z`); c.globalAlpha = 1; if ((r * 5 + i) % 4 == 1) { c.save(); c.beginPath(); c.rect(x, y, 96, 80); c.clip(); person(x + (i % 2 ? 34 : 60), y + 48); c.restore(); } }
  R(-130, -110, 260, 110, [8, 8, 0, 0], P.ink); R(-116, -98, 110, 98, 4, lit(P.glass)); R(6, -98, 110, 98, 4, lit(P.glass)); R(-150, -122, 300, 16, 6, P.hi);
  for (const x of [-220, 220]) { R(x - 24, -36, 48, 36, 6, P.paper); O(x - 14, -52, 22, P.leaf); O(x + 14, -54, 22, P.leaf); O(x, -74, 24, P.leaf2); }
}
function chair(x, f = 1) { at(x, 0, () => { L(P.wood, 7, 'M-20 0V-46H22V0M22-46V-98'); L(P.wood, 5, 'M22-94C10-90 10-62 22-58'); R(-24, -52, 50, 9, 4, P.pop); }, f, 1); }
function cafe() {
  R(-320, -392, 640, 392, 0, P.wallB); R(-332, -406, 664, 18, 5, P.paper); c.globalAlpha = .07; R(200, -392, 120, 392, 0, P.ink); c.globalAlpha = 1;
  for (const x of [-222, 0, 222]) shutter(x, -326);
  R(-190, -262, 380, 62, 12, P.ink); c.fillStyle = P.hi; c.font = '50px Lalezar'; c.textAlign = 'center'; c.direction = 'rtl'; c.fillText('قهوة الناصية', 0, -214);
  R(-296, -158, 592, 158, 0, mix(P.ink, P.wood, .3)); c.globalAlpha = .5 + night * .4; for (const x of [-180, 0, 180]) { O(x, -112, 13, P.hi); } c.globalAlpha = 1;
  R(110, -132, 124, 72, 6, P.dark); R(117, -125, 110, 58, 3, '#4FA35E'); L('#fff', 2, 'M172-125V-67M117-96H227'); O(158, -90, 3.5, '#fff');
  for (let i = 0; i < 12; i++) F(i % 2 ? P.paper : P.pop, `M${-324 + i * 54}-198H${-270 + i * 54}V-160A27 20 0 0 1 ${-324 + i * 54}-160Z`);
  chair(-212, -1); person(-206, -84); chair(-78); person(-84, -84); L(P.ink, 7, 'M-146 0V-56'); R(-184, -66, 76, 11, 5, P.paper); R(-170, -84, 13, 18, 3, '#B4552D'); R(-134, -84, 13, 18, 3, '#B4552D'); L(P.ink, 13, 'M-206-42L-176-40L-176 0M-84-42L-114-40L-114 0');
  chair(74, -1); chair(196); L(P.ink, 7, 'M136 0V-56'); R(98, -66, 76, 11, 5, P.paper); R(128, -84, 13, 18, 3, '#B4552D');
}
function shop() {
  c.scale(.86, .86);
  R(-250, -330, 500, 330, 0, P.wallC); R(-262, -344, 524, 18, 5, P.paper); R(-250, -232, 500, 14, 0, P.pop);
  R(-196, -210, 392, 210, [10, 10, 0, 0], P.dark); R(-196, -210, 392, 34, [10, 10, 0, 0], mix(P.ink, P.paper, .45)); for (let i = 0; i < 3; i++) R(-196, -201 + i * 11, 392, 3, 0, P.ink);
  c.globalAlpha = .55; R(-168, -118, 128, 7, 3, P.paper); R(-168, -60, 128, 7, 3, P.paper); c.globalAlpha = 1; for (let i = 0; i < 5; i++) { R(-160 + i * 24, -146, 15, 28, 4, [P.hi, P.pop, P.paper][i % 3]); R(-160 + i * 24, -84, 15, 24, 4, [P.paper, P.hi, P.popL][i % 3]); }
  at(51, -262, () => wordmark(c, P.ink), .36);
}
function villa() {
  R(-260, -300, 520, 300, 0, P.wallA); R(-272, -314, 544, 18, 5, P.paper); shutter(-160, -212); shutter(160, -212); balcony(0, -206); rail(0, -206); R(-44, -116, 88, 116, [44, 44, 0, 0], P.pop); R(-190, -112, 84, 70, 5, lit(P.glass)); R(106, -112, 84, 70, 5, lit(P.glass));
}
function palms() { const p = new Path2D(); CITY.palm(p, 0, 34); CITY.palm(p, 11, 26); palms = () => at(0, 0, () => { c.fillStyle = P.leaf; c.fill(p); }, 8); palms(); }
function kiosk() { R(-84, -168, 168, 168, 6, P.pop); R(-70, -128, 140, 62, 4, P.dark); for (let i = 0; i < 7; i++) R(-64 + i * 19, -96, 13, 30, 3, [P.hi, P.paper, P.popL, '#E5785A'][i % 4]); F(P.hi, 'M-104-176H104L92-206H-92Z'); R(-84, -60, 168, 10, 3, P.paper); }
function pin() { const y = -Math.abs(Math.sin(now / 420)) * (calm ? 0 : 14); at(0, y - 170, () => { F(P.pop, 'M0 60C-58 4-76-26-76-62A76 76 0 0 1 76-62C76-26 58 4 0 60Z'); O(0, -64, 38, P.paper); O(0, -64, 13, P.ink); }); }

const GAP = 392, STOP = [1300, 2900, 4500, 6100];   // مكان وقفة الموتسيكل، والعربية قدامه
const items = [[-330, shop], [120, palms], [400, lamp], [690, villa], [980, tree], [STOP[0] + 300, home], [STOP[0] + 700, palms], [STOP[0] + 900, lamp], [STOP[0] + 1130, kiosk], [STOP[1] + 300, office], [STOP[1] + 690, tree], [STOP[1] + 860, lamp], [STOP[1] + 1090, villa], [STOP[2] + 300, cafe], [STOP[2] + 720, palms], [STOP[2] + 900, lamp], [STOP[2] + 1120, shop], [STOP[3] + 300, villa], [STOP[3] + 660, palms], [STOP[3] + 40, lamp], [STOP[3] + 860, lamp]];
const cars = [[0, () => P.pop === P.ink ? '#C9573A' : P.pop], [1, () => '#D9DEE0'], [2, () => mix(P.ink, '#3E6E8E', .45)], [3, () => '#B9422F']];
const blocks = Array.from({ length: 34 }, (_, i) => [i * 236 - 900, 150 + Math.abs(Math.sin(i * 5.3)) * 170, 190 + Math.abs(Math.sin(i * 2.1)) * 60, i % 3]);

/* الوقت: صبح، ضهر، عصر، ليل */
const wins = [[-1, -.5, .05, .09], [.18, .22, .32, .36], [.41, .45, .55, .59], [.64, .68, .78, .82], [.9, .94, 2, 3]], stops = [.27, .5, .73];
const legs = [[0, 0], [.21, STOP[0]], [.33, STOP[0]], [.44, STOP[1]], [.56, STOP[1]], [.67, STOP[2]], [.79, STOP[2]], [.92, STOP[3]], [1, STOP[3]]];
const curve = p => { let i = 0; while (i < legs.length - 2 && p > legs[i + 1][0]) i++; const q = seg(p, legs[i][0], legs[i + 1][0]), e = i ? ease(q) : q < .5 ? q : lerp(.5, 1, outQ((q - .5) * 2) * .5 + (q - .5)); return lerp(legs[i][1], legs[i + 1][1], i ? e : 1 - (1 - q) ** 1.8); };
const washed = i => i < 3 ? seg(s, [.22, .45, .68][i], [.31, .54, .77][i]) : seg(s, .925, .985);
const says = [...document.querySelectorAll('.say')];

function draw(p) {
  const u = curve(p), t = u / STOP[3], W = vw / k, H = vh / k, G = H - 112 - 72 / k, bx = W < 900 ? W - 212 : W * .6; night = ease(seg(p, .8, .92));
  const dusk = ease(seg(p, .54, .72)), up = mix(mix(P.bg, mix(P.warm, P.sun, .25), dusk * .9), mix(P.ink, '#000000', .2), night), dn = mix(mix(mix(P.bg, P.paper, .75), mix(P.sun, P.paper, .3), dusk), mix(P.ink, '#5C7A99', .42), night);
  c.setTransform(dpr * k, 0, 0, dpr * k, 0, 0); let g = c.createLinearGradient(0, 0, 0, G - 60); g.addColorStop(0, up); g.addColorStop(1, dn); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const sx = W * (.16 + t * .16), sy = G - 520 + seg(p, .1, .82) * 330; c.globalAlpha = 1 - night; g = c.createRadialGradient(sx, sy, 40, sx, sy, 330); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(sx - 330, sy - 330, 660, 660); O(sx, sy, 56, mix(P.paper, P.sun, .3 + dusk * .35));
  c.globalAlpha = night; at(W * .2, G - 560, () => F(P.paper, 'M14-36A38 38 0 1 0 36 14A31 31 0 1 1 14-36Z')); for (let i = 0; i < 46; i++) O((i * 397) % 1900 % W, (i * 131) % (G - 420) + 14, 1 + i % 3 * .6, P.paper); c.globalAlpha = 1;
  // الأفق، ثم العمارات البعيدة
  for (const [Y, sp, m] of [[CITY.far, .06, .1], [CITY.near, .1, .17]]) for (let i = -1; i < 2; i++) { const o = ((u * sp) % 4800 + 4800) % 4800 + i * 4800; if (o > W || o + 4800 < 0) continue; at(o, G - 96, () => { c.fillStyle = mix(dn, P.ink, m + night * .2); c.fill(Y.p); if (night) { c.globalAlpha = night * .5; c.fillStyle = P.hi; c.fill(Y.win); c.globalAlpha = 1; } }, 3.2); }
  R(0, G - 98, W, 100, 0, mix(dn, P.ink, .17 + night * .2));
  for (const [bu, h, w, n] of blocks) { const x = bx - (bu - u * .45); if (x < -200 || x > W + 200) continue; const col = mix(mix([P.wallC, P.wallA, P.wallB][n], dn, .5), P.ink, .05 + night * .46); g = c.createLinearGradient(0, G - 40 - h, 0, G); g.addColorStop(0, col); g.addColorStop(1, mix(col, dn, .55)); c.fillStyle = g; c.fillRect(x - w / 2, G - 40 - h, w, h + 40); for (let r = 0; r < h / 58 - 1; r++) for (let q = 0; q < 3; q++) R(x - w / 2 + 26 + q * (w - 74) / 2, G - 18 - h + r * 58, 24, 32, 2, night > .3 && (r * 3 + q + n) % 4 == 0 ? P.sun : mix(col, P.ink, .13)); }
  R(0, G - 12, W, 300, 0, mix(P.kerb, P.ink, night * .5)); c.lineCap = c.lineJoin = 'round';
  for (const [iu, fn] of items) { const x = bx - (iu - u); if (x > -440 && x < W + 440) { c.globalAlpha = .16; c.fillStyle = P.dark; c.beginPath(); c.ellipse(x + 20, G, fn === lamp || fn === tree || fn === palms ? 70 : 330, 7, 0, 0, 7); c.fill(); c.globalAlpha = 1; at(x, G, () => fn()); } }
  if (night) { c.globalCompositeOperation = 'multiply'; c.globalAlpha = night * .56; R(0, 0, W, G + 40, 0, mix(P.ink, '#6a6a9a', .45)); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; for (const [iu, fn] of items) if (fn === lamp) { const x = bx - (iu - u); if (x > -260 && x < W + 260) at(x, G, () => { g = c.createLinearGradient(0, -346, 0, 30); g.addColorStop(0, 'rgba(255,222,150,.36)'); g.addColorStop(1, 'rgba(255,222,150,.05)'); c.globalAlpha = night; c.fillStyle = g; c.fill(D('M-82-346H-40L44 40H-172Z')); R(-80, -348, 38, 7, 3, P.sun); c.globalAlpha = 1; }); } }
  R(0, G + 26, W, 300, 0, mix(P.road, P.ink, .2 + night * .45)); R(0, G + 22, W, 7, 0, mix(P.paper, P.ink, night * .4)); if (W > 900) for (let i = -1; i < W / 170 + 2; i++) R(((i * 170 + u) % (W + 340) + W + 340) % (W + 340) - 170, G + 128, 84, 6, 3, mix(P.road, P.paper, .4));
  for (const [i, col] of cars) { const x = bx - (STOP[i] + GAP - u); if (x > -500 && x < W + 500) at(x - 187, G + 62, () => parked(col(), washed(i))); }
  at(bx, G + 104, () => rider(c, P, { spin: -u / 47, bob: calm ? 0 : Math.sin(u / 34) * 1.6, lean: clamp(vel * -.004, -.08, .08), light: night }), .94);
}
let s = 0, vel = 0, last = 0, seen = -1, run = true;
const ride = $('ride'), goal = () => clamp(-ride.getBoundingClientRect().top / (ride.offsetHeight - innerHeight));
function frame(t) {
  const dt = Math.min(60, t - last || 16), g = goal(); last = t; now = calm ? 0 : t; const o = curve(s); s = calm || Math.abs(g - s) < .00002 ? g : s + (g - s) * (1 - Math.exp(-dt / 130)); vel = lerp(vel, (curve(s) - o) / dt * 16, .2);
  if (run) {
    draw(s); document.body.classList.toggle('night', s > .86 && scrollY < ride.offsetHeight - 60); $('dot').style.right = `calc(${clamp((s - stops[0]) / (stops[2] - stops[0]) , -.06, 1.06) * 100}% + ${lerp(19, -45, clamp((s - stops[0]) / (stops[2] - stops[0])))}px)`;
    says.forEach((el, i) => { const [a, b, d, e] = wins[i], on = seg(s, a, b) * (1 - seg(s, d, e)); el.style.visibility = on > .01 ? 'visible' : 'hidden'; el.style.opacity = on; el.style.transform = calm ? '' : `translateX(${(1 - outQ(seg(s, a, b))) * -60 + outQ(seg(s, d, e)) * 60}px)`; });
  }
  requestAnimationFrame(frame);
}
new IntersectionObserver(e => run = e[0].isIntersecting).observe(ride);
$('stops').querySelectorAll('button').forEach((b, i) => b.onclick = () => scrollTo({ top: ride.offsetTop + stops[i] * (ride.offsetHeight - innerHeight), behavior: calm ? 'instant' : 'smooth' }));
const size = () => { const r = cv.getBoundingClientRect(); vw = r.width; vh = r.height; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = vw * dpr; cv.height = vh * dpr; const room = b => vh - b - 92; k = Math.max(.3, Math.min(vh / 900, vw / 760, room(below([says[0], says[4]])) / 412, room(below(says.slice(1, 4))) / 548)); };
addEventListener('resize', size); addEventListener('pal', pal); pal(); size(); s = goal(); document.fonts.load('50px Lalezar', 'قهوة'); requestAnimationFrame(frame); document.fonts.ready.then(size);
}
