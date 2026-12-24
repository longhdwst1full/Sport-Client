// @vitest-environment jsdom
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

(globalThis as unknown as { React: typeof React }).React = React;

vi.mock('next/image', () => ({
  default: ({ fill: _fill, ...rest }: Record<string, unknown>) => React.createElement('img', rest),
}));
vi.mock('next/link', () => ({
  default: ({ children, href, ...rest }: { children: React.ReactNode; href: string }) =>
    React.createElement('a', { href, ...rest }, children),
}));
vi.mock('@/features/cart', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/cart/index')>();
  return {
    useCartLinePricing: () => (item: { price: number; quantity: number }) => ({
      lineTotal: item.price * item.quantity,
      promo: null,
      flashQuantity: 0,
      flashUnitPrice: item.price,
      regularQuantity: item.quantity,
      regularUnitPrice: item.price,
    }),
  };
});

import { CheckoutDeliveryMethodSection } from './sections/checkout-delivery-method-section';
import { CheckoutOrderSummary } from './checkout-order-summary';

afterEach(cleanup);

const ITEM = {
  productId: 'p1',
  productType: 'STANDARD' as const,
  variantId: 'v1',
  sku: 'STIGA-4S',
  name: 'Vợt bóng bàn Stiga Crystal 4 star',
  quantity: 1,
  price: 1_100_000,
};

describe('Checkout shipping copy and status consistency', () => {
  it('thẻ giao hàng không còn nhãn "Khuyên dùng", dòng miễn phí 10 km, "Hàng cồng kềnh" và gợi ý nhập địa chỉ', () => {
    render(
      <CheckoutDeliveryMethodSection
        shopArranged={false}
        setShopArranged={vi.fn()}
        quotePending={false}
        quoteView={undefined}
        readyToQuote={false}
        error=""
        autoQuoting={false}
        quote={undefined}
        retryQuote={vi.fn()}
      />,
    );

    const text = (document.body.textContent ?? '').replace(/\s+/g, ' ');
    for (const removed of ['Khuyên dùng', 'Miễn phí', 'Hàng cồng kềnh', 'Nhập địa chỉ ở bước 1', 'Nhờ shop gửi']) {
      expect(text).not.toContain(removed);
    }
    expect(text).toContain('Giao hàng tiêu chuẩn');
    expect(text).toContain('Shop gửi');
  });
});
