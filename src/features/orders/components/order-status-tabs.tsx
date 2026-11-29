'use client';

import { ACCOUNT_ORDER_TABS, type AccountOrderTab } from '../model/order.constants';

/**
 * Thanh tab trạng thái đơn kiểu Shopee: cuộn ngang trên mobile, gạch chân tab đang chọn.
 * Chỉ trình bày; trang sở hữu `tab` (URL) và gọi `onSelect`.
 */
export function OrderStatusTabs({ value, onSelect }: { value: AccountOrderTab; onSelect: (tab: AccountOrderTab) => void }) {
  return (
    <div role="tablist" aria-label="Lọc đơn hàng theo trạng thái" className="surface-card mb-4 flex overflow-x-auto">
      {ACCOUNT_ORDER_TABS.map(({ id, label }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(id)}
            className={`min-h-12 flex-1 shrink-0 whitespace-nowrap border-b-2 px-4 text-sm font-semibold transition-colors focus-ring-tight ${
              active
                ? 'border-selected-border text-on-selected'
                : 'border-transparent text-neutral-600 hover:text-neutral-900'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
