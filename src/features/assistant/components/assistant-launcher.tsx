'use client';

import { useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { Bot, X } from 'lucide-react';
import { Button } from '@/foundation/components/buttons';
import { Spinner } from '@/foundation/components/feedback';
import { ASSISTANT_DIALOG_ID, ASSISTANT_TITLE } from '../model/assistant.constants';

/**
 * Chỉ nút launcher nằm trong bundle đầu trang. Panel, hook dữ liệu, card sản phẩm... nằm ở chunk riêng
 * và chỉ tải khi khách bấm mở lần đầu (`ssr: false` vì widget đọc localStorage và không cần HTML server).
 */
const AssistantPanelHost = dynamic(() => import('./assistant-panel-host').then((mod) => mod.AssistantPanelHost), {
  ssr: false,
  loading: () => (
    <div role="status" className="fixed bottom-20 right-5 z-[60] grid size-10 place-items-center rounded-2xl bg-white shadow-xl sm:right-6">
      <Spinner className="size-4 animate-spin text-neutral-900" />
      <span className="sr-only">Đang mở trợ lý mua sắm</span>
    </div>
  ),
});

/**
 * Trang có thanh hành động dính đáy trên mobile (chi tiết sản phẩm, checkout): nút nổi z-50 đè lên nút
 * mua/đặt hàng nên ẩn dưới `lg` — cùng quy tắc `MOBILE_HIDDEN_ROUTES` của FloatingContactBar.
 */
const MOBILE_HIDDEN_ROUTES: readonly RegExp[] = [/^\/products\/[^/]+\/?$/, /^\/checkout(\/|$)/];

export function AssistantLauncher() {
  const pathname = usePathname();
  const hideOnMobile = MOBILE_HIDDEN_ROUTES.some((pattern) => pattern.test(pathname ?? ''));
  const [open, setOpen] = useState(false);
  // Chỉ tải chunk panel sau lần bấm đầu tiên; sau đó giữ mount để không mất hội thoại khi đóng/mở.
  const [requested, setRequested] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <div className="group">
        <span className="pointer-events-none fixed bottom-[calc(1.4rem+env(safe-area-inset-bottom))] right-16 z-50 hidden whitespace-nowrap rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 sm:bottom-6 sm:right-[4.5rem] sm:block">
          {open ? 'Đóng trợ lý mua sắm' : ASSISTANT_TITLE}
        </span>
        <Button
          onClick={() => {
            setRequested(true);
            setOpen((value) => !value);
          }}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? ASSISTANT_DIALOG_ID : undefined}
          aria-label={open ? 'Đóng trợ lý mua sắm' : 'Mở trợ lý mua sắm'}
          // Nút dưới cùng sát mép phải dưới (FloatingContactBar xếp ngay phía trên cách 16px), cách lề 20-24px tránh sát thanh cuộn.
          title={ASSISTANT_TITLE}
          variant="primary"
          className={`fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-5 z-50 size-10 rounded-full p-0 shadow-lg shadow-brand-600/30 ring-2 ring-white transition-transform duration-200 hover:scale-105 sm:bottom-6 sm:right-6 ${
            hideOnMobile ? 'hidden lg:inline-flex' : ''
          }`}
        >
          {open ? <X className="size-4" aria-hidden /> : <Bot className="size-4" aria-hidden />}
        </Button>
      </div>
      {requested && <AssistantPanelHost open={open} onClose={close} />}
    </>
  );
}
