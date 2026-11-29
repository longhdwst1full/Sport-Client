'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronRight, LogOut, Phone } from 'lucide-react';
import { useCustomerAuth } from '@/features/auth';
import { ACCOUNT_SHOPPING_LINKS, PROFILE_TABS } from '@/features/profile';
import { STORE_CONTACT } from '@/shared/constants';

const navItemClass = (active: boolean) =>
  `flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition focus-ring-tight ${
    active
      ? 'bg-selected text-on-selected'
      : 'text-neutral-600 hover:bg-control-hover hover:text-on-control'
  }`;

/** Mục "Mua sắm" đang mở: khớp theo tiền tố để trang chi tiết/tạo mới vẫn sáng đúng mục cha. */
const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/**
 * Điều hướng tài khoản cho các trang tài khoản có route riêng (đơn hàng, đổi trả, hỗ trợ).
 * Các mục hồ sơ trỏ về `/profile?tab=…`; trang hồ sơ vẫn dùng sidebar riêng vì chuyển tab tại chỗ.
 */
export function AccountSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, isAuthenticated } = useCustomerAuth();

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <aside className="hidden space-y-4 lg:block">
      <nav aria-label="Tài khoản" className="rounded-2xl border border-neutral-200/80 bg-white p-3 shadow-xs">
        <p className="px-3.5 pb-1 pt-2 text-2xs font-bold uppercase tracking-wider text-neutral-500">Tài khoản</p>
        {PROFILE_TABS.map(({ id, label, icon: Icon }) => (
          <Link key={id} href={`/profile?tab=${id}`} className={navItemClass(false)}>
            <span className="flex items-center gap-3">
              <Icon className="size-4" aria-hidden />
              {label}
            </span>
          </Link>
        ))}

        <p className="mt-2 border-t border-neutral-100 px-3.5 pb-1 pt-4 text-2xs font-bold uppercase tracking-wider text-neutral-500">
          Mua sắm
        </p>
        {ACCOUNT_SHOPPING_LINKS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={navItemClass(active)}>
              <span className="flex items-center gap-3">
                <Icon className="size-4" aria-hidden />
                {label}
              </span>
              <ChevronRight className="size-4 opacity-40" aria-hidden />
            </Link>
          );
        })}

        {isAuthenticated && (
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="mt-2 flex w-full items-center gap-3 rounded-xl border-t border-neutral-100 px-3.5 pb-2.5 pt-4 text-sm font-semibold text-red-600 transition hover:bg-red-50 focus-ring-tight"
          >
            <LogOut className="size-4" aria-hidden />
            Đăng xuất
          </button>
        )}
      </nav>

      <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 text-sm">
        <p className="font-bold text-neutral-950">Cần hỗ trợ đơn hàng?</p>
        <p className="mt-1 text-xs text-neutral-600">Gọi hotline, nhân viên hỗ trợ ngay.</p>
        <a
          href={`tel:${STORE_CONTACT.primaryHotlineRaw}`}
          className="mt-3 inline-flex items-center gap-2 rounded font-bold text-brand-600 hover:underline focus-ring-tight"
        >
          <Phone className="size-4" aria-hidden />
          {STORE_CONTACT.primaryHotline}
        </a>
      </div>
    </aside>
  );
}

/** Thanh liên kết ngang cho màn hình nhỏ (sidebar ẩn dưới `lg`). */
export function AccountMobileNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Tài khoản" className="mx-4 mt-4 flex gap-2 overflow-x-auto pb-1 sm:mx-6 lg:hidden">
      {ACCOUNT_SHOPPING_LINKS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition focus-ring-tight ${
              active
                ? 'border-selected-border bg-selected text-on-selected'
                : 'border-control-border bg-control text-on-control hover:border-control-border-strong hover:bg-control-hover'
            }`}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
