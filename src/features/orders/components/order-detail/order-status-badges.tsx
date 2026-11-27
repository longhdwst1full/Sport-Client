import { CheckCircle2, Clock3, Package, Truck, XCircle } from 'lucide-react';
import { Badge } from '@/foundation/components/tabs-chips';
import { ORDER_STATUS, PAYMENT_STATUS } from '../../model/order.constants';

export function getOrderStatusBadge(statusCode: string, label: string) {
  switch (statusCode) {
    case ORDER_STATUS.PENDING_CONFIRMATION:
      return (
        <Badge className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-500 opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-amber-600" />
          </span>
          {label}
        </Badge>
      );
    case ORDER_STATUS.CONFIRMED:
    case ORDER_STATUS.PICKING:
    case ORDER_STATUS.PACKED:
      return (
        <Badge className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-100 px-2.5 py-0.5 text-xs font-bold text-neutral-800">
          <Package className="size-3.5" />
          {label}
        </Badge>
      );
    case ORDER_STATUS.SHIPPED:
      return (
        <Badge className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-100 px-2.5 py-0.5 text-xs font-bold text-neutral-900">
          <Truck className="size-3.5" />
          {label}
        </Badge>
      );
    case ORDER_STATUS.DELIVERED:
    case ORDER_STATUS.COMPLETED:
      return (
        <Badge className="inline-flex items-center gap-1.5 rounded-full border border-success-200 bg-success-100 px-2.5 py-0.5 text-xs font-bold text-success-800">
          <CheckCircle2 className="size-3.5" />
          {label}
        </Badge>
      );
    case ORDER_STATUS.CANCELLED:
      return (
        <Badge className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-800">
          <XCircle className="size-3.5" />
          {label}
        </Badge>
      );
    default:
      return (
        <Badge className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-100 px-2.5 py-0.5 text-xs font-bold text-neutral-800">
          {label}
        </Badge>
      );
  }
}

export function getPaymentStatusBadge(statusCode: string, label: string) {
  switch (statusCode) {
    case PAYMENT_STATUS.SUCCESS:
      return (
        <Badge className="inline-flex items-center gap-1 rounded-full border border-success-200 bg-success-100 px-2.5 py-0.5 text-xs font-bold text-success-800">
          <CheckCircle2 className="size-3" /> {label}
        </Badge>
      );
    case PAYMENT_STATUS.FAILED:
    case PAYMENT_STATUS.CANCELLED:
      return (
        <Badge className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-800">
          <XCircle className="size-3" /> {label}
        </Badge>
      );
    case PAYMENT_STATUS.PENDING:
    default:
      return (
        <Badge className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
          <Clock3 className="size-3" /> {label}
        </Badge>
      );
  }
}
