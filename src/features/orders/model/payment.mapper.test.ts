import { describe, expect, it } from 'vitest';
import type { PaymentDetailDto } from '@/generated/api/payments/payments.schemas';
import { toPaymentDetailView } from './payment.mapper';

function dto(instruction: Partial<PaymentDetailDto['instruction']> = {}): PaymentDetailDto {
  return {
    id: '1',
    orderId: '2',
    orderNo: 'ORD-20261126-00000012',
    orderStatus: 'PENDING_CONFIRMATION',
    paymentRef: 'PAY-ORD-20261126-00000012',
    method: 'BANK_TRANSFER',
    status: 'PENDING',
    expectedAmount: '1490000.00',
    receivedAmount: '0.00',
    currencyCode: 'VND',
    version: '1',
    evidences: [],
    instruction: { method: 'BANK_TRANSFER', provider: 'SEPAY', reference: 'PAY-1', customerMessage: 'Quét mã QR', ...instruction },
  } as PaymentDetailDto;
}

describe('toPaymentDetailView — chuyển khoản QR (SePay)', () => {
  const bankTransfer = {
    bankCode: 'MBBank',
    accountNumber: '0123456789',
    amount: 1490000,
    transferContent: 'DCTD2026112600000012',
    qrImageUrl: 'https://qr.sepay.vn/img?acc=0123456789&bank=MBBank&amount=1490000&des=DCTD2026112600000012',
  };

  it('map tài khoản, số tiền, nội dung và QR', () => {
    const view = toPaymentDetailView(dto({ bankTransfer: { ...bankTransfer, accountHolder: 'CONG TY A' } }));
    expect(view.providerLabel).toBe('Chuyển khoản QR (tự xác nhận)');
    expect(view.bankTransfer).toMatchObject({
      bankCode: 'MBBank',
      accountNumber: '0123456789',
      accountHolder: 'CONG TY A',
      transferContent: 'DCTD2026112600000012',
      qrImageUrl: bankTransfer.qrImageUrl,
    });
    expect(view.bankTransfer?.amountLabel).toContain('1.490.000');
  });

  // SECURITY: QR từ host lạ không được nhúng; vẫn giữ tài khoản + nội dung để khách chuyển tay.
  it('bỏ ảnh QR không thuộc host SePay nhưng giữ thông tin chuyển khoản', () => {
    const view = toPaymentDetailView(dto({ bankTransfer: { ...bankTransfer, qrImageUrl: 'https://evil.example/qr.png' } }));
    expect(view.bankTransfer?.qrImageUrl).toBeNull();
    expect(view.bankTransfer?.transferContent).toBe('DCTD2026112600000012');
  });

  it('chuyển khoản thủ công/COD không có bankTransfer', () => {
    expect(toPaymentDetailView(dto()).bankTransfer).toBeNull();
  });
});
