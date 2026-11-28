'use client';

import { useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { CheckCircle2, ExternalLink, X } from 'lucide-react';
import { Button } from '@/foundation/components/buttons';
import { Modal } from '@/foundation/components/overlay';

/**
 * Modal xem Điều khoản dịch vụ / Chính sách bảo mật ngay tại trang đăng ký tài khoản.
 * Nội dung được route `/register` truyền vào qua slot `PolicyArticles`; render bằng portal để thao
 * tác trong modal không vô tình bật/tắt ô `<Checkbox>` ở phía dưới.
 */
export function RegisterPolicyDialog({
  title,
  href,
  content,
  onAgree,
  onClose,
}: {
  title: string;
  href: string;
  content?: ReactNode;
  onAgree: () => void;
  onClose: () => void;
}) {
  const titleId = useId();

  return createPortal(
    <Modal
      onClose={onClose}
      labelledBy={titleId}
      backdropClassName="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4"
      className="flex max-h-[88dvh] w-full max-w-2xl flex-col rounded-t-2xl bg-white shadow-2xl outline-none sm:rounded-2xl"
    >
      <header className="flex items-center justify-between gap-3 border-b border-neutral-100 px-5 py-4 sm:px-6">
        <h2 id={titleId} className="text-base font-bold leading-snug text-ink sm:text-lg">
          {title}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Đóng"
          className="-mr-2 shrink-0 text-neutral-500"
        >
          <X className="size-5" aria-hidden />
        </Button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
        {content ?? (
          <p className="text-sm text-neutral-700">
            Xem nội dung chi tiết tại{' '}
            <Link
              href={href}
              target="_blank"
              rel="noopener"
              className="text-link inline-flex items-center gap-1 font-semibold"
            >
              {title} <ExternalLink className="size-3.5" aria-hidden />
            </Link>
            .
          </p>
        )}
      </div>

      <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-neutral-100 px-5 py-3 sm:px-6">
        <Button variant="ghost" size="md" onClick={onClose} className="px-4">
          Đóng
        </Button>
        <Button variant="primary" size="md" onClick={onAgree} className="flex-1 px-5 font-bold sm:flex-none">
          <CheckCircle2 className="size-4" aria-hidden />
          Tôi đồng ý
        </Button>
      </footer>
    </Modal>,
    document.body,
  );
}
