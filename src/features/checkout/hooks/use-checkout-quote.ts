'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CartItem } from '@/features/cart';
import { restoreAccountCartFromDevice, UnavailableCartLinesError } from '@/features/cart';
import type { CheckoutQuoteDto } from '@/generated/api/checkout/checkout.schemas';
import type { OrderDetailDto } from '@/generated/api/orders/orders.schemas';
import { apiErrorCode, apiErrorMessage } from '@/lib/api/error-message';
import type { useToast } from '@/shared/components/global-toast';
import { prepareCheckout, releaseCheckoutReservation, reloadCheckout, type CheckoutContext } from '../api/checkout.workflow';
import { toCheckoutQuoteView, type CheckoutQuoteView } from '../model/checkout.mapper';
import type { CheckoutForm } from './use-checkout-form';

export type Toast = ReturnType<typeof useToast>['toast'];

/** Đầu vào chung của `useAutoQuote` và `usePlaceOrder` (cùng phụ thuộc form + báo giá + giỏ). */
export interface CheckoutFlowDeps {
  form: CheckoutForm;
  checkoutQuote: CheckoutQuoteState;
  effectiveItems: CartItem[];
  isLoaded: boolean;
  isAuthenticated: boolean;
}

/** Lý do trả hàng gửi Backend (3–500 ký tự, ghi audit). */
export const RESERVATION_RELEASE_REASON = {
  QUOTE_CHANGED: 'Khách đổi thông tin đơn trước khi đặt hàng',
  LEFT_CHECKOUT: 'Khách rời trang thanh toán trước khi đặt hàng',
} as const;

/** Tiền tố mã lỗi suất flash của API (`FLASH_SALE_*`, kể cả `FLASH_SALE_QUOTA_HOLD_EXPIRED`). */
const FLASH_SALE_ERROR_PREFIX = 'FLASH_SALE_';

/** 409: nơi gửi hàng khách chọn vừa hết hàng; bỏ lựa chọn để Backend chọn lại rồi báo giá lại. */
const PICKUP_BRANCH_UNAVAILABLE_CODE = 'CHECKOUT_PICKUP_BRANCH_UNAVAILABLE';

/** Chữ ký các dòng (biến thể × số lượng) mà một báo giá được tính cho; thứ tự dòng không ảnh hưởng. */
export function checkoutLinesKey(items: ReadonlyArray<Pick<CartItem, 'variantId' | 'quantity'>>): string {
  return items
    .map(({ variantId, quantity }) => `${variantId}:${quantity}`)
    .sort()
    .join(',');
}

function messageOf(error: unknown): string {
  return apiErrorMessage(error, 'Không thể xử lý yêu cầu. Vui lòng thử lại.', { includeClientErrors: true });
}

/**
 * Báo giá, ngữ cảnh checkout, khóa idempotency và trạng thái lỗi/bận dùng chung cho báo giá và đặt đơn.
 * Không chứa effect báo giá tự động (xem `useAutoQuote`) để effect điền sẵn sổ địa chỉ vẫn chạy trước nó.
 */
