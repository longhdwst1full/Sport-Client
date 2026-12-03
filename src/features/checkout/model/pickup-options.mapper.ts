import type { CheckoutPickupOptionDto, CheckoutPickupOptionsDto } from '@/generated/api/checkout/checkout.schemas';

/** Một chi nhánh trong bộ chọn nơi gửi hàng; `selectable = false` thì mờ và không bấm được. */
export interface PickupOptionView {
  branchId: string;
  name: string;
  address: string | null;
  isDefault: boolean;
  selectable: boolean;
  /** Số lượng còn tại chi nhánh khi hỏi 1 dòng biến thể (`null` khi hỏi nhiều dòng). */
  availableQuantity?: number | null;
  /** Dòng tồn hiển thị cho khách: "Còn 5", "Đủ hàng", "Hết hàng" hoặc dòng đang thiếu. */
  stockLabel: string;
}

function stockLabelOf(option: CheckoutPickupOptionDto): string {
  const [only] = option.lines;
  if (option.lines.length === 1 && only) {
    if (only.available <= 0) return 'Hết hàng';
    return option.sufficient ? `Còn ${only.available}` : `Chỉ còn ${only.available}, cần ${only.required}`;
  }
  if (option.sufficient) return 'Đủ hàng cho cả giỏ';
  const short = option.lines.find((line) => line.available < line.required);
  if (!short) return 'Không đủ hàng';
  return short.available <= 0 ? `Hết: ${short.name}` : `Thiếu: ${short.name} (còn ${short.available}, cần ${short.required})`;
}

/** DTO → view: sắp theo thứ tự API (mặc định đứng đầu); không sửa DTO của cache. */
export function toPickupOptionViews(dto: CheckoutPickupOptionsDto | undefined): PickupOptionView[] {
  return (dto?.options ?? []).map((option) => ({
    branchId: option.branchId,
    name: option.branchName,
    address: option.address ?? null,
    isDefault: option.isDefault,
    selectable: option.sufficient,
    availableQuantity: option.lines.length === 1 && option.lines[0] ? option.lines[0].available : null,
    stockLabel: stockLabelOf(option),
  }));
}
