// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useShippingEstimate } from './use-shipping-estimate';

const mutate = vi.fn();
const reset = vi.fn();
let state: { isPending: boolean; isError: boolean; data?: Record<string, unknown> };

vi.mock('@/generated/api/checkout/checkout', () => ({
  useEstimateCheckoutShipping: () => ({ mutate, reset, ...state }),
}));

const base = { variantId: '7', quantity: 2, provinceCode: '201' };

describe('useShippingEstimate', () => {
  beforeEach(() => {
    mutate.mockReset();
    reset.mockReset();
    state = { isPending: false, isError: false };
  });

  it('stays idle and calls nothing until a province is chosen', () => {
    const { result } = renderHook(() => useShippingEstimate({ ...base, provinceCode: null }));

    expect(result.current.status).toBe('idle');
    expect(mutate).not.toHaveBeenCalled();
  });

  it('sends the line, province, district and chosen branch', () => {
    renderHook(() => useShippingEstimate({ ...base, districtCode: '1442', pickupBranchId: '3' }));

    expect(mutate).toHaveBeenCalledWith({
      data: {
        lines: [{ productVariantId: '7', quantity: 2 }],
        recipient: { provinceCode: '201', districtCode: '1442' },
        pickupBranchId: '3',
      },
    });
  });

  it('describes a paid estimate with ETA', () => {
    state = { isPending: false, isError: false, data: { shippingFee: '30000', freeReason: null, shippingFeePending: false, shopArrangedRequired: false, requiresShippingConsultation: false, etaMinDays: 2, etaMaxDays: 4 } };
    const { result } = renderHook(() => useShippingEstimate(base));

    expect(result.current.summary).toMatch(/Phí giao dự kiến 30\.000/);
    expect(result.current.eta).toBe('Dự kiến 2–4 ngày');
  });

  it('explains bulky orders instead of showing a fee', () => {
    state = { isPending: false, isError: false, data: { shippingFee: null, freeReason: null, shippingFeePending: true, shopArrangedRequired: true, requiresShippingConsultation: false } };
    const { result } = renderHook(() => useShippingEstimate(base));

    expect(result.current.summary).toMatch(/cồng kềnh/);
  });

  it('reports an error state without throwing', () => {
    state = { isPending: false, isError: true };
    const { result } = renderHook(() => useShippingEstimate(base));

    expect(result.current.status).toBe('error');
  });
});
