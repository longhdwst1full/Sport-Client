import Image from 'next/image';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { CHECKOUT_POLICY_LABEL, POLICY_LINK_CLASS } from '../model/checkout-policy';
import { Button } from '@/foundation/components/buttons';
import { Checkbox } from '@/foundation/components/field-system';
import { Spinner } from '@/foundation/components/feedback';
import { DescriptionList, type DescriptionItem } from '@/foundation/components/structure';
import { FreeShippingProgress, useCartLinePricing, useFreeShippingThreshold, type CartItem } from '@/features/cart';
import type { CheckoutQuoteView } from '../model/checkout.mapper';
import { formatVnd } from '@/shared/format/money';
import { PRODUCT_PLACEHOLDER_IMAGE, STORE_POLICY_PAGES } from '@/shared/constants';

/** Nút đặt hàng (desktop + thanh dính mobile): bo lớn, chữ đậm, trạng thái khoá xám thay vì mờ. */
const SUBMIT_CLASS = 'rounded-2xl text-sm font-bold shadow-sm disabled:bg-neutral-300 disabled:text-neutral-600 disabled:opacity-100';

interface CheckoutOrderSummaryProps {
  items: CartItem[];
  localSubtotal: number;
  quote?: CheckoutQuoteView;
  busy: boolean;
  authLoaded: boolean;
  /** "Nhờ shop gửi" đang chọn: phí vận chuyển do shop báo và thu riêng, tổng chỉ gồm tiền hàng. */
  shopArranged?: boolean;
  /** Báo giá lỗi và chưa có số phí: không được khẳng định đơn miễn phí giao. */
  quoteError?: boolean;
  /** Đang gọi báo giá: hiện "Đang tính phí", không bao giờ hiện 0 ₫ tạm. */
  quoting?: boolean;
  /** Đang báo giá lại, `quote` là số cũ (vd. vừa đổi phương thức thanh toán): giữ số, làm mờ phí và tổng. */
  refreshing?: boolean;
  /** Nút đặt hàng chỉ có ở bước xác nhận; các bước trước điều hướng bằng nút trong từng bước. */
  showSubmit?: boolean;
  submitDisabled?: boolean;
  submitLabel?: string;
  /** Ô đồng ý điều khoản nằm ngay trên nút đặt hàng; việc chặn khi chưa tick vẫn do `usePlaceOrder` lo. */
  acceptedTerms?: boolean;
  setAcceptedTerms?: (value: boolean) => void;
  /** Mở modal đọc điều khoản (checkout có nội dung chính sách); không có thì link mở tab mới. */
  onOpenPolicies?: () => void;
}


