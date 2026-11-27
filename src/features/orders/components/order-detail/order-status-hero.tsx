import { Check, Copy, MapPin, Phone, Truck } from 'lucide-react';
import type { OrderDetailView } from '../../model/order.mapper';
import { OrderMilestoneStepper } from './order-milestone-stepper';
import { OrderShippingInfo, TrackingNoCopyButton } from './order-shipping-info';
import { getOrderStatusBadge, getPaymentStatusBadge } from './order-status-badges';

/** Khối tổng quan gộp gọn trong 1 card: mã đơn + trạng thái + tiến trình giao hàng + thông tin khách & nhận hàng. */
export function OrderStatusHero({
  orderNo,
  view,
  copiedOrderNo,
  onCopyOrderNo,
  copiedTrackingNo,
  onCopyTrackingNo,
  showTimeline,
  setShowTimeline,
  copiedAddress,
  onCopyAddress,
}: {
  orderNo: string;
  view: OrderDetailView | undefined;
  copiedOrderNo: boolean;
  onCopyOrderNo: (code: string) => void;
  copiedTrackingNo: boolean;
  onCopyTrackingNo: (code: string) => void;
  showTimeline: boolean;
  setShowTimeline: (value: boolean) => void;
  copiedAddress: boolean;
  onCopyAddress: () => void;
}) {
  const trackingNo = view?.shipment?.trackingNo;

  return (
    <section className="surface-card overflow-hidden">
      {/* 1. Mã đơn hàng + Trạng thái + Tổng tiền */}
      <div className="flex flex-col gap-3.5 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-base font-bold text-neutral-950 sm:text-lg">
              <span className="sr-only">Đơn hàng </span>#{orderNo}
            </h1>
            <button
              type="button"
              onClick={() => onCopyOrderNo(orderNo)}
              className="focus-ring-tight inline-flex min-h-8 items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-1 text-2xs font-semibold text-neutral-700 transition hover:bg-neutral-100 hover:text-neutral-950"
              title="Sao chép mã đơn"
              aria-label={copiedOrderNo ? 'Đã sao chép mã đơn' : 'Sao chép mã đơn'}
            >
              {copiedOrderNo ? (
                <>
                  <Check aria-hidden className="size-3 text-success-600" />
                  <span className="text-success-700">Đã chép</span>
                </>
              ) : (
                <>
                  <Copy aria-hidden className="size-3" />
                  <span>Chép</span>
                </>
              )}
            </button>
            {view && getOrderStatusBadge(view.statusCode, view.statusLabel)}
            {view && getPaymentStatusBadge(view.paymentStatusCode, view.paymentStatusLabel)}
          </div>

          <p className="text-xs leading-relaxed text-neutral-600 sm:text-sm">
            {view?.statusDescription}
          </p>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-2xs text-neutral-600">
            <span>Đặt lúc {view?.placedLabel}</span>
            {view?.branchName && (
              <>
                <span aria-hidden>·</span>
                <span>{view.branchName}</span>
              </>
            )}
          </div>
        </div>

        <div className="shrink-0 border-t border-neutral-100 pt-3 sm:border-t-0 sm:pt-0 sm:text-right">
          <span className="block text-2xs font-semibold uppercase tracking-wider text-neutral-600">
            Tổng thanh toán
          </span>
          <strong className="mt-0.5 block text-2xl font-bold tabular-nums tracking-tight text-neutral-950">
            {view?.grandTotalLabel}
          </strong>
          <span className="text-2xs text-neutral-600">{view?.itemCount ?? view?.items.length ?? 0} sản phẩm</span>
        </div>
      </div>

      {/* 2. Tiến trình đơn hàng & vận đơn */}
      <div className="border-t border-neutral-100 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-700">
            <Truck aria-hidden className="size-3.5 text-neutral-700" />
            Tiến trình đơn hàng
          </h2>
          {trackingNo && (
            <div className="flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1">
              <span className="text-2xs text-neutral-600">Vận đơn:</span>
              <span className="font-mono text-xs font-bold text-neutral-950">{trackingNo}</span>
              <TrackingNoCopyButton
                trackingNo={trackingNo}
                copied={copiedTrackingNo}
                onCopy={onCopyTrackingNo}
                className="-my-1 hover:bg-neutral-200/60"
              />
            </div>
          )}
        </div>

        <OrderMilestoneStepper milestones={view?.milestones} />
        <OrderShippingInfo
          view={view}
          copiedTrackingNo={copiedTrackingNo}
          onCopyTrackingNo={onCopyTrackingNo}
          showTimeline={showTimeline}
          setShowTimeline={setShowTimeline}
        />
      </div>

      {/* 3. Thông tin khách & nhận hàng */}
      <div className="flex flex-col gap-2 border-t border-neutral-100 bg-neutral-50/70 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="min-w-0 space-y-1 text-xs">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1 text-2xs font-bold uppercase tracking-wider text-neutral-600">
              <MapPin aria-hidden className="size-3.5 text-neutral-600" />
              Nhận hàng
            </span>
            <span aria-hidden className="text-neutral-300">·</span>
            <strong className="text-sm font-semibold text-neutral-950">{view?.recipientName}</strong>
            <span aria-hidden className="text-neutral-300">·</span>
            <a href={`tel:${view?.recipientPhone}`} className="inline-flex items-center gap-1 font-semibold text-neutral-800 hover:underline">
              <Phone aria-hidden className="size-3 text-neutral-600" />
              {view?.recipientPhone}
            </a>
          </div>
          <p className="leading-relaxed text-neutral-700">{view?.recipientAddress}</p>
          {view?.customerNote && (
            <p className="text-2xs text-neutral-600">Ghi chú: {view.customerNote}</p>
          )}
        </div>

        <button
          type="button"
          onClick={onCopyAddress}
          className="focus-ring-tight inline-flex min-h-8 shrink-0 items-center gap-1 self-start rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-2xs font-semibold text-neutral-700 transition hover:bg-neutral-100 hover:text-neutral-950"
          title="Sao chép thông tin nhận hàng"
          aria-label={copiedAddress ? 'Đã sao chép thông tin nhận hàng' : 'Sao chép thông tin nhận hàng'}
        >
          {copiedAddress ? (
            <>
              <Check aria-hidden className="size-3 text-success-600" />
              <span className="text-success-700">Đã chép</span>
            </>
          ) : (
            <>
              <Copy aria-hidden className="size-3" />
              <span>Chép</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}
