'use client';

import Link from 'next/link';
import { Phone, RotateCcw, ShieldCheck } from 'lucide-react';
import { Card } from '@/foundation/components/structure';
import { useGetAccountReturnEligibility } from '@/generated/api/returns/returns';
import { STORE_CONTACT } from '@/shared/constants/store';
import { formatDate } from '@/shared/format/date-time';
import { RETURN_FIELD_LABELS, returnEligibilityReasonLabels } from '../model/return.constants';

/**
 * Khối "Đổi trả" trong chi tiết đơn của khách đã đăng nhập.
 *
 * D55: khách vãng lai không tự tạo phiếu — hiện hướng dẫn gọi hotline thay vì nút. Đơn chưa giao
 * thì ẩn hẳn khối để trang đơn không thêm một ô vô nghĩa.
 */
export function OrderReturnCta({ orderNo, authenticated, returnable = true }: { orderNo: string; authenticated: boolean; returnable?: boolean }) {
  const eligibility = useGetAccountReturnEligibility(orderNo, { query: { enabled: authenticated, retry: false } });
  if (!authenticated) {
    // Đơn chưa giao (hoặc đã huỷ) thì không có gì để đổi trả: ẩn khối thay vì hiện hướng dẫn vô nghĩa.
    if (!returnable) return null;
    return (
      <Card as="section" className="surface-card p-6 shadow-card">
        <div className="flex items-center gap-2.5">
          <div className="grid size-8 place-items-center rounded-xl bg-neutral-100 text-neutral-900">
            <RotateCcw className="size-4" />
          </div>
          <h2 className="text-sm font-bold text-neutral-900">Chính sách đổi trả</h2>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-neutral-600">
          Đơn đặt không cần tài khoản chưa thể tự tạo yêu cầu đổi trả trên website. Vui lòng gọi hotline, báo mã đơn{' '}
          <strong className="text-neutral-900">{orderNo}</strong> để được hỗ trợ.
        </p>
        <a
          href={`tel:${STORE_CONTACT.primaryHotlineRaw}`}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-neutral-800"
        >
          <Phone className="size-3.5" /> Gọi {STORE_CONTACT.primaryHotline}
        </a>
      </Card>
    );
  }
  const data = eligibility.data;
  if (!data || data.reason === 'ORDER_NOT_RETURNABLE' || (!data.eligible && !data.openReturnNo)) return null;

  return (
    <Card as="section" className="surface-card p-6 shadow-card transition-shadow hover:shadow-card-hover">
      <div className="flex items-center gap-2.5">
        <div className="grid size-8 place-items-center rounded-xl bg-neutral-100 text-neutral-900">
          <RotateCcw className="size-4" />
        </div>
        <h2 className="text-sm font-bold text-neutral-900">Chính sách đổi trả</h2>
      </div>
      {data.returnDeadline && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-neutral-50 p-2.5 text-xs text-neutral-600 border border-neutral-100">
          <ShieldCheck className="size-4 text-neutral-900 shrink-0" />
          <span>{RETURN_FIELD_LABELS.deadline}: <strong className="text-neutral-900">{formatDate(data.returnDeadline)}</strong></span>
        </div>
      )}
      {data.eligible ? (
        <Link
          href={`/orders/${encodeURIComponent(orderNo)}/return`}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-neutral-800"
        >
          <RotateCcw className="size-3.5" /> Tạo yêu cầu đổi trả
        </Link>
      ) : (
        <div className="mt-3 text-xs leading-relaxed text-neutral-600 bg-neutral-50 rounded-xl p-3 border border-neutral-100">
          {data.reason && returnEligibilityReasonLabels[data.reason]}
          {data.openReturnNo && (
            <Link
              href={`/returns/${encodeURIComponent(data.openReturnNo)}`}
              className="mt-2 inline-flex items-center gap-1 font-bold text-neutral-900 hover:underline"
            >
              Xem chi tiết yêu cầu {data.openReturnNo} →
            </Link>
          )}
        </div>
      )}
    </Card>
  );
}
