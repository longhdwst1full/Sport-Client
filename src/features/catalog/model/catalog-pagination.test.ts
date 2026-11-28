import { describe, expect, it } from 'vitest';
import { getCatalogPageItems, toCatalogPageHref } from './catalog-pagination';

describe('getCatalogPageItems', () => {
  it('ít trang thì hiện đủ', () => {
    expect(getCatalogPageItems(1, 1)).toEqual([1]);
    expect(getCatalogPageItems(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it.each([
    [1, [1, 2, 3, 4, 5, 'end-gap', 50]],
    [4, [1, 2, 3, 4, 5, 'end-gap', 50]],
    [5, [1, 'start-gap', 4, 5, 6, 'end-gap', 50]],
    [25, [1, 'start-gap', 24, 25, 26, 'end-gap', 50]],
    [46, [1, 'start-gap', 45, 46, 47, 'end-gap', 50]],
    [47, [1, 'start-gap', 46, 47, 48, 49, 50]],
    [50, [1, 'start-gap', 46, 47, 48, 49, 50]],
  ])('trang %i / 50', (page, expected) => {
    expect(getCatalogPageItems(page, 50)).toEqual(expected);
  });

  it('luôn đủ 7 ô khi nhiều trang để thanh không nhảy độ rộng', () => {
    for (let page = 1; page <= 20; page += 1) expect(getCatalogPageItems(page, 20)).toHaveLength(7);
  });
});

describe('toCatalogPageHref', () => {
  const params = (query: string) => new URLSearchParams(query);

  it('giữ bộ lọc, thêm ?page= từ trang 2', () => {
    expect(toCatalogPageHref('/products', params('category=gym&sort=price_asc'), 3))
      .toBe('/products?category=gym&sort=price_asc&page=3');
  });

  it('thay page cũ; trang 1 bỏ hẳn ?page=', () => {
    expect(toCatalogPageHref('/products', params('q=tạ&page=4'), 2)).toBe(`/products?q=${encodeURIComponent('tạ')}&page=2`);
    expect(toCatalogPageHref('/products', params('q=tạ&page=4'), 1)).toBe(`/products?q=${encodeURIComponent('tạ')}`);
    expect(toCatalogPageHref('/products', params('page=4'), 1)).toBe('/products');
  });
});
