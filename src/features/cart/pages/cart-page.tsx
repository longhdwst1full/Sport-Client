'use client';

import { useMemo, useState, useEffect, type ComponentType } from 'react';
import { useCartActions, useCartItems } from '../hooks/use-cart';
import { useCartLinePricing } from '../hooks/use-cart-line-pricing';
import { useCartHydrated } from '../hooks/use-cart-hydrated';
import { useCartStockLimits } from '../hooks/use-cart-stock-limits';
import { clampToStock, isOverStock, maxOrderableQuantity } from '../model/stock-limit';
import { Button } from '@/foundation/components/buttons';
import { Skeleton } from '@/foundation/components/feedback';
import { Breadcrumb } from '@/foundation/components/navigation';
import { Modal } from '@/foundation/components/overlay';
import { useToast } from '@/shared/components/global-toast';
import { CartEmpty } from '../components/cart-empty';
import { CartSelectAllBar } from '../components/cart-select-all-bar';
import { CartItemRow } from '../components/cart-item-row';
import { CartSummary } from '../components/cart-summary';

export interface CartPickupNoticeSlotProps {
  lines: ReadonlyArray<{ variantId: string; quantity: number }>;
}

/** `PickupNotice`: widget báo chi nhánh không đủ hàng do route ghép (cart không import checkout). */
export function CartPage({ PickupNotice }: { PickupNotice?: ComponentType<CartPickupNoticeSlotProps> } = {}) {
  const [clearConfirmationOpen, setClearConfirmationOpen] = useState(false);
  const { removeItem, clear, updateQuantity: setQuantity } = useCartActions();
  const priceLine = useCartLinePricing();
  const { toast } = useToast();
  const items = useCartItems();
  // Chưa đọc xong giỏ đã lưu thì chưa biết giỏ rỗng hay không: hiện khung chờ, không nháy "Giỏ hàng trống".
  const hydrated = useCartHydrated();
  const stockOf = useCartStockLimits(items);

  // Lựa chọn sản phẩm thanh toán trong giỏ hàng
  const [selectedVariantIds, setSelectedVariantIds] = useState<string[]>(() => items.map((i) => i.variantId));

  useEffect(() => {
    setSelectedVariantIds((prev) => {
      const validIds = new Set(items.map((i) => i.variantId));
      const next = prev.filter((id) => validIds.has(id));
      if (next.length === 0 && items.length > 0) {
        return items.map((i) => i.variantId);
      }
      return next;
    });
  }, [items]);

  const selectedSet = useMemo(() => new Set(selectedVariantIds), [selectedVariantIds]);
  const selectedItems = useMemo(() => items.filter((i) => selectedSet.has(i.variantId)), [items, selectedSet]);
  const isAllSelected = items.length > 0 && selectedItems.length === items.length;
  // INVARIANT: không cho sang checkout khi một dòng đã chọn vượt số đặt được — backend cũng sẽ từ chối.
  const overStockItems = useMemo(
    () => selectedItems.filter((item) => isOverStock(item.quantity, stockOf(item))),
    [selectedItems, stockOf]
  );

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedVariantIds([]);
    } else {
      setSelectedVariantIds(items.map((i) => i.variantId));
    }
  };

  const toggleSelectItem = (variantId: string) => {
    setSelectedVariantIds((prev) =>
      prev.includes(variantId) ? prev.filter((id) => id !== variantId) : [...prev, variantId]
    );
  };

  const subtotal = useMemo(
    () => selectedItems.reduce((sum, i) => sum + priceLine(i).lineTotal, 0),
    [selectedItems, priceLine]
  );

  const handleRemoveItem = (variantId: string, name: string) => {
    removeItem(variantId);
    toast({
      type: 'info',
      title: 'Đã xóa sản phẩm',
      message: `${name} đã được bỏ khỏi giỏ hàng.`,
    });
  };

  const handleClearCart = () => {
    setClearConfirmationOpen(false);
    clear();
    toast({ type: 'info', title: 'Giỏ hàng trống', message: 'Đã xóa tất cả sản phẩm.' });
  };

  const handleCheckoutClick = (e: React.MouseEvent) => {
    if (overStockItems.length > 0) {
      e.preventDefault();
      toast({
        type: 'warning',
        title: 'Số lượng vượt hàng còn lại',
        message: `Vui lòng giảm số lượng: ${overStockItems.map((i) => i.name).join(', ')}.`,
      });
      return;
    }
    if (selectedItems.length === 0) {
      e.preventDefault();
      toast({
        type: 'warning',
        title: 'Chưa chọn sản phẩm',
        message: 'Vui lòng chọn ít nhất 1 sản phẩm để tiếp tục đặt hàng.',
      });
    }
  };

  return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-10">
        <Breadcrumb
          className="mb-6"
          items={[{ label: 'Trang chủ', href: '/' }, { label: 'Giỏ hàng' }]}
        />

        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-neutral-900 sm:text-4xl">
            Giỏ hàng của bạn{' '}
            {hydrated && <span className="text-2xl font-bold text-neutral-500 sm:text-3xl">({items.length})</span>}
          </h1>
          {hydrated && items.length > 0 && (
            <Button
              variant="dangerOutline"
              size="sm"
              onClick={() => setClearConfirmationOpen(true)}
              className="px-3 text-xs font-bold"
            >
              Xóa tất cả
            </Button>
          )}
        </div>

        {!hydrated ? (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px]" role="status" aria-label="Đang tải giỏ hàng">
            <div className="space-y-4">
              <Skeleton className="h-14 rounded-2xl" />
              {Array.from({ length: 2 }, (_, i) => (
                <Skeleton key={i} className="h-[7.5rem] rounded-2xl sm:h-[9.5rem]" />
              ))}
            </div>
            <Skeleton className="h-80 rounded-3xl" />
          </div>
        ) : items.length === 0 ? (
          <CartEmpty />
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
            {/* Cart Items List */}
            <div className="space-y-4">
              {/* Select All Checkbox Bar */}
              <CartSelectAllBar
                isAllSelected={isAllSelected}
                onToggleSelectAll={toggleSelectAll}
                itemCount={items.length}
                selectedCount={selectedItems.length}
              />

              {PickupNotice && selectedItems.length > 0 && (
                <PickupNotice lines={selectedItems.map(({ variantId, quantity }) => ({ variantId, quantity }))} />
              )}

              {items.map((item) => {
                const availableQuantity = stockOf(item);
                const maxQuantity = maxOrderableQuantity(availableQuantity);
                return (
                <CartItemRow
                  key={item.variantId}
                  item={item}
                  isSelected={selectedSet.has(item.variantId)}
                  onToggleSelect={() => toggleSelectItem(item.variantId)}
                  onDecrementQuantity={() => setQuantity(item.variantId, item.quantity - 1)}
                  maxQuantity={maxQuantity}
                  availableQuantity={availableQuantity}
                  onCommitQuantity={(value) => {
                    const next = clampToStock(value, availableQuantity, item.quantity);
                    setQuantity(item.variantId, next.quantity);
                    if (next.clamped) {
                      toast({ type: 'info', title: 'Vượt số lượng còn lại', message: `${item.name}: chỉ còn ${next.max} sản phẩm có thể đặt.` });
                    }
                  }}
                  onIncrementQuantity={() => {
                    if (item.quantity >= maxQuantity) return;
                    setQuantity(item.variantId, item.quantity + 1);
                    // Vừa vượt số suất flash: báo một lần lúc chuyển ngưỡng, không báo mỗi lần bấm.
                    const before = priceLine(item);
                    const after = priceLine({ ...item, quantity: item.quantity + 1 });
                    if (before.promo === 'applied' && after.promo === 'split') {
                      toast({
                        type: 'info',
                        title: 'Vượt số suất flash sale',
                        message: `${item.name}: ${after.flashQuantity} sản phẩm giá flash, ${after.regularQuantity} sản phẩm còn lại tính giá gốc.`,
                      });
                    }
                  }}
                  onRemove={() => handleRemoveItem(item.variantId, item.name)}
                  linePrice={priceLine(item)}
                />
                );
              })}
            </div>

            {/* Order Summary */}
            <CartSummary
              selectedCount={selectedItems.length}
              subtotal={subtotal}
              checkoutHref={
                selectedItems.length > 0
                  ? `/checkout?items=${selectedItems.map((i) => i.variantId).join(',')}`
                  : '#'
              }
              onCheckoutClick={handleCheckoutClick}
              blocked={overStockItems.length > 0}
            />
          </div>
        )}
        {clearConfirmationOpen && (
          <Modal
            labelledBy="clear-cart-title"
            onClose={() => setClearConfirmationOpen(false)}
            backdropClassName="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 id="clear-cart-title" className="text-lg font-bold text-neutral-950">Xóa toàn bộ giỏ hàng?</h2>
            <p className="mt-3 text-sm text-neutral-600">Tất cả sản phẩm sẽ được bỏ khỏi giỏ hàng. Bạn cần thêm lại nếu muốn mua tiếp.</p>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setClearConfirmationOpen(false)}>Giữ giỏ hàng</Button>
              <Button variant="danger" onClick={handleClearCart}>Xóa tất cả sản phẩm</Button>
            </div>
          </Modal>
        )}
      </main>
  );
}
