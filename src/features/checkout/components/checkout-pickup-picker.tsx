import { Check, Store } from 'lucide-react';
import type { PickupOptionView } from '../model/pickup-options.mapper';

/**
 * Chọn nơi gửi hàng ở bước vận chuyển: đặt gọn dưới vạch ngăn nhẹ trong Bước 2, chỉ hiển thị các
 * chi nhánh còn đủ hàng (chi nhánh hết hàng ẩn hoàn toàn), mặc định chọn sẵn chi nhánh còn hàng.
 */
export function CheckoutPickupPicker({
  options,
  selectedBranchId,
  onSelect,
  disabled = false,
}: {
  options: PickupOptionView[];
  /** Chi nhánh đang được dùng (khách chọn hoặc Backend chọn sẵn). */
  selectedBranchId: string | undefined;
  onSelect: (branchId: string) => void;
  disabled?: boolean;
}) {
  const availableOptions = options.filter((option) => option.selectable);
  if (options.length < 2 || availableOptions.length === 0) return null;

  const activeBranchId =
    availableOptions.find((option) => option.branchId === selectedBranchId)?.branchId
    ?? availableOptions.find((option) => option.isDefault)?.branchId
    ?? availableOptions[0].branchId;

  return (
    <div
      className="mt-2.5 border-t border-neutral-100 pt-2.5"
      role="radiogroup"
      aria-label="Nơi gửi hàng"
    >
      <p className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
        <Store aria-hidden className="size-3.5 text-brand-600" />
        <span>Gửi hàng từ</span>
      </p>

      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {availableOptions.map((option) => {
          const selected = option.branchId === activeBranchId;
          const blocked = disabled;
          return (
            <button
              key={option.branchId}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-disabled={blocked}
              disabled={blocked && !selected}
              title={option.address ?? undefined}
              onClick={() => { if (!blocked && !selected) onSelect(option.branchId); }}
              className={`focus-ring inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-left transition ${
                selected
                  ? 'border-selected-border bg-selected ring-1 ring-selected-border'
                  : 'border-control-border bg-control hover:border-control-border-strong'
              }`}
            >
              <span
                aria-hidden
                className={`flex size-3.5 shrink-0 items-center justify-center rounded-full transition-colors ${
                  selected ? 'bg-action text-on-action' : 'border border-neutral-300 bg-white'
                }`}
              >
                {selected && <Check className="size-2 stroke-[3]" />}
              </span>

              <strong className={`text-xs font-bold leading-none ${selected ? 'text-on-selected' : 'text-neutral-900'}`}>
                {option.name}
              </strong>

              {option.isDefault && (
                <span
                  className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-3xs font-semibold ring-1 ring-inset ${
                    selected
                      ? 'bg-white text-brand-700 ring-brand-200'
                      : 'bg-neutral-100 text-neutral-600 ring-neutral-200'
                  }`}
                >
                  Mặc định
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
