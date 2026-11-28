import {
  BANNER_DEFAULT_CTA_TEXT,
  NewsletterSignup,
  BannerPicture,
  type BannerView,
} from '@/features/content';
import { Headphones, MailOpen } from 'lucide-react';
import { PromoBanner } from '@/foundation/components/structure';
import { ContactActions } from '@/shared/components/contact-actions';
import { STORE_CONFIG, STORE_CONTACT } from '@/shared/constants';

/** Dải banner FOOTER ngay trên khối nhận tin; chỉ lấy banner đầu (API đã sắp theo `sortOrder`). */
function FooterBannerStrip({ banner }: { banner: BannerView }) {
  return (
    <div className="bg-neutral-50 px-4 pt-10 sm:px-6 lg:px-8">
      <PromoBanner
        href={banner.targetUrl}
        title={banner.title}
        subtitle={banner.subtitle}
        ctaLabel={banner.ctaText ?? BANNER_DEFAULT_CTA_TEXT}
        className="group relative mx-auto block aspect-[16/9] max-w-7xl overflow-hidden rounded-2xl bg-neutral-900 shadow-md sm:aspect-[5/1]"
        media={
          <BannerPicture
            banner={banner}
            alt=""
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="object-cover object-center"
          />
        }
      />
    </div>
  );
}

/**
 * Dải cuối trang trong layout storefront: banner FOOTER (nếu Admin bật) + khối liên hệ tư vấn.
 *
 * Đăng ký nhận tin đi qua API thật `createNewsletterSubscription` (`NewsletterSignup`).
 */
export function FooterNewsletterBanner({ banner: footerBanner }: { banner?: BannerView }) {
  return (
    <>
      {footerBanner && <FooterBannerStrip banner={footerBanner} />}
      {/* Dải kết nối gọn một khối thống nhất: tư vấn trực tiếp bên trái, đăng ký email bên phải. */}
      <section aria-label="Tư vấn và nhận tin" className="border-t border-neutral-200 bg-neutral-50/80 py-6 sm:py-8">
        <div className="page-container">
          <div className="grid overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] md:grid-cols-2 md:divide-x md:divide-neutral-200/80">
            <div className="flex items-start gap-3.5 p-4 sm:p-5 lg:px-6 lg:py-5">
              <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 sm:grid" aria-hidden="true">
                <Headphones className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold tracking-tight text-neutral-950 sm:text-lg">Cần tư vấn chọn thiết bị?</h2>
                <p className="mt-0.5 text-xs text-neutral-600 sm:text-sm">
                  Nhân viên {STORE_CONFIG.name} tư vấn trực tiếp, hỗ trợ {STORE_CONTACT.openingHoursShort}.
                </p>
                <ContactActions compact className="mt-3 [&>*]:grow sm:[&>*]:grow-0" />
              </div>
            </div>

            <div className="flex items-start gap-3.5 border-t border-neutral-200/80 bg-brand-50/40 p-4 sm:p-5 md:border-t-0 lg:px-6 lg:py-5">
              <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-white text-brand-600 shadow-2xs ring-1 ring-brand-100 sm:grid" aria-hidden="true">
                <MailOpen className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold tracking-tight text-neutral-950 sm:text-lg">Nhận ưu đãi & bài hướng dẫn tập</h2>
                <p className="mt-0.5 text-xs text-neutral-600 sm:text-sm">Email về sản phẩm mới và khuyến mãi. Huỷ bất cứ lúc nào.</p>
                <div className="mt-3">
                  <NewsletterSignup source="footer" compact />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