export function useCheckoutQuote({
  form,
  removeItem,
  toast,
}: {
  form: CheckoutForm;
  removeItem: (variantId: string) => void;
  toast: Toast;
}) {
  const [quote, setQuote] = useState<CheckoutQuoteDto>();
  // DTO giữ nguyên cho luồng xác nhận; phần hiển thị dùng view model để không
  // rải định dạng và nhãn khắp JSX (`09-data-transformation.md`).
  const quoteView = useMemo(() => (quote ? toCheckoutQuoteView(quote) : undefined), [quote]);
  const [context, setContext] = useState<CheckoutContext>();
  // IDEMPOTENCY: Retry cùng ý định phải dùng lại key; tạo key mới sau timeout mạng có thể biến retry thành lệnh thứ hai.
  const confirmIdempotencyKey = useRef<string | undefined>(undefined);
  const orderIdempotencyKey = useRef<string | undefined>(undefined);
  // Reservation đã xác nhận (đang giữ hàng) mà chưa thành Order. Giữ nguyên khi đặt đơn lỗi để thử lại
  // cùng khoá; chỉ trả khi phiên bị bỏ (báo giá bị huỷ hoặc rời trang). Đặt đơn xong thì xoá ref.
  const heldReservation = useRef<{ context: CheckoutContext; reservationToken: string } | undefined>(undefined);
  // Mỗi lượt báo giá tự động mang một số thứ tự; phản hồi của lượt cũ (khách đã sửa địa chỉ) bị bỏ.
  const quoteSeq = useRef(0);
  // Dòng giỏ mà `quote` hiện hành được tính cho. Giỏ đổi sau đó (tab khác qua sự kiện `storage`, xoá dòng…)
  // thì báo giá cũ không còn khớp: confirm/place bằng token cũ sẽ tạo đơn theo dòng CŨ trong khi trang hiện
  // dòng mới, rồi xoá cả dòng mới khỏi giỏ. Xem `useAutoQuote` (huỷ + báo giá lại) và `usePlaceOrder` (chặn).
  const quotedLinesKey = useRef<string | undefined>(undefined);
  const [autoQuoting, setAutoQuoting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Báo giá cũ chỉ để HIỂN THỊ trong lúc báo giá lại mà giao hàng không đổi (vd. đổi lựa chọn sau một lần
  // xác nhận dở — xem `changeSelection` ở checkout-page): xoá về "Đang tính phí" làm cả khối giao hàng và
  // tóm tắt nhảy. Đặt đơn vẫn chỉ dùng `quote` mới.
  const [staleQuoteView, setStaleQuoteView] = useState<CheckoutQuoteView>();

  /** Fire-and-forget: lỗi mạng/409 chỉ bỏ qua, worker TTL vẫn tự trả hàng khi hết hạn giữ. */
  const releaseHeldReservation = useCallback((reason: string) => {
    const held = heldReservation.current;
    if (!held) return;
    heldReservation.current = undefined;
    void releaseCheckoutReservation(held.context, held.reservationToken, reason).catch(() => undefined);
  }, []);

  // Rời trang checkout (điều hướng trong app) với phiên đã giữ hàng nhưng chưa đặt đơn: trả hàng ngay
  // thay vì chờ TTL 30 phút — báo giá chỉ nằm trong state trang nên không thể quay lại đặt tiếp.
  // Cùng lúc đó, nếu báo giá đã cắt giỏ tài khoản (mua ngay / chọn một phần giỏ) thì đẩy lại các dòng còn
  // lại ngay, để máy khác thấy đủ giỏ. Lỗi thì giữ cờ: lần mở app sau `Providers` khôi phục.
  useEffect(
    () => () => {
      releaseHeldReservation(RESERVATION_RELEASE_REASON.LEFT_CHECKOUT);
      void restoreAccountCartFromDevice().catch(() => undefined);
    },
    [],
  );

  const invalidateQuote = useCallback((keepDisplay = false) => {
    releaseHeldReservation(RESERVATION_RELEASE_REASON.QUOTE_CHANGED);
    setStaleQuoteView(keepDisplay ? quoteView ?? staleQuoteView : undefined);
    quoteSeq.current += 1;
    setAutoQuoting(false);
    setQuote(undefined);
    setContext(undefined);
    quotedLinesKey.current = undefined;
    confirmIdempotencyKey.current = undefined;
    orderIdempotencyKey.current = undefined;
    setError('');
  }, [releaseHeldReservation, quoteView, staleQuoteView]);

  /** SKU trong giỏ trên máy không còn bán: bỏ khỏi giỏ để báo giá lại với các dòng còn lại. */
  const setAddress = form.setAddress;
  const setPickupBranchId = form.setPickupBranchId;
  const handleCheckoutError = useCallback((caught: unknown) => {
    setStaleQuoteView(undefined);
    if (caught instanceof UnavailableCartLinesError) {
      caught.variantIds.forEach((variantId) => removeItem(variantId));
    }
    // Suất flash hết/hết giờ/vượt giới hạn: báo giá cũ mang giá flash nên bấm lại chỉ gặp đúng lỗi đó.
    // Bỏ báo giá + khoá idempotency rồi báo giá lại ngay để khách thấy giá mới và đặt tiếp, không bỏ đơn.
    if (apiErrorCode(caught)?.startsWith(FLASH_SALE_ERROR_PREFIX)) {
      invalidateQuote();
      setAddress((current) => ({ ...current }));
      toast({
        type: 'warning',
        title: 'Ưu đãi flash sale đã thay đổi',
        message: `${messageOf(caught)}. Đơn đã được báo giá lại — vui lòng kiểm tra tổng tiền rồi đặt hàng lại.`,
      });
      return;
    }
    if (apiErrorCode(caught) === PICKUP_BRANCH_UNAVAILABLE_CODE) {
      invalidateQuote();
      setPickupBranchId(null);
      setAddress((current) => ({ ...current }));
      toast({ type: 'warning', title: 'Chi nhánh đã hết hàng', message: `${messageOf(caught)} Đơn đã được báo giá lại theo chi nhánh còn hàng.` });
      return;
    }
    const msg = messageOf(caught);
    setError(msg);
    toast({
      type: 'error',
      title: 'Không thể xử lý đơn hàng',
      message: msg,
    });
  }, [removeItem, toast, invalidateQuote, setAddress, setPickupBranchId]);

  /** Lượt báo giá tự động lỗi (GHN timeout, mạng): khách bấm thử lại mà không phải sửa form. */
  const retryQuote = useCallback(() => {
    setStaleQuoteView(undefined);
    setError('');
    setQuote(undefined);
    quoteSeq.current += 1;
    // Đổi một dependency của effect báo giá để nó chạy lại ngay.
    setAddress((current) => ({ ...current }));
  }, [setAddress]);

  const refreshConsultedQuote = async () => {
    if (!quote || !context || busy) return;
    setBusy(true);
    setError('');
    try {
      const refreshed = await reloadCheckout(context, quote.checkoutToken);
      setQuote(refreshed);
      toast({
        type: refreshed.requiresShippingConsultation ? 'warning' : 'success',
        title: refreshed.requiresShippingConsultation ? 'Đang chờ nhân viên xác nhận' : 'Phí giao đã được xác nhận',
        message: refreshed.requiresShippingConsultation
          ? 'Vui lòng kiểm tra lại sau khi nhân viên liên hệ.'
          : 'Bạn có thể xác nhận giữ hàng với mức phí đã thống nhất.',
      });
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setBusy(false);
    }
  };

  // Debounce 700 ms trước lượt báo giá cũng là "đang tính": chưa có quote nhưng không phải lỗi.
  const quotePending = autoQuoting || (form.readyToQuote && !quote && !error);
  /** Đang báo giá lại nhưng còn số cũ để hiển thị: UI giữ số cũ (mờ) thay vì spinner. */
  const refreshingQuote = quotePending && !quoteView && Boolean(staleQuoteView);
  const displayQuoteView = quoteView ?? staleQuoteView;

  return {
    quote, setQuote,
    quoteView,
    context, setContext,
    confirmIdempotencyKey,
    orderIdempotencyKey,
    heldReservation,
    releaseHeldReservation,
    quoteSeq,
    quotedLinesKey,
    autoQuoting, setAutoQuoting,
    busy, setBusy,
    error, setError,
    invalidateQuote,
    handleCheckoutError,
    retryQuote,
    refreshConsultedQuote,
    quotePending,
    refreshingQuote,
    displayQuoteView,
  };
}

export type CheckoutQuoteState = ReturnType<typeof useCheckoutQuote>;

/** Tự báo giá (debounce 700 ms) khi form đủ thông tin và chưa có báo giá hiện hành. */
export function useAutoQuote({
  form,
  checkoutQuote,
  effectiveItems,
  isLoaded,
  isAuthenticated,
  placedOrder,
}: CheckoutFlowDeps & { placedOrder: OrderDetailDto | undefined }) {
  // CONTRACT (owner 2026-10-09): phí tính một lần theo địa chỉ + giỏ. Phương thức thanh toán và "Nhờ shop
  // gửi" KHÔNG nằm trong deps: đổi chúng không gọi API, lựa chọn cuối đi kèm bước xác nhận.
  const { readyToQuote, name, phone, email, note, address, pickupBranchId, buildInput } = form;
  const { quote, quoteSeq, quotedLinesKey, setAutoQuoting, setError, setQuote, setContext, handleCheckoutError, invalidateQuote } =
    checkoutQuote;
  const linesKey = checkoutLinesKey(effectiveItems);
  // Giỏ đổi sau khi đã có báo giá: huỷ báo giá (trả hàng đang giữ, giữ số cũ mờ) để effect dưới báo giá lại.
  useEffect(() => {
    if (!quote || placedOrder || !effectiveItems.length) return;
    if (quotedLinesKey.current !== undefined && quotedLinesKey.current !== linesKey) invalidateQuote(true);
  }, [linesKey, quote, placedOrder, effectiveItems.length, quotedLinesKey, invalidateQuote]);
  useEffect(() => {
    if (!isLoaded || !readyToQuote || quote || placedOrder || !effectiveItems.length) return;
    const seq = ++quoteSeq.current;
    const timer = setTimeout(async () => {
      setAutoQuoting(true);
      setError('');
      try {
        const prepared = await prepareCheckout(
          effectiveItems.map(({ variantId, quantity }) => ({ variantId, quantity })),
          buildInput(),
          isAuthenticated,
          crypto.randomUUID(),
        );
        if (seq !== quoteSeq.current) return;
        quotedLinesKey.current = linesKey;
        setQuote(prepared.quote);
        setContext(prepared.context);
      } catch (caught) {
        if (seq === quoteSeq.current) handleCheckoutError(caught);
      } finally {
        if (seq === quoteSeq.current) setAutoQuoting(false);
      }
    }, 700);
    return () => clearTimeout(timer);
    // buildInput đọc đúng các state liệt kê dưới đây; thêm hàm vào deps sẽ báo giá lại mỗi lần render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, readyToQuote, quote, placedOrder, effectiveItems, isAuthenticated, name, phone, email, note, address, pickupBranchId]);
}
