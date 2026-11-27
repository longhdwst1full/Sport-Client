import { ShoppingBag } from 'lucide-react';
import { OrderBillSummary } from './order-bill-summary';
import { OrderDetailCard } from './order-detail-card';
import { OrderItemsList, type OrderItemsListProps } from './order-items-list';

export function OrderProductsCard(props: OrderItemsListProps) {
  const { view } = props;
  return (
    <OrderDetailCard
      icon={ShoppingBag}
      title="Sản phẩm đã đặt"
      action={
        <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-semibold text-neutral-700">
          {view?.items.length} món
        </span>
      }
    >
      <OrderItemsList {...props} />
      <OrderBillSummary view={view} />
    </OrderDetailCard>
  );
}
