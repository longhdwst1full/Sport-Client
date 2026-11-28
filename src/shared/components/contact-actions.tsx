import Link from 'next/link';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { buttonVariants } from '@/foundation/components/buttons';
import { STORE_CONTACT } from '@/shared/constants';

/**
 * Bộ nút liên hệ dùng chung (gọi hotline · Zalo · trang liên hệ) cho dải cuối trang, CTA trong bài
 * viết… Một chỗ sửa số/nhãn/kiểu nút; dữ liệu lấy từ `STORE_CONTACT` (RULE-TRUST-01).
 *
 * `tone="dark"` khi đặt trên nền tối (nút trắng + viền mờ), `light` trên nền sáng.
 */
export function ContactActions({
  tone = 'light',
  compact = false,
  contactLabel = 'Đăng ký tư vấn',
  className = '',
}: {
  tone?: 'light' | 'dark';
  compact?: boolean;
  contactLabel?: string;
  className?: string;
}) {
  const dark = tone === 'dark';
  const btnLayout = compact
    ? 'h-10 sm:h-9 rounded-xl px-3.5 gap-1.5 text-xs font-semibold'
    : 'px-5 gap-2 text-xs sm:text-sm font-bold';
  const iconClass = compact ? 'size-3.5 shrink-0' : 'size-4 shrink-0';

  return (
    <div className={`flex flex-wrap items-center ${compact ? 'gap-2' : 'gap-3'} ${className}`.trim()}>
      {/* Hotline Button: Primary solid action */}
      <a
        href={`tel:${STORE_CONTACT.primaryHotlineRaw}`}
        className={buttonVariants({
          variant: dark ? 'static' : 'primary',
          className: btnLayout,
        })}
      >
        <Phone aria-hidden className={`${iconClass} animate-phone-ring`} />
        <span>{STORE_CONTACT.primaryHotline}</span>
      </a>

      {/* Zalo: màu nhận diện của Zalo (ngoại lệ bên thứ ba của RULE-DS-01), cùng khung/cỡ với nút còn lại. */}
      <a
        href={STORE_CONTACT.zaloUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonVariants({
          className: `${btnLayout} bg-[#0068FF] text-white hover:bg-[#0052cc] active:bg-[#0047b3]`,
        })}
      >
        <MessageCircle aria-hidden className={iconClass} />
        <span>Nhắn Zalo</span>
        <span className="sr-only"> (mở tab mới)</span>
      </a>

      <Link
        href="/contact"
        className={buttonVariants({
          variant: dark ? 'static' : 'secondary',
          className: btnLayout,
        })}
      >
        <MapPin aria-hidden className={iconClass} />
        <span>{contactLabel}</span>
      </Link>
    </div>
  );
}
