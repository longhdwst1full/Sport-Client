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
  onPaymentChanged: () => Promise<void>;
}) {
  const {
    isLoading,
    isError,
    error,
    view,
    canSubmit,
    awaitingAutoConfirm,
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
      <Card as="section" aria-label="Đang tải thông tin thanh toán" className="surface-card p-6 shadow-card">
        <div className="flex items-start justify-between gap-3">
          <SkeletonText lines={2} className="w-40" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <Skeleton className="mt-5 h-24 w-full rounded-2xl" />
        <Skeleton className="mt-4 h-12 w-full rounded-2xl" />
      </Card>
    );
  }
  if (isError || !view) {
    return (
      <ErrorState
        as="section"
        className="rounded-3xl border border-red-200 bg-red-50/80 p-6 text-sm text-red-800 shadow-sm"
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

  return (
    <section className="surface-card p-6 shadow-card transition-shadow hover:shadow-card-hover">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-900">
            <CreditCard aria-hidden className="size-3.5" /> Thông tin thanh toán
          </span>
          <div className="mt-1 flex items-center gap-2">
            <span className="break-all font-mono text-xs font-semibold text-neutral-900">{view.paymentRef}</span>
            <CopyButton
              value={view.paymentRef}
              className="grid size-9 place-items-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-700 focus-ring-tight"
              title="Sao chép mã giao dịch"
              aria-label="Sao chép mã giao dịch"
              idleIcon={<CreditCard className="size-3.5" />}
              copiedIcon={<CheckCircle2 className="size-3.5 text-success-600" />}
            />
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
            isSuccess
              ? 'bg-success-100 text-success-800'
              : isFailed
              ? 'bg-red-100 text-red-800'
              : 'bg-amber-100 text-amber-800'
          }`}
        >
          {isSuccess && <CheckCircle2 className="size-3.5" />}
          {isPending && <Clock3 className="size-3.5" />}
          {view.statusLabel}
        </span>
      </div>

      {/* Main Payment Details Box */}
      <div className="mt-5 rounded-2xl border border-neutral-200/90 bg-gradient-to-br from-neutral-50 via-white to-neutral-50 p-4 sm:p-5 shadow-sm">
        <div className="flex items-center gap-2.5 text-neutral-900">
          <div className="grid size-8 place-items-center rounded-xl bg-white text-neutral-700 shadow-sm ring-1 ring-neutral-200">
            {view.methodCode === PAYMENT_METHOD.COD ? <Banknote className="size-4" /> : <CreditCard className="size-4" />}
          </div>
          <div>
            <strong className="block text-sm font-bold text-neutral-900">{view.providerLabel}</strong>
            <span className="text-2xs text-neutral-500">Phương thức: {view.methodLabel}</span>
          </div>
        </div>

        {view.customerMessage && !(awaitingAutoConfirm && view.bankTransfer) && (
          <p className="mt-3 text-xs leading-relaxed text-neutral-600 bg-white/80 rounded-xl p-3 border border-neutral-100">
            {view.customerMessage}
          </p>
        )}
      </div>

      {/* Expiry Notice */}
      {view.expiresLabel && isPending && (
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200/80 p-3 text-xs font-medium text-amber-800">
          <Clock3 className="size-4 shrink-0 text-amber-600" />
          <span>Vui lòng hoàn tất trước <strong>{view.expiresLabel}</strong> để tránh đơn bị tự động hủy.</span>
        </div>
      )}

      {/* Success Notification */}
      {isSuccess && (
        <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-success-50 border border-success-200/80 p-3.5 text-sm font-bold text-success-800">
          <CheckCircle2 className="size-5 shrink-0 text-success-600" />
          <span>Đã xác nhận thanh toán đủ tiền thành công.</span>
        </div>
      )}

      {/* Chuyển khoản QR tự xác nhận (SePay): thông tin chuyển khoản bên trái, mã QR bên phải (sm+);
          cột phải hẹp (lg aside) hoặc mobile thì QR lên trên, thông tin xuống dưới. */}
      {awaitingAutoConfirm && view.bankTransfer && (
        <div className="mt-4 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start lg:flex-col">
            {/* Thông tin chuyển khoản — bên trái */}
            <dl className="order-2 flex-1 divide-y divide-neutral-100 sm:order-1 lg:order-2">
              <div className="flex items-center justify-between gap-2 pb-2.5">
                <dt className="text-2xs font-bold uppercase tracking-wider text-neutral-500">Số tiền</dt>
                <dd className="text-lg font-extrabold tabular-nums text-neutral-950">{view.bankTransfer.amountLabel}</dd>
              </div>
              {([
                ['Ngân hàng', view.bankTransfer.bankCode, null, false],
                ['Số tài khoản', view.bankTransfer.accountNumber, view.bankTransfer.accountNumber, true],
                ...(view.bankTransfer.accountHolder ? [['Chủ tài khoản', view.bankTransfer.accountHolder, null, false]] : []),
                ['Nội dung chuyển khoản', view.bankTransfer.transferContent, view.bankTransfer.transferContent, true],
              ] as Array<[string, string, string | null, boolean]>).map(([label, value, copy, mono]) => (
                <div key={label} className="py-2.5">
                  <dt className="text-2xs text-neutral-500">{label}</dt>
                  <dd className="mt-0.5 flex items-center justify-between gap-2">
                    <span className={`min-w-0 break-words font-semibold text-neutral-900 ${mono ? 'font-mono text-sm tracking-wide' : 'text-sm'}`}>
                      {value}
                    </span>
                    {copy && (
                      <CopyButton
                        value={copy}
                        className="grid size-8 shrink-0 place-items-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-700 focus-ring-tight"
                        title={`Sao chép ${label.toLowerCase()}`}
                        aria-label={`Sao chép ${label.toLowerCase()}`}
                        idleIcon={<Copy className="size-3.5" />}
                        copiedIcon={<CheckCircle2 className="size-3.5 text-success-600" />}
                      />
                    )}
                  </dd>
                </div>
              ))}
            </dl>

            {/* Mã QR — bên phải */}
            <div className="order-1 flex shrink-0 flex-col items-center rounded-2xl bg-neutral-50 p-4 text-center sm:order-2 sm:w-44 lg:order-1 lg:w-full">
              <p className="text-2xs font-bold uppercase tracking-wider text-neutral-500">Quét mã để trả</p>
              {view.bankTransfer.qrImageUrl && (
                // eslint-disable-next-line @next/next/no-img-element -- ảnh QR động từ host tin cậy, không cần tối ưu ảnh
                <img
                  src={view.bankTransfer.qrImageUrl}
                  alt={`Mã QR chuyển khoản ${view.bankTransfer.amountLabel} với nội dung ${view.bankTransfer.transferContent}`}
                  width={176}
                  height={176}
                  className="mt-2.5 size-40 rounded-xl bg-white p-2 ring-1 ring-neutral-200"
                />
              )}
              <p className="mt-2.5 inline-flex items-center gap-1.5 text-2xs font-medium text-neutral-500" role="status">
                <span aria-hidden className="relative flex size-2">
                  <span className="absolute inline-flex size-full rounded-full bg-amber-400 opacity-75 motion-safe:animate-ping" />
                  <span className="relative inline-flex size-2 rounded-full bg-amber-500" />
                </span>
                Đang chờ báo tiền về
              </p>
            </div>
          </div>

          <p className="border-t border-amber-200/80 bg-amber-50 px-4 py-3 text-2xs leading-5 text-amber-800">
            Chuyển <strong>đúng số tiền</strong> và <strong>đúng nội dung</strong> để đơn được xác nhận tự động trong vài
            giây. Trang tự cập nhật, bạn không cần gửi ảnh chuyển khoản.
          </p>
        </div>
      )}

      {/* VNPay Actions */}
      {canRetryVnpay && (
        <a
          href={view.redirectUrl ?? undefined}
          className={buttonVariants({ variant: 'primary', size: 'lg', fullWidth: true, className: 'mt-5 rounded-2xl px-5 text-sm font-bold shadow-glow' })}
        >
          <CreditCard className="size-4.5" />
          {view.statusCode === PAYMENT_STATUS.FAILED ? 'Thử thanh toán lại qua VNPay' : 'Thanh toán qua cổng VNPay'}
        </a>
      )}
      {view.methodCode === PAYMENT_METHOD.VNPAY && !view.redirectUrl && (
        <p className="mt-4 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs leading-5 text-amber-800">
          Cổng VNPay hiện chưa sẵn sàng. Vui lòng liên hệ cửa hàng để được hỗ trợ phương thức khác.
        </p>
      )}

      {/* Failure Reason */}
      {view.failureReason && (
        <InlineAlert as="p" className="mt-3 rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-medium text-red-800">
          {view.failureReason}
        </InlineAlert>
      )}

      {/* Submitted Evidences */}
      {view.evidences.length > 0 && (
        <div className="mt-5 space-y-2.5 border-t border-neutral-100 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-700">Bằng chứng đã gửi ({view.evidences.length})</h3>
          {view.evidences.map((evidence) => (
            <a
              key={evidence.id}
              href={evidence.fileUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-xl border border-neutral-200/80 bg-neutral-50/50 p-3 text-xs transition hover:border-neutral-300 hover:bg-neutral-50 focus-ring-tight"
            >
              <span className="font-medium text-neutral-700">Ảnh gửi {evidence.submittedLabel}</span>
              <strong className="rounded-md bg-white px-2 py-0.5 border border-neutral-200 text-neutral-700 text-2xs">
                {evidence.statusLabel}
              </strong>
            </a>
          ))}
        </div>
      )}

      {/* Submit Evidence Form */}
      {canSubmit && (
        <div className="mt-5 border-t border-neutral-100 pt-5">
          <span className="block text-xs font-bold uppercase tracking-wider text-neutral-800">
            Tải lên bằng chứng chuyển khoản <span className="text-red-600">*</span>
          </span>
          <div className="mt-2.5">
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
                className="mt-1.5 block w-full cursor-pointer rounded-xl border border-neutral-200 bg-neutral-50 p-2.5 text-xs text-neutral-700 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-neutral-900 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white hover:file:bg-neutral-800"
              />
            </label>
          </div>
          <div className="mt-3">
            <Field label="Ghi chú thêm (không bắt buộc)" labelClassName="block text-xs font-semibold text-neutral-700">
              <Textarea
                value={note}
                onChange={(event) => {
                  setNote(event.target.value);
                  resetPendingUpload();
                }}
                rows={2}
                maxLength={1000}
                placeholder="Ví dụ: Đã chuyển khoản từ ngân hàng MB qua số..."
                styled
                className="mt-1.5 min-h-16"
              />
            </Field>
          </div>
          {submit.isError && (
            <p role="alert" className="mt-2.5 text-xs font-semibold text-red-700">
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
            className="mt-4 text-xs font-bold shadow-sm"
          >
            {submit.isPending ? 'Đang tải ảnh và gửi...' : 'Gửi xác nhận chuyển khoản'}
          </Button>
        </div>
      )}
    </section>
  );
}