export function CheckoutOrderSummary({
  items,
  localSubtotal,
  quote,
  busy,
  authLoaded,
  shopArranged = false,
  quoteError = false,
  quoting = false,
  refreshing = false,
  showSubmit = false,
  submitDisabled = false,
  submitLabel = 'Đặt hàng',
  acceptedTerms = false,
  setAcceptedTerms,
  onOpenPolicies,
}: CheckoutOrderSummaryProps) {
  const priceLine = useCartLinePricing();
  const freeShippingThreshold = useFreeShippingThreshold();
  // CONTRACT: hai trạng thái khác nhau cùng "chưa có số phí".
  // - SHOP_ARRANGED (`shippingFeePending`): báo giá QUOTED, shippingTotal = 0 nhưng KHÔNG miễn phí —
  //   hiện "Shop báo riêng" chứ không phải 0 ₫, và khách vẫn đặt được đơn.
  // - `requiresShippingConsultation`: Backend ẩn phí/tổng vì còn chờ nhân viên chốt cước.
  const consultationPending = Boolean(quote?.requiresShippingConsultation);
  const shippingPending = shopArranged || consultationPending || Boolean(quote?.shippingFeePending);
  const hasFinalTotal = !shippingPending && !quoting && Boolean(quote);
  // CONTRACT: đủ ngưỡng tiền hàng mới chỉ là điều kiện cần; miễn phí giao còn tuỳ khu vực và hàng không cồng kềnh
  // (do Backend quyết khi báo giá). Báo giá lỗi hoặc phí giao > 0 thì không được hiện "đạt mức miễn phí giao hàng".
  const thresholdReached = freeShippingThreshold > 0 && localSubtotal >= freeShippingThreshold;
  const freeZoneUnknown = thresholdReached && quoteError && !quote;
  const outsideFreeZone = thresholdReached && !quoteError && !quoting && (quote?.shippingTotalAmount ?? 0) > 0;
  const mobileTotalLabel = hasFinalTotal && quote ? quote.grandTotalLabel : formatVnd(localSubtotal);
  const submitIsDisabled = busy || !authLoaded || submitDisabled;
  const shippingRow: { value: ReactNode; className?: string } = shippingPending
    ? { value: 'Shop báo riêng', className: 'font-semibold text-amber-700' }
    : quoting || !quote
      ? {
          value: (
            <span className="inline-flex items-center gap-1">
              {quoting ? <><Spinner className="size-3.5 animate-spin" /> Đang tính phí...</> : 'Chưa tính'}
            </span>
          ),
          className: 'text-neutral-500',
        }
      : quote.shippingTotalAmount === 0
        ? { value: 'Miễn phí', className: 'font-semibold text-success-700' }
        : { value: quote.shippingTotalLabel };
  if (refreshing) shippingRow.className = `${shippingRow.className ?? ''} opacity-60`;
  const totalRow: DescriptionItem | null = shippingPending
    ? { label: 'Tiền hàng', value: formatVnd(localSubtotal) }
    : !quoting && quote
      ? { label: 'Khách thanh toán', value: quote.grandTotalLabel }
      : null;
  return (
    <aside>
      <div className="surface-card p-4 shadow-sm sm:p-6 lg:sticky lg:top-32">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-neutral-900">Đơn hàng ({items.length})</h2>
          <Link href="/cart" className="-my-2 inline-flex min-h-11 items-center px-2 text-xs font-bold text-neutral-900 hover:underline">Chỉnh sửa</Link>
        </div>
        <div className="mt-4 max-h-72 space-y-3 overflow-auto">
          {items.map((item) => {
            const line = priceLine(item);
            return (
            <div key={item.variantId} className="flex items-center gap-3">
              <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border bg-neutral-50">
                <Image src={item.imageUrl || PRODUCT_PLACEHOLDER_IMAGE} alt={item.name} fill sizes="48px" className="object-contain p-1" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-neutral-900">{item.name}</p>
                <p className="text-xs text-neutral-500">{item.sku} · ×{item.quantity}</p>
                {line.promo === 'split' && (
                  <p className="text-2xs font-semibold text-brand-700">
                    {line.flashQuantity} giá flash + {line.regularQuantity} giá gốc
                  </p>
                )}
                {line.promo === 'soldOut' && <p className="text-2xs font-semibold text-amber-700">Hết suất flash: tính giá gốc</p>}
              </div>
              <strong className={`shrink-0 text-xs ${line.promo === 'applied' || line.promo === 'split' ? 'text-brand-600' : ''}`}>
                {formatVnd(line.lineTotal)}
              </strong>
            </div>
            );
          })}
        </div>
        <div className="mt-5 space-y-3 border-t pt-4 text-sm">
          <DescriptionList
            layout="inline"
            labelClassName="text-neutral-700"
            valueClassName="font-normal text-neutral-900"
            items={[
              { label: 'Tạm tính tham khảo', value: formatVnd(localSubtotal) },
              { label: 'Phí giao', value: shippingRow.value, valueClassName: shippingRow.className },
            ]}
          />
          {totalRow && (
            <DescriptionList
              layout="inline"
              className="border-t pt-3 text-base font-bold"
              labelClassName="text-neutral-900"
              valueClassName={`font-bold text-neutral-900 ${refreshing ? 'opacity-60' : ''}`}
              items={[totalRow]}
            />
          )}
          {/* "Nhờ shop gửi"/chờ tư vấn: phí nằm ngoài hệ thống, ngưỡng miễn phí không áp dụng nên không nhắc. */}
          {!shippingPending && freeZoneUnknown && (
            <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">
              Hiện chưa kiểm tra được khu vực miễn phí do lỗi tính phí. Bạn thử tính lại phí giao hàng ở bước trên.
            </p>
          )}
          {!shippingPending && !freeZoneUnknown && outsideFreeZone && (
            <p className="rounded-xl bg-neutral-50 p-3 text-xs leading-5 text-neutral-700">
              Đơn đã đủ mức tiền hàng nhưng địa chỉ ngoài khu vực miễn phí giao hàng, nên được tính phí giao.
            </p>
          )}
          {!shippingPending && !freeZoneUnknown && !outsideFreeZone && (
            <FreeShippingProgress subtotal={localSubtotal} threshold={freeShippingThreshold} />
          )}
          {shippingPending && (
            <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">
              {consultationPending
                ? 'Shop sẽ liên hệ chốt cước gửi xe, sau đó bạn bấm kiểm tra lại phí.'
                : 'Phí vận chuyển shop báo và thu riêng khi gửi hàng, chưa gồm trong số tiền trên.'}
            </p>
          )}
        </div>
        {showSubmit && setAcceptedTerms && (
          <Checkbox
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            wrapperClassName="mt-5 rounded-2xl border border-neutral-200/60 bg-neutral-50 p-3"
            label={
              <span className="text-xs leading-relaxed">
                Đồng ý với{' '}
                <PolicyLink href={STORE_POLICY_PAGES.TERMS.href} onOpen={onOpenPolicies}>
                  {CHECKOUT_POLICY_LABEL.TERMS}
                </PolicyLink>{' '}
                và{' '}
                <PolicyLink href={STORE_POLICY_PAGES.RETURNS.href} onOpen={onOpenPolicies}>
                  {CHECKOUT_POLICY_LABEL.RETURNS}
                </PolicyLink>
                .
              </span>
            }
          />
        )}
        {showSubmit && (
          <Button type="submit" variant="primary" size="lg" fullWidth disabled={submitIsDisabled} loading={busy} leftIcon={<CheckCircle2 aria-hidden />} className={`mt-4 hidden lg:flex ${SUBMIT_CLASS}`}>
            {busy ? 'Đang xử lý...' : submitLabel}
          </Button>
        )}
      </div>

      {/* Mobile: thanh tổng + nút đặt hàng dính đáy để khách không phải cuộn xuống cuối form. */}
      {showSubmit && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_-12px_rgba(23,23,23,0.25)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <span className="block text-2xs font-semibold text-neutral-500">
                {hasFinalTotal ? 'Khách thanh toán' : shippingPending ? 'Tiền hàng (chưa gồm phí giao)' : 'Tạm tính (chưa gồm phí giao)'}
              </span>
              <strong className="block truncate text-lg font-bold text-neutral-900">{mobileTotalLabel}</strong>
              {setAcceptedTerms && !acceptedTerms && (
                <span className="block text-2xs font-semibold text-amber-700">Cần đồng ý điều khoản</span>
              )}
            </div>
            <Button type="submit" variant="primary" size="lg" disabled={submitIsDisabled} loading={busy} className={`shrink-0 px-5 ${SUBMIT_CLASS}`}>
              {busy ? 'Đang xử lý...' : submitLabel}
            </Button>
          </div>
        </div>
      )}
    </aside>
  );
}

/** Link chính sách trong nhãn ô đồng ý: mở modal (chặn bật/tắt ô vì nằm trong `<label>`) hoặc tab mới. */
function PolicyLink({ href, onOpen, children }: { href: string; onOpen?: () => void; children: ReactNode }) {
  if (!onOpen) {
    return (
      <Link href={href} target="_blank" className={POLICY_LINK_CLASS}>
        {children}
      </Link>
    );
  }
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      className={POLICY_LINK_CLASS}
      onClick={(event) => {
        event.preventDefault();
        onOpen();
      }}
    >
      {children}
    </button>
  );
}
