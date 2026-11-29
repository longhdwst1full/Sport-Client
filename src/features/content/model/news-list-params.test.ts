import { describe, expect, it } from 'vitest';
import { NEWS_MAX_PAGE, parseNewsListParams, toNewsHref } from './news-list-params';

describe('parseNewsListParams', () => {
  it('mặc định trang 1, Tất cả', () => {
    expect(parseNewsListParams({})).toEqual({ page: 1 });
  });
  it('đọc page và type hợp lệ', () => {
    expect(parseNewsListParams({ page: '3', type: 'NEWS' })).toEqual({ page: 3, type: 'NEWS' });
  });
  it('giá trị sai/lạ về mặc định, vượt trần thì kẹp', () => {
    expect(parseNewsListParams({ page: 'abc', type: 'POLICY' })).toEqual({ page: 1 });
    expect(parseNewsListParams({ page: '0' })).toEqual({ page: 1 });
    expect(parseNewsListParams({ page: '-4' })).toEqual({ page: 1 });
    expect(parseNewsListParams({ page: '2.5' })).toEqual({ page: 1 });
    expect(parseNewsListParams({ page: '99999999' })).toEqual({ page: NEWS_MAX_PAGE });
    expect(parseNewsListParams({ page: ['2', '5'] })).toEqual({ page: 2 });
  });
});

describe('toNewsHref', () => {
  it('trang 1 và Tất cả không có tham số', () => {
    expect(toNewsHref({ page: 1 })).toBe('/news');
    expect(toNewsHref({ page: 1, type: 'NEWS' })).toBe('/news?type=NEWS');
    expect(toNewsHref({ page: 2 })).toBe('/news?page=2');
    expect(toNewsHref({ page: 3, type: 'TRAINING_GUIDE' })).toBe('/news?type=TRAINING_GUIDE&page=3');
  });
});
