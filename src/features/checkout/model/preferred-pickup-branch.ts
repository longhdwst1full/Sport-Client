import { createBrowserStore } from '@/core/storage';

const BRANCH_ID_PATTERN = /^[1-9][0-9]*$/;

/** Kiểm tra và chuẩn hoá mã chi nhánh dương; giá trị sai định dạng trả `null`. */
export function parsePickupBranchId(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return BRANCH_ID_PATTERN.test(trimmed) ? trimmed : null;
}

const preferredPickupBranchStore = createBrowserStore<string>('dctd-storefront-pickup-branch-v1', {
  area: 'session',
  parse: (raw) => (typeof raw === 'string' ? parsePickupBranchId(raw) ?? undefined : undefined),
});

/** Đọc chi nhánh lấy hàng khách vừa chọn trong tab hiện tại (trả `null` trên server hoặc khi chưa chọn). */
export function readPreferredPickupBranchId(): string | null {
  return preferredPickupBranchStore.read() ?? null;
}

/** Lưu hoặc xoá chi nhánh lấy hàng khách ưu tiên trong `sessionStorage`. */
export function writePreferredPickupBranchId(branchId: string | null): void {
  const validId = parsePickupBranchId(branchId);
  if (!validId) {
    preferredPickupBranchStore.clear();
    return;
  }
  preferredPickupBranchStore.write(validId);
}
