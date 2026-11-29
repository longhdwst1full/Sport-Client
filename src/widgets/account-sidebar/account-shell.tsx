'use client';

import type { ReactNode } from 'react';
import { useCustomerAuth } from '@/features/auth';
import { AccountMobileNav, AccountSidebar } from './account-sidebar';

/**
 * Khung các trang tài khoản có route riêng (đơn hàng, đổi trả, hỗ trợ): sidebar điều hướng bên trái ở `lg+`,
 * thanh liên kết ngang ở màn hình nhỏ. Khách chưa đăng nhập thì chỉ hiện nội dung (lời mời đăng nhập của trang),
 * vì sidebar tài khoản không có nghĩa với họ. Trang con tự giữ `<main>` và độ rộng của nó.
 */
export function AccountShell({ children }: { children: ReactNode }) {
  const { isLoaded, isAuthenticated } = useCustomerAuth();
  if (isLoaded && !isAuthenticated) return <>{children}</>;
  return (
    <div className="mx-auto max-w-7xl lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-6 lg:px-8 lg:pt-10">
      <AccountMobileNav />
      <AccountSidebar />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
