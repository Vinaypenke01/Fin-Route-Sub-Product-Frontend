/** The first element marked data-tour="<target>" that is actually on screen. */
export function findTourTarget(target, root = document) {
  if (!target) return null;
  const all = root.querySelectorAll(`[data-tour="${target}"]`);
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}
