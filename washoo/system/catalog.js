/* What Washoo sells, where and when. The control room edits this; nothing here is hard-coded in the screens.
   `on: false` never reaches a customer. A null price or time means the owner has not decided it yet. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.WashooCatalog = make(); })(typeof self !== 'undefined' ? self : this, () => ({
  services: [
    { id: 'full', kind: 'wash', inside: true, on: true, name: 'غسيل داخلي وخارجي', price: 150, minutes: 45,
      includes: ['غسيل العربية من بره بالمية', 'الإزاز من جوه ومن بره', 'الجنوط والكاوتش', 'كنس الأرضيات والكراسي', 'مسح التابلوه والكونسول والأبواب', 'أكياس دواسات وفوّاحة'],
      excludes: ['غسيل الموتور', 'التلميع وإزالة الخدوش', 'إزالة البقع القديمة من الفرش'],
      checks: ['الجسم من بره', 'الإزاز من بره', 'الجنوط والكاوتش', 'الأبواب وحلوقها', 'الأرضيات والكراسي', 'التابلوه والكونسول', 'الإزاز من جوه', 'أكياس الدواسات والفوّاحة'] },
    { id: 'quick', kind: 'wash', inside: false, on: false, name: 'غسيل خارجي سريع', price: null, minutes: null,
      includes: ['غسيل العربية من بره بالمية', 'الإزاز من بره', 'الجنوط والكاوتش'], excludes: ['أي تنظيف من جوه'],
      checks: ['الجسم من بره', 'الإزاز من بره', 'الجنوط والكاوتش'] },
    { id: 'deep', kind: 'wash', inside: true, on: false, name: 'تنظيف داخلي عميق', price: null, minutes: null,
      includes: ['كنس وتنظيف الأرضيات والسجاد', 'تنظيف الكراسي', 'التابلوه والكونسول والأبواب', 'الإزاز من جوه', 'الشنطة من جوه'], excludes: ['الغسيل من بره'],
      checks: ['الأرضيات والسجاد', 'الكراسي', 'التابلوه والكونسول', 'الأبواب من جوه', 'الإزاز من جوه', 'الشنطة'] },
    { id: 'carpet', kind: 'pickup', on: false, name: 'غسيل سجاد ومفروشات', price: null, minutes: null, needs: 'مكان غسيل وتجفيف، وعربية نقل، وسعر المتر، وشاشة استلام وتسليم القطع' },
    { id: 'oil', kind: 'oil', on: false, name: 'تغيير زيت', price: null, minutes: null, needs: 'فني، ومورّد زيوت وفلاتر، وبيانات موثوقة لكل موديل، وطريقة للتخلص من الزيت القديم' }
  ],
  addons: [
    { id: 'trunk', name: 'تنظيف الشنطة', price: null, on: false },
    { id: 'seats', name: 'تنظيف الكراسي من البقع', price: null, on: false },
    { id: 'hair', name: 'إزالة شعر الحيوانات', price: null, on: false }
  ],
  sizes: [{ id: 'sedan', name: 'ملاكي', extra: 0 }, { id: 'suv', name: 'SUV أو 4×4', extra: 0 }, { id: 'van', name: '7 راكب أو أكبر', extra: 0 }],
  zones: [{ id: 'nd', name: 'دمياط الجديدة', on: true }],
  discount: 0
}));
