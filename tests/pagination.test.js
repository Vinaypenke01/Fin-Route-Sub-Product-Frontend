import { describe, it, expect } from 'vitest';
import { paginate, pageButtons } from '../src/utils/pagination';

const items = Array.from({ length: 130 }, (_, i) => i + 1);

describe('paginate', () => {
  it('first, middle and last page', () => {
    expect(paginate(items, 1, 25)).toMatchObject({ page: 1, pages: 6, from: 1, to: 25, total: 130 });
    expect(paginate(items, 3, 25).items[0]).toBe(51);
    const last = paginate(items, 6, 25);
    expect(last).toMatchObject({ from: 126, to: 130 });
    expect(last.items).toHaveLength(5);
  });
  it('keeps the page in range after filtering shrinks the list', () => {
    expect(paginate(items.slice(0, 30), 6, 25)).toMatchObject({ page: 2, from: 26, to: 30 });
    expect(paginate(items, 0, 25).page).toBe(1);
  });
  it('empty list', () => {
    expect(paginate([], 1, 25)).toMatchObject({ page: 1, pages: 1, from: 0, to: 0, items: [] });
  });
});

describe('pageButtons', () => {
  it('shows all pages when there are few', () => {
    expect(pageButtons(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });
  it('shortens long lists with gaps', () => {
    expect(pageButtons(6, 20)).toEqual([1, '…', 5, 6, 7, '…', 20]);
    expect(pageButtons(1, 20)).toEqual([1, 2, '…', 20]);
    expect(pageButtons(20, 20)).toEqual([1, '…', 19, 20]);
  });
});
