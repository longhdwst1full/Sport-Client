'use client';

import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { listCheckoutPickupOptions } from '@/generated/api/checkout/checkout';
import { toPickupOptionViews, type PickupOptionView } from '../model/pickup-options.mapper';

export interface PickupOptionLine {
  variantId: string;
  quantity: number;
}

/**
 * Chi nhánh có thể gửi hàng cho các dòng đã cho, kèm tồn từng nơi (checkout dùng cả giỏ, chi tiết sản phẩm
 * dùng một dòng). Query key gồm biến thể × số lượng đã sắp xếp (RULE-LIST-03). Tồn đổi theo giây nên cache ngắn;
 * đổi dòng thì giữ danh sách cũ (mờ) tới khi có kết quả mới.
 */
export function useCheckoutPickupOptions(lines: ReadonlyArray<PickupOptionLine>, enabled = true) {
  const body = useMemo(
    () => ({
      lines: [...lines]
        .map(({ variantId, quantity }) => ({ productVariantId: variantId, quantity }))
        .sort((left, right) => left.productVariantId.localeCompare(right.productVariantId)),
    }),
    [lines],
  );
  const query = useQuery({
    queryKey: ['checkout-pickup-options', body.lines],
    queryFn: ({ signal }) => listCheckoutPickupOptions(body, undefined, signal),
    enabled: enabled && body.lines.length > 0,
    staleTime: 15_000,
    placeholderData: keepPreviousData,
  });
  const options = useMemo<PickupOptionView[]>(() => toPickupOptionViews(query.data), [query.data]);
  return {
    options,
    isPending: query.isPending,
    isPlaceholderData: query.isPlaceholderData,
    isError: query.isError,
    refetch: () => void query.refetch(),
  };
}
