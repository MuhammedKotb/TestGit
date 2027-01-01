// أدوات مشتركة بين الأفكار التلاتة
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (v, a, b) => clamp((v - a) / (b - a));
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const outQ = t => 1 - (1 - t) ** 3;
// آخر نقطة نازل لها الكلام، عشان الرسم يقف تحتها على أي شاشة
const below = els => Math.max(...els.map(e => e.offsetTop + e.offsetHeight));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

// اللون بييجي من الرابط (#apricot أو #shutter أو #lavender) أو من صفحة المقترحات
const pals = ['apricot', 'shutter', 'lavender'];
const setPal = p => { if (pals.includes(p)) { document.documentElement.dataset.pal = p; dispatchEvent(new Event('pal')); } };
setPal(location.hash.slice(1));
addEventListener('message', e => { if (e.source === parent && e.data && e.data.pal) setPal(String(e.data.pal)); });

// الشريط اللي فوق يختفي لما الحجز يظهر
if (document.querySelector('.shots')) new IntersectionObserver(e => document.body.classList.toggle('past', e[0].isIntersecting || e[0].boundingClientRect.top < 0), { rootMargin: '0px 0px -75% 0px' }).observe(document.querySelector('.shots'));

// رقم واتساب واشو: بصيغة دولية من غير أصفار أو علامة +. فاضي لحد ما الرقم يتأكد
const WHATSAPP = '';
document.querySelector('.book form')?.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, out = f.querySelector('output'), where = f.where.value.trim();
  if (!where) { out.textContent = 'اكتب مكانك عشان نعرف نوصلك.'; f.where.focus(); return; }
  const msg = `عايز أحجز غسلة من واشو.\nالمكان: ${where}\nالميعاد: ${f.when.value}`;
  if (WHATSAPP) { location.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`; return; }
  out.textContent = `دي الرسالة اللي هتوصل لواشو:\n${msg}\n\nنسخة معاينة: مفيش حاجة اتبعتت.`;
});
