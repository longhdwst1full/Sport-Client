// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const hook = vi.hoisted(() => ({ value: vi.fn() }));
vi.mock('@/features/checkout', async () => {
  const pref = await vi.importActual<typeof import('@/features/checkout/model/preferred-pickup-branch')>(
    '@/features/checkout/model/preferred-pickup-branch',
  );
  return {
    useCheckoutPickupOptions: hook.value,
    readPreferredPickupBranchId: pref.readPreferredPickupBranchId,
    writePreferredPickupBranchId: pref.writePreferredPickupBranchId,
  };
});

import { readPreferredPickupBranchId } from '@/features/checkout';
import { ProductBranchStock } from './product-branch-stock';

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  vi.clearAllMocks();
});

const option = (
  branchId: string,
  name: string,
  selectable: boolean,
  availableQuantity: number,
  isDefault = false,
) => ({
  branchId,
  name,
  address: `Địa chỉ ${name}`,
  isDefault,
  selectable,
  availableQuantity,
  stockLabel: selectable ? `Còn ${availableQuantity}` : 'Hết hàng',
});

describe('ProductBranchStock', () => {
  it('chỉ hiển thị chi nhánh còn hàng, ẩn chi nhánh hết hàng và ẩn số tồn lặp ở từng thẻ', () => {
    const onBranchStockChange = vi.fn();
    hook.value.mockReturnValue({
      options: [option('1', 'Hà Nội', true, 17, true), option('2', 'Hưng Yên', false, 0)],
      isPlaceholderData: false,
      isError: false,
    });
    render(<ProductBranchStock variantId="7" onBranchStockChange={onBranchStockChange} />);

    expect(screen.getByRole('radio', { name: /Hà Nội/ }).getAttribute('aria-checked')).toBe('true');
    expect(screen.queryByRole('radio', { name: /Hưng Yên/ })).toBeNull();
    expect(screen.queryByText(/Còn 17|Hết hàng/)).toBeNull();
    expect(onBranchStockChange).toHaveBeenCalledWith(17);
    expect(hook.value).toHaveBeenCalledWith([{ variantId: '7', quantity: 1 }], true);
  });

  it('bấm chọn chi nhánh còn hàng cập nhật sessionStorage, callback và số tồn chi nhánh đó', () => {
    const onSelectBranch = vi.fn();
    const onBranchStockChange = vi.fn();
    hook.value.mockReturnValue({
      options: [
        option('11', 'Chi nhánh Hà Nội', true, 17, true),
        option('12', 'Chi nhánh Hồ Chí Minh', true, 18, false),
      ],
      isPlaceholderData: false,
      isError: false,
    });

    render(
      <ProductBranchStock
        variantId="7"
        onSelectBranch={onSelectBranch}
        onBranchStockChange={onBranchStockChange}
      />,
    );

    const hanoiRadio = screen.getByRole('radio', { name: /Chi nhánh Hà Nội/ });
    const hcmRadio = screen.getByRole('radio', { name: /Chi nhánh Hồ Chí Minh/ });

    expect(hanoiRadio.getAttribute('aria-checked')).toBe('true');
    expect(hcmRadio.getAttribute('aria-checked')).toBe('false');
    expect(onBranchStockChange).toHaveBeenLastCalledWith(17);

    fireEvent.click(hcmRadio);
    expect(onSelectBranch).toHaveBeenCalledWith('12');
    expect(onBranchStockChange).toHaveBeenLastCalledWith(18);
    expect(readPreferredPickupBranchId()).toBe('12');
    expect(hcmRadio.getAttribute('aria-checked')).toBe('true');
    expect(hanoiRadio.getAttribute('aria-checked')).toBe('false');
  });

  it('ẩn hoàn toàn khi lỗi hoặc tất cả chi nhánh đều hết hàng', () => {
    hook.value.mockReturnValue({ options: [], isPlaceholderData: false, isError: true });
    expect(render(<ProductBranchStock variantId="7" />).container.innerHTML).toBe('');

    hook.value.mockReturnValue({
      options: [option('1', 'Hà Nội', false, 0, true)],
      isPlaceholderData: false,
      isError: false,
    });
    expect(render(<ProductBranchStock variantId="7" />).container.innerHTML).toBe('');
  });
});
