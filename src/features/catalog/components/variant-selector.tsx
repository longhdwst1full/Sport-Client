import { Check, Zap } from 'lucide-react';
import type { ProductVariantOptionView } from '../model/product.mapper';
import type { VariantFlashPrices } from '../model/variant-flash-price';
import { toVariantAxes } from '../model/variant-options';
import { VariantAxisPicker } from './variant-axis-picker';

interface VariantSelectorProps {
  variants: ProductVariantOptionView[];
  selectedVariantId: string | undefined;
  onSelectVariant: (variantId: string) => void;
  /** Giá flash đang mở theo biến thể; có thì hiện giá flash thay giá niêm yết. */
  flashPrices?: VariantFlashPrices;
}

export function VariantSelector({ variants, selectedVariantId, onSelectVariant, flashPrices }: VariantSelectorProps) {
  const active = variants.find((v) => v.id === selectedVariantId) ?? variants[0];

  if (variants.length <= 1 && active) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
        <span>
          Phiên bản: <strong className="font-semibold text-neutral-900">{active.name}</strong>
        </span>
        <span className="font-mono text-2xs text-neutral-500">SKU: {active.sku}</span>
      </div>
    );
  }

  const axes = toVariantAxes(variants);
  if (axes && active) {
    return <VariantAxisPicker axes={axes} variants={variants} selected={active} onSelectVariant={onSelectVariant} />;
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 id="purchase-heading" className="text-xs font-bold text-neutral-900">
          Phiên bản <span className="font-medium text-neutral-500">({variants.length})</span>
        </h2>
        {active && (
          <span className="font-mono text-2xs text-neutral-500">SKU: {active.sku}</span>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {variants.map((variant) => {
          const isSelected = variant.id === selectedVariantId;
          const flash = variant.sellable ? flashPrices?.[variant.id] : undefined;

          return (
            <button
              key={variant.id}
              type="button"
              aria-pressed={isSelected}
              className={`focus-ring inline-flex max-w-full items-start gap-2 rounded-xl border px-2.5 py-1.5 text-left transition ${
                isSelected
                  ? 'border-selected-border bg-selected ring-1 ring-selected-border'
                  : 'border-control-border bg-control hover:border-control-border-strong hover:bg-control-hover'
              } ${!variant.sellable ? 'opacity-65' : ''}`}
              onClick={() => onSelectVariant(variant.id)}
            >
              <span
                aria-hidden
                className={`mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-full transition-colors ${
                  isSelected ? 'bg-action text-on-action' : 'border border-neutral-300 bg-white'
                }`}
              >
                {isSelected && <Check className="size-2 stroke-[3]" />}
              </span>

              <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className={`text-xs font-semibold ${isSelected ? 'text-on-selected' : 'text-ink'}`}>
                  {variant.name}
                </span>

                <span className="inline-flex flex-wrap items-baseline gap-1.5">
                  {flash ? (
                    <>
                      <strong className="inline-flex items-center gap-0.5 text-xs font-bold tabular-nums text-brand-600">
                        <Zap aria-hidden className="size-2.5 fill-brand-600" />
                        {flash.priceLabel}
                      </strong>
                      <span className="text-3xs text-neutral-500 line-through">{variant.priceLabel}</span>
                    </>
                  ) : (
                    <strong className={`text-xs font-bold tabular-nums ${isSelected ? 'text-on-selected' : 'text-neutral-900'}`}>
                      {variant.priceAmount !== null ? variant.priceLabel : 'Liên hệ'}
                    </strong>
                  )}

                  {!variant.sellable && (
                    <span className="text-3xs font-semibold text-neutral-500">
                      ({variant.inStock === false && variant.priceAmount !== null ? 'Tạm hết' : 'Chưa mở bán'})
                    </span>
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
