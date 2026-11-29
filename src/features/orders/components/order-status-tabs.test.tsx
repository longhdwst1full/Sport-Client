// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACCOUNT_ORDER_TABS, parseAccountOrderTab } from '../model/order.constants';
import { OrderStatusTabs } from './order-status-tabs';

afterEach(cleanup);

describe('OrderStatusTabs', () => {
  it('hiện đủ tab, đánh dấu tab đang chọn và báo tab được bấm', () => {
    const onSelect = vi.fn();
    render(<OrderStatusTabs value="SHIPPING" onSelect={onSelect} />);
    expect(screen.getAllByRole('tab')).toHaveLength(ACCOUNT_ORDER_TABS.length);
    expect(screen.getByRole('tab', { name: 'Đang giao' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tab', { name: 'Tất cả' }).getAttribute('aria-selected')).toBe('false');
    fireEvent.click(screen.getByRole('tab', { name: 'Chờ thanh toán' }));
    expect(onSelect).toHaveBeenCalledWith('UNPAID');
  });
});

describe('parseAccountOrderTab', () => {
  it('giá trị lạ hoặc thiếu rơi về ALL', () => {
    expect(parseAccountOrderTab('CANCELLED')).toBe('CANCELLED');
    expect(parseAccountOrderTab('hack')).toBe('ALL');
    expect(parseAccountOrderTab(null)).toBe('ALL');
  });
});
