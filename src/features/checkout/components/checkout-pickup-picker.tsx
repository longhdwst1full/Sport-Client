import { MapPin } from 'lucide-react';
import type { PickupOptionView } from '../model/pickup-options.mapper';

/**
 * Chọn nơi gửi hàng (như chọn siêu thị ở các trang bán điện máy): mỗi chi nhánh một dòng kèm tồn; chi nhánh
 * không đủ hàng cho giỏ bị mờ và không chọn được. Chỉ hiện khi có từ hai chi nhánh để khỏi gây phân vân.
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
  if (options.length < 2) return null;
  return (
    <div className="mt-4" role="radiogroup" aria-label="Nơi gửi hàng">
      <p className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
        <MapPin aria-hidden className="size-3.5" /> Gửi hàng từ
      </p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {options.map((option) => {
          const selected = option.branchId === selectedBranchId;
          const blocked = disabled || !option.selectable;
          return (
            <button
              key={option.branchId}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-disabled={blocked}
              disabled={blocked && !selected}
              onClick={() => { if (!blocked && !selected) onSelect(option.branchId); }}
              className={`rounded-xl border px-3.5 py-2.5 text-left transition focus-ring ${
                selected
                  ? 'border-selected-border bg-selected ring-1 ring-selected-border'
                  : option.selectable
                    ? 'border-control-border bg-control hover:border-control-border-strong'
                    : 'cursor-not-allowed border-neutral-200 bg-neutral-50 opacity-60'
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <strong className="text-sm font-bold text-neutral-900">{option.name}</strong>
                {option.isDefault && (
                  <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-3xs font-bold uppercase tracking-wider text-neutral-950">Mặc định</span>
                )}
              </span>
              {option.address && <span className="mt-0.5 block text-2xs leading-4 text-neutral-500">{option.address}</span>}
              <span className={`mt-1 block text-xs font-semibold ${option.selectable ? 'text-success-700' : 'text-red-600'}`}>
                {option.stockLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
