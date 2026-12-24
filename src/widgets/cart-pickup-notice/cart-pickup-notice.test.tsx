// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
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

import { writePreferredPickupBranchId } from '@/features/checkout';
import { CartPickupNotice } from './cart-pickup-notice';

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  vi.clearAllMocks();
});

const option = (branchId: string, name: string, selectable: boolean, stockLabel = 'Đủ hàng cho cả giỏ') => ({
  branchId,
  name,
  address: null,
  isDefault: false,
  selectable,
  availableQuantity: null,
  stockLabel,
});
const pickup = (options: ReturnType<typeof option>[]) => ({
  options,
  isPending: false,
  isPlaceholderData: false,
  isError: false,
  refetch: vi.fn(),
});
const lines = [{ variantId: 'v1', quantity: 4 }];

describe('CartPickupNotice', () => {
  it('warns when the preferred branch cannot cover the cart and names the branches that can', () => {
    writePreferredPickupBranchId('11');
    hook.value.mockReturnValue(
      pickup([option('11', 'Hà Nội', false, 'Chỉ còn 3, cần 4'), option('12', 'HCM', true)]),
    );
    render(<CartPickupNotice lines={lines} />);
    const text = screen.getByRole('status').textContent ?? '';
    expect(text).toContain('Hà Nội không đủ hàng');
    expect(text).toContain('Còn đủ ở: HCM');
  });

  it('says so when no branch can cover the whole cart', () => {
    hook.value.mockReturnValue(pickup([option('11', 'Hà Nội', false), option('12', 'HCM', false)]));
    render(<CartPickupNotice lines={lines} />);
    const text = screen.getByRole('status').textContent ?? '';
    expect(text).toContain('không chi nhánh nào đủ hàng');
    expect(text).toContain('đặt thành nhiều đơn');
  });

  it('renders nothing when the preferred branch is fine or none was chosen', () => {
    writePreferredPickupBranchId('12');
    hook.value.mockReturnValue(pickup([option('11', 'Hà Nội', false), option('12', 'HCM', true)]));
    const { container } = render(<CartPickupNotice lines={lines} />);
    expect(container.innerHTML).toBe('');
  });
});
