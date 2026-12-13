import { describe, expect, it } from 'vitest';
import type { ProductVariantOptionView } from './product.mapper';
import { pickVariantByOption, toVariantAxes } from './variant-options';

const variant = (id: string, color: string | null, size: string | null, sellable = true): ProductVariantOptionView => ({
  id,
  sku: `SKU-${id}`,
  name: `${color} ${size}`,
  color,
  size,
  priceAmount: 100_000,
  priceLabel: '100.000 ₫',
  sellable,
  inStock: sellable,
  availableQuantity: null,
  bundleComponents: [],
});

const shirts = [variant('1', 'Đen', 'M'), variant('2', 'Đen', 'L'), variant('3', 'Đỏ', 'L', false)];

describe('toVariantAxes', () => {
  it('tách Màu và Size khi mọi SKU đều nhập đủ', () => {
    expect(toVariantAxes(shirts)).toEqual([
      { key: 'color', label: 'Màu', values: ['Đen', 'Đỏ'] },
      { key: 'size', label: 'Size', values: ['M', 'L'] },
    ]);
  });

  it('chỉ một trục khi sản phẩm không có màu', () => {
    expect(toVariantAxes([variant('1', null, 'M'), variant('2', null, 'L')])).toEqual([
      { key: 'size', label: 'Size', values: ['M', 'L'] },
    ]);
  });

  it('nhập thiếu, trùng tổ hợp hoặc chưa nhập thì giữ danh sách phẳng', () => {
    expect(toVariantAxes([variant('1', 'Đen', 'M'), variant('2', null, 'L')])).toBeNull();
    expect(toVariantAxes([variant('1', 'Đen', 'M'), variant('2', 'Đen', 'M')])).toBeNull();
    expect(toVariantAxes([variant('1', null, null), variant('2', null, null)])).toBeNull();
  });
});

describe('pickVariantByOption', () => {
  it('giữ size đang chọn khi đổi màu; không có tổ hợp thì lấy SKU của màu đó', () => {
    expect(pickVariantByOption(shirts, shirts[1]!, 'color', 'Đỏ')).toMatchObject({ variant: { id: '3' }, keepsOtherAxis: true });
    expect(pickVariantByOption(shirts, shirts[0]!, 'color', 'Đỏ')).toMatchObject({ variant: { id: '3' }, keepsOtherAxis: false });
  });
});
