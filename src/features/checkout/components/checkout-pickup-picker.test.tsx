// @vitest-environment jsdom
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { PickupOptionView } from '../model/pickup-options.mapper';
import { CheckoutPickupPicker } from './checkout-pickup-picker';

(globalThis as unknown as { React: typeof React }).React = React;

afterEach(cleanup);

const branch = (
  branchId: string,
  name: string,
  selectable: boolean,
  isDefault = false,
  stockLabel = selectable ? 'Còn 17' : 'Hết hàng',
): PickupOptionView => ({
  branchId,
  name,
  address: `Địa chỉ ${name}`,
  isDefault,
  selectable,
  stockLabel,
});

describe('CheckoutPickupPicker', () => {
  it('chỉ hiện chi nhánh còn hàng, ẩn chi nhánh hết hàng và ẩn nhãn số tồn', () => {
    render(
      <CheckoutPickupPicker
        options={[
          branch('11', 'Chi nhánh Hà Nội', true, true, 'Còn 17'),
          branch('12', 'Chi nhánh Hồ Chí Minh', true, false, 'Còn 18'),
          branch('13', 'Chi nhánh Đà Nẵng', false, false, 'Hết hàng'),
        ]}
        selectedBranchId={undefined}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.getByRole('radio', { name: /Chi nhánh Hà Nội/ }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: /Chi nhánh Hồ Chí Minh/ }).getAttribute('aria-checked')).toBe('false');
    expect(screen.queryByRole('radio', { name: /Đà Nẵng/ })).toBeNull();
    expect(screen.queryByText(/Còn 17|Còn 18|Hết hàng/)).toBeNull();
  });

  it('ẩn toàn bộ khối khi không có chi nhánh nào còn hàng hoặc chỉ cấu hình 1 chi nhánh', () => {
    const noStock = render(
      <CheckoutPickupPicker
        options={[
          branch('11', 'Chi nhánh Hà Nội', false, true),
          branch('12', 'Chi nhánh Hồ Chí Minh', false, false),
        ]}
        selectedBranchId={undefined}
        onSelect={vi.fn()}
      />,
    );
    expect(noStock.container.innerHTML).toBe('');

    const singleShop = render(
      <CheckoutPickupPicker
        options={[branch('11', 'Chi nhánh Hà Nội', true, true)]}
        selectedBranchId={undefined}
        onSelect={vi.fn()}
      />,
    );
    expect(singleShop.container.innerHTML).toBe('');
  });

  it('gọi onSelect khi đổi sang chi nhánh còn hàng khác', () => {
    const onSelect = vi.fn();
    render(
      <CheckoutPickupPicker
        options={[
          branch('11', 'Chi nhánh Hà Nội', true, true),
          branch('12', 'Chi nhánh Hồ Chí Minh', true, false),
        ]}
        selectedBranchId="11"
        onSelect={onSelect}
      />,
    );

    fireEvent.click(screen.getByRole('radio', { name: /Chi nhánh Hồ Chí Minh/ }));
    expect(onSelect).toHaveBeenCalledWith('12');
  });
});
