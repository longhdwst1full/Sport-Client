'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Phone, MessageCircle, ArrowUp } from 'lucide-react';
import { STORE_CONTACT } from '@/shared/constants';

/**
 * Cụm nút nổi sát góc phải dưới: Zalo, gọi hotline và "Lên đầu trang".
 * Gọn ở mép dưới-phải để không đè lên nút mua của cột sản phẩm bên phải ở 1280px.
 * Trang có thanh hành động dính đáy trên mobile (`[data-sticky-buy-bar]`, checkout) ẩn dưới `lg`.
 */
const MOBILE_HIDDEN_ROUTES: readonly RegExp[] = [/^\/products\/[^/]+\/?$/, /^\/checkout(\/|$)/];

/** Ngưỡng cuộn (px) để hiện nút lên đầu trang. */
const BACK_TO_TOP_OFFSET = 320;

/** Nút nổi gọn đồng bộ kích thước `size-10` (`40px`) với AssistantLauncher để thẳng hàng. */
const FLOAT_BUTTON_CLASS =
  'group relative grid size-10 place-items-center rounded-full border border-neutral-200/90 bg-white/95 text-neutral-700 shadow-md shadow-neutral-950/10 backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-lg focus-ring';

function FloatTooltip({ children }: { children: ReactNode }) {
  return (
    <span className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 sm:block">
      {children}
    </span>
  );
}

export function FloatingContactBar() {
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [nearFooter, setNearFooter] = useState(false);
  const pathname = usePathname();
  const hideOnMobile = MOBILE_HIDDEN_ROUTES.some((pattern) => pattern.test(pathname ?? ''));

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > BACK_TO_TOP_OFFSET);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Khi cuộn chạm Footer (đã hiển thị đầy đủ Hotline, Zalo, Showroom): tự thu gọn nút Zalo/Hotline
  // để cụm icon nổi không đè lên phần chân trang hoặc các badge thanh toán.
  useEffect(() => {
    const footer = document.querySelector('footer');
    if (!footer || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setNearFooter(entry.isIntersecting),
      { threshold: 0.05 },
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, [pathname]);

  return (
    // Xếp thẳng hàng (đồng bộ `size-10`, cách `gap-3` thoáng) ngay phía trên AssistantLauncher (`bottom-5 right-5 sm:bottom-6 sm:right-6`).
    <div
      className={`pointer-events-none fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-5 z-50 ${
        hideOnMobile ? 'hidden lg:flex' : 'flex'
      } flex-col items-end gap-3 sm:bottom-[5rem] sm:right-6`}
    >
      {/* Nút lên đầu trang */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className={`pointer-events-auto ${FLOAT_BUTTON_CLASS} text-neutral-600 hover:text-neutral-950`}
          aria-label="Cuộn lên đầu trang"
        >
          <FloatTooltip>Cuộn lên đầu trang</FloatTooltip>
          <ArrowUp aria-hidden className="size-4 transition-transform duration-200 group-hover:-translate-y-0.5" />
        </button>
      )}

      {/* Zalo & Hotline tự ẩn khi cuộn tới Footer để tránh cấn chân trang */}
      {!nearFooter && (
        <>
          <a
            href={STORE_CONTACT.zaloUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`pointer-events-auto hidden sm:grid ${FLOAT_BUTTON_CLASS} text-[#0068FF] hover:border-[#0068FF]/30 hover:bg-[#0068FF]/5`}
            aria-label="Chat Zalo với tư vấn viên (mở tab mới)"
          >
            <FloatTooltip>Chat Zalo: {STORE_CONTACT.primaryHotline}</FloatTooltip>
            <MessageCircle aria-hidden className="size-4 animate-phone-vibrate" />
          </a>

          <a
            href={`tel:${STORE_CONTACT.primaryHotlineRaw}`}
            className={`pointer-events-auto ${FLOAT_BUTTON_CLASS} text-success-700 hover:border-success-300 hover:bg-success-50/50 hover:text-success-800`}
            aria-label={`Gọi hotline ${STORE_CONTACT.primaryHotline}`}
          >
            <FloatTooltip>Hotline: {STORE_CONTACT.primaryHotline}</FloatTooltip>
            <span className="absolute -right-0.5 -top-0.5 flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success-400 opacity-75" />
              <span className="relative inline-flex size-2.5 rounded-full bg-success-500" />
            </span>
            <Phone aria-hidden className="size-4 animate-phone-ring" />
          </a>
        </>
      )}
    </div>
  );
}
