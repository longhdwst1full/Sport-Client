'use client';

import { useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckoutSkeleton } from '../components/checkout-skeleton';
import { isOverStock, useCartActions, useCartStockLimits, type CartItem } from '@/features/cart';
import { useCustomerAuth } from '@/features/auth';
import { useToast } from '@/shared/components/global-toast';
import { usePublicNumberParameter } from '@/features/site-config';
import { toOrderDetailView } from '@/features/orders';
import { CheckoutOrderSummary } from '../components/checkout-order-summary';
import { CheckoutSuccess } from '../components/checkout-success';
import { CheckoutEmptyCart } from '../components/checkout-empty-cart';
import { CheckoutShippingInfoSection } from '../components/sections/checkout-shipping-info-section';
import { CheckoutDeliveryMethodSection } from '../components/sections/checkout-delivery-method-section';
import { CheckoutPaymentMethodSection } from '../components/sections/checkout-payment-method-section';
import { CheckoutConfirmSection } from '../components/sections/checkout-confirm-section';
import { useCheckoutCart } from '../hooks/use-checkout-cart';
import { useCheckoutForm } from '../hooks/use-checkout-form';
import { useCheckoutPickupOptions } from '../hooks/use-checkout-pickup-options';
import { useAutoQuote, useCheckoutQuote } from '../hooks/use-checkout-quote';
import { useCheckoutSavedAddresses } from '../hooks/use-checkout-saved-addresses';
import { usePlaceOrder } from '../hooks/use-place-order';
import { CheckoutPaymentMethod } from '@/generated/api/checkout/checkout.schemas';

// Điều khoản chỉ mở khi khách bấm đọc/đặt hàng lần đầu: tách chunk khỏi First Load JS của /checkout.
const CheckoutPolicyDialog = dynamic(
  () => import('../components/checkout-policy-dialog').then((module) => module.CheckoutPolicyDialog),
  { loading: () => null },
);

/** Mảng rỗng ổn định: chặn báo giá tự động mà không đổi deps effect mỗi lần render. */
const NO_ITEMS: CartItem[] = [];

/** Modal điều khoản: mở để đọc (link) hoặc từ nút đặt hàng khi chưa đồng ý ("Đồng ý" = đặt hàng tiếp). */
type PolicyDialogMode = 'read' | 'submit';

