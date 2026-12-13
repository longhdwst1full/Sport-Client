// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { toProductShowcaseItem } from '../model/product.mapper';
import { useCardAddToCart, useCardBuyNow } from './use-card-buy-now';

const router = { push: vi.fn() };
// Router thật của Next có định danh ổn định giữa các render.
vi.mock('next/navigation', () => ({ useRouter: () => router }));
const addItem = vi.fn();
vi.mock('@/features/cart', () => ({
  // Giống `useCartActions` thật: object và hàm mới mỗi lần gọi.
  useCartActions: () => ({ addItem }),
}));
vi.mock('./use-variant-flash-prices', () => ({
  useLiveVariantFlashPrices: () => undefined,
  activeFlashPrice: () => undefined,
}));
vi.mock('@/shared/components/global-toast', () => ({
  useToast: () => ({ cart: vi.fn() }),
}));

const product = (variantCount: number) =>
  toProductShowcaseItem({
    id: '1',
    productNo: 'PRD-1',
    name: 'Áo tập',
    slug: 'ao-tap',
    productType: 'STANDARD',
    status: 'PUBLISHED',
    isPublished: true,
    version: 1,
    currency: 'VND',
    minPrice: '150000.00',
    defaultVariantId: '10',
    defaultVariantSku: 'AO-M',
    variantCount,
    inStock: true,
  });

describe('card buy/add handlers', () => {
  it('sản phẩm nhiều phiên bản thì mở chi tiết, không tự thêm size vào giỏ', () => {
    addItem.mockClear();
    router.push.mockClear();
    renderHook(() => useCardBuyNow()).result.current(product(2));
    renderHook(() => useCardAddToCart()).result.current(product(2));
    expect(addItem).not.toHaveBeenCalled();
    expect(router.push.mock.calls).toEqual([['/products/ao-tap'], ['/products/ao-tap']]);
  });

  it('sản phẩm một phiên bản thì mua ngay như cũ', () => {
    addItem.mockClear();
    router.push.mockClear();
    renderHook(() => useCardBuyNow()).result.current(product(1));
    expect(addItem).toHaveBeenCalledWith(expect.objectContaining({ variantId: '10' }));
    expect(router.push).toHaveBeenCalledWith('/checkout?buyNow=10');
  });

  it('giữ nguyên định danh callback qua các lần render để memo(ProductCard) có tác dụng', () => {
    const buy = renderHook(() => useCardBuyNow());
    const first = buy.result.current;
    buy.rerender();
    expect(buy.result.current).toBe(first);

    const add = renderHook(() => useCardAddToCart());
    const firstAdd = add.result.current;
    add.rerender();
    expect(add.result.current).toBe(firstAdd);
  });
});
