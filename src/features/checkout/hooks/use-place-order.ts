'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { restoreAccountCartFromDevice } from '@/features/cart';
import { paymentRequest, readGuestOrderAccessToken, trustedPaymentRedirectUrl } from '@/features/orders';
import type { OrderDetailDto } from '@/generated/api/orders/orders.schemas';
import { getGetAccountOrderQueryKey, getGetGuestOrderQueryKey } from '@/generated/api/orders/orders';
import { getAccountPayment, getGuestPayment } from '@/generated/api/payments/payments';
import { apiErrorCode } from '@/lib/api/error-message';
import { confirmCheckout, placeOrder, prepareCheckout, type CheckoutContext } from '../api/checkout.workflow';
import { resolveCheckoutQuoteGate } from '../model/checkout-quote-gate';
import { checkoutLinesKey, RESERVATION_RELEASE_REASON, type CheckoutFlowDeps, type Toast } from './use-checkout-quote';

/**
 * Mã 409 của bước xác nhận nghĩa là "báo giá lại rồi xác nhận": lựa chọn cần phí hãng mà phiên chưa có,
 * hoặc báo giá đã hết hạn. Chỉ các mã này được tự báo giá lại + thử lại MỘT lần.
 */
const REQUOTE_ERROR_CODES: ReadonlySet<string> = new Set(['CHECKOUT_REQUOTE_REQUIRED', 'CHECKOUT_QUOTE_EXPIRED']);