export function CheckoutPage({
  policyContent,
}: {
  /** Nội dung điều khoản + chính sách đổi trả do route ghép (`checkout` không import `content`). */
  policyContent?: ReactNode;
} = {}) {
  // Bán kính giao miễn phí do Admin cấu hình; 10 km là giá trị mặc định của API khi chưa tải được.
  const freeRadiusKm = usePublicNumberParameter('SHIPPING_FREE_RADIUS_KM', 10);
  const router = useRouter();
  const { removeItem } = useCartActions();
  const { toast } = useToast();
  const { isAuthenticated, isLoaded, customer } = useCustomerAuth();
  const { effectiveItems, localSubtotal, cartHydrated } = useCheckoutCart();
  const stockOf = useCartStockLimits(effectiveItems);
  // INVARIANT: dòng vượt số đặt được (API `availableQuantity`) thì không báo giá/đặt đơn — khách sửa ở giỏ.
  // Chỉ chặn khi BIẾT số; không biết thì để báo giá/giữ hàng của backend quyết định như trước.
  const overStockItems = effectiveItems.filter((item) => isOverStock(item.quantity, stockOf(item)));
  const stockBlocked = overStockItems.length > 0;

  const form = useCheckoutForm();
  const { shopArranged, paymentMethod } = form;
  const checkoutQuote = useCheckoutQuote({ form, removeItem, toast });
  const { quote, displayQuoteView, refreshingQuote, busy, error, autoQuoting, quotePending, invalidateQuote, retryQuote, refreshConsultedQuote, setError, confirmIdempotencyKey } = checkoutQuote;
  const [policyDialog, setPolicyDialog] = useState<PolicyDialogMode | null>(null);
  const { placedOrder, redirectingToVnpay, submit, submitAfterAgree } = usePlaceOrder({
    form,
    checkoutQuote,
    effectiveItems,
    isLoaded,
    isAuthenticated,
    removeItem,
    toast,
    onTermsRequired: policyContent ? () => setPolicyDialog('submit') : undefined,
  });
  // Effect điền sẵn sổ địa chỉ phải đăng ký trước effect báo giá tự động (effect chạy theo thứ tự gọi
  // hook): nó tăng `quoteSeq` trước để lượt báo giá không bắt đầu trên form sắp bị thay địa chỉ.
  const { savedAddresses, applySavedAddress, deliverToOtherAddress } = useCheckoutSavedAddresses({
    form,
    isLoaded,
    isAuthenticated,
    customer,
    invalidateQuote,
  });
  useAutoQuote({ form, checkoutQuote, effectiveItems: stockBlocked ? NO_ITEMS : effectiveItems, isLoaded, isAuthenticated, placedOrder });

  /**
   * Đổi phương thức thanh toán / "Nhờ shop gửi": phí tính một lần theo địa chỉ + giỏ nên KHÔNG gọi API.
   * Ngoại lệ: đã bấm đặt hàng một lần (có khoá xác nhận) — phiên có thể đã giữ hàng với lựa chọn cũ và
   * Backend băm lựa chọn vào khoá idempotency, nên báo giá lại (giữ số cũ, mờ) để xác nhận bằng phiên mới.
   */
  const changeSelection = () => {
    if (confirmIdempotencyKey.current) invalidateQuote(true);
  };

  // Nơi gửi hàng: tồn từng chi nhánh cho đúng các dòng đang đặt. Đổi nơi gửi thì phí tính theo kho mới nên báo giá
  // lại ngay (giữ số cũ mờ); chưa có báo giá thì chỉ ghi lựa chọn, lượt báo giá đầu sẽ dùng nó.
  const pickup = useCheckoutPickupOptions(
    effectiveItems.map(({ variantId, quantity }) => ({ variantId, quantity })),
    !stockBlocked,
  );
  const selectPickup = (branchId: string) => {
    form.setPickupBranchId(branchId);
    if (quote) invalidateQuote(true);
  };

  if (!cartHydrated) {
    return (
        <CheckoutSkeleton />
    );
  }

  if (placedOrder) {
    return (
        <CheckoutSuccess order={toOrderDetailView(placedOrder)} />
    );
  }

  if (!effectiveItems.length) {
    return <CheckoutEmptyCart />;
  }

  // Layout storefront chỉ là `div` (xem `layouts/storefront-layout.tsx`), nên trang tự giữ landmark `<main>`.
  // `pb-28` trên mobile chừa chỗ cho thanh đặt hàng dính đáy trong `CheckoutOrderSummary`.
  return (
      <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-8">
        <div className="mb-6 sm:mb-8">
          <Link href="/cart" className="-ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-xs font-bold text-neutral-900 hover:underline">
            ← Quay lại giỏ hàng
          </Link>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
                Đặt hàng & Thanh toán
              </h1>
            </div>
          </div>
        </div>

        {stockBlocked && (
          <div role="alert" data-testid="checkout-overstock" className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
            <p className="font-bold">Một số sản phẩm vượt số lượng còn có thể đặt:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {overStockItems.map((item) => {
                const available = stockOf(item) ?? 0;
                return (
                  <li key={item.variantId}>
                    {item.name}: bạn chọn {item.quantity},{' '}
                    {available === 0 ? 'sản phẩm đã hết hàng' : `chỉ còn ${available}`}.
                  </li>
                );
              })}
            </ul>
            <Link href="/cart" className="mt-3 inline-flex min-h-11 items-center font-bold underline">
              Quay lại giỏ hàng để sửa số lượng
            </Link>
          </div>
        )}

        <form onSubmit={submit} className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1fr)_400px] [&>*]:min-w-0">
          <div className="min-w-0 space-y-6">
            <CheckoutShippingInfoSection
              form={form}
              savedAddresses={savedAddresses}
              applySavedAddress={applySavedAddress}
              onDeliverToOtherAddress={deliverToOtherAddress}
              invalidateQuote={invalidateQuote}
            />

            <CheckoutDeliveryMethodSection
              shopArranged={shopArranged}
              setShopArranged={form.setShopArranged}
              onSelectionChange={changeSelection}
              freeRadiusKm={freeRadiusKm}
              quotePending={quotePending && !refreshingQuote}
              refreshingQuote={refreshingQuote}
              quoteView={displayQuoteView}
              readyToQuote={form.readyToQuote}
              error={error}
              autoQuoting={autoQuoting}
              quote={quote}
              retryQuote={retryQuote}
              pickupOptions={pickup.options}
              selectedBranchId={form.pickupBranchId ?? quote?.branchId}
              onSelectPickup={selectPickup}
            />

            <CheckoutPaymentMethodSection
              paymentMethod={paymentMethod}
              setPaymentMethod={form.setPaymentMethod}
              onSelectionChange={changeSelection}
            />

            <CheckoutConfirmSection
              quote={quote}
              refreshConsultedQuote={refreshConsultedQuote}
              busy={busy}
              error={error}
            />
          </div>

          <CheckoutOrderSummary
            items={effectiveItems}
            localSubtotal={localSubtotal}
            quote={displayQuoteView}
            busy={busy || redirectingToVnpay}
            quoting={quotePending && !refreshingQuote}
            refreshing={refreshingQuote}
            authLoaded={isLoaded}
            shopArranged={shopArranged}
            showSubmit={true}
            acceptedTerms={form.acceptedTerms}
            setAcceptedTerms={form.setAcceptedTerms}
            onOpenPolicies={policyContent ? () => setPolicyDialog('read') : undefined}
            submitDisabled={busy || redirectingToVnpay || stockBlocked || !form.acceptedTerms}
            submitLabel={
              stockBlocked
                ? 'Sửa số lượng để đặt hàng'
                : redirectingToVnpay
                ? 'Đang chuyển sang VNPay...'
                : busy
                ? 'Đang xử lý...'
                : paymentMethod === CheckoutPaymentMethod.VNPAY
                ? 'Đặt hàng & Thanh toán VNPay'
                : paymentMethod === CheckoutPaymentMethod.BANK_TRANSFER
                ? 'Đặt hàng & Lấy mã QR'
                : 'Đặt hàng'
            }
          />
        </form>

        {policyDialog && policyContent && (
          <CheckoutPolicyDialog
            content={policyContent}
            alreadyAccepted={form.acceptedTerms}
            agreeLabel={policyDialog === 'submit' ? 'Đồng ý & đặt hàng' : 'Tôi đồng ý'}
            onClose={() => setPolicyDialog(null)}
            onAgree={() => {
              const mode = policyDialog;
              setPolicyDialog(null);
              if (mode === 'submit') submitAfterAgree();
              else form.setAcceptedTerms(true);
            }}
          />
        )}
      </main>
  );
}
