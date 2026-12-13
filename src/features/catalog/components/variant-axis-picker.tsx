import type { ProductVariantOptionView } from '../model/product.mapper';
import { pickVariantByOption, type VariantAxis } from '../model/variant-options';

interface VariantAxisPickerProps {
  axes: VariantAxis[];
  variants: ProductVariantOptionView[];
  selected: ProductVariantOptionView;
  onSelectVariant: (variantId: string) => void;
}

/** Mỗi trục một hàng nút. Giá và tồn của SKU đang chọn do khối giá phía trên hiển thị. */
export function VariantAxisPicker({ axes, variants, selected, onSelectVariant }: VariantAxisPickerProps) {
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 id="purchase-heading" className="text-xs font-bold text-neutral-900">
          Phiên bản <span className="font-medium text-neutral-500">({variants.length})</span>
        </h2>
        <span className="font-mono text-2xs text-neutral-500">SKU: {selected.sku}</span>
      </div>

      {axes.map((axis) => (
        <div key={axis.key} role="group" aria-label={axis.label} className="flex flex-wrap items-center gap-1.5">
          <span className="w-10 shrink-0 text-xs text-neutral-600">{axis.label}</span>
          {axis.values.map((value) => {
            const option = pickVariantByOption(variants, selected, axis.key, value);
            if (!option) return null;
            const isSelected = selected[axis.key] === value;
            const available = option.keepsOtherAxis && option.variant.sellable;
            const note = !option.keepsOtherAxis
              ? 'Không có với lựa chọn hiện tại'
              : option.variant.sellable
                ? undefined
                : option.variant.inStock === false && option.variant.priceAmount !== null
                  ? 'Tạm hết'
                  : 'Chưa mở bán';

            return (
              <button
                key={value}
                type="button"
                aria-pressed={isSelected}
                title={note}
                className={`focus-ring min-w-10 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  isSelected
                    ? 'border-selected-border bg-selected text-on-selected ring-1 ring-selected-border'
                    : 'border-control-border bg-control text-ink hover:border-control-border-strong hover:bg-control-hover'
                } ${available ? '' : 'border-dashed opacity-60'}`}
                onClick={() => onSelectVariant(option.variant.id)}
              >
                {value}
                {note && <span className="sr-only"> ({note})</span>}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
