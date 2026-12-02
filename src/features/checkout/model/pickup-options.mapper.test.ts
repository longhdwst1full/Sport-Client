import { describe, expect, it } from 'vitest';
import type { CheckoutPickupOptionsDto } from '@/generated/api/checkout/checkout.schemas';
import { toPickupOptionViews } from './pickup-options.mapper';

const line = (available: number, required = 2, name = 'Vợt A') => ({ productVariantId: '7', sku: 'V-1', name, required, available });

describe('toPickupOptionViews', () => {
  it('một dòng: hiện số còn; thiếu thì ghi cần bao nhiêu; hết thì "Hết hàng"', () => {
    const dto: CheckoutPickupOptionsDto = {
      options: [
        { branchId: '1', branchName: 'Hà Nội', address: 'Số 1', isDefault: true, sufficient: true, lines: [line(9)] },
        { branchId: '2', branchName: 'Hưng Yên', address: null, isDefault: false, sufficient: false, lines: [line(1)] },
        { branchId: '3', branchName: 'Bắc Ninh', address: null, isDefault: false, sufficient: false, lines: [line(0)] },
      ],
    };
    expect(toPickupOptionViews(dto).map((view) => [view.branchId, view.selectable, view.stockLabel])).toEqual([
      ['1', true, 'Còn 9'],
      ['2', false, 'Chỉ còn 1, cần 2'],
      ['3', false, 'Hết hàng'],
    ]);
  });

  it('nhiều dòng: đủ thì "Đủ hàng cho cả giỏ", thiếu thì nêu dòng đang thiếu', () => {
    const dto: CheckoutPickupOptionsDto = {
      options: [
        { branchId: '1', branchName: 'Hà Nội', address: null, isDefault: true, sufficient: true, lines: [line(9), line(5, 1, 'Giày B')] },
        { branchId: '2', branchName: 'Hưng Yên', address: null, isDefault: false, sufficient: false, lines: [line(9), line(0, 1, 'Giày B')] },
      ],
    };
    expect(toPickupOptionViews(dto).map((view) => view.stockLabel)).toEqual(['Đủ hàng cho cả giỏ', 'Hết: Giày B']);
  });

  it('chưa có dữ liệu: danh sách rỗng', () => {
    expect(toPickupOptionViews(undefined)).toEqual([]);
  });
});
