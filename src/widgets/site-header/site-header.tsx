'use client';

import Link from 'next/link';
import { useMegaMenuCategories, type MegaMenuEntry } from '@/features/catalog';
import Image from 'next/image';
import { Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useCartItems } from '@/features/cart';
import { STORE_CONTACT } from '@/shared/constants';
import { AutocompleteSearch } from './autocomplete-search';
import { AnnouncementTicker } from './announcement-ticker';
import { HeaderActions } from './header-actions';
import { DesktopMegaMenu } from './desktop-mega-menu';
import { useCustomerAuth } from '@/features/auth';
import { useFlashSaleAvailability, type FlashSaleInitialData } from '@/features/promotions';
import { preloadOnIdle, useIsMounted } from '@/shared/hooks';

// Drawer chỉ hiện sau khi bấm nút menu nên không cần trong bundle đầu trang; chunk được tải sẵn
// lúc trình duyệt rảnh nên lần bấm đầu vẫn mở ngay như trước.
const loadMobileMenuDrawer = () => import('./mobile-menu-drawer');
const MobileMenuDrawer = dynamic(() => import('./mobile-menu-drawer').then((mod) => mod.MobileMenuDrawer), {
  ssr: false,
});

export type { MegaMenuEntry };

export interface SiteHeaderProps {
  /** Danh mục dựng ở layout server (ISR) để link mega-menu có trong HTML đầu; `undefined` → tải ở client. */
  initialCategories?: MegaMenuEntry[];
  /** Flash sale server lấy sẵn: nút "Flash Sale" trong menu có ngay ở HTML đầu, không hiện trễ làm dịch menu. */
  initialFlashSales?: FlashSaleInitialData;
}

export function SiteHeader({ initialCategories, initialFlashSales }: SiteHeaderProps = {}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { categories: megaMenuCategories } = useMegaMenuCategories(initialCategories);
  const flashSale = useFlashSaleAvailability(initialFlashSales);
  const isMounted = useIsMounted();

  useEffect(() => preloadOnIdle(loadMobileMenuDrawer), []);

  const cartItems = useCartItems();
  const rawCartQuantity = cartItems.reduce((total, item) => total + item.quantity, 0);
  // Avoid hydration mismatch by waiting until mounted to show client-persisted cart quantity and auth
  const cartQuantity = isMounted ? rawCartQuantity : 0;
  const { isAuthenticated, customer } = useCustomerAuth();
  const isLoggedIn = isMounted && isAuthenticated;
  const customerName = customer?.name || (customer?.email ? customer.email.split('@')[0] : '');

  return (
    <>
      {/* Top Utility Announcement Bar (không sticky để giữ chiều cao thanh dính gọn ~108px trên laptop) */}
      <AnnouncementTicker />

      <header className="sticky top-0 z-50">
        {/* Main Header Row */}
        <div
          style={{ zIndex: 60 }}
          className="relative border-b border-neutral-200 bg-white"
        >
          <div className="mx-auto flex h-[68px] max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-6 lg:px-8">
            {/* Logo */}
            <Link
              href="/"
              className="group flex min-w-0 shrink-0 items-center rounded-lg"
              aria-label="Bảo An Sport - Trang chủ"
            >
              <span className="sr-only">Bảo An Sport</span>
              <div className="flex h-10 w-36 xs:h-11 xs:w-44 sm:h-12 sm:w-56 items-center">
                <Image
                  src="/images/logo.png"
                  alt="Bảo An Sport — Dụng Cụ Thể Thao Chính Hãng"
                  width={224}
                  height={48}
                  priority
                  className="h-full w-auto object-contain object-left"
                />
              </div>
            </Link>

            {/* Search Bar — Desktop Live Autocomplete */}
            <div className="mx-auto hidden max-w-2xl flex-1 lg:block">
              <AutocompleteSearch />
            </div>

            {/* Hotline — Desktop */}
            <a
              href={`tel:${STORE_CONTACT.primaryHotlineRaw}`}
              className="group hidden h-11 items-center gap-2.5 rounded-xl border border-neutral-200/90 bg-white pl-2 pr-3.5 shadow-2xs transition-all duration-200 hover:border-brand-200 hover:bg-brand-50/40 focus-ring lg:flex"
              aria-label={`Gọi hotline tư vấn ${STORE_CONTACT.primaryHotline}`}
            >
              <span className="relative grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100 transition-colors duration-200 group-hover:bg-brand-600 group-hover:text-white group-hover:ring-brand-600">
                <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-success-500 ring-2 ring-white" aria-hidden />
                <Phone aria-hidden className="size-4 transition-transform duration-200 group-hover:rotate-6" />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-3xs font-bold uppercase tracking-wider text-neutral-500">Hotline tư vấn</span>
                <strong className="whitespace-nowrap text-sm font-bold tabular-nums tracking-tight text-brand-600 transition-colors group-hover:text-brand-700">
                  {STORE_CONTACT.primaryHotline}
                </strong>
              </span>
            </a>

            {/* Action Icons */}
            <HeaderActions
              searchOpen={searchOpen}
              onToggleSearch={() => setSearchOpen((v) => !v)}
              isLoggedIn={isLoggedIn}
              customerName={customerName}
              cartQuantity={cartQuantity}
              mobileMenuOpen={mobileMenuOpen}
              onToggleMobileMenu={() => setMobileMenuOpen((open) => !open)}
            />
          </div>

          {/* Mobile Search Overlay */}
          <div id="mobile-search-panel" hidden={!searchOpen} className="border-t border-neutral-100 bg-neutral-50 px-4 py-3 lg:hidden">
            {searchOpen && <AutocompleteSearch isMobile onCloseMobile={() => {
              setSearchOpen(false);
              document.getElementById('mobile-search-trigger')?.focus();
            }} />}
          </div>
        </div>

        {/* Streamlined Desktop Navigation Bar with Integrated Mega Menus */}
        <DesktopMegaMenu
          megaMenuCategories={megaMenuCategories}
          hasFlashSaleCampaign={flashSale.hasCampaign}
          flashSaleMaxDiscountPercent={flashSale.maxDiscountPercent}
        />
      </header>

      {/* Mobile Menu Drawer & Overlay (nằm ngoài header sticky để không bị kẹt stacking context) */}
      {mobileMenuOpen && (
        <MobileMenuDrawer
          megaMenuCategories={megaMenuCategories}
          hasFlashSaleCampaign={flashSale.hasCampaign}
          flashSaleMaxDiscountPercent={flashSale.maxDiscountPercent}
          isLoggedIn={isLoggedIn}
          customerName={customerName}
          cartQuantity={cartQuantity}
          onClose={() => setMobileMenuOpen(false)}
        />
      )}
    </>
  );
}
