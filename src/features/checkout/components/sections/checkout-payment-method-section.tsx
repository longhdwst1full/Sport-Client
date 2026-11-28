import { useEffect } from 'react';
import { Banknote, Check, CreditCard, QrCode } from 'lucide-react';
import { useListCheckoutPaymentMethods } from '@/generated/api/checkout/checkout';
import { CheckoutPaymentMethod } from '@/generated/api/checkout/checkout.schemas';
import { CheckoutStepSection, optionClass } from './checkout-step-section';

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
    <CheckoutStepSection step={3} icon={CreditCard} title="Phương thức thanh toán" description="Chọn cách thanh toán phù hợp">
      <div className={`mt-5 grid gap-3.5 ${available.size >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`} role="radiogroup" aria-label="Phương thức thanh toán">
        {([
          [CheckoutPaymentMethod.COD, Banknote, 'Thanh toán khi nhận hàng', 'Trả tiền mặt cho nhân viên giao hàng.'],
          [CheckoutPaymentMethod.VNPAY, CreditCard, 'VNPay', 'Quét QR, thẻ ATM hoặc Visa.'],
          [CheckoutPaymentMethod.BANK_TRANSFER, QrCode, 'Chuyển khoản QR', 'Tự xác nhận khi tiền về.'],
        ] as const).filter(([value]) => available.has(value)).map(([value, Icon, label, description]) => {
          const selected = paymentMethod === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => { if (selected) return; setPaymentMethod(value); onSelectionChange?.(); }}
              className={`${optionClass(selected)} flex items-start gap-3`}
            >
              <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-xl ${selected ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-700'}`}>
                <Icon className="size-4.5" />
              </span>
              <span className="min-w-0 flex-1">
                <strong className="block text-sm font-bold text-neutral-900">{label}</strong>
                <span className="mt-0.5 block text-xs leading-5 text-neutral-500">{description}</span>
              </span>
              <span aria-hidden className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border ${selected ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-300'}`}>
                {selected && <Check className="size-3" strokeWidth={3} />}
              </span>
            </button>
          );
        })}
      </div>
    </CheckoutStepSection>
  );
}
