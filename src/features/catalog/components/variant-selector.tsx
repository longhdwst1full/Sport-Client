import { Check, Zap } from 'lucide-react';
import type { ProductVariantOptionView } from '../model/product.mapper';
import type { VariantFlashPrices } from '../model/variant-flash-price';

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

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 id="purchase-heading" className="text-xs font-bold uppercase tracking-wider text-neutral-800">
          Phiên bản ({variants.length})
        </h2>
        {active && (
          <span className="font-mono text-2xs text-neutral-500">SKU: {active.sku}</span>
        )}
      </div>

      <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
        {variants.map((variant) => {
          const isSelected = variant.id === selectedVariantId;
          const flash = variant.sellable ? flashPrices?.[variant.id] : undefined;

          return (
            <button
              key={variant.id}
              type="button"
              aria-pressed={isSelected}
              className={`relative flex flex-col justify-between gap-1.5 rounded-xl border px-3 py-2.5 text-left transition focus-ring ${
                isSelected
                  ? 'border-selected-border bg-selected ring-1 ring-selected-border'
                  : 'border-control-border bg-control hover:border-control-border-strong hover:bg-control-hover'
              } ${!variant.sellable ? 'opacity-70' : ''}`}
              onClick={() => onSelectVariant(variant.id)}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="line-clamp-2 text-xs font-bold leading-4 text-ink">{variant.name}</span>
                {isSelected && (
                  <span className="grid size-4 shrink-0 place-items-center rounded-full bg-action text-on-action">
                    <Check aria-hidden className="size-2.5 stroke-[3]" />
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-1">
                {flash ? (
                  <div className="flex items-baseline gap-1.5">
                    <strong className="inline-flex items-center gap-0.5 text-xs font-bold tabular-nums text-brand-600">
                      <Zap aria-hidden className="size-3 fill-brand-600" />
                      {flash.priceLabel}
                    </strong>
                    <span className="text-3xs text-neutral-500 line-through">{variant.priceLabel}</span>
                  </div>
                ) : (
                  <strong className="text-xs font-bold tabular-nums text-neutral-950">
                    {variant.priceAmount !== null ? variant.priceLabel : 'Liên hệ'}
                  </strong>
                )}

                {!variant.sellable && (
                  <span className="text-3xs font-semibold text-neutral-500">
                    {variant.inStock === false && variant.priceAmount !== null ? 'Tạm hết' : 'Chưa mở bán'}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
