/**
 * Vỏ thẻ sản phẩm dùng chung cho `ProductCard` và `ProductCardSkeleton` (cùng viền/nền/tỉ lệ 4:3 để
 * CLS = 0 — RULE-SKEL-03).
 */
export const PRODUCT_CARD_SHELL =
  'overflow-hidden rounded-2xl border border-neutral-200/80 bg-white transition-all duration-200 hover:border-neutral-300 hover:shadow-[0_12px_28px_-8px_rgba(0,0,0,0.08)]';

/** Khung ảnh 4:3 sạch sẽ giúp ảnh thiết bị ngang và vuông cân đối, không lọt thỏm viền xám. */
export const PRODUCT_CARD_STAGE = 'relative aspect-[4/3] w-full overflow-hidden border-b border-neutral-100 bg-neutral-50/40';

/** Hiệu ứng ảnh đơn sắc sắc nét + nhãn góc phải "Tạm hết" dùng chung giữa Grid Card và List Item khi hết hàng. */
export const PRODUCT_OUT_OF_STOCK_IMAGE = 'grayscale opacity-60 transition-transform duration-300';
export const PRODUCT_OUT_OF_STOCK_SCRIM =
  'pointer-events-none absolute inset-0 z-10 flex items-start justify-end bg-gradient-to-t from-white/55 via-white/10 to-transparent p-2 sm:p-2.5';
export const PRODUCT_OUT_OF_STOCK_TAG =
  'inline-flex items-center gap-1.5 rounded-full border border-neutral-200/90 bg-white/95 px-2.5 py-0.5 text-3xs font-bold uppercase tracking-wider text-neutral-700 shadow-[0_2px_10px_rgba(0,0,0,0.08)] backdrop-blur-sm before:size-1.5 before:shrink-0 before:rounded-full before:bg-neutral-400 sm:px-3 sm:py-1 sm:text-2xs';

/** Màu giá chuẩn theo trạng thái tồn kho và có giá (dùng chung Grid Card & List Item). */
export function productPriceTone(inStock: boolean | null | undefined, hasPrice: boolean): string {
  if (inStock === false) return 'text-neutral-500';
  return hasPrice ? 'text-neutral-950' : 'text-neutral-600';
}
