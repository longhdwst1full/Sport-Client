'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarDays, Mail, Phone, RefreshCw } from 'lucide-react';
import { useCustomerAuth } from '@/features/auth';
import { useGetCustomerProfile } from '@/generated/api/customer/customer';
import { AddressBookPanel } from '../components/address-book-panel';
import { AddressFormDialog } from '../components/address-form-dialog';
import { ChangePasswordForm } from '../components/change-password-form';
import { ProfileInfoForm } from '../components/profile-info-form';
import {
  PROFILE_TABS,
  ProfileShoppingLinks,
  ProfileSidebar,
  type ProfileTab,
} from '../components/profile-sidebar';
import { Button } from '@/foundation/components/buttons';
import { Skeleton } from '@/foundation/components/feedback';
import { Breadcrumb } from '@/foundation/components/navigation';
import { IconList } from '@/foundation/components/structure';
import { useAddressBook } from '../hooks/use-address-book';

const TAB_COPY: Record<ProfileTab, { title: string; description: string }> = {
  info: { title: 'Thông tin cá nhân', description: 'Họ tên, email và số điện thoại dùng để đăng nhập và liên hệ giao hàng.' },
  security: {
    title: 'Mật khẩu & bảo mật',
    description: 'Đổi mật khẩu sẽ đăng xuất tài khoản khỏi mọi thiết bị khác.',
  },
  address: { title: 'Sổ địa chỉ', description: 'Địa chỉ giao hàng và lắp đặt dùng khi thanh toán.' },
};

function isProfileTab(value: string | null): value is ProfileTab {
  return PROFILE_TABS.some((tab) => tab.id === value);
}

/** Chữ cái đầu của hai từ cuối tên ("Nguyễn Văn An" → "VA"), đủ nhận ra mà không cần ảnh đại diện. */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  return words
    .slice(-2)
    .map((word) => word[0]!.toUpperCase())
    .join('');
}

const MEMBER_SINCE_FORMAT = new Intl.DateTimeFormat('vi-VN', { month: '2-digit', year: 'numeric' });
const memberSince = (iso: string) => MEMBER_SINCE_FORMAT.format(new Date(iso));

