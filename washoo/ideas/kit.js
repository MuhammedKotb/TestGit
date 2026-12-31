// عدّة الرسم المشتركة: الألوان، الفرشة، الموتسيكل، وخطوط العربية
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const paths = {}, path = d => paths[d] ||= new Path2D(d);
const brush = c => ({
  F: (col, d) => { c.fillStyle = col; c.fill(path(d)); },
  L: (col, w, d) => { c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col; c.lineWidth = w; c.stroke(path(d)); },
  R: (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); },
  O: (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); },
  at: (x, y, fn, sx = 1, sy = sx, rot = 0) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx, sy); fn(); c.restore(); }
});
const colours = () => { const P = {}; for (const n of ['bg', 'bg2', 'ink', 'pop', 'hi', 'paper', 'dust', 'sun']) P[n] = css('--' + n); P.dark = mix(P.ink, '#000000', .35); return P; };

// كلمة واشو، والعجلتين هما الواوين
const WORD = 'M-91-150V0M-157-62V0H-330M-204-62V0M-251-62V0', TAIL = 'M45-45C45 14 10 62-52 62M-285-45C-285 14-320 62-382 62';
function wordmark(c, col, inside = () => {}) {
  const { L, O } = brush(c);
  L(col, 34, 'M45-45A45 45 0 1 1-45-45A45 45 0 1 1 45-45M-285-45A45 45 0 1 1-375-45A45 45 0 1 1-285-45'); L(col, 34, TAIL); L(col, 34, WORD);
  for (const x of [0, -330]) { c.save(); c.translate(x, -45); inside(x); c.restore(); }
  for (const [x, y] of [[-229, -117], [-179, -117], [-204, -161]]) O(x, y, 16, col);
}

// الموتسيكل والسواق، وشّهم ناحية الشمال. العجلتين عند ١١٨ و -١٢٦
const WHEELS = [118, -126];
function rider(c, P, { spin = 0, bob = 0, lean = 0, wheels = true, light = 0, box = P.hi } = {}) {
  const { F, L, R, O, at } = brush(c), steel = mix(P.paper, P.ink, .34), jacket = P.pop === P.ink ? mix(P.ink, '#ffffff', .12) : P.pop, deep = mix(jacket, '#000000', .3), skin = '#B98058';
  if (light) { const g = c.createLinearGradient(-110, 0, -560, 0); g.addColorStop(0, `rgba(255,226,160,${.42 * light})`); g.addColorStop(1, 'rgba(255,226,160,0)'); c.fillStyle = g; c.fill(path('M-112-184L-600-232V-26L-112-168Z')); }
  if (wheels) for (const x of WHEELS) at(x, -52, () => { O(0, 0, 53, P.dark); O(0, 0, 39, steel); O(0, 0, 34, P.dark); c.rotate(spin); for (let i = 0; i < 5; i++) { c.rotate(Math.PI * .4); R(-3.5, -37, 7, 35, 3, P.paper); } O(0, 0, 12, steel); O(0, 0, 5, P.dark); });
  at(0, bob, () => {
    L(P.dark, 13, 'M20-66H96L152-58'); L(steel, 14, 'M44-60H156');
    L(P.dark, 13, 'M118-52L72-112');
    F(P.dark, 'M-58-126H40L56-62C52-46 40-42 24-42H-34C-50-42-58-52-60-66Z'); L(mix(P.ink, P.paper, .3), 4, 'M-42-108H28M-44-94H32M-46-80H36');
    L(jacket, 14, 'M88-113C116-123 150-115 172-95');
    L(steel, 11, 'M-126-52L-88-182'); L(jacket, 13, 'M-182-78C-172-112-128-125-90-102');
    F(jacket, 'M-92-172C-70-192-18-190 2-164L26-138H-60C-82-140-96-154-92-172Z'); c.globalAlpha *= .3; L('#ffffff', 5, 'M-72-172C-54-180-30-178-16-166'); c.globalAlpha /= .3;
    F(P.dark, 'M-12-142C10-156 96-156 124-148C132-144 130-130 120-128H8C-6-128-16-134-12-142Z');
    L(P.dark, 9, 'M-88-182L-76-216L-52-222'); O(-104, -176, 20, P.dark); O(-111, -176, 14, light ? '#FFF1CC' : P.paper);
    R(58, -288, 146, 136, 12, box); R(58, -262, 146, 5, 0, mix(box, P.ink, .2)); R(58, -160, 146, 8, [0, 0, 12, 12], mix(box, P.ink, .2)); R(118, -299, 26, 12, 5, P.dark);
    at(174, -187, () => wordmark(c, box === P.ink ? P.paper : P.ink), .262);
    at(30, -146, () => {
      c.rotate(lean);
      L(P.ink, 33, 'M0 0L-64 6'); L(P.ink, 28, 'M-64 6L-42 78'); F(P.dark, 'M-66 78H-30C-24 78-22 94-30 94H-74C-82 94-78 80-66 78Z');
      F(jacket, 'M-24 8C-34-24-46-62-40-88C-34-104-8-106 4-92C22-68 26-26 22 10C8 18-12 18-24 8Z'); F(deep, 'M4-92C22-68 26-26 22 10C16 14 8 16 0 16C10-20 10-62-4-98Z');
      L(deep, 23, 'M-14-78L-50-38'); L(skin, 15, 'M-52-36L-82-62'); O(-86, -66, 11, P.dark); R(-32, -112, 22, 24, 8, skin);
      F(P.paper, 'M-54-124C-60-158-34-180-6-176C22-172 34-148 26-122C24-112 14-108 2-108H-42C-50-108-53-114-54-124Z'); F(P.dark, 'M-56-146C-46-154-22-154-14-146C-10-136-12-124-20-120H-48C-56-124-60-136-56-146Z'); c.globalAlpha *= .4; L('#ffffff', 4, 'M-48-140C-42-144-34-145-28-144'); c.globalAlpha /= .4;
    });
  });
}

