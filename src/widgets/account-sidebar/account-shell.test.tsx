// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { pathname, auth } = vi.hoisted(() => ({
  pathname: { value: '/orders' },
  auth: { value: { isLoaded: true, isAuthenticated: true, logout: vi.fn() } },
}));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.value, useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/features/auth', () => ({ useCustomerAuth: () => auth.value }));

import { AccountShell } from './account-shell';

afterEach(cleanup);

describe('AccountShell', () => {
  it('đã đăng nhập: có điều hướng tài khoản, mục đang mở được đánh dấu và có nút đăng xuất', () => {
    pathname.value = '/returns/RET-1';
    auth.value = { isLoaded: true, isAuthenticated: true, logout: vi.fn() };
    render(<AccountShell><p>nội dung</p></AccountShell>);
    expect(screen.getByText('nội dung')).toBeTruthy();
    const current = screen.getAllByRole('link', { name: /Đổi trả & hoàn tiền/ }).filter((link) => link.getAttribute('aria-current') === 'page');
    expect(current.length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Đăng xuất/ })).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /Đơn hàng của tôi/ })[0].getAttribute('href')).toBe('/orders');
  });

  it('chưa đăng nhập: chỉ hiện nội dung của trang, không có sidebar', () => {
    auth.value = { isLoaded: true, isAuthenticated: false, logout: vi.fn() };
    render(<AccountShell><p>mời đăng nhập</p></AccountShell>);
    expect(screen.getByText('mời đăng nhập')).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'Tài khoản' })).toBeNull();
  });
});
