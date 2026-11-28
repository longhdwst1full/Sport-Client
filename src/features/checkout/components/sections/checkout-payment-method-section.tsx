import { useEffect } from 'react';
import { Banknote, Check, CreditCard, QrCode } from 'lucide-react';
import { useListCheckoutPaymentMethods } from '@/generated/api/checkout/checkout';
import { CheckoutPaymentMethod } from '@/generated/api/checkout/checkout.schemas';
import { CheckoutStepSection } from './checkout-step-section';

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
  // Phương thức đang chọn bị tắt (vd. vận hành tắt VNPay giữa chừng) → về COD, không để khách đặt vào lựa chọn sẽ bị từ chối.
  useEffect(() => {
    if (data && !available.has(paymentMethod)) setPaymentMethod(CheckoutPaymentMethod.COD);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `available` dựng lại mỗi render từ `data`
  }, [data, paymentMethod, setPaymentMethod]);
  return (
    <CheckoutStepSection step={3} icon={CreditCard} title="Phương thức thanh toán" description="Chọn cách thanh toán">
      <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Phương thức thanh toán">
        {([
          [CheckoutPaymentMethod.COD, Banknote, 'Thanh toán khi nhận hàng'],
          [CheckoutPaymentMethod.VNPAY, CreditCard, 'VNPay (QR, thẻ)'],
          [CheckoutPaymentMethod.BANK_TRANSFER, QrCode, 'Chuyển khoản QR'],
        ] as const).filter(([value]) => available.has(value)).map(([value, Icon, label]) => {
          const selected = paymentMethod === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => { if (selected) return; setPaymentMethod(value); onSelectionChange?.(); }}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold text-neutral-900 transition focus-ring ${
                selected
                  ? 'border-selected-border bg-selected ring-1 ring-selected-border'
                  : 'border-control-border bg-control hover:border-control-border-strong'
              }`}
            >
              <Icon aria-hidden className="size-4 shrink-0 text-neutral-600" />
              {label}
              {selected && <Check aria-hidden className="size-3.5 text-brand-700" strokeWidth={3} />}
            </button>
          );
        })}
      </div>
    </CheckoutStepSection>
  );
}
