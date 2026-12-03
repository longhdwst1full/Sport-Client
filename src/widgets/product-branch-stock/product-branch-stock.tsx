'use client';

import { Check, Store } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  readPreferredPickupBranchId,
  useCheckoutPickupOptions,
  writePreferredPickupBranchId,
  type PickupOptionView,
} from '@/features/checkout';

export interface ProductBranchStockProps {
  variantId: string;
  /** Chi nhánh khách đang chọn (từ panel sản phẩm); `undefined` khi widget tự quản lý state. */
  selectedBranchId?: string | null;
  /** Callback báo ngược chi nhánh khách chọn để nút "Mua ngay" đính kèm sang checkout. */
  onSelectBranch?: (branchId: string | null) => void;
  /** Báo số tồn của chi nhánh đang chọn để badge "Còn N sản phẩm" cạnh giá cập nhật đồng bộ. */
  onBranchStockChange?: (availableQuantity: number | null) => void;
}

/**
 * Bộ chọn nơi lấy hàng gọn gàng trên trang sản phẩm: chỉ hiện chi nhánh còn hàng (ẩn chi nhánh hết hàng),
 * bỏ số tồn lặp trên từng thẻ và đồng bộ tồn của chi nhánh đang chọn lên badge cạnh giá sản phẩm.
 */
export function ProductBranchStock({
  variantId,
  selectedBranchId,
  onSelectBranch,
  onBranchStockChange,
}: ProductBranchStockProps) {
  const lines = useMemo(() => (variantId ? [{ variantId, quantity: 1 }] : []), [variantId]);
  const { options, isPlaceholderData, isError } = useCheckoutPickupOptions(lines, Boolean(variantId));
  const [localBranchId, setLocalBranchId] = useState<string | null>(null);

  const availableOptions = useMemo(() => options.filter((option) => option.selectable), [options]);
  const selectableIds = useMemo(
    () => new Set(availableOptions.map((option) => option.branchId)),
    [availableOptions],
  );

  const chosenBranchId = selectedBranchId !== undefined ? selectedBranchId : localBranchId;
  const chosenStillSelectable = Boolean(chosenBranchId && selectableIds.has(chosenBranchId));
  const fallbackBranchId = useMemo(
    () => availableOptions.find((o) => o.isDefault)?.branchId ?? availableOptions[0]?.branchId ?? null,
    [availableOptions],
  );
  const activeBranchId = chosenStillSelectable ? chosenBranchId : fallbackBranchId;
  const activeOption = useMemo(
    () => availableOptions.find((option) => option.branchId === activeBranchId) ?? null,
    [availableOptions, activeBranchId],
  );

  useEffect(() => {
    if (isPlaceholderData || options.length === 0) return;

    // Đổi sang biến thể mới mà chi nhánh đã chọn trước đó hết hàng → xoá chọn để không mang sang checkout.
    if (chosenBranchId && !chosenStillSelectable) {
      setLocalBranchId(null);
      onSelectBranch?.(null);
      return;
    }

    // Khách đã chọn chi nhánh ở sản phẩm trước trong cùng tab → tự khớp nếu còn hàng ở biến thể này.
    if (chosenBranchId === null) {
      const storedId = readPreferredPickupBranchId();
      if (storedId && selectableIds.has(storedId)) {
        setLocalBranchId(storedId);
        onSelectBranch?.(storedId);
      }
    }
  }, [chosenBranchId, chosenStillSelectable, isPlaceholderData, onSelectBranch, options.length, selectableIds]);

  useEffect(() => {
    if (!onBranchStockChange) return;
    if (isError) {
      onBranchStockChange(null);
      return;
    }
    if (isPlaceholderData || !activeOption) return;
    onBranchStockChange(activeOption.availableQuantity ?? null);
  }, [activeOption, isError, isPlaceholderData, onBranchStockChange]);

  if (isError || availableOptions.length === 0) return null;

  const hasMultiple = availableOptions.length > 1;
  const handleSelect = (option: PickupOptionView) => {
    writePreferredPickupBranchId(option.branchId);
    setLocalBranchId(option.branchId);
    onSelectBranch?.(option.branchId);
    onBranchStockChange?.(option.availableQuantity ?? null);
  };

  return (
    <section
      aria-label="Tồn kho theo chi nhánh"
      className="border-t border-neutral-100 pt-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
          <Store aria-hidden className="size-3.5 text-brand-600" />
          <span>{hasMultiple ? 'Chọn nơi lấy hàng' : 'Còn hàng tại'}</span>
        </h3>
        {hasMultiple && (
          <span className="text-2xs font-medium text-neutral-500">Ưu tiên khi đặt hàng</span>
        )}
      </div>

      <ul
        role="radiogroup"
        aria-label="Chọn chi nhánh lấy hàng"
        className="mt-2 flex flex-wrap gap-2"
      >
        {availableOptions.map((option) => {
          const isSelected = activeBranchId === option.branchId;
          return (
            <li key={option.branchId} aria-disabled="false">
              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                title={option.address ?? undefined}
                onClick={() => handleSelect(option)}
                className={`focus-ring inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition ${
                  isSelected
                    ? 'border-selected-border bg-selected ring-1 ring-selected-border'
                    : 'border-control-border bg-control hover:border-control-border-strong hover:bg-control-hover'
                }`}
              >
                <span
                  aria-hidden
                  className={`flex size-3.5 shrink-0 items-center justify-center rounded-full transition-colors ${
                    isSelected ? 'bg-action text-on-action' : 'border border-neutral-300 bg-white'
                  }`}
                >
                  {isSelected && <Check className="size-2 stroke-[3]" />}
                </span>

                <span className={`text-xs font-bold leading-none ${isSelected ? 'text-on-selected' : 'text-neutral-900'}`}>
                  {option.name}
                </span>

                {option.isDefault && (
                  <span
                    className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-3xs font-semibold ring-1 ring-inset ${
                      isSelected
                        ? 'bg-white text-brand-700 ring-brand-200'
                        : 'bg-neutral-100 text-neutral-600 ring-neutral-200'
                    }`}
                  >
                    Mặc định
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
