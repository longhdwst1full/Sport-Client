import { FileText } from 'lucide-react';
import { DescriptionList } from '@/foundation/components/structure';
import type { OrderDetailView } from '../../model/order.mapper';

/** Bảng tiền gọn (tạm tính, chiết khấu, phí giao, tổng) và ghi chú đơn của khách (nếu có). */
export function OrderBillSummary({ view }: { view: OrderDetailView | undefined }) {
  return (
    <>
      <div className="mt-4 rounded-xl border border-neutral-100 bg-neutral-50/80 p-4 text-sm">
        <DescriptionList
          layout="inline"
          className="gap-y-2.5"
          labelClassName="text-neutral-600"
          items={[
            { label: 'Tiền hàng (tạm tính)', value: view?.subtotalLabel },
            {
              label: <span className="text-success-700">Chiết khấu / Khuyến mãi</span>,
              key: 'discount',
              value: `- ${view?.discountTotalLabel ?? ''}`,
              valueClassName: 'text-success-700',
              visible: Boolean(view?.hasDiscount),
            },
            { label: 'Phí vận chuyển', value: view?.isShippingFree ? 'Miễn phí' : view?.shippingTotalLabel },
            {
              key: 'grand-total',
              label: <span className="font-bold text-neutral-950">Tổng thanh toán</span>,
              value: view?.grandTotalLabel,
              itemClassName: 'border-t border-neutral-200/80 pt-2.5 text-base',
              valueClassName: 'text-lg font-bold tabular-nums text-neutral-950',
            },
          ]}
        />
        <p className="mt-1.5 text-right text-2xs text-neutral-600">
          Đã bao gồm VAT (nếu có)
        </p>
      </div>

      {view?.customerNote && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200/70 bg-amber-50/80 p-3 text-xs text-amber-900">
          <FileText aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-700" />
          <div>
            <strong className="font-semibold">Ghi chú của bạn: </strong>
            <span>{view.customerNote}</span>
          </div>
        </div>
      )}
    </>
  );
}
