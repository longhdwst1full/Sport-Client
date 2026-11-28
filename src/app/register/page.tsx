import { CustomerRegisterPage } from '@/features/auth';
import { PolicyArticles } from '@/features/content';
import { NOINDEX_ROBOTS } from '@/lib/seo/page-metadata';
import { STORE_POLICY_PAGES } from '@/shared/constants';

// SECURITY: trang tài khoản/mật khẩu không được CDN hay trình duyệt lưu đệm — `force-dynamic` để Next gửi
// `Cache-Control: private, no-cache, no-store` thay cho bản prerender `public`.
export const dynamic = 'force-dynamic';

const slugOf = (href: string) => href.slice(href.lastIndexOf('/') + 1);

const TERMS_POLICY = {
  slug: slugOf(STORE_POLICY_PAGES.TERMS.href),
  title: STORE_POLICY_PAGES.TERMS.title,
};

const PRIVACY_POLICY = {
  slug: slugOf(STORE_POLICY_PAGES.PRIVACY.href),
  title: STORE_POLICY_PAGES.PRIVACY.title,
};

export const metadata = { title: 'Đăng ký tài khoản', robots: NOINDEX_ROBOTS };

export default function RegisterPage() {
  // `auth` không import `content`; route ghép sẵn nội dung chính sách vào modal đăng ký.
  return (
    <CustomerRegisterPage
      termsContent={<PolicyArticles policies={[TERMS_POLICY]} />}
      privacyContent={<PolicyArticles policies={[PRIVACY_POLICY]} />}
    />
  );
}
