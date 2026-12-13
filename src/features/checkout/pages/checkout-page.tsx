'use client';

import { useEffect, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { parsePickupBranchId, readPreferredPickupBranchId, writePreferredPickupBranchId } from '../model/preferred-pickup-branch';
import { CheckoutSkeleton } from '../components/checkout-skeleton';
import { isOverStock, useCartActions, useCartStockLimits, type CartItem } from '@/features/cart';
import { useCustomerAuth } from '@/features/auth';
import { useGetCustomerProfile } from '@/generated/api/customer/customer';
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
  const { isAuthenticated: sessionHint, isLoaded: hintLoaded, customer } = useCustomerAuth();
  // INVARIANT: đã đăng nhập thì đơn phải thuộc tài khoản. Cờ phiên ở trình duyệt có thể tắt trong khi phiên (cookie)
  // vẫn sống; khi đó hỏi máy chủ một lần trước khi chọn giỏ, tránh đặt đơn bằng giỏ khách vãng lai.
  const sessionProbe = useGetCustomerProfile({ query: { enabled: hintLoaded && !sessionHint, retry: false, staleTime: 60_000 } });
  const isAuthenticated = sessionHint || sessionProbe.isSuccess;
  const isLoaded = hintLoaded && (sessionHint || !sessionProbe.isPending);
  const { effectiveItems, localSubtotal, cartHydrated } = useCheckoutCart();
  const stockOf = useCartStockLimits(effectiveItems);
  // INVARIANT: dòng vượt số đặt được (API `availableQuantity`) thì không báo giá/đặt đơn — khách sửa ở giỏ.
  // Chỉ chặn khi BIẾT số; không biết thì để báo giá/giữ hàng của backend quyết định như trước.
  const overStockItems = effectiveItems.filter((item) => isOverStock(item.quantity, stockOf(item)));
  const stockBlocked = overStockItems.length > 0;

  const form = useCheckoutForm();
  const { shopArranged, paymentMethod, pickupBranchId, setPickupBranchId } = form;
  const searchParams = useSearchParams();
  const branchParam = parsePickupBranchId(searchParams.get('branch'));
  const checkoutQuote = useCheckoutQuote({ form, removeItem, toast });
  const { quote, displayQuoteView, refreshingQuote, busy, error, autoQuoting, quotePending, invalidateQuote, retryQuote, refreshConsultedQuote, setError, confirmIdempotencyKey } = checkoutQuote;
  const [policyDialog, setPolicyDialog] = useState<PolicyDialogMode | null>(null);
  // INVARIANT: đơn cồng kềnh (Backend báo `shopArrangedRequired`) chỉ đi "Nhờ shop gửi"; tự chọn sẵn để bước
  // xác nhận không gửi giao thường (Backend vẫn tự chặn, đây chỉ để giao diện khớp).
  const shopArrangedRequired = quote?.shopArrangedRequired === true;
  const { setShopArranged } = form;
  useEffect(() => {
    if (shopArrangedRequired && !shopArranged) setShopArranged(true);
  }, [shopArrangedRequired, shopArranged, setShopArranged]);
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
  // Khớp chi nhánh khách đã chọn ở trang sản phẩm (?branch= hoặc sessionStorage) trước useAutoQuote
  // để lượt báo giá đầu tiên dùng luôn chi nhánh đó.
  useEffect(() => {
    const preferred = branchParam ?? readPreferredPickupBranchId();
    if (!preferred) return;
    setPickupBranchId((prev) => prev ?? preferred);
  }, [branchParam, setPickupBranchId]);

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

  useEffect(() => {
    if (pickup.options.length === 0) return;
    const firstInStock = pickup.options.find((option) => option.selectable);
    const defaultOption = pickup.options.find((option) => option.isDefault);

    // Nếu khách đã chọn (hoặc mang từ PDP) chi nhánh nhưng chi nhánh đó hết hàng với giỏ hiện tại,
    // chuyển về chi nhánh còn hàng (ưu tiên mặc định nếu còn, không thì chi nhánh còn hàng đầu tiên).
    if (pickupBranchId) {
      const current = pickup.options.find((option) => option.branchId === pickupBranchId);
      if (current?.selectable) return;
      const fallbackId = defaultOption?.selectable ? null : (firstInStock?.branchId ?? null);
      setPickupBranchId(fallbackId);
      writePreferredPickupBranchId(fallbackId);
      if (quote) invalidateQuote(true);
      return;
    }

    // Chưa chọn tay: nếu chi nhánh mặc định hết hàng cho giỏ này thì tự chọn chi nhánh còn hàng.
    if (defaultOption && !defaultOption.selectable && firstInStock) {
      setPickupBranchId(firstInStock.branchId);
      if (quote && quote.branchId !== firstInStock.branchId) invalidateQuote(true);
    }
  }, [pickupBranchId, setPickupBranchId, pickup.options, quote, invalidateQuote]);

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

        <form onSubmit={submit} className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_390px] [&>*]:min-w-0">
          <div className="min-w-0 space-y-4 sm:space-y-5">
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
              shopArrangedRequired={shopArrangedRequired}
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