/** Xác nhận báo giá + đặt đơn (dùng lại khóa idempotency của báo giá hiện hành) và chuyển sang VNPay nếu cần. */
export function usePlaceOrder({
  form,
  checkoutQuote,
  effectiveItems,
  isLoaded,
  isAuthenticated,
  removeItem,
  toast,
  onTermsRequired,
}: CheckoutFlowDeps & {
  removeItem: (variantId: string) => void;
  toast: Toast;
  /** Chưa tích đồng ý khi bấm đặt hàng: mở modal điều khoản thay vì chặn bằng thông báo. */
  onTermsRequired?: () => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [placedOrder, setPlacedOrder] = useState<OrderDetailDto>();
  const [redirectingToVnpay, setRedirectingToVnpay] = useState(false);

  const { readyToQuote, acceptedTerms, paymentMethod } = form;
  const {
    quote,
    setQuote,
    context,
    setContext,
    quoteSeq,
    quotedLinesKey,
    invalidateQuote,
    autoQuoting,
    busy,
    setBusy,
    error,
    setError,
    confirmIdempotencyKey,
    orderIdempotencyKey,
    heldReservation,
    releaseHeldReservation,
    retryQuote,
    handleCheckoutError,
  } = checkoutQuote;
  const addressValid = readyToQuote;

  /** Chặn đặt đơn: hiện lý do ở khung lỗi và toast cảnh báo. */
  const block = (title: string, msg: string) => {
    setError(msg);
    toast({ type: 'warning', title, message: msg });
  };

  /** VNPay: đặt đơn xong chuyển thẳng sang cổng; lỗi thì để khách thanh toán lại ở trang đơn. */
  const redirectToVnpay = async (order: OrderDetailDto & { guestAccessPersisted?: boolean }) => {
    setRedirectingToVnpay(true);
    try {
      const payment = isAuthenticated
        ? await getAccountPayment(order.orderNo, paymentRequest())
        : await getGuestPayment(order.orderNo, paymentRequest({ headers: { 'x-cart-token': readGuestOrderAccessToken(order.orderNo) ?? '' } }));
      // SECURITY: chỉ chuyển sang cổng VNPay https; URL khác coi như chưa mở được cổng (khách thanh toán lại ở trang đơn).
      const url = trustedPaymentRedirectUrl(payment.instruction?.redirectUrl);
      if (url) {
        window.location.assign(url);
        return true;
      }
    } catch {
      // Không chặn đơn đã tạo: trang đơn hàng có nút thanh toán VNPay để thử lại.
    }
    setRedirectingToVnpay(false);
    return false;
  };

  /**
   * Xác nhận kèm lựa chọn cuối (thanh toán, "Nhờ shop gửi"). Backend trả `CHECKOUT_REQUOTE_REQUIRED` /
   * `CHECKOUT_QUOTE_EXPIRED` thì báo giá lại (cùng địa chỉ + giỏ) và xác nhận lại đúng một lần với key mới
   * — key cũ đã gắn với phiên cũ. Trả `undefined` khi báo giá mới cần nhân viên chốt cước (không đặt được).
   */
  const confirmWithRequote = async (
    currentContext: CheckoutContext,
    checkoutToken: string,
  ): Promise<{ context: CheckoutContext; checkoutToken: string } | undefined> => {
    const selection = form.confirmSelection();
    try {
      const reservation = await confirmCheckout(currentContext, checkoutToken, confirmIdempotencyKey.current!, selection);
      heldReservation.current = { context: currentContext, reservationToken: reservation.reservationToken };
      return { context: currentContext, checkoutToken };
    } catch (caught) {
      const code = apiErrorCode(caught);
      if (!code || !REQUOTE_ERROR_CODES.has(code)) throw caught;
    }
    // Phiên cũ sắp bị thay: trả hàng của lần xác nhận trước (nếu có) để không giữ trùng hai phiên.
    releaseHeldReservation(RESERVATION_RELEASE_REASON.QUOTE_CHANGED);
    // Lượt báo giá tự động đang chờ (nếu có) không được ghi đè báo giá vừa lấy ở đây.
    quoteSeq.current += 1;
    const prepared = await prepareCheckout(
      effectiveItems.map(({ variantId, quantity }) => ({ variantId, quantity })),
      form.buildInput(),
      isAuthenticated,
      crypto.randomUUID(),
    );
    quotedLinesKey.current = checkoutLinesKey(effectiveItems);
    setQuote(prepared.quote);
    setContext(prepared.context);
    confirmIdempotencyKey.current = crypto.randomUUID();
    orderIdempotencyKey.current = crypto.randomUUID();
    if (prepared.quote.requiresShippingConsultation) {
      block('Cần tư vấn cước vận chuyển', 'Đơn hàng cần nhân viên tư vấn cước gửi xe riêng. Vui lòng bấm kiểm tra lại phí sau khi đã thống nhất.');
      return undefined;
    }
    const reservation = await confirmCheckout(prepared.context, prepared.quote.checkoutToken, confirmIdempotencyKey.current, selection);
    heldReservation.current = { context: prepared.context, reservationToken: reservation.reservationToken };
    return { context: prepared.context, checkoutToken: prepared.quote.checkoutToken };
  };

  /**
   * `termsJustAccepted`: khách vừa bấm "Đồng ý" trong modal — `setAcceptedTerms(true)` chưa kịp vào
   * state của lượt render này nên truyền thẳng vào.
   */
  const run = async (termsJustAccepted: boolean) => {
    if (!isLoaded || busy) return;
    // Giữ lỗi báo giá trước khi xoá khung lỗi, để báo đúng lý do nếu chưa có phí.
    const quoteError = error;
    setError('');

    if (!addressValid) {
      form.touchAll();
      if (form.name.trim() && form.contactError) {
        block('Thông tin liên hệ chưa đúng', form.contactError);
        return;
      }
      block('Thiếu thông tin nhận hàng', 'Vui lòng điền họ tên, số điện thoại và chọn đầy đủ địa chỉ giao hàng (Tỉnh, Huyện, Phường/Xã).');
      return;
    }

    const gate = resolveCheckoutQuoteGate({
      readyToQuote,
      autoQuoting,
      hasQuote: Boolean(quote && context),
      quoteError,
      requiresShippingConsultation: quote?.requiresShippingConsultation,
    });
    if (gate.kind === 'QUOTING') {
      // Không setError: lỗi sẽ chặn effect báo giá đang chờ debounce và hiện khung "Thử lại" giả.
      toast({ type: 'info', title: 'Đang tính phí vận chuyển', message: 'Hệ thống đang tính phí vận chuyển, vui lòng chờ trong giây lát rồi bấm đặt hàng.' });
      return;
    }

    if (gate.kind === 'QUOTE_FAILED' || !quote || !context) {
      // Hiện đúng lý do từ API rồi báo giá lại; effect không tự chạy lại sau lỗi.
      const reason = gate.kind === 'QUOTE_FAILED' ? gate.reason : 'Vui lòng kiểm tra lại địa chỉ nhận hàng.';
      toast({ type: 'error', title: 'Chưa có phí vận chuyển', message: `${reason} Hệ thống đang thử tính lại phí.` });
      retryQuote();
      return;
    }

    // Giỏ đã đổi sau báo giá (effect huỷ báo giá chưa kịp chạy): không đặt đơn theo dòng cũ, báo giá lại.
    if (quotedLinesKey.current !== checkoutLinesKey(effectiveItems)) {
      invalidateQuote(true);
      toast({ type: 'info', title: 'Giỏ hàng vừa thay đổi', message: 'Hệ thống đang tính lại tổng tiền, vui lòng kiểm tra rồi bấm đặt hàng lại.' });
      return;
    }

    // Chỉ báo giá chờ nhân viên chốt cước mới chặn; "Nhờ shop gửi" (shippingFeePending) đặt được ngay.
    if (gate.kind === 'CONSULTATION_PENDING') {
      block('Cần tư vấn cước vận chuyển', 'Đơn hàng cần nhân viên tư vấn cước gửi xe riêng. Vui lòng bấm kiểm tra lại phí sau khi đã thống nhất.');
      return;
    }

    if (!acceptedTerms && !termsJustAccepted) {
      if (onTermsRequired) {
        onTermsRequired();
        return;
      }
      block('Chưa đồng ý điều khoản', 'Vui lòng đánh dấu đồng ý với Điều khoản dịch vụ và Chính sách đổi trả trước khi đặt hàng.');
      return;
    }
    setBusy(true);
    try {
      // IDEMPOTENCY: Chỉ tạo key khi chưa có; key bị xoá khi báo giá bị huỷ (đổi form), nên retry cùng báo giá dùng lại key cũ.
      confirmIdempotencyKey.current ??= crypto.randomUUID();
      orderIdempotencyKey.current ??= crypto.randomUUID();
      const confirmed = await confirmWithRequote(context, quote.checkoutToken);
      if (!confirmed) return;
      const order = await placeOrder(confirmed.context, confirmed.checkoutToken, orderIdempotencyKey.current);
      // Order đã sở hữu reservation: không được trả hàng khi rời trang/chuyển VNPay.
      heldReservation.current = undefined;
      // Xoá đúng các sản phẩm đã thanh toán khỏi giỏ hàng
      effectiveItems.forEach((item) => removeItem(item.variantId));
      // Đặt đơn chuyển giỏ tài khoản sang CONVERTED; các dòng khách không mua chỉ còn ở giỏ máy. Đẩy chúng lên
      // TRƯỚC khi rời sang VNPay — lệnh ghi debounce của saga không kịp chạy khi trang chuyển ngay.
      // Lỗi không chặn thanh toán: cờ khôi phục còn nguyên nên lần mở app sau sẽ thử lại.
      if (confirmed.context.mode === 'ACCOUNT') await restoreAccountCartFromDevice().catch(() => undefined);
      if (paymentMethod === 'VNPAY' && (await redirectToVnpay(order))) return;
      // Chuyển khoản QR: mở thẳng trang đơn có mã QR + nội dung chuyển khoản (đơn tự xác nhận khi tiền về).
      // UX: điều hướng client (không reload cả app) và nạp sẵn cache đơn vừa đặt, để trang đơn hiện ngay
      // thay vì skeleton/khởi tạo lại auth. Token khách đã lưu đồng bộ trong `placeOrder`, giỏ tài khoản đã đẩy ở trên.
      if (paymentMethod === 'BANK_TRANSFER') {
        const { guestAccessPersisted: _persisted, ...detail } = order;
        queryClient.setQueryData(
          isAuthenticated ? getGetAccountOrderQueryKey(order.orderNo) : getGetGuestOrderQueryKey(order.orderNo),
          detail,
        );
        router.push(`/orders/${encodeURIComponent(order.orderNo)}`);
        return;
      }
      setPlacedOrder(order);
      toast({
        type: order.guestAccessPersisted === false ? 'warning' : 'success',
        title: 'Đặt hàng thành công',
        message: order.guestAccessPersisted === false
          ? `Mã đơn ${order.orderNo} đã được tạo nhưng trình duyệt không lưu được quyền truy cập. Hãy lưu mã đơn và liên hệ cửa hàng khi cần tra cứu.`
          : paymentMethod === 'VNPAY'
            ? `Mã đơn ${order.orderNo} đã được tạo. Chưa mở được cổng VNPay, bạn thanh toán lại ở trang đơn hàng.`
            : `Mã đơn ${order.orderNo} đã được tiếp nhận.`,
      });
    } catch (caught) {
      handleCheckoutError(caught);
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(false);
  };

  /** "Đồng ý" trong modal mở từ nút đặt hàng: tích ô đồng ý rồi đặt hàng tiếp. */
  const submitAfterAgree = () => {
    form.setAcceptedTerms(true);
    void run(true);
  };

  return { placedOrder, redirectingToVnpay, submit, submitAfterAgree };
}
