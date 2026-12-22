const query = window.matchMedia('(prefers-reduced-motion: reduce)');

export const reducedMotion = () => query.matches;
export const onMotionChange = (fn) => query.addEventListener('change', fn);
export const scrollTo = (el) =>
  el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