// عربية سيدان من الجنب: ١٠٠٠ وحدة طول، والأرض عند صفر
const CAR = {
  body: 'M40-54C22-57 13-74 11-98C9-122 13-143 28-156C52-174 126-190 200-201C250-208 292-214 322-221C356-250 402-290 448-309C492-326 556-333 610-329C684-323 748-299 806-268C846-250 896-243 942-239C964-237 975-229 979-214C987-186 992-150 990-118C988-86 978-62 958-55L883-54A90 90 0 1 0 707-54L281-50A90 90 0 1 0 105-52Z',
  glass: 'M344-225C376-253 416-286 458-300C502-314 560-319 606-316C666-311 718-291 768-263C780-256 781-249 769-247C690-238 520-230 344-225Z',
  sill: 'M281-52L707-56L712-36C700-32 300-32 276-34ZM105-53L40-56C36-44 46-36 60-35L108-36ZM883-55L958-57C966-46 952-38 938-37L880-36Z',
  crease: 'M66-164C190-184 330-192 470-197C640-204 800-212 976-207', low: 'M286-86C430-92 560-93 704-88',
  seams: 'M338-222C330-180 332-120 352-58M566-235C561-180 560-110 566-56M752-247C742-206 716-178 708-120M250-207C262-180 268-150 266-118M842-246C850-226 880-219 912-218',
  lampF: 'M20-146C40-162 84-175 124-180C112-166 78-154 24-139Z', lampR: 'M898-214C926-214 956-212 978-209L982-194C952-194 920-199 898-214Z',
  mirror: 'M352-224C346-244 360-254 384-252C398-250 402-240 396-231C388-224 368-222 352-224Z'
};

