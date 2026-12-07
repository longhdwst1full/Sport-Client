import type { PaymentDetailDto } from '@/generated/api/payments/payments.schemas';
import { vndMoney } from '@/shared/format/money';
import { formatDateTime } from '@/shared/format/date-time';
import { paymentEvidenceStatusLabels, paymentProviderLabels, paymentStatusLabels } from './order.constants';
import { paymentMethodLabels } from './order.mapper';
import { trustedBankQrUrl, trustedPaymentRedirectUrl } from './payment-redirect';
import { safeExternalHttpsUrl } from '@/shared/validation';

export interface PaymentEvidenceView {
  id: string;
  /** Null khi URL không phải https hợp lệ (FE-01) — UI không gắn link. */
  fileUrl: string | null;
  thumbnailUrl: string;
  statusCode: string;
  statusLabel: string;
  submittedLabel: string;
  reviewReason: string | null;
}

/** Chuyển khoản QR tự xác nhận (SePay): quét QR hoặc nhập tay đúng số tiền + nội dung thì đơn tự được xác nhận. */
export interface BankTransferView {
  bankCode: string;
  accountNumber: string;
  accountHolder: string | null;
  amountLabel: string;
  /** Nội dung BẮT BUỘC: sai nội dung thì hệ thống không tự khớp đơn. */
  transferContent: string;
  /** Null khi URL ảnh QR không phải host tin cậy: UI vẫn hiện tài khoản + nội dung để chuyển tay. */
  qrImageUrl: string | null;
}

export interface PaymentDetailView {
  id: string;
  paymentRef: string;
  /** Mã ổn định cho so sánh nghiệp vụ; nhãn chỉ để hiển thị. */
  statusCode: string;
  statusLabel: string;
  methodCode: string;
  methodLabel: string;
  expectedAmountLabel: string;
  /** Null khi phương thức không có hạn thanh toán (COD, tiền mặt tại quầy). */
  expiresLabel: string | null;
  failureReason: string | null;
  /** Mã nhà cung cấp ổn định (`INTERNAL_COD`, `VNPAY`, …) cho so sánh. */
  providerCode: string;
  providerLabel: string;
  customerMessage: string;
  redirectUrl: string | null;
  /** Null khi không dùng chuyển khoản QR (COD, VNPay, chuyển khoản thủ công, hoặc đã hết hạn). */
  bankTransfer: BankTransferView | null;
  version: string;
  evidences: PaymentEvidenceView[];
}

/** Nguồn duy nhất đọc tên trường của `PaymentDetailDto`. */
export function toPaymentDetailView(dto: PaymentDetailDto): PaymentDetailView {
  return {
    id: dto.id,
    paymentRef: dto.paymentRef,
    statusCode: dto.status,
    statusLabel: paymentStatusLabels[dto.status] ?? dto.status,
    methodCode: dto.method,
    methodLabel: paymentMethodLabels[dto.method] ?? dto.method,
    expectedAmountLabel: vndMoney.format(Number(dto.expectedAmount)),
    expiresLabel: dto.expiresAt ? formatDateTime(dto.expiresAt) : null,
    failureReason: dto.failureReason ?? null,
    providerCode: dto.instruction.provider,
    providerLabel: paymentProviderLabels[dto.instruction.provider] ?? dto.instruction.provider,
    customerMessage: dto.instruction.customerMessage,
    // URL không phải cổng VNPay https → null: nút thanh toán ẩn, UI báo cổng chưa sẵn sàng.
    redirectUrl: trustedPaymentRedirectUrl(dto.instruction.redirectUrl),
    bankTransfer: dto.instruction.bankTransfer
      ? {
        bankCode: dto.instruction.bankTransfer.bankCode,
        accountNumber: dto.instruction.bankTransfer.accountNumber,
        accountHolder: dto.instruction.bankTransfer.accountHolder ?? null,
        amountLabel: vndMoney.format(dto.instruction.bankTransfer.amount),
        transferContent: dto.instruction.bankTransfer.transferContent,
        qrImageUrl: trustedBankQrUrl(dto.instruction.bankTransfer.qrImageUrl),
      }
      : null,
    version: dto.version,
    evidences: dto.evidences.map((evidence) => ({
      id: evidence.id,
      fileUrl: safeExternalHttpsUrl(evidence.fileUrl),
      thumbnailUrl: evidence.thumbnailUrl,
      statusCode: evidence.status,
      statusLabel: paymentEvidenceStatusLabels[evidence.status] ?? evidence.status,
      submittedLabel: formatDateTime(evidence.createdAt),
      reviewReason: evidence.reviewReason ?? null,
    })),
  };
}
