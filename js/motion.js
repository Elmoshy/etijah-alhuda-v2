/* Anime.js runs only after content is ready. Motion is optional. */
const HudaMotion = (() => {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const running = new Set();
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
    if (!elements.length || preference.matches || document.hidden || typeof anime !== 'function') return;
    anime.remove(elements);
    reset(elements);
    elements.forEach(el => running.add(el));
    anime({ targets: elements, easing: 'easeOutCubic', ...options, complete: () => reset(elements) });
  }
  return {
    page: (el, direction = 0) => run([el], { opacity: [.68, 1], translateX: [direction * 15, 0], translateY: [direction ? 0 : 8, 0], duration: 260 }),
    prayers: els => run(els, { opacity: [.66, 1], translateY: [8, 0], delay: (_, i) => i * 32, duration: 260 }),
    timer: el => run([el], { opacity: [.78, 1], translateY: [3, 0], duration: 170 }),
    reader: el => run([el], { opacity: [.64, 1], translateY: [6, 0], duration: 320 })
  };
})();
