/* Anime.js runs only after content is ready. Motion is optional and never hides content. */
const HudaMotion = (() => {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const running = new Set();

  function enabled() {
    return typeof anime === 'function' && !preference.matches && !document.hidden;
  }
  function reset(elements) {
    elements.forEach(el => {
      el.style.removeProperty('opacity');
      el.style.removeProperty('transform');
      running.delete(el);
    });
  }
  preference.addEventListener('change', () => {
    if (preference.matches && typeof anime === 'function') {
      const elements = [...running];
      anime.remove(elements);
      reset(elements);
    }
  });
  function run(targets, options) {
    const elements = Array.from(targets).filter(el => el && el.getClientRects().length);
    if (!elements.length || !enabled()) return;
    anime.remove(elements);
    reset(elements);
    elements.forEach(el => running.add(el));
    anime({ targets: elements, easing: 'easeOutCubic', ...options, complete: () => reset(elements) });
  }
  // عناصر داخل حاوية تظهر بتتابع قصير
  function children(el, selector) {
    return el ? el.querySelectorAll(selector) : [];
  }

  return {
    // انتقال الشاشات: انزلاق أفقي خفيف مع تلاشي، ٣٠٠ مللي
    page: (el, direction = 0) => run([el], {
      opacity: [.55, 1],
      translateX: [direction * 22, 0],
      translateY: [direction ? 0 : 10, 0],
      duration: 320,
      easing: 'easeOutQuart'
    }),

    // آية اليوم تصل بهدوء: سطر العنوان، النص، المرجع، ثم التاريخ
    daily: el => run(children(el, '.eyebrow, .daily-ayah-text, .daily-ayah-ref, .hero-date-row, .hero-location, .home-status'), {
      opacity: [0, 1],
      translateY: [14, 0],
      delay: (_, i) => 60 + i * 70,
      duration: 720,
      easing: 'easeOutQuart'
    }),

    // بطاقات الصلوات تدخل واحدة بعد الأخرى
    prayers: els => run(els, {
      opacity: [.4, 1],
      translateY: [12, 0],
      scale: [.985, 1],
      delay: (_, i) => i * 45,
      duration: 400,
      easing: 'easeOutQuart'
    }),

    // أرقام العدّاد تتغيّر بتلاشٍ قصير بدل القفز
    timer: el => run([el], { opacity: [.55, 1], translateY: [4, 0], duration: 160, easing: 'easeOutQuad' }),

    // دخول صفحة المصحف أو السورة
    reader: el => run([el], { opacity: [.5, 1], translateY: [10, 0], duration: 420, easing: 'easeOutQuart' }),

    // تقليب الصفحة: ميل خفيف مع انزلاق في اتجاه الصفحة الجديدة
    readerTurn: (el, direction = 1) => run([el], {
      opacity: [.45, 1],
      translateX: [direction * 26, 0],
      rotateY: [direction * 5, 0],
      duration: 460,
      easing: 'easeOutQuart'
    }),

    // نقرة السبحة: نبضة قصيرة على الحلقة
    tasbih: el => run([el], {
      scale: [1, 1.045, 1],
      duration: 260,
      easing: 'easeOutQuad'
    }),

    // ظهور عنصر منبثق (المنتقي، التنبيه)
    pop: el => run([el], { opacity: [0, 1], translateY: [10, 0], duration: 240, easing: 'easeOutQuad' })
  };
})();
