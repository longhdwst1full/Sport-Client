import { Check, Copy, MapPin, Phone, Store, User } from 'lucide-react';
import type { OrderDetailView } from '../../model/order.mapper';
import { Button } from '@/foundation/components/buttons';
import { OrderDetailCard } from './order-detail-card';

export function OrderDeliveryAddressCard({
  view,
  copiedAddress,
  onCopyAddress,
}: {
  view: OrderDetailView | undefined;
  copiedAddress: boolean;
  onCopyAddress: () => void;
}) {
  return (
    <OrderDetailCard
      icon={MapPin}
      title="Nhận hàng"
      action={
        <Button
          variant="secondary"
          size="sm"
          onClick={onCopyAddress}
          className="gap-1 rounded-lg px-2.5 text-xs font-medium"
          title="Sao chép thông tin nhận hàng"
          aria-label={copiedAddress ? 'Đã sao chép thông tin nhận hàng' : 'Sao chép thông tin nhận hàng'}
        >
          {copiedAddress ? (
            <>
              <Check className="size-3 text-success-600" />
              <span className="text-success-700 font-semibold">Đã chép</span>
            </>
          ) : (
            <>
              <Copy className="size-3" />
              <span>Chép</span>
            </>
          )}
        </Button>
      }
    >
      <div className="mt-3 space-y-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-semibold text-neutral-950">
          <span className="inline-flex items-center gap-1.5">
            <User aria-hidden className="size-3.5 text-neutral-600" />
            {view?.recipientName}
          </span>
          <span aria-hidden className="text-neutral-300">·</span>
          <a href={`tel:${view?.recipientPhone}`} className="inline-flex items-center gap-1 hover:underline">
            <Phone aria-hidden className="size-3.5 text-neutral-600" />
            {view?.recipientPhone}
          </a>
        </div>
        <p className="leading-relaxed text-neutral-700">{view?.recipientAddress}</p>
        {view?.branchName && (
          <p className="flex items-center gap-1.5 pt-1 text-2xs text-neutral-600">
            <Store aria-hidden className="size-3.5 shrink-0 text-neutral-600" />
            <span>Xử lý tại: <strong className="font-semibold text-neutral-900">{view.branchName}</strong></span>
          </p>
        )}
      </div>
    </OrderDetailCard>
  );
}
