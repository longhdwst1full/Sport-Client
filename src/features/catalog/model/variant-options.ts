import type { ProductVariantOptionView } from './product.mapper';

export type VariantAxisKey = 'color' | 'size';

export interface VariantAxis {
  key: VariantAxisKey;
  label: string;
  values: string[];
}

const AXIS_LABEL: Record<VariantAxisKey, string> = { color: 'Màu', size: 'Size' };

/**
 * Trục chọn Màu/Size của một sản phẩm; `null` thì hiện danh sách phẳng theo tên biến thể.
 *
 * INVARIANT: chỉ tách trục khi mọi biến thể đều có giá trị ở trục đó và không hai biến thể nào trùng tổ
 * hợp — nhập thiếu hay trùng mà vẫn tách thì sẽ có SKU khách không bấm tới được.
 */
export function toVariantAxes(variants: readonly ProductVariantOptionView[]): VariantAxis[] | null {
  if (variants.length <= 1) return null;
  const keys: VariantAxisKey[] = [];
  for (const key of ['color', 'size'] as const) {
    const filled = variants.filter((variant) => variant[key]).length;
    if (filled === variants.length) keys.push(key);
    else if (filled > 0) return null;
  }
  if (keys.length === 0) return null;
  const combinations = new Set(variants.map((variant) => JSON.stringify(keys.map((key) => variant[key]))));
  if (combinations.size !== variants.length) return null;
  return keys.map((key) => ({
    key,
    label: AXIS_LABEL[key],
    values: [...new Set(variants.map((variant) => variant[key] as string))],
  }));
}

/**
 * Biến thể được chọn khi bấm một giá trị trên trục: giữ nguyên lựa chọn ở trục còn lại nếu có tổ hợp đó,
 * không thì lấy biến thể mua được đầu tiên mang giá trị vừa bấm.
 */
export function pickVariantByOption(
  variants: readonly ProductVariantOptionView[],
  current: ProductVariantOptionView,
  key: VariantAxisKey,
  value: string,
): { variant: ProductVariantOptionView; keepsOtherAxis: boolean } | undefined {
  const other: VariantAxisKey = key === 'color' ? 'size' : 'color';
  const candidates = variants.filter((variant) => variant[key] === value);
  const exact = candidates.find((variant) => variant[other] === current[other]);
  const variant = exact ?? candidates.find(({ sellable }) => sellable) ?? candidates[0];
  return variant && { variant, keepsOtherAxis: Boolean(exact) };
}
