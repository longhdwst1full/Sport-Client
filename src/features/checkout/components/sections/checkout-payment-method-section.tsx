import { useEffect } from 'react';
import { Banknote, Check, CreditCard, QrCode } from 'lucide-react';
import { useListCheckoutPaymentMethods } from '@/generated/api/checkout/checkout';
import { CheckoutPaymentMethod } from '@/generated/api/checkout/checkout.schemas';
import { CheckoutStepSection } from './checkout-step-section';

const PAYMENT_OPTIONS = [
  { value: CheckoutPaymentMethod.COD, Icon: Banknote, label: 'Thanh toán khi nhận hàng', hint: 'Tiền mặt / QR khi nhận' },
  { value: CheckoutPaymentMethod.VNPAY, Icon: CreditCard, label: 'VNPay (QR, thẻ)', hint: 'ATM, Visa, QR VNPay' },
  { value: CheckoutPaymentMethod.BANK_TRANSFER, Icon: QrCode, label: 'Chuyển khoản QR', hint: 'Xác nhận tự động 24/7' },
] as const;

/** Bước 3: COD, VNPay hoặc chuyển khoản QR (SePay) — chỉ hiện phương thức API đang nhận (công tắc VNPAY_ENABLED/SEPAY_ENABLED). Đổi phương thức không báo giá lại: phí không phụ thuộc thanh toán, lựa chọn đi kèm bước xác nhận. */
export function CheckoutPaymentMethodSection({
  paymentMethod,
  setPaymentMethod,
  onSelectionChange,
}: {
  paymentMethod: CheckoutPaymentMethod;
  setPaymentMethod: (value: CheckoutPaymentMethod) => void;
  /** Gọi sau khi khách đổi phương thức; không báo giá lại trừ khi trang quyết định (xem checkout-page). */
  onSelectionChange?: () => void;
}) {
  // CONTRACT: danh sách do API quyết định (cùng hàm với bước kiểm ở báo giá/xác nhận). Đang tải hoặc lỗi → chỉ COD
  // (luôn có), không hiện lựa chọn mà API có thể từ chối.
  const { data } = useListCheckoutPaymentMethods({ query: { staleTime: 60_000 } });
  const available = new Set<string>(data?.methods ?? [CheckoutPaymentMethod.COD]);
  const visibleOptions = PAYMENT_OPTIONS.filter((item) => available.has(item.value));

  // Phương thức đang chọn bị tắt (vd. vận hành tắt VNPay giữa chừng) → về COD, không để khách đặt vào lựa chọn sẽ bị từ chối.
  useEffect(() => {
    if (data && !available.has(paymentMethod)) setPaymentMethod(CheckoutPaymentMethod.COD);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `available` dựng lại mỗi render từ `data`
  }, [data, paymentMethod, setPaymentMethod]);

  return (
    <CheckoutStepSection step={3} icon={CreditCard} title="Phương thức thanh toán">
      <div className="mt-2.5 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Phương thức thanh toán">
        {visibleOptions.map(({ value, Icon, label, hint }) => {
          const selected = paymentMethod === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              title={hint}
              onClick={() => { if (selected) return; setPaymentMethod(value); onSelectionChange?.(); }}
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
              <Icon aria-hidden className={`size-3.5 shrink-0 ${selected ? 'text-brand-600' : 'text-neutral-500'}`} />
              <span className={`text-xs font-bold leading-none ${selected ? 'text-on-selected' : 'text-neutral-900'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </CheckoutStepSection>
  );
}
