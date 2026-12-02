// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const hook = vi.hoisted(() => ({ value: vi.fn() }));
vi.mock('@/features/checkout', () => ({ useCheckoutPickupOptions: hook.value }));

import { ProductBranchStock } from './product-branch-stock';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const option = (branchId: string, name: string, selectable: boolean, stockLabel: string, isDefault = false) => ({
  branchId, name, address: null, isDefault, selectable, stockLabel,
});

describe('ProductBranchStock', () => {
  it('liệt kê chi nhánh kèm tồn; chi nhánh hết hàng bị đánh dấu disabled', () => {
    hook.value.mockReturnValue({
      options: [option('1', 'Hà Nội', true, 'Còn 9', true), option('2', 'Hưng Yên', false, 'Hết hàng')],
      isError: false,
    });
    render(<ProductBranchStock variantId="7" />);
    expect(screen.getByText('Còn 9')).toBeTruthy();
    expect(screen.getByText('Hết hàng').closest('li')?.getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByText('Hà Nội').closest('li')?.getAttribute('aria-disabled')).toBe('false');
    expect(hook.value).toHaveBeenCalledWith([{ variantId: '7', quantity: 1 }], true);
  });

  it('lỗi hoặc chưa có dữ liệu: không hiện gì để không làm hỏng trang sản phẩm', () => {
    hook.value.mockReturnValue({ options: [], isError: true });
    const view = render(<ProductBranchStock variantId="7" />);
    expect(view.container.innerHTML).toBe('');
  });
});
