import { CartPage } from '@/features/cart';
import { CartPickupNotice } from '@/widgets/cart-pickup-notice';
import { NOINDEX_ROBOTS } from '@/lib/seo/page-metadata';
import { FreeShippingBridge } from '../_components/free-shipping-bridge';

// SECURITY: trang tài khoản/mật khẩu không được CDN hay trình duyệt lưu đệm — `force-dynamic` để Next gửi
// `Cache-Control: private, no-cache, no-store` thay cho bản prerender `public`.
export const dynamic = 'force-dynamic';

export const metadata = { title: 'Giỏ hàng', robots: NOINDEX_ROBOTS };
export default function Page() {
  return (
    <FreeShippingBridge>
      <CartPage PickupNotice={CartPickupNotice} />
    </FreeShippingBridge>
  );
}
