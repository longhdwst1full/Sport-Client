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
    FreeShippingProgress: actual.FreeShippingProgress,
    useFreeShippingThreshold: () => 1_000_000,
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
  it('shows matching 10km and 1.000.000đ inner-city threshold on delivery card when threshold > 0', () => {
    render(
      <CheckoutDeliveryMethodSection
        shopArranged={false}
        setShopArranged={vi.fn()}
        freeRadiusKm={10}
        freeOrderMinAmount={1_000_000}
        quotePending={false}
        quoteView={undefined}
        readyToQuote={true}
        error="Hệ thống đang gặp sự cố. Vui lòng thử lại sau."
        autoQuoting={false}
        quote={undefined}
        retryQuote={vi.fn()}
      />,
    );

    const text = (document.body.textContent ?? '').replace(/\s+/g, ' ');
    expect(text).toContain('Miễn phí ≤ 10 km hoặc đơn từ 1.000.000 ₫ (nội thành HN, TP. HCM).');
  });

  it('does not claim free shipping in summary when quote errored or address is outside free zone', () => {
    const { rerender } = render(
      <CheckoutOrderSummary
        items={[ITEM]}
        localSubtotal={1_100_000}
        quote={undefined}
        busy={false}
        authLoaded={true}
        quoteError={true}
      />,
    );

    expect(screen.queryByText('Đơn của bạn đạt mức miễn phí giao hàng')).toBeNull();
    expect(screen.getByText(/chưa kiểm tra được khu vực miễn phí do lỗi tính phí/)).toBeTruthy();

    rerender(
      <CheckoutOrderSummary
        items={[ITEM]}
        localSubtotal={1_100_000}
        quote={{
          checkoutToken: 'tok-1',
          statusCode: 'QUOTED',
          branchName: 'Chi nhánh Hà Nội',
          shippingMethodCode: 'THIRD_PARTY',
          shippingMethodLabel: 'Giao tiêu chuẩn',
          itemSubtotalLabel: '1.100.000 ₫',
          shippingTotalLabel: '50.000 ₫',
          grandTotalLabel: '1.150.000 ₫',
          grandTotalAmount: 1_150_000,
          shippingTotalAmount: 50_000,
          etaLabel: '2-3 ngày',
          requiresShippingConsultation: false,
          shippingFeePending: false,
          freeDeliveryReasonLabel: null,
          expiresLabel: '16:50',
          items: [],
        }}
        busy={false}
        authLoaded={true}
        quoteError={false}
      />,
    );

    expect(screen.queryByText('Đơn của bạn đạt mức miễn phí giao hàng')).toBeNull();
    expect(screen.getByText(/ngoài khu vực miễn phí/)).toBeTruthy();
  });
});
