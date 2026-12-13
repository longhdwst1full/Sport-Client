'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Truck } from 'lucide-react';
import { DivisionSelect, fetchVietnamDistricts, fetchVietnamProvinces } from '@/features/address';
import { useShippingEstimate } from '@/features/checkout';

/**
 * Ước tính phí và thời gian giao theo tỉnh/quận ngay trên trang sản phẩm (không tạo đơn, không ghi gì).
 * CONTRACT: kết quả chỉ là ước tính; phí thật chốt theo địa chỉ đầy đủ ở bước đặt hàng.
 */
export function ProductShippingEstimate({
  variantId,
  quantity,
  pickupBranchId,
}: {
  variantId: string;
  quantity: number;
  pickupBranchId?: string | null;
}) {
  const [provinceCode, setProvinceCode] = useState<string | null>(null);
  const [districtCode, setDistrictCode] = useState<string | null>(null);
  const provinces = useQuery({ queryKey: ['shipping-areas', 'provinces'], queryFn: fetchVietnamProvinces, staleTime: Infinity });
  const districts = useQuery({
    queryKey: ['shipping-areas', 'districts', provinceCode],
    queryFn: () => fetchVietnamDistricts(provinceCode ?? ''),
    enabled: Boolean(provinceCode),
    staleTime: Infinity,
  });
  const estimate = useShippingEstimate({ variantId, quantity, provinceCode, districtCode, pickupBranchId });

  return (
    <section aria-label="Ước tính phí giao hàng" className="rounded-2xl border border-neutral-200/80 bg-white p-4">
      <h3 className="flex items-center gap-2 text-sm font-bold text-neutral-900">
        <Truck aria-hidden className="size-4" /> Ước tính phí giao hàng
      </h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <DivisionSelect
          label="Tỉnh/thành"
          required={false}
          value={provinceCode}
          onChange={(code) => {
            setProvinceCode(code);
            setDistrictCode(null);
          }}
          disabled={false}
          isLoading={provinces.isPending}
          emptyOptionLabel="Chọn tỉnh/thành"
          options={provinces.data ?? []}
          error={provinces.isError ? 'Không tải được danh sách tỉnh/thành.' : undefined}
          onRetry={() => void provinces.refetch()}
        />
        <DivisionSelect
          label="Quận/huyện"
          required={false}
          value={districtCode}
          onChange={setDistrictCode}
          disabled={!provinceCode}
          isLoading={districts.isFetching}
          emptyOptionLabel="Chọn quận/huyện (tuỳ chọn)"
          options={districts.data ?? []}
          error={districts.isError ? 'Không tải được danh sách quận/huyện.' : undefined}
          onRetry={() => void districts.refetch()}
        />
      </div>
      <div role="status" aria-live="polite" className="mt-3 text-xs leading-relaxed text-neutral-700">
        {!provinceCode ? (
          <span className="text-neutral-500">Chọn tỉnh/thành để xem phí và thời gian giao dự kiến.</span>
        ) : estimate.status === 'loading' ? (
          <span className="text-neutral-500">Đang tính phí giao…</span>
        ) : estimate.status === 'error' ? (
          <span className="text-neutral-500">Chưa ước tính được lúc này. Phí giao được báo theo địa chỉ ở bước đặt hàng.</span>
        ) : (
          <>
            <strong className="text-neutral-900">{estimate.summary}</strong>
            {estimate.eta && <span> · {estimate.eta}</span>}
          </>
        )}
      </div>
    </section>
  );
}
