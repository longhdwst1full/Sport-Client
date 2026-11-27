import Link from 'next/link';
import { Printer, RotateCcw, ShoppingBag, X } from 'lucide-react';
import { Button, buttonVariants } from '@/foundation/components/buttons';
import { ORDER_STATUS } from '../../model/order.constants';

const ACTION_CLASS = 'px-3.5 text-xs font-semibold';

/**
 * Thanh hành động gọn của đơn: mua tiếp, mua lại cả đơn (khi hoàn tất), in biên lai,
 * và huỷ đơn (khi còn chờ xác nhận).
 */
export function OrderActionsBar({
  orderStatus,
  canCancel,
  onReorderAll,
  onOpenCancel,
  onPrintReceipt,
}: {
  orderStatus: string;
  isAuthenticated?: boolean;
  canCancel: boolean;
  onReorderAll: () => void;
  onOpenCancel: () => void;
  /** In biên lai nội bộ; không hiện với đơn đã huỷ. */
  onPrintReceipt?: () => void;
}) {
  return (
    <div className="surface-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/products"
            className={buttonVariants({ variant: 'primary', className: ACTION_CLASS })}
          >
            <ShoppingBag aria-hidden className="size-3.5" /> Tiếp tục mua sắm
          </Link>

          {orderStatus === ORDER_STATUS.COMPLETED && (
            <Button variant="secondary" onClick={onReorderAll} className={ACTION_CLASS}>
              <RotateCcw aria-hidden className="size-3.5 text-neutral-900" /> Mua lại cả đơn
            </Button>
          )}

          {onPrintReceipt && orderStatus !== ORDER_STATUS.CANCELLED && (
            <Button variant="secondary" onClick={onPrintReceipt} className={ACTION_CLASS}>
              <Printer aria-hidden className="size-3.5" /> In biên lai
            </Button>
          )}
        </div>

        {canCancel && (
          <Button variant="dangerOutline" onClick={onOpenCancel} className={`${ACTION_CLASS} gap-1`}>
            <X aria-hidden className="size-3.5" /> Hủy đơn hàng
          </Button>
        )}
      </div>

      {canCancel && (
        <p className="mt-2.5 text-2xs text-neutral-600">
          Bạn có thể hủy đơn trực tiếp trước khi kho bắt đầu đóng gói.
        </p>
      )}
    </div>
  );
}
