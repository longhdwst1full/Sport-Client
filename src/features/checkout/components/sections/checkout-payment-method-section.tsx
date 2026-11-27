import { useEffect } from 'react';
import { CreditCard } from 'lucide-react';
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
    <CheckoutStepSection step={3} icon={CreditCard} title="Phương thức thanh toán" description="Lựa chọn hình thức thanh toán thuận tiện nhất">
      <div className={`mt-5 grid gap-3.5 ${available.size >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`} role="radiogroup" aria-label="Phương thức thanh toán">
        {([
          [
            CheckoutPaymentMethod.COD,
            'Thanh toán khi nhận hàng (COD)',
            'Kiểm tra hàng trước khi nhận, thanh toán tiền mặt cho nhân viên giao hàng.',
            'COD',
          ],
          [
            CheckoutPaymentMethod.VNPAY,
            'Chuyển khoản VietQR / VNPay',
            'Quét mã QR hoặc thanh toán bằng thẻ ATM / Visa qua cổng VNPay.',
            'VNPay',
          ],
          [
            CheckoutPaymentMethod.BANK_TRANSFER,
            'Chuyển khoản QR ngân hàng',
            'Quét mã QR chuyển khoản đúng nội dung, hệ thống xác nhận tự động.',
            'VietQR',
          ],
        ] as const).filter(([value]) => available.has(value)).map(([value, label, description, badge]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={paymentMethod === value}
            onClick={() => { if (paymentMethod === value) return; setPaymentMethod(value); onSelectionChange?.(); }}
            className={optionClass(paymentMethod === value)}
          >
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm font-bold text-neutral-900">{label}</strong>
              <span aria-hidden className="inline-flex h-7 shrink-0 items-center justify-center rounded-lg bg-neutral-100 px-2 font-semibold text-2xs text-neutral-950">
                {badge}
              </span>
            </div>
            <span className="mt-2 block text-xs leading-5 text-neutral-500">{description}</span>
          </button>
        ))}
      </div>
    </CheckoutStepSection>
  );
}
