import { Truck } from 'lucide-react';
import { OrderDetailCard } from './order-detail-card';
import { OrderMilestoneStepper } from './order-milestone-stepper';
import { OrderShippingInfo, TrackingNoCopyButton, type OrderShippingInfoProps } from './order-shipping-info';

/** Khối "Tiến trình giao hàng": gọn nhẹ, ẩn bớt hộp rỗng khi chưa xuất kho. */
export function OrderShipmentSection(props: OrderShippingInfoProps) {
  const { view, copiedTrackingNo, onCopyTrackingNo } = props;
  const trackingNo = view?.shipment?.trackingNo;
  return (
    <OrderDetailCard
      icon={Truck}
      title="Tiến trình đơn hàng"
      headerClassName="flex flex-wrap items-center justify-between gap-2"
      action={
        trackingNo && (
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
        )
      }
    >
      <OrderMilestoneStepper milestones={view?.milestones} />
      <OrderShippingInfo {...props} />
    </OrderDetailCard>
  );
}
