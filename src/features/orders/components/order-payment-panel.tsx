'use client';

import { Banknote, CheckCircle2, Clock3, Copy, CreditCard, ImageUp } from 'lucide-react';
import { ErrorState, InlineAlert, Skeleton, SkeletonText } from '@/foundation/components/feedback';
import { Field, Textarea } from '@/foundation/components/field-system';
import { Card } from '@/foundation/components/structure';
import { Button, CopyButton, buttonVariants } from '@/foundation/components/buttons';
import { useOrderPayment, paymentErrorMessage } from '../hooks/use-order-payment';
import { PAYMENT_METHOD, PAYMENT_STATUS } from '../model/order.constants';

export function OrderPaymentPanel({
  orderNo,
  authenticated,
  guestToken,
  onPaymentChanged,
}: {
  orderNo: string;
  authenticated: boolean;
  guestToken: string | null;
  onPaymentChanged: (status?: string) => Promise<void>;
}) {
  const {
    isLoading,
    isError,
    error,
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
    resetPendingUpload,
  } = useOrderPayment({ orderNo, authenticated, guestToken, onPaymentChanged });

  if (isLoading) {
    return (
      <Card as="section" aria-label="Đang tải thông tin thanh toán" className="surface-card p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <SkeletonText lines={2} className="w-40" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <Skeleton className="mt-4 h-44 w-full rounded-xl" />
        <Skeleton className="mt-3 h-24 w-full rounded-xl" />
      </Card>
    );
  }
  if (isError || !view) {
    return (
      <ErrorState
        as="section"
        className="rounded-2xl border border-red-200 bg-red-50/80 p-5 text-sm text-red-800"
        titleAs="p"
        titleClassName="font-bold"
        title="Không thể tải thông tin thanh toán"
        descriptionClassName="mt-1 text-xs text-red-700"
        description={paymentErrorMessage(error)}
      />
    );
  }

  const isSuccess = view.statusCode === PAYMENT_STATUS.SUCCESS;
  const isFailed = view.statusCode === PAYMENT_STATUS.FAILED || view.statusCode === PAYMENT_STATUS.CANCELLED;
  const isPending = view.statusCode === PAYMENT_STATUS.PENDING;
  const showBankTransferQr = awaitingAutoConfirm && view.bankTransfer;

  return (
    <section className="surface-card p-4 sm:p-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-neutral-100 pb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="grid size-8 shrink-0 place-items-center rounded-xl bg-neutral-100 text-neutral-900">
              {view.methodCode === PAYMENT_METHOD.COD ? <Banknote aria-hidden className="size-4" /> : <CreditCard aria-hidden className="size-4" />}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-neutral-950 sm:text-base">Thanh toán</h2>
              <div className="flex items-center gap-1">
                <span className="truncate font-mono text-2xs text-neutral-600">{view.paymentRef}</span>
                <CopyButton
                  value={view.paymentRef}
                  className="focus-ring-tight grid size-6 shrink-0 place-items-center rounded text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950"
                  title="Sao chép mã giao dịch"
                  aria-label="Sao chép mã giao dịch"
                  idleIcon={<Copy className="size-3" />}
                  copiedIcon={<CheckCircle2 className="size-3 text-success-600" />}
                />
              </div>
            </div>
          </div>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-2xs font-bold ${
            isSuccess
              ? 'bg-success-100 text-success-800'
              : isFailed
              ? 'bg-red-100 text-red-800'
              : 'bg-amber-100 text-amber-800'
          }`}
        >
          {isSuccess && <CheckCircle2 aria-hidden className="size-3" />}
          {isPending && <Clock3 aria-hidden className="size-3" />}
          {view.statusLabel}
        </span>
      </div>

      {/* Chuyển khoản QR tự xác nhận (SePay) — gọn, QR trung tâm + 1 bảng 5 dòng ngang rõ ràng */}
      {showBankTransferQr && view.bankTransfer ? (
        <div className="mt-4 space-y-3">
          {/* QR & trạng thái chờ */}
          <div className="flex flex-col items-center rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 text-center">
            {view.bankTransfer.qrImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- ảnh QR động từ host tin cậy, không cần tối ưu ảnh
              <img
                src={view.bankTransfer.qrImageUrl}
                alt={`Mã QR chuyển khoản ${view.bankTransfer.amountLabel} với nội dung ${view.bankTransfer.transferContent}`}
                width={176}
                height={176}
                className="size-44 rounded-xl border border-neutral-200 bg-white p-2"
              />
            )}
            <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700" role="status">
              <span aria-hidden className="relative flex size-2">
                <span className="absolute inline-flex size-full rounded-full bg-amber-400 opacity-75 motion-safe:animate-ping" />
                <span className="relative inline-flex size-2 rounded-full bg-amber-500" />
              </span>
              Đang chờ nhận tiền{view.expiresLabel && isPending ? ` · Hạn ${view.expiresLabel}` : ''}
            </p>
          </div>

          {/* Thông tin chuyển khoản — mỗi dòng một hàng ngang không gãy chữ */}
          <dl className="divide-y divide-neutral-100 rounded-xl border border-neutral-200 bg-white px-3.5 text-xs">
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="shrink-0 text-neutral-600">Số tiền</dt>
              <dd className="flex items-center gap-1.5 font-bold tabular-nums text-base text-brand-600">
                <span>{view.bankTransfer.amountLabel}</span>
              </dd>
            </div>
            {([
              ['Ngân hàng', view.bankTransfer.bankCode, null, false],
              ['Số tài khoản', view.bankTransfer.accountNumber, view.bankTransfer.accountNumber, true],
              ...(view.bankTransfer.accountHolder ? [['Chủ tài khoản', view.bankTransfer.accountHolder, null, false]] : []),
              ['Nội dung CK', view.bankTransfer.transferContent, view.bankTransfer.transferContent, true],
            ] as Array<[string, string, string | null, boolean]>).map(([label, value, copy, mono]) => (
              <div key={label} className="flex items-center justify-between gap-3 py-2.5">
                <dt className="shrink-0 text-neutral-600">{label}</dt>
                <dd className="flex min-w-0 items-center justify-end gap-1.5 text-right">
                  <span className={`font-semibold text-neutral-950 ${mono ? 'break-all font-mono text-2xs sm:text-xs' : ''}`}>
                    {value}
                  </span>
                  {copy && (
                    <CopyButton
                      value={copy}
                      className="focus-ring-tight grid size-7 shrink-0 place-items-center rounded-md border border-neutral-200 bg-neutral-50 text-neutral-700 transition hover:bg-neutral-100 hover:text-neutral-950"
                      title={`Sao chép ${label.toLowerCase()}`}
                      aria-label={`Sao chép ${label.toLowerCase()}`}
                      idleIcon={<Copy className="size-3" />}
                      copiedIcon={<CheckCircle2 className="size-3 text-success-600" />}
                    />
                  )}
                </dd>
              </div>
            ))}
          </dl>

          <p className="text-center text-2xs leading-relaxed text-neutral-600">
            Chuyển đúng <strong>số tiền</strong> và <strong>nội dung</strong> — đơn tự xác nhận sau vài giây.
          </p>
        </div>
      ) : (
        /* Phương thức khác (COD, VNPay, hoặc đã thanh toán) */
        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5">
            <strong className="block text-sm font-semibold text-neutral-950">{view.providerLabel}</strong>
            <span className="text-2xs text-neutral-600">Phương thức: {view.methodLabel}</span>
            {view.customerMessage && (
              <p className="mt-2 text-xs leading-relaxed text-neutral-700">
                {view.customerMessage}
              </p>
            )}
          </div>

          {view.expiresLabel && isPending && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <Clock3 aria-hidden className="size-4 shrink-0 text-amber-700" />
              <span>Hoàn tất trước <strong>{view.expiresLabel}</strong> để giữ đơn.</span>
            </div>
          )}

          {isSuccess && justConfirmed && (
            <div className="animate-in fade-in flex min-h-64 flex-col items-center justify-center gap-2 rounded-xl border border-success-200 bg-success-50 p-4 text-center text-sm font-semibold text-success-800" role="status">
              <CheckCircle2 aria-hidden className="size-10 text-success-600" />
              <span>Đã nhận tiền, đơn đã được thanh toán.</span>
            </div>
          )}
          {isSuccess && !justConfirmed && (
            <div className="flex items-center gap-2 rounded-xl border border-success-200 bg-success-50 p-3 text-xs font-semibold text-success-800">
              <CheckCircle2 aria-hidden className="size-4 shrink-0 text-success-600" />
              <span>Đã thanh toán đủ.</span>
            </div>
          )}
        </div>
      )}

      {/* VNPay Actions */}
      {canRetryVnpay && (
        <a
          href={view.redirectUrl ?? undefined}
          className={buttonVariants({ variant: 'primary', size: 'lg', fullWidth: true, className: 'mt-4 rounded-xl px-4 text-sm font-bold' })}
        >
          <CreditCard aria-hidden className="size-4" />
          {view.statusCode === PAYMENT_STATUS.FAILED ? 'Thử thanh toán lại qua VNPay' : 'Thanh toán qua VNPay'}
        </a>
      )}
      {view.methodCode === PAYMENT_METHOD.VNPAY && !view.redirectUrl && (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
          Cổng VNPay hiện chưa sẵn sàng. Vui lòng liên hệ cửa hàng để được hỗ trợ.
        </p>
      )}

      {/* Failure Reason */}
      {view.failureReason && (
        <InlineAlert as="p" className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
          {view.failureReason}
        </InlineAlert>
      )}

      {/* Submitted Evidences */}
      {view.evidences.length > 0 && (
        <div className="mt-4 space-y-2 border-t border-neutral-100 pt-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-700">Bằng chứng đã gửi ({view.evidences.length})</h3>
          {view.evidences.map((evidence) => (
            <a
              key={evidence.id}
              href={evidence.fileUrl ?? undefined}
              target="_blank"
              rel="noreferrer"
              className="focus-ring-tight flex items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50/60 p-2.5 text-xs transition hover:border-neutral-300 hover:bg-neutral-50"
            >
              <span className="font-medium text-neutral-700">Ảnh gửi {evidence.submittedLabel}</span>
              <strong className="rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-2xs text-neutral-700">
                {evidence.statusLabel}
              </strong>
            </a>
          ))}
        </div>
      )}

      {/* Submit Evidence Form */}
      {canSubmit && (
        <div className="mt-4 border-t border-neutral-100 pt-4">
          <span className="block text-xs font-bold uppercase tracking-wider text-neutral-800">
            Tải lên bằng chứng chuyển khoản <span className="text-red-600">*</span>
          </span>
          <div className="mt-2">
            <label className="block text-xs font-semibold text-neutral-700">
              Chọn tệp ảnh
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={(event) => {
                  setFile(event.target.files?.[0]);
                  submit.reset();
                  resetPendingUpload();
                }}
                className="mt-1.5 block w-full cursor-pointer rounded-xl border border-neutral-200 bg-neutral-50 p-2 text-xs text-neutral-700 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-neutral-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-neutral-800"
              />
            </label>
          </div>
          <div className="mt-2.5">
            <Field label="Ghi chú thêm (không bắt buộc)" labelClassName="block text-xs font-semibold text-neutral-700">
              <Textarea
                value={note}
                onChange={(event) => {
                  setNote(event.target.value);
                  resetPendingUpload();
                }}
                rows={2}
                maxLength={1000}
                placeholder="Ví dụ: Đã chuyển khoản từ ngân hàng MB..."
                styled
                className="mt-1 min-h-14"
              />
            </Field>
          </div>
          {submit.isError && (
            <p role="alert" className="mt-2 text-xs font-semibold text-red-700">
              {paymentErrorMessage(submit.error)}
            </p>
          )}
          <Button
            variant="primary"
            fullWidth
            disabled={!file}
            loading={submit.isPending}
            leftIcon={<ImageUp aria-hidden />}
            onClick={() => submit.mutate()}
            className="mt-3 text-xs font-bold"
          >
            {submit.isPending ? 'Đang tải ảnh và gửi...' : 'Gửi xác nhận chuyển khoản'}
          </Button>
        </div>
      )}
    </section>
  );
}
