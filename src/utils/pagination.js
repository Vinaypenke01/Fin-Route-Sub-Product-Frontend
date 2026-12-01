/**
 * Splits a list into pages. `page` is 1-based and is kept inside the valid
 * range, so a page that no longer exists (after filtering) shows the last one.
 */
export function paginate(items = [], page = 1, pageSize = 25) {
  const size = Math.max(1, Number(pageSize) || 25);
  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Math.max(1, Number(page) || 1), pages);
  const startIndex = (current - 1) * size;
  return {
    page: current,
    pages,
    total,
    startIndex,
    from: total ? startIndex + 1 : 0,
    to: Math.min(startIndex + size, total),
    items: items.slice(startIndex, startIndex + size),
  };
}

/** Page numbers to show around the current page, with '…' gaps: 1 … 4 5 [6] 7 8 … 20 */
export function pageButtons(page, pages, around = 1) {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out = [1];
  const lo = Math.max(2, page - around);
  const hi = Math.min(pages - 1, page + around);
  if (lo > 2) out.push('…');
  for (let p = lo; p <= hi; p++) out.push(p);
  if (hi < pages - 1) out.push('…');
  out.push(pages);
  return out;
}