// أفق القاهرة: عمارات، مآذن، البرج، ونخل
const CITY = (() => {
let seed = 23; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, TW = 1500;
function skyline(count, lo, hi, marks) {
  const p = new Path2D(), win = new Path2D(); let x = 0;
  while (x < TW) {
    const w = 16 + rnd() * 30, h = lo + rnd() * (hi - lo); p.rect(x, -h, w + .6, h + 1);
    if (rnd() < .5) p.rect(x + w * .2, -h - 3 - rnd() * 4, 5 + rnd() * 6, 8); if (rnd() < .5) { const q = x + w * (.3 + rnd() * .5); p.rect(q, -h - 6 - rnd() * 8, .7, 14); } if (rnd() < .3) { p.moveTo(x + w * .7 + 3, -h - 3); p.arc(x + w * .7, -h - 3, 2.6, .2, 3.6); }
    for (let r = 4; r < h - 3; r += 4.6) for (let q = 2.4; q < w - 3; q += 4.4) if (rnd() < .3) win.rect(x + q, -h + r, 1.7, 2.3);
    x += w + (rnd() < .22 ? rnd() * 9 : 0);
  }
  marks?.(p); return { p, win };
}
const palm = (p, x, h) => { p.moveTo(x - .8, 0); p.quadraticCurveTo(x + 1.6, -h * .5, x - .2, -h); p.lineTo(x + 1.1, -h); p.quadraticCurveTo(x + 3, -h * .5, x + 1, 0); for (let i = 0; i < 9; i++) { const a = Math.PI * (.02 + i / 8 * .96), l = 9 + (i % 2) * 2, ex = x + .5 - Math.cos(a) * l, ey = -h - Math.sin(a) * l * .55 + 3.6; p.moveTo(x + .5, -h - .8); p.quadraticCurveTo(x + .5 - Math.cos(a) * l * .6, -h - Math.sin(a) * l * .9 - 1.5, ex, ey); p.quadraticCurveTo(x + .5 - Math.cos(a) * l * .5, -h - Math.sin(a) * l * .6 + .4, x + .5, -h + .6); } };
const minaret = (p, x, h) => { p.rect(x - 2.2, -h * .62, 4.4, h * .62); p.rect(x - 3.4, -h * .64, 6.8, 1.6); p.rect(x - 1.6, -h * .86, 3.2, h * .24); p.rect(x - 2.6, -h * .87, 5.2, 1.3); p.moveTo(x - 1.7, -h * .86); p.quadraticCurveTo(x - 2.4, -h * .95, x, -h); p.quadraticCurveTo(x + 2.4, -h * .95, x + 1.7, -h * .86); p.rect(x - .3, -h - 4, .6, 5); };
const dome = (p, x, r) => { p.moveTo(x - r, -20); p.quadraticCurveTo(x - r * 1.08, -20 - r * 1.05, x, -20 - r * 1.35); p.quadraticCurveTo(x + r * 1.08, -20 - r * 1.05, x + r, -20); p.rect(x - r * 1.2, -20, r * 2.4, 20); p.rect(x - .3, -24 - r * 1.35, .6, 6); };
const far = skyline(0, 14, 34, p => { for (const x of [330, 1060]) { p.moveTo(x - 3.4, 0); p.quadraticCurveTo(x - 1.6, -34, x - 2.4, -56); p.lineTo(x - 4.6, -64); p.lineTo(x + 4.6, -64); p.lineTo(x + 2.4, -56); p.quadraticCurveTo(x + 1.6, -34, x + 3.4, 0); p.rect(x - 2.4, -67, 4.8, 3); p.rect(x - .5, -80, 1, 14); } });
const near = skyline(0, 9, 30, p => { dome(p, 560, 12); minaret(p, 534, 54); minaret(p, 588, 46); dome(p, 1290, 10); minaret(p, 1268, 50); for (const [x, h] of [[70, 32], [84, 25], [400, 36], [416, 28], [690, 30], [900, 37], [914, 29], [1120, 33], [1420, 30]]) palm(p, x, h); });
return { far, near, TW, palm };
})();
