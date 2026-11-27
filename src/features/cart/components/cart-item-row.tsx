import Image from 'next/image';
import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import { Button } from '@/foundation/components/buttons';
import { QuantityStepper } from '@/foundation/components/indicators';
import { formatVnd } from '@/shared/format/money';
import { PRODUCT_PLACEHOLDER_IMAGE } from '@/shared/constants';
import type { CartItem } from '../model/cart.slice';
import type { CartLinePrice } from '../model/cart-promo-price';
import { isOverStock } from '../model/stock-limit';

interface CartItemRowProps {
  item: CartItem;
  isSelected: boolean;
  onToggleSelect: () => void;
  onDecrementQuantity: () => void;
  onIncrementQuantity: () => void;
  /** Khách gõ số: nơi gọi kẹp về [1, maxQuantity] và báo nhẹ khi vượt. */
  onCommitQuantity: (value: number) => void;
  /** Số đặt được tối đa của dòng (`maxOrderableQuantity`); nút + khoá khi chạm. */
  maxQuantity: number;
  /** Số đặt được đã biết (undefined = chưa biết). Dòng vượt số này phải sửa trước khi đặt hàng. */
  availableQuantity: number | undefined;
  onRemove: () => void;
  /** Đơn giá/thành tiền đã áp luật suất flash (`useCartLinePricing`). */
  linePrice: CartLinePrice;
}

export function CartItemRow({
  item,
  isSelected,
  onToggleSelect,
  onDecrementQuantity,
  onIncrementQuantity,
  onCommitQuantity,
  maxQuantity,
  availableQuantity,
  onRemove,
  linePrice,
}: CartItemRowProps) {
  const overStock = isOverStock(item.quantity, availableQuantity);
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-ink/5 bg-white p-4 shadow-sm sm:gap-5 sm:p-5">
      {/* Selectbox */}
      <input
        type="checkbox"
        checked={isSelected}
        onChange={onToggleSelect}
        className="size-5 shrink-0 cursor-pointer rounded accent-neutral-900 focus-ring"
        aria-label={`Chọn sản phẩm ${item.name}`}
      />

      {/* Image */}
      <Link
        href={`/products/${item.slug ?? item.productId}`}
        className="group/img relative size-20 shrink-0 overflow-hidden rounded-xl bg-neutral-100 sm:size-28"
        tabIndex={-1}
        aria-hidden="true"
      >
        <Image
          src={item.imageUrl ?? PRODUCT_PLACEHOLDER_IMAGE}
          alt={item.name}
          fill
          sizes="(max-width: 640px) 80px, 112px"
          className="object-cover transition-transform duration-300 group-hover/img:scale-105"
          onError={(e) => {
            const img = e.currentTarget;
            if (!img.src.endsWith(PRODUCT_PLACEHOLDER_IMAGE)) img.src = PRODUCT_PLACEHOLDER_IMAGE;
          }}
        />
      </Link>

      {/* Details */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-3xs font-bold uppercase tracking-wider text-neutral-500">{item.sku}</p>
            <h3 className="mt-1 truncate text-sm font-bold sm:text-base">
              <Link
                href={`/products/${item.slug ?? item.productId}`}
                className="rounded-sm transition hover:text-neutral-900 focus-ring"
              >
                {item.name}
              </Link>
            </h3>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onRemove}
            className="shrink-0 rounded-lg text-neutral-500 hover:bg-red-50 hover:text-red-700"
            aria-label={`Xóa ${item.name} khỏi giỏ hàng`}
            data-testid="remove-cart-item"
          >
            <Trash2 aria-hidden className="size-4" />
          </Button>
        </div>
        <div className="mt-auto flex items-end justify-between gap-4 pt-3">
          {/* Quantity */}
          <QuantityStepper
            value={item.quantity}
            onDecrement={onDecrementQuantity}
            onIncrement={onIncrementQuantity}
            onValueCommit={onCommitQuantity}
            decrementDisabled={item.quantity <= 1}
            incrementDisabled={item.quantity >= maxQuantity}
            wrapperClassName="flex items-center rounded-xl border border-ink/10"
            decrementClassName="grid size-10 place-items-center text-neutral-500 transition hover:text-ink disabled:opacity-30"
            incrementClassName="grid size-10 place-items-center text-neutral-500 transition hover:text-ink disabled:opacity-30"
            valueClassName="w-10 min-w-[2rem] text-center text-sm font-bold"
          />
          {/* Price */}
          <div className="text-right">
            {(linePrice.promo === 'applied' || linePrice.promo === 'split') && (
              <span className="block text-2xs font-bold uppercase text-brand-600">
                {linePrice.promo === 'split' ? 'Có giá flash' : 'Giá flash sale'}
              </span>
            )}
            <strong className={`text-sm sm:text-base ${linePrice.promo === 'applied' || linePrice.promo === 'split' ? 'text-brand-600' : 'text-neutral-950'}`}>
              {formatVnd(linePrice.lineTotal)}
            </strong>
          </div>
        </div>
        {overStock && (
          <p role="alert" data-testid="cart-line-overstock" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs leading-5 text-red-800">
            {availableQuantity === 0
              ? 'Sản phẩm này đã hết hàng. Vui lòng xoá khỏi giỏ để đặt hàng.'
              : `Chỉ còn ${availableQuantity} sản phẩm có thể đặt. Vui lòng giảm số lượng để đặt hàng.`}
          </p>
        )}
        {linePrice.promo === 'split' && (
          <div role="status" className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-xs leading-5 text-neutral-800">
            <span className="font-bold text-brand-700">
              {linePrice.flashQuantity} × {formatVnd(linePrice.flashUnitPrice)} giá flash
            </span>{' '}
            + {linePrice.regularQuantity} × {formatVnd(linePrice.regularUnitPrice)} giá gốc
            <span className="block text-2xs text-neutral-500">
              Chỉ còn {linePrice.flashQuantity} suất flash; phần còn lại tính giá gốc.
            </span>
          </div>
        )}
        {linePrice.promo === 'soldOut' && (
          <p role="status" className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
            Đã hết suất flash sale, sản phẩm tính giá gốc {formatVnd(linePrice.regularUnitPrice)}/sp.
          </p>
        )}
      </div>
    </div>
  );
}
