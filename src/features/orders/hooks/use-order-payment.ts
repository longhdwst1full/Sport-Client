import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getAccountPayment,
  getGetAccountPaymentQueryKey,
  getGetGuestPaymentQueryKey,
  getGuestPayment,
  submitAccountPaymentEvidence,
  submitGuestPaymentEvidence,
} from '@/generated/api/payments/payments';
import type { PaymentDetailDto } from '@/generated/api/payments/payments.schemas';
import { apiErrorMessage } from '@/lib/api/error-message';
import { useToast } from '@/shared/components/global-toast';
import { uploadPaymentEvidence, type VerifiedPaymentEvidenceUpload } from '../api/payment-evidence-upload';
import { paymentRequest } from '../api/payment-request';
import { toPaymentDetailView } from '../model/payment.mapper';
import {
  EVIDENCE_SUBMITTABLE_PAYMENT_STATUSES,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  VNPAY_RETRYABLE_PAYMENT_STATUSES,
  statusIn,
} from '../model/order.constants';

/**
 * UX: tiền vừa về trong lúc khách đang xem — toast + pháo hoa. canvas-confetti chỉ tải lúc này (dynamic import);
 * người bật "giảm chuyển động" chỉ thấy toast.
 */
function celebratePayment(success: (title: string, message?: string) => void): void {
  success('Thanh toán thành công', 'Cửa hàng đã nhận được tiền và đang xác nhận đơn của bạn.');
  if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  void import('canvas-confetti').then(({ default: confetti }) => {
    const colors = ['#ef4444', '#f59e0b', '#3b82f6', '#10b981', '#a855f7'];
    const endAt = Date.now() + 2_000;
    const burst = () => {
      confetti({ particleCount: 40, startVelocity: 45, spread: 360, ticks: 70, zIndex: 1000, colors, origin: { x: 0.1 + Math.random() * 0.8, y: 0.2 + Math.random() * 0.3 } });
      if (Date.now() < endAt) window.setTimeout(burst, 250);
    };
    burst();
  });
}

/** Chu kỳ hỏi trạng thái khi chờ SePay báo tiền về. */
const BANK_TRANSFER_POLL_MS = 5_000;
/** Sau cửa sổ này chuyển khoản vẫn chờ thì giãn ra 30 giây/lần, tránh tab bỏ quên gọi API liên tục. */
const BANK_TRANSFER_FAST_WINDOW_MS = 15 * 60_000;
const BANK_TRANSFER_SLOW_POLL_MS = 30_000;
/** VNPay: khách vừa quay về từ cổng, IPN thường tới sau vài giây. Hỏi dày hơn nhưng chỉ trong cửa sổ ngắn. */
const VNPAY_POLL_MS = 3_000;
const VNPAY_POLL_WINDOW_MS = 2 * 60_000;

interface PendingUpload {
  signature: string;
  idempotencyKey: string;
  verified?: VerifiedPaymentEvidenceUpload;
}

export function paymentErrorMessage(error: unknown): string {
  return apiErrorMessage(error, 'Không xử lý được bằng chứng thanh toán. Vui lòng thử lại.', {
    includeClientErrors: true,
  });
}

/**
 * Query trạng thái thanh toán + mutation gửi bằng chứng chuyển khoản. Giữ nguyên hành vi
 * idempotency: cùng chữ ký (file/note/version) tái dùng key cũ; đổi nội dung sinh key mới.
 */
