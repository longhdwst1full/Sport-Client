import { describe, expect, it } from 'vitest';
import { safeExternalHttpsUrl, safeNavigationHref } from './safe-href';

describe('safeNavigationHref', () => {
  it.each([
    ['/products?x=1', '/products?x=1'],
    ['https://shop.example.com/a', 'https://shop.example.com/a'],
    ['//evil.com', null],
    ['/\\evil.com', null],
    ['javascript:alert(1)', null],
    ['data:text/html,x', null],
    ['http://plain.example.com', null],
    ['  ', null],
    [null, null],
  ])('%s → %s', (input, expected) => {
    expect(safeNavigationHref(input)).toBe(expected);
  });

  it('safeExternalHttpsUrl không nhận đường dẫn nội bộ', () => {
    expect(safeExternalHttpsUrl('/orders')).toBeNull();
    expect(safeExternalHttpsUrl('https://track.example.com/1')).toBe('https://track.example.com/1');
  });
});
