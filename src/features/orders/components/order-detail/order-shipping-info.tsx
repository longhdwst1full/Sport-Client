import type { ReactNode } from 'react';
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

/** Nút icon sao chép mã vận đơn (dùng ở header khối giao hàng và ô "Mã vận đơn"). */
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
      className={`size-9 rounded-lg text-neutral-500 hover:bg-transparent hover:text-neutral-700 focus-visible:ring-offset-0 ${className}`}
      title="Sao chép mã vận đơn"
      aria-label={copied ? 'Đã sao chép mã vận đơn' : 'Sao chép mã vận đơn'}
    >
      {copied ? <Check aria-hidden className="size-3.5 text-success-600" /> : <Copy aria-hidden className="size-3.5" />}
    </Button>
  );
}

/** Một ô thông tin vận chuyển: nhãn nhỏ in hoa, giá trị, dòng chú thích. */
function ShipmentInfoTile({ label, hint, children }: { label: string; hint: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-xl bg-white p-3 border border-neutral-200/80 shadow-xs">
      <span className="block text-2xs font-bold text-neutral-400 uppercase">{label}</span>
      {children}
      <span className="mt-0.5 block truncate text-2xs text-neutral-500">{hint}</span>
    </div>
  );
}

/** Hãng, mã vận đơn, dự kiến giao, tình trạng bưu kiện và lịch sử cập nhật thu gọn được. */
export function OrderShippingInfo({
  view,
  copiedTrackingNo,
  onCopyTrackingNo,
  showTimeline,
  setShowTimeline,
}: OrderShippingInfoProps) {
  return (
    <div className="mt-6 rounded-2xl border border-neutral-200/90 bg-neutral-50/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-neutral-200/60 pb-3">
        <div className="flex items-center gap-2">
          <Truck aria-hidden className="size-4 text-neutral-900" />
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-800">
            Thông tin vận chuyển thực tế
          </span>
        </div>
        {view?.shipment?.trackingUrl && (
          <a
            href={view.shipment.trackingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-neutral-900 hover:underline"
          >
            <span>Tra cứu trên hệ thống hãng</span>
            <ExternalLink aria-hidden className="size-3" />
            <span className="sr-only">(mở tab mới)</span>
          </a>
        )}
      </div>

      {view?.shipment?.trackingNo ? (
        // Đã có vận đơn: hiện đủ 4 ô thông tin thật.
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <ShipmentInfoTile label="Đơn vị vận chuyển" hint="Đối tác giao nhận tiêu chuẩn">
            <strong className="mt-1 block text-sm font-bold text-neutral-900">
              {view?.shipment?.carrierLabel || 'Chưa phân bổ'}
            </strong>
          </ShipmentInfoTile>

          <ShipmentInfoTile label="Mã vận đơn" hint="Đã tạo vận đơn điện tử">
            <div className="mt-1 flex items-center gap-1.5">
              <strong className="font-mono text-sm font-bold text-neutral-900">
                {view.shipment.trackingNo}
              </strong>
              <TrackingNoCopyButton
                trackingNo={view.shipment.trackingNo}
                copied={copiedTrackingNo}
                onCopy={onCopyTrackingNo}
                className="-m-1.5 hover:bg-neutral-100"
              />
            </div>
          </ShipmentInfoTile>

          <ShipmentInfoTile label="Dự kiến giao hàng" hint="Trong giờ hành chính">
            <strong className="mt-1 block text-sm font-bold text-neutral-900">
              {view?.shipment?.estimatedDeliveryLabel}
            </strong>
          </ShipmentInfoTile>

          <ShipmentInfoTile label="Tình trạng bưu kiện" hint={`Kho xuất: ${view?.warehouseName ?? ''}`}>
            <strong className="mt-1 block text-sm font-bold text-neutral-900 truncate">
              {view?.shipment?.statusText}
            </strong>
          </ShipmentInfoTile>
        </div>
      ) : (
        // Chưa có vận đơn: thay 4 ô rỗng bằng một dòng gọn để bớt rối.
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-white px-4 py-3 border border-neutral-200/80 text-xs">
          <span className="font-semibold text-neutral-900">{view?.shipment?.statusText || 'Đang xử lý tại kho'}</span>
          {view?.shipment?.estimatedDeliveryLabel && (
            <span className="text-neutral-500">Dự kiến giao: <strong className="font-semibold text-neutral-700">{view.shipment.estimatedDeliveryLabel}</strong></span>
          )}
          {view?.warehouseName && (
            <span className="text-neutral-500">Kho xuất: <strong className="font-semibold text-neutral-700">{view.warehouseName}</strong></span>
          )}
        </div>
      )}

      {/* Tracking & Timeline Toggle */}
      <div className="mt-4 pt-3 border-t border-neutral-200/60 flex flex-wrap items-center justify-between gap-3 text-xs">
        {view?.shipment?.trackingUrl ? (
          <a
            href={view.shipment.trackingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: 'primary', className: 'gap-1.5 px-4 text-xs shadow-sm' })}
          >
            <Truck aria-hidden className="size-3.5" /> Theo dõi lộ trình trực tiếp <ExternalLink aria-hidden className="size-3" />
            <span className="sr-only">(mở tab mới)</span>
          </a>
        ) : (
          <span className="text-neutral-500 text-xs">
            {view?.shipment?.hasTracking
              ? `Vận đơn ${view.shipment.trackingNo} đang được phân bổ tới bưu tá phát.`
              : 'Đơn hàng đang trong quy trình đóng gói tại kho và chuẩn bị bàn giao cho bưu cục.'}
          </span>
        )}

        {(view?.timeline ?? []).length > 0 && (
          <Button
            variant="link"
            onClick={() => setShowTimeline(!showTimeline)}
            aria-expanded={showTimeline}
            className="ml-auto min-h-11 gap-1.5 font-bold text-neutral-700 hover:text-neutral-900 hover:no-underline"
          >
            <PackageCheck aria-hidden className="size-3.5 text-neutral-900" />
            Lịch sử cập nhật chi tiết ({view?.timeline.length})
            {showTimeline ? <ChevronUp aria-hidden className="size-3.5" /> : <ChevronDown aria-hidden className="size-3.5" />}
          </Button>
        )}
      </div>

      {/* Collapsible status history */}
      {showTimeline && (view?.timeline ?? []).length > 0 && (
        <div className="mt-3 space-y-2 rounded-2xl bg-white p-4 border border-neutral-200/80 animate-fade-in text-xs">
          {(view?.timeline ?? []).map((entry) => (
            <div key={entry.key} className="flex items-start justify-between gap-3 border-b border-neutral-100 pb-2 last:border-0 last:pb-0">
              <div>
                <span className="font-bold text-neutral-900">{entry.statusLabel}</span>
                {entry.note && <p className="mt-0.5 text-neutral-600">{entry.note}</p>}
              </div>
              <span className="shrink-0 text-2xs text-neutral-400 font-mono">{entry.occurredLabel}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
