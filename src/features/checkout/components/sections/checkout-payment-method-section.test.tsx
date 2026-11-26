// @vitest-environment jsdom
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

(globalThis as unknown as { React: typeof React }).React = React;

const methods = vi.hoisted(() => ({ value: undefined as string[] | undefined }));
vi.mock('@/generated/api/checkout/checkout', () => ({
  useListCheckoutPaymentMethods: () => ({ data: methods.value ? { methods: methods.value } : undefined }),
}));

import { CheckoutPaymentMethodSection } from './checkout-payment-method-section';

function show(available: string[] | undefined, selected: 'COD' | 'VNPAY' | 'BANK_TRANSFER' = 'COD') {
  methods.value = available;
  const setPaymentMethod = vi.fn();
  render(<CheckoutPaymentMethodSection paymentMethod={selected} setPaymentMethod={setPaymentMethod} />);
  return { setPaymentMethod, labels: screen.queryAllByRole('radio').map((radio) => radio.textContent ?? '') };
}

describe('CheckoutPaymentMethodSection — chỉ hiện phương thức API đang nhận', () => {
  afterEach(cleanup);

  it('chỉ dùng SePay: có COD + chuyển khoản QR, không có VNPay', () => {
    const { labels } = show(['COD', 'BANK_TRANSFER']);
    expect(labels).toHaveLength(2);
    expect(labels.some((label) => label.includes('Chuyển khoản QR ngân hàng'))).toBe(true);
    expect(labels.some((label) => label.includes('VNPay'))).toBe(false);
  });

  it('chỉ dùng VNPay: có COD + VNPay, không có chuyển khoản QR', () => {
    const { labels } = show(['COD', 'VNPAY']);
    expect(labels).toHaveLength(2);
    expect(labels.some((label) => label.includes('Chuyển khoản QR ngân hàng'))).toBe(false);
  });

  it('cả hai bật: đủ ba lựa chọn', () => {
    expect(show(['COD', 'VNPAY', 'BANK_TRANSFER']).labels).toHaveLength(3);
  });

  it('chưa tải xong/lỗi: chỉ COD (không hiện lựa chọn API có thể từ chối)', () => {
    const { labels, setPaymentMethod } = show(undefined);
    expect(labels).toHaveLength(1);
    expect(setPaymentMethod).not.toHaveBeenCalled();
  });

  it('phương thức đang chọn bị tắt thì tự về COD', () => {
    const { setPaymentMethod } = show(['COD', 'BANK_TRANSFER'], 'VNPAY');
    expect(setPaymentMethod).toHaveBeenCalledWith('COD');
  });
});
