'use client';

import { useEffect, useMemo, useState } from 'react';
import { readPreferredPickupBranchId, useCheckoutPickupOptions } from '@/features/checkout';

export interface CartPickupNoticeProps {
  /** Các dòng đang chọn thanh toán trong giỏ. */
  lines: ReadonlyArray<{ variantId: string; quantity: number }>;
}

/**
 * Báo ở trang giỏ khi chi nhánh lấy hàng khách đã chọn không đủ cho cả giỏ đang chọn.
 *
 * CONTRACT: chỉ thông báo, không chặn. Giỏ không gắn chi nhánh và một đơn lấy từ MỘT chi nhánh; checkout tự
 * chuyển sang chi nhánh còn hàng (hoặc báo không chi nhánh nào đủ). Widget ghép từ route để cart không import checkout.
 */
export function CartPickupNotice({ lines }: CartPickupNoticeProps) {
  // sessionStorage chỉ có ở client: đọc sau mount để HTML server và client khớp nhau.
  const [preferredBranchId, setPreferredBranchId] = useState<string | null>(null);
  useEffect(() => setPreferredBranchId(readPreferredPickupBranchId()), []);

  const pickup = useCheckoutPickupOptions(lines);
  const message = useMemo(() => {
    if (pickup.isError || pickup.isPlaceholderData || pickup.options.length === 0) return null;
    const usable = pickup.options.filter((option) => option.selectable);
    if (usable.length === 0) {
      return 'Hiện không chi nhánh nào đủ hàng cho cả giỏ. Hãy giảm số lượng, hoặc bỏ chọn bớt sản phẩm để đặt thành nhiều đơn (mỗi đơn lấy từ một chi nhánh).';
    }
    const preferred = preferredBranchId
      ? pickup.options.find((option) => option.branchId === preferredBranchId)
      : undefined;
    if (!preferred || preferred.selectable) return null;
    return `${preferred.name} không đủ hàng cho giỏ này (${preferred.stockLabel}). Còn đủ ở: ${usable.map((option) => option.name).join(', ')}. Bạn có thể đổi chi nhánh ở bước thanh toán.`;
  }, [pickup.isError, pickup.isPlaceholderData, pickup.options, preferredBranchId]);

  if (!message) return null;
  return (
    <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900" role="status">
      {message}
    </p>
  );
}
