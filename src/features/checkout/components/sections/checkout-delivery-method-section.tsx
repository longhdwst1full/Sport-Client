import { AlertTriangle, RotateCcw, Truck } from 'lucide-react';
import { Button } from '@/foundation/components/buttons';
import { InlineAlert, Spinner } from '@/foundation/components/feedback';
import type { CheckoutQuoteDto } from '@/generated/api/checkout/checkout.schemas';
import type { CheckoutQuoteView } from '../../model/checkout.mapper';
import type { PickupOptionView } from '../../model/pickup-options.mapper';
import { CheckoutPickupPicker } from '../checkout-pickup-picker';
import { CheckoutStepSection } from './checkout-step-section';

/** Thẻ chọn gọn (padding nhỏ hơn `optionClass` dùng cho thẻ địa chỉ). */
const compactOption = (selected: boolean) =>
  `rounded-xl border px-3.5 py-3 text-left transition ${selected ? 'border-selected-border bg-selected ring-1 ring-selected-border' : 'border-control-border bg-control hover:border-control-border-strong'} focus-ring`;

/**
 * Bước 2: giao tiêu chuẩn (kèm kết quả báo giá tự động) hoặc nhờ shop gửi chành; lỗi báo giá có nút thử lại.
 * Bật/tắt "Nhờ shop gửi" chỉ đổi state cục bộ, không báo giá lại (phí tính một lần theo địa chỉ + giỏ).
 */
export function CheckoutDeliveryMethodSection({
  shopArranged,
  setShopArranged,
  onSelectionChange,
  freeRadiusKm,
  quotePending,
  refreshingQuote = false,
  quoteView,
  readyToQuote,
  error,
  autoQuoting,
  quote,
  retryQuote,
  pickupOptions = [],
  selectedBranchId,
  onSelectPickup,
}: {
  shopArranged: boolean;
  setShopArranged: (value: boolean) => void;
  /** Gọi sau khi khách đổi cách giao; không báo giá lại trừ khi trang quyết định (xem checkout-page). */
  onSelectionChange?: () => void;
  freeRadiusKm: number;
  quotePending: boolean;
  /** Đang báo giá lại, `quoteView` là số cũ: giữ nguyên bố cục, chỉ làm mờ và ghi "đang cập nhật". */
  refreshingQuote?: boolean;
  quoteView: CheckoutQuoteView | undefined;
  readyToQuote: boolean;
  error: string;
  autoQuoting: boolean;
  quote: CheckoutQuoteDto | undefined;
  retryQuote: () => void;
  /** Chi nhánh có thể gửi hàng + tồn; từ hai chi nhánh trở lên mới hiện bộ chọn. */
  pickupOptions?: PickupOptionView[];
  selectedBranchId?: string;
  onSelectPickup?: (branchId: string) => void;
}) {
  return (
    <CheckoutStepSection step={2} icon={Truck} title="Phương thức vận chuyển" description="Phí tính tự động theo địa chỉ">
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Cách giao hàng">
        <button
          type="button"
          role="radio"
          aria-checked={!shopArranged}
          onClick={() => { if (!shopArranged) return; setShopArranged(false); onSelectionChange?.(); }}
          className={compactOption(!shopArranged)}
        >
          <div className="flex items-center justify-between gap-2">
            <strong className="text-sm font-bold text-neutral-900">Giao hàng tiêu chuẩn</strong>
            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-3xs font-bold uppercase tracking-wider text-neutral-950">
              Khuyên dùng
            </span>
          </div>
          <span className="mt-0.5 block text-xs leading-5 text-neutral-500">
            Miễn phí {freeRadiusKm} km, toàn quốc qua GHN.
          </span>

          {!shopArranged && (
            <div className="mt-2.5 border-t border-neutral-100 pt-2.5 text-xs" aria-live="polite">
              {quotePending ? (
                <span className="inline-flex items-center gap-1.5 font-bold text-neutral-500">
                  <Spinner className="size-3.5 animate-spin text-neutral-900" /> Đang tính phí vận chuyển...
                </span>
              ) : quoteView ? (
                <div className={`space-y-1 transition-opacity ${refreshingQuote ? 'opacity-60' : ''}`} aria-busy={refreshingQuote}>
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span
                      className={`text-sm font-bold ${
                        !quoteView.shippingFeePending && quoteView.shippingTotalAmount === 0 ? 'text-success-700' : 'text-neutral-900'
                      }`}
                    >
                      {quoteView.shippingFeePending
                        ? 'Shop báo riêng'
                        : quoteView.shippingTotalAmount === 0
                          ? 'Miễn phí giao hàng'
                          : quoteView.shippingTotalLabel}
                    </span>
                    <span className="text-neutral-400">·</span>
                    <span className="font-semibold text-neutral-600">{quoteView.shippingMethodLabel}</span>
                    {refreshingQuote && (
                      <span className="inline-flex items-center gap-1 text-2xs font-semibold text-neutral-500">
                        <Spinner className="size-3 animate-spin" /> Đang cập nhật
                      </span>
                    )}
                  </div>
                  {!quoteView.shippingFeePending && quoteView.freeDeliveryReasonLabel && (
                    <p className="text-2xs font-semibold text-success-700">{quoteView.freeDeliveryReasonLabel}</p>
                  )}
                  <p className="text-2xs font-medium text-neutral-500">
                    Dự kiến nhận hàng: <strong className="font-bold text-neutral-700">{quoteView.etaLabel}</strong>
                  </p>
                  {quoteView.branchName && (
                    <p className="text-2xs text-neutral-600">Phục vụ từ: {quoteView.branchName}</p>
                  )}
                </div>
              ) : !readyToQuote ? (
                <span className="font-semibold text-neutral-600">
                  Nhập địa chỉ ở bước 1 để xem phí giao.
                </span>
              ) : (
                <span className="font-semibold text-red-600">Chưa tính được phí vận chuyển</span>
              )}
            </div>
          )}
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={shopArranged}
          onClick={() => { if (shopArranged) return; setShopArranged(true); onSelectionChange?.(); }}
          className={compactOption(shopArranged)}
        >
          <strong className="text-sm font-bold text-neutral-900">Nhờ shop gửi</strong>
          <span className="mt-0.5 block text-xs leading-5 text-neutral-500">
            Hàng cồng kềnh; shop báo cước riêng.
          </span>
          {shopArranged && (
            <div className="mt-2.5 border-t border-neutral-100 pt-2.5">
              <span className="inline-block rounded-lg bg-amber-50 px-2.5 py-1 text-2xs font-bold text-amber-800">
                Đặt được ngay · cước thu riêng
              </span>
            </div>
          )}
        </button>
      </div>

      {!shopArranged && onSelectPickup && (
        <CheckoutPickupPicker
          options={pickupOptions}
          selectedBranchId={selectedBranchId}
          onSelect={onSelectPickup}
          disabled={quotePending && !refreshingQuote}
        />
      )}

      {error && !autoQuoting && !quote && (
        <InlineAlert role="alert" className="mt-4 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-700 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-start gap-2"><AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" /> {error}</span>
          <Button variant="primary" size="md" onClick={retryQuote} className="shrink-0 gap-1.5 text-xs font-bold shadow-sm">
            <RotateCcw aria-hidden className="size-3.5" /> Thử lại
          </Button>
        </InlineAlert>
      )}
    </CheckoutStepSection>
  );
}
