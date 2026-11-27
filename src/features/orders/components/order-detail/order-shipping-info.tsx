import { Check, ChevronDown, ChevronUp, Copy, ExternalLink, PackageCheck, Truck } from 'lucide-react';
import { Button, buttonVariants } from '@/foundation/components/buttons';
import type { OrderDetailView } from '../../model/order.mapper';

export type OrderShippingInfoProps = {
  view: OrderDetailView | undefined;
  copiedTrackingNo: boolean;
  onCopyTrackingNo: (code: string) => void;
  showTimeline: boolean;
  setShowTimeline: (value: boolean) => void;
};

/** Nút icon sao chép mã vận đơn. */
export function TrackingNoCopyButton({
  trackingNo,
  copied,
  onCopy,
  className,
}: {
  trackingNo: string;
  copied: boolean;
  onCopy: (code: string) => void;
  className: string;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => onCopy(trackingNo)}
      className={`size-8 rounded-lg text-neutral-600 hover:bg-transparent hover:text-neutral-950 focus-visible:ring-offset-0 ${className}`}
      title="Sao chép mã vận đơn"
      aria-label={copied ? 'Đã sao chép mã vận đơn' : 'Sao chép mã vận đơn'}
    >
      {copied ? <Check aria-hidden className="size-3.5 text-success-600" /> : <Copy aria-hidden className="size-3.5" />}
    </Button>
  );
}

/** Thông tin vận chuyển gọn: chỉ mở rộng các ô vận đơn khi đã có mã vận đơn, giữ lịch sử dạng thu gọn. */
export function OrderShippingInfo({
  view,
  copiedTrackingNo,
  onCopyTrackingNo,
  showTimeline,
  setShowTimeline,
}: OrderShippingInfoProps) {
  const hasTrackingNo = Boolean(view?.shipment?.trackingNo);
  const timelineCount = view?.timeline?.length ?? 0;

  if (!hasTrackingNo && timelineCount === 0) return null;

  return (
    <div className="mt-3 border-t border-neutral-100 pt-2.5">
      {hasTrackingNo && (
        <div className="mb-3 grid gap-2.5 sm:grid-cols-2">
          <div className="rounded-xl border border-neutral-200/80 bg-neutral-50/70 px-3.5 py-2.5 text-xs">
            <span className="block text-2xs font-semibold uppercase tracking-wider text-neutral-600">
              Đơn vị &amp; Mã vận đơn
            </span>
            <div className="mt-1 flex items-center justify-between gap-2">
              <strong className="font-semibold text-neutral-950">
                {view?.shipment?.carrierLabel} · <span className="font-mono">{view?.shipment?.trackingNo}</span>
              </strong>
              <TrackingNoCopyButton
                trackingNo={view!.shipment!.trackingNo!}
                copied={copiedTrackingNo}
                onCopy={onCopyTrackingNo}
                className="-m-1 hover:bg-neutral-200/60"
              />
            </div>
          </div>
          <div className="rounded-xl border border-neutral-200/80 bg-neutral-50/70 px-3.5 py-2.5 text-xs">
            <span className="block text-2xs font-semibold uppercase tracking-wider text-neutral-600">
              Dự kiến &amp; Trạng thái
            </span>
            <strong className="mt-1 block truncate font-semibold text-neutral-950">
              {view?.shipment?.statusText}
              {view?.shipment?.estimatedDeliveryLabel ? ` · ${view.shipment.estimatedDeliveryLabel}` : ''}
            </strong>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        {view?.shipment?.trackingUrl ? (
          <a
            href={view.shipment.trackingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: 'secondary', size: 'sm', className: 'gap-1.5 px-3 text-xs font-semibold' })}
          >
            <Truck aria-hidden className="size-3.5" /> Theo dõi vận đơn <ExternalLink aria-hidden className="size-3" />
            <span className="sr-only">(mở tab mới)</span>
          </a>
        ) : (
          <span className="text-2xs text-neutral-600">
            {view?.shipment?.statusText || 'Đang chờ xử lý'}
            {view?.shipment?.estimatedDeliveryLabel ? ` · ${view.shipment.estimatedDeliveryLabel}` : ''}
          </span>
        )}

        {timelineCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowTimeline(!showTimeline)}
            className="gap-1 px-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950"
          >
            <PackageCheck aria-hidden className="size-3.5" />
            <span>Lịch sử ({timelineCount})</span>
            {showTimeline ? <ChevronUp aria-hidden className="size-3.5" /> : <ChevronDown aria-hidden className="size-3.5" />}
          </Button>
        )}
      </div>

      {showTimeline && (view?.timeline ?? []).length > 0 && (
        <ol className="mt-3 space-y-2.5 border-t border-neutral-100 pt-3">
          {view!.timeline.map((event, idx) => (
            <li key={event.key} className="relative flex gap-3 text-xs">
              <div className="relative flex flex-col items-center">
                <span className={`mt-1 size-2 rounded-full ${idx === 0 ? 'bg-neutral-950' : 'bg-neutral-300'}`} />
                {idx < view!.timeline.length - 1 && (
                  <span className="mt-1 h-full w-px bg-neutral-200" />
                )}
              </div>
              <div className="flex-1 pb-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className={idx === 0 ? 'font-semibold text-neutral-950' : 'font-medium text-neutral-700'}>
                    {event.statusLabel}
                  </strong>
                  <span className="font-mono text-2xs text-neutral-600">{event.occurredLabel}</span>
                </div>
                {event.note && (
                  <p className="mt-0.5 text-2xs leading-relaxed text-neutral-600">{event.note}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
