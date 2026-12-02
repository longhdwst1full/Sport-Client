'use client';

import { Store } from 'lucide-react';
import { useMemo } from 'react';
import { useCheckoutPickupOptions } from '@/features/checkout';

/**
 * Tồn của biến thể đang chọn ở từng chi nhánh (kiểu "còn hàng tại…" của các trang bán điện máy). Chi nhánh hết
 * hàng bị mờ. Hỏi cho số lượng 1 để hiển thị tồn thật; có đặt được số lượng khách chọn hay không do nút mua và
 * bước báo giá ở checkout quyết định, widget chỉ thông tin. Lỗi/đang tải thì ẩn lặng lẽ: đây là thông tin phụ,
 * không được làm hỏng trang sản phẩm.
 */
export function ProductBranchStock({ variantId }: { variantId: string }) {
  const lines = useMemo(() => (variantId ? [{ variantId, quantity: 1 }] : []), [variantId]);
  const { options, isError } = useCheckoutPickupOptions(lines, Boolean(variantId));
  if (isError || options.length === 0) return null;
  return (
    <section aria-label="Tồn kho theo chi nhánh" className="rounded-xl border border-neutral-200/80 bg-white px-3.5 py-3">
      <h3 className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
        <Store aria-hidden className="size-3.5" /> Còn hàng tại
      </h3>
      <ul className="mt-2 space-y-1.5">
        {options.map((option) => (
          <li
            key={option.branchId}
            className={`flex items-baseline justify-between gap-3 text-xs ${option.selectable ? '' : 'opacity-50'}`}
            aria-disabled={!option.selectable}
          >
            <span className="min-w-0">
              <strong className="font-semibold text-neutral-800">{option.name}</strong>
              {option.isDefault && <span className="ml-1.5 text-3xs font-bold uppercase text-neutral-500">Mặc định</span>}
              {option.address && <span className="block truncate text-2xs text-neutral-500">{option.address}</span>}
            </span>
            <span className={`shrink-0 font-semibold ${option.selectable ? 'text-success-700' : 'text-red-600'}`}>
              {option.stockLabel}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
