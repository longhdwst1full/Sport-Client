/**
 * Vỏ thẻ sản phẩm dùng chung cho `ProductCard` và `ProductCardSkeleton` (cùng viền/nền/tỉ lệ 4:3 để
 * CLS = 0 — RULE-SKEL-03).
 */
export const PRODUCT_CARD_SHELL =
  'overflow-hidden rounded-2xl border border-neutral-200/80 bg-white transition-all duration-200 hover:border-neutral-300 hover:shadow-[0_12px_28px_-8px_rgba(0,0,0,0.08)]';

/** Khung ảnh 4:3 sạch sẽ giúp ảnh thiết bị ngang và vuông cân đối, không lọt thỏm viền xám. */
export const PRODUCT_CARD_STAGE = 'relative aspect-[4/3] w-full overflow-hidden border-b border-neutral-100 bg-neutral-50/40';

/** Hiệu ứng làm mờ ảnh + tag "Tạm hết" dùng chung giữa Grid Card và List Item khi hết hàng. */
export const PRODUCT_OUT_OF_STOCK_IMAGE = 'opacity-45 grayscale-[30%] blur-[1.5px]';
export const PRODUCT_OUT_OF_STOCK_SCRIM =
  'pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-neutral-950/15 backdrop-blur-[1px]';
export const PRODUCT_OUT_OF_STOCK_TAG =
  'rounded-full border border-white/20 bg-neutral-900/90 px-2.5 py-0.5 text-3xs font-bold tracking-wide text-white shadow-sm sm:px-3 sm:py-1 sm:text-2xs';
