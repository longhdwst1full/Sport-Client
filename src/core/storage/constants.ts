/**
 * Key storage của Storefront. Không dùng string literal rải rác trong feature
 * (kế thừa `core/storage/constants.ts` của `dragon-web-v2`/`admin-client`).
 */
export const CookieKey = {
  ACCESS_TOKEN: 'dctd_sf_access_token',
  REFRESH_TOKEN: 'dctd_sf_refresh_token',
} as const;

export const LocalStorageKey = {
  GUEST_CART_TOKEN: 'dctd-storefront-guest-cart-token-v1',
  GUEST_ORDER_ACCESS: 'baoan_guest_order_access_v1',
  CART: 'dctd-storefront-cart-v2',
  /** Hội thoại trợ lý của khách ẩn danh: `conversationId` + `sessionKey` do server cấp. */
  ASSISTANT_SESSION: 'dctd-storefront-assistant-session-v1',
  /** Cờ: checkout một phần đã cắt giỏ tài khoản trên server, giỏ trên máy phải được đẩy lại (`account-cart-restore`). */
  ACCOUNT_CART_RESTORE_PENDING: 'dctd-storefront-account-cart-restore-v1',
} as const;

/** Key sessionStorage: dữ liệu chỉ sống trong tab hiện tại, tự mất khi đóng tab. */
export const SessionStorageKey = {
  /** Grant tra cứu đơn khách vãng lai bằng OTP email: `{ [orderNo]: { lookupToken, expiresAt } }`. */
  GUEST_ORDER_LOOKUP: 'dctd-storefront-guest-order-lookup-v1',
  /** Chi nhánh lấy hàng khách ưu tiên chọn ở trang sản phẩm hoặc checkout. */
  PICKUP_BRANCH_ID: 'dctd-storefront-pickup-branch-v1',
} as const;