export function useOrderPayment({
  orderNo,
  authenticated,
  guestToken,
  onPaymentChanged,
}: {
  orderNo: string;
  authenticated: boolean;
  guestToken: string | null;
  /** Gọi khi trạng thái thanh toán đổi; nhận trạng thái mới để trang đồng bộ ngay cache đơn. */
  onPaymentChanged: (status?: string) => Promise<void>;
}) {
  const queryClient = useQueryClient();
  const { success: toastSuccess } = useToast();
  const [file, setFile] = useState<File>();
  const [note, setNote] = useState('');
  const pendingUpload = useRef<PendingUpload | undefined>(undefined);
  const [mountedAt] = useState(() => Date.now());
  const queryKey = authenticated
    ? getGetAccountPaymentQueryKey(orderNo)
    : getGetGuestPaymentQueryKey(orderNo);
  const paymentQuery = useQuery<PaymentDetailDto>({
    queryKey,
    retry: false,
    // UX: chuyển khoản QR tự xác nhận — hỏi lại 5 giây/lần trong lúc chờ tiền về để khách thấy "đã thanh toán" mà không
    // phải tải lại trang. Chỉ khi đang chờ (PENDING) và có thông tin QR; dừng ngay khi trạng thái đổi.
    refetchInterval: (query) => {
      const current = query.state.data;
      if (current?.status !== PAYMENT_STATUS.PENDING) return false;
      if (current.instruction.bankTransfer) {
        return Date.now() - mountedAt < BANK_TRANSFER_FAST_WINDOW_MS ? BANK_TRANSFER_POLL_MS : BANK_TRANSFER_SLOW_POLL_MS;
      }
      // VNPay chờ IPN: chỉ hỏi trong cửa sổ ngắn sau khi mở trang, tránh poll mãi đơn khách chưa trả.
      if (current.method === PAYMENT_METHOD.VNPAY && Date.now() - mountedAt < VNPAY_POLL_WINDOW_MS) return VNPAY_POLL_MS;
      return false;
    },
    queryFn: ({ signal }) => authenticated
      ? getAccountPayment(orderNo, paymentRequest(), signal)
      : getGuestPayment(orderNo, paymentRequest({ headers: { 'x-cart-token': guestToken } }), signal),
  });
  const payment = paymentQuery.data;
  // DTO giữ cho lệnh gửi bằng chứng; hiển thị dùng view model.
  const view = useMemo(() => (payment ? toPaymentDetailView(payment) : undefined), [payment]);
  const submit = useMutation({
    retry: false,
    mutationFn: async (): Promise<PaymentDetailDto> => {
      if (!file || !payment) throw new Error('Vui lòng chọn ảnh bằng chứng chuyển khoản.');
      const signature = `${file.name}:${file.size}:${file.lastModified}:${payment.version}:${note.trim()}`;
      if (pendingUpload.current?.signature !== signature) {
        pendingUpload.current = { signature, idempotencyKey: crypto.randomUUID() };
      }
      // RETRY: Sau khi Cloudinary upload thành công, giữ lại provider response để
      // retry chỉ gọi finalize API với cùng idempotency payload, không upload ảnh lần hai.
      pendingUpload.current.verified ??= await uploadPaymentEvidence(
        orderNo, file, authenticated, guestToken,
      );
      const body = {
        ...pendingUpload.current.verified,
        note: note.trim() || undefined,
        expectedVersion: payment.version,
      };
      const headers = { 'idempotency-key': pendingUpload.current.idempotencyKey };
      return authenticated
        ? submitAccountPaymentEvidence(orderNo, body, paymentRequest({ headers }))
        : submitGuestPaymentEvidence(orderNo, body, paymentRequest({ headers: { ...headers, 'x-cart-token': guestToken } }));
    },
    onSuccess: async (updated) => {
      queryClient.setQueryData(queryKey, updated);
      pendingUpload.current = undefined;
      setFile(undefined);
      setNote('');
      await onPaymentChanged(updated.status);
    },
  });

  // CONTRACT: đơn chuyển khoản QR đang chờ tiền được xác nhận tự động nên KHÔNG đòi ảnh bằng chứng; chỉ khi
  // lệch tiền (NEED_REVIEW) hoặc bị từ chối (FAILED) mới cho gửi ảnh để nhân viên đối soát.
  const awaitingAutoConfirm = Boolean(view?.bankTransfer && view.statusCode === PAYMENT_STATUS.PENDING);
  const canSubmit = Boolean(
    view
    && view.methodCode === PAYMENT_METHOD.BANK_TRANSFER
    && !awaitingAutoConfirm
    && statusIn(EVIDENCE_SUBMITTABLE_PAYMENT_STATUSES, view.statusCode),
  );
  // CACHE: tiền về trong lúc đang xem → làm mới đơn (paymentStatus nằm trong Order detail/list).
  const previousStatus = useRef<string | undefined>(undefined);
  const refresh = useRef(onPaymentChanged);
  refresh.current = onPaymentChanged;
  useEffect(() => {
    const status = view?.statusCode;
    if (previousStatus.current === PAYMENT_STATUS.PENDING && status && status !== PAYMENT_STATUS.PENDING) {
      void refresh.current(status);
      if (status === PAYMENT_STATUS.SUCCESS) celebratePayment(toastSuccess);
    }
    previousStatus.current = status;
  }, [view, toastSuccess]);
  const canRetryVnpay = Boolean(
    view
    && view.methodCode === PAYMENT_METHOD.VNPAY
    && view.redirectUrl
    && statusIn(VNPAY_RETRYABLE_PAYMENT_STATUSES, view.statusCode),
  );

  // UX: đã từng hiện QR trên trang này thì khi tiền về panel giữ chiều cao gần bằng khối QR, tránh trang co giật.
  const [showedQr, setShowedQr] = useState(false);
  if (awaitingAutoConfirm && !showedQr) setShowedQr(true);
  const justConfirmed = showedQr && view?.statusCode === PAYMENT_STATUS.SUCCESS;

  return {
    isLoading: paymentQuery.isLoading,
    isError: paymentQuery.isError || (!paymentQuery.isLoading && (!payment || !view)),
    error: paymentQuery.error,
    view,
    canSubmit,
    awaitingAutoConfirm,
    justConfirmed,
    canRetryVnpay,
    file,
    setFile,
    note,
    setNote,
    submit,
    resetPendingUpload: () => { pendingUpload.current = undefined; },
  };
}
