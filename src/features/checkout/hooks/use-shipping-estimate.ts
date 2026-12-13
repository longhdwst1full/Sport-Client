'use client';

import { useEffect } from 'react';
import { useEstimateCheckoutShipping } from '@/generated/api/checkout/checkout';
import {
  CheckoutShippingEstimateDtoFreeReason,
  type CheckoutShippingEstimateDto,
} from '@/generated/api/checkout/checkout.schemas';
import { formatVnd } from '@/shared/format/money';

const FREE_REASON_LABEL: Record<string, string> = {
  [CheckoutShippingEstimateDtoFreeReason.BRANCH_DISTRICT]: 'Miễn phí giao (cùng quận với chi nhánh)',
  [CheckoutShippingEstimateDtoFreeReason.WITHIN_RADIUS]: 'Miễn phí giao (trong bán kính chi nhánh)',
  [CheckoutShippingEstimateDtoFreeReason.ORDER_AMOUNT_THRESHOLD]: 'Miễn phí giao (đơn đạt mức miễn phí)',
};

function describeEstimate(estimate: CheckoutShippingEstimateDto): string {
  if (estimate.shopArrangedRequired) {
    return 'Đơn cồng kềnh: shop sẽ tự sắp xếp vận chuyển và báo phí riêng khi xác nhận đơn.';
  }
  if (estimate.requiresShippingConsultation) return 'Phí giao cần nhân viên tư vấn theo địa chỉ cụ thể.';
  if (estimate.shippingFeePending) return 'Phí giao do shop báo và thu riêng.';
  const free = estimate.freeReason ? FREE_REASON_LABEL[estimate.freeReason] : undefined;
  if (free) return free;
  return estimate.shippingFee == null
    ? 'Phí giao sẽ báo ở bước đặt hàng.'
    : `Phí giao dự kiến ${formatVnd(Number(estimate.shippingFee))}`;
}

function describeEta(estimate: CheckoutShippingEstimateDto): string | null {
  const { etaMinDays: min, etaMaxDays: max } = estimate;
  if (min == null && max == null) return null;
  if (min != null && max != null && min !== max) return `Dự kiến ${min}–${max} ngày`;
  return `Dự kiến ${max ?? min} ngày`;
}

export interface ShippingEstimateView {
  status: 'idle' | 'loading' | 'error' | 'ready';
  summary?: string;
  eta?: string | null;
}

/**
 * Ước tính phí và thời gian giao (không tạo đơn, không ghi gì). Chưa có tỉnh thì `idle`, không gọi API.
 * CONTRACT: chỉ là ước tính; phí thật chốt theo địa chỉ đầy đủ ở bước đặt hàng.
 */
export function useShippingEstimate(input: {
  variantId: string;
  quantity: number;
  provinceCode: string | null;
  districtCode?: string | null;
  pickupBranchId?: string | null;
}): ShippingEstimateView {
  const { variantId, quantity, provinceCode, districtCode, pickupBranchId } = input;
  const estimate = useEstimateCheckoutShipping();
  const { mutate, reset } = estimate;

  useEffect(() => {
    if (!provinceCode) {
      reset();
      return;
    }
    mutate({
      data: {
        lines: [{ productVariantId: variantId, quantity }],
        recipient: { provinceCode, ...(districtCode ? { districtCode } : {}) },
        ...(pickupBranchId ? { pickupBranchId } : {}),
      },
    });
  }, [provinceCode, districtCode, variantId, quantity, pickupBranchId, mutate, reset]);

  if (!provinceCode) return { status: 'idle' };
  if (estimate.isPending) return { status: 'loading' };
  if (estimate.isError || !estimate.data) return { status: 'error' };
  return { status: 'ready', summary: describeEstimate(estimate.data), eta: describeEta(estimate.data) };
}