export function ProfilePage() {
  const router = useRouter();
  const { logout, isAuthenticated, isLoaded: authLoaded } = useCustomerAuth();
  const [activeTab, setActiveTab] = useState<ProfileTab>('info');

  // `?tab=address` mở thẳng đúng mục (ví dụ link "Thêm địa chỉ" từ trang khác). Đọc sau khi mount
  // để HTML SSR và lần render đầu ở client giống nhau.
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('tab');
    if (isProfileTab(requested)) setActiveTab(requested);
  }, []);

  const selectTab = useCallback((tab: ProfileTab) => {
    setActiveTab(tab);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    window.history.replaceState(null, '', url);
  }, []);

  // Trang tài khoản là nội dung riêng của từng khách; chưa đăng nhập thì đưa về đăng nhập
  // thay vì hiện khung rỗng.
  useEffect(() => {
    if (authLoaded && !isAuthenticated) router.replace('/login');
  }, [authLoaded, isAuthenticated, router]);

  // Hồ sơ lấy từ API tài khoản. Bản trước hiển thị tên và email viết cứng trong mã nguồn,
  // nên mọi khách đăng nhập đều thấy cùng một người.
  const profileQuery = useGetCustomerProfile({
    query: { enabled: authLoaded && isAuthenticated },
  });
  const profileName = profileQuery.data?.name ?? '';
  const profilePhone = profileQuery.data?.phone ?? '';

  // Address state — dữ liệu do API tài khoản sở hữu, form chỉ giữ input đang nhập.
  const book = useAddressBook(authLoaded && isAuthenticated, profileName, profilePhone);

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const profile = profileQuery.data;
  const copy = TAB_COPY[activeTab];

  return (
      <div className="bg-neutral-50/40 pb-20 pt-5 sm:pt-6">
        <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Breadcrumb className="mb-4" items={[{ label: 'Trang chủ', href: '/' }, { label: 'Tài khoản' }]} />

          {/* Thẻ chào thống nhất bộ sáng Storefront + viền trái đỏ thương hiệu (loại bỏ gradient đen --dc-*) */}
          <section className="rounded-2xl border border-neutral-200/80 border-l-4 border-l-brand-600 bg-white p-5 sm:p-6">
            {profile ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-neutral-950 text-xl font-bold text-white sm:size-16 sm:text-2xl">
                  {initialsOf(profile.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-neutral-500">Xin chào,</p>
                  <h1 className="truncate text-lg font-bold text-neutral-950 sm:text-2xl">{profile.name}</h1>
                  <IconList
                    items={[
                      ...(profile.email
                        ? [{ key: 'email', icon: Mail, label: <span className="block truncate">{profile.email}</span> }]
                        : []),
                      ...(profile.phone ? [{ key: 'phone', icon: Phone, label: profile.phone }] : []),
                      { key: 'since', icon: CalendarDays, label: `Thành viên từ ${memberSince(profile.createdAt)}` },
                    ]}
                    className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-neutral-600"
                    itemClassName="min-w-0 gap-1.5 [&>span]:min-w-0"
                  />
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-xs">
                  <p className="text-neutral-500">Mã khách hàng</p>
                  <p className="mt-0.5 font-mono text-sm font-bold tracking-wide text-neutral-950">{profile.customerNo}</p>
                </div>
              </div>
            ) : profileQuery.isError ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="sr-only">Tài khoản</h1>
                <p className="text-sm font-semibold text-neutral-900">Không tải được thông tin tài khoản.</p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void profileQuery.refetch()}
                  className="px-4 text-xs font-bold"
                >
                  <RefreshCw className="size-4" aria-hidden />
                  Thử lại
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-4" aria-busy="true" aria-label="Đang tải thông tin tài khoản">
                <h1 className="sr-only">Tài khoản</h1>
                <Skeleton className="size-14 rounded-2xl sm:size-16" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-24 rounded" />
                  <Skeleton className="h-6 w-56 rounded" />
                  <Skeleton className="h-3 w-72 max-w-full rounded" />
                </div>
              </div>
            )}
          </section>

          <div className="mt-5 space-y-4 lg:hidden">
            <ProfileShoppingLinks />
            {/* Màn hình nhỏ: tab ngang thay cho sidebar. */}
            <div role="tablist" aria-label="Tài khoản" className="flex gap-2 overflow-x-auto pb-1">
              {PROFILE_TABS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === id}
                  onClick={() => selectTab(id)}
                  className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition focus-ring-tight ${
                    activeTab === id
                      ? 'border border-selected-border bg-selected text-on-selected'
                      : 'border border-control-border bg-control text-on-control hover:border-control-border-strong hover:bg-control-hover'
                  }`}
                >
                  <Icon className="size-4" aria-hidden />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
            <ProfileSidebar activeTab={activeTab} onSelectTab={selectTab} onLogout={handleLogout} />

            <section className="rounded-2xl border border-neutral-200/80 bg-white p-5 sm:p-6">
              {activeTab === 'address' ? (
                <AddressBookPanel
                  addresses={book.addresses}
                  addressesLoading={book.addressesLoading}
                  addressesError={book.addressesError}
                  onRetry={() => void book.refetchAddresses()}
                  onAdd={book.handleOpenAddAddress}
                  onEdit={book.handleOpenEditAddress}
                  onDelete={book.handleDeleteAddress}
                  onSetDefault={book.handleSetDefaultAddress}
                />
              ) : (
                <>
                  <header className="border-b border-neutral-100 pb-4">
                    <h2 className="text-lg font-bold text-neutral-950">{copy.title}</h2>
                    <p className="mt-1 text-xs text-neutral-600 sm:text-sm">{copy.description}</p>
                  </header>
                  <div className="mt-6 max-w-xl">
                    {activeTab === 'security' ? (
                      <ChangePasswordForm />
                    ) : profile ? (
                      <ProfileInfoForm key={profile.id} profile={profile} />
                    ) : (
                      <div className="space-y-4" aria-busy="true">
                        {[0, 1, 2].map((row) => (
                          <Skeleton key={row} className="h-11 rounded-xl" />
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>
          </div>

          <Button
            variant="dangerOutline"
            fullWidth
            onClick={handleLogout}
            className="mt-6 h-auto py-3 font-bold lg:hidden"
          >
            Đăng xuất
          </Button>
        </main>

        {/* ======================================================== */}
        {/* MODAL: ADD / EDIT ADDRESS WITH VIETNAM CASCADING SELECTOR */}
        {/* ======================================================== */}
        {book.isAddressModalOpen && (
          <AddressFormDialog
            editingAddress={book.editingAddress}
            form={book.addressForm}
            onFormChange={book.updateAddressForm}
            addressMutating={book.addressMutating}
            onClose={() => book.setIsAddressModalOpen(false)}
            onSubmit={book.handleSaveAddress}
          />
        )}

      </div>
  );
}
