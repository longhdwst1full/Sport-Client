'use client';

import React, { memo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ShoppingCart, Zap } from 'lucide-react';
import { Button } from '@/foundation/components/buttons';
import { PRODUCT_PLACEHOLDER_IMAGE } from '@/shared/constants';
import type { ProductShowcaseItem } from '../model/product.mapper';
import { activeFlashPrice, useLiveVariantFlashPrices } from '../hooks/use-variant-flash-prices';
import {
  PRODUCT_OUT_OF_STOCK_IMAGE,
  PRODUCT_OUT_OF_STOCK_SCRIM,
  PRODUCT_OUT_OF_STOCK_TAG,
  productPriceTone,
} from './product-card.styles';

export interface ProductListItemProps {
  product: ProductShowcaseItem;
  onBuyNow?: (product: ProductShowcaseItem, e: React.MouseEvent) => void;
  onAddToCart?: (product: ProductShowcaseItem, e: React.MouseEvent) => void;
  priority?: boolean;
}

/**
 * Thẻ ngang cho chế độ danh sách: ảnh vuông cố định bên trái, hãng · danh mục, tên (link chính),
 * mô tả ngắn, giá (flash nếu có), tồn kho và nút mua. Chỉ dùng trường có thật của `ProductShowcaseItem`
 * (không đánh giá/đã bán/thông số). Link ảnh `aria-hidden` để không trùng link tên.
 */
export const ProductListItem = memo(function ProductListItem({
  product,
  onBuyNow,
  onAddToCart,
  priority = false,
}: ProductListItemProps) {
  const unavailable = !product.hasPrice || product.inStock === false;
  const flashPrices = useLiveVariantFlashPrices();
  const flash = product.isSellable ? activeFlashPrice(flashPrices, product.defaultVariantId) : undefined;
  const href = `/products/${product.slug}`;
  // Lưu URL đã lỗi thay vì chép `imageUrl` vào state: dữ liệu làm mới đổi ảnh thì thẻ (memo) vẫn theo kịp.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgSrc = failedSrc === product.imageUrl ? PRODUCT_PLACEHOLDER_IMAGE : product.imageUrl;

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-neutral-200/80 bg-white p-3.5 transition-all duration-200 hover:border-neutral-300 hover:shadow-[0_10px_24px_-8px_rgba(0,0,0,0.08)] sm:flex-row sm:items-center sm:gap-5 sm:p-4">
      <div className="flex min-w-0 flex-1 gap-3.5 sm:items-center sm:gap-5">
        <Link
          href={href}
          tabIndex={-1}
          aria-hidden="true"
          className="relative block aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-xl border border-neutral-100 bg-neutral-50/50 sm:w-44"
        >
          <Image
            src={imgSrc}
            alt={product.name}
            fill
            sizes="(max-width: 639px) 112px, 176px"
            priority={priority}
            onError={() => setFailedSrc(product.imageUrl)}
            className={`object-contain p-2 transition-transform duration-300 ${
              product.inStock === false ? PRODUCT_OUT_OF_STOCK_IMAGE : 'hover:scale-105'
            }`}
          />
          {flash && (
            <span className="pointer-events-none absolute left-1.5 top-1.5 z-10 inline-flex items-center gap-0.5 rounded-full bg-brand-600 px-2 py-0.5 text-3xs font-bold text-white shadow-sm">
              <Zap aria-hidden className="size-2.5 fill-amber-300 text-amber-300" />
              {flash.discountPercent !== null ? `-${flash.discountPercent}%` : 'Flash'}
            </span>
          )}
          {product.inStock === false && (
            <div className={PRODUCT_OUT_OF_STOCK_SCRIM}>
              <span className={PRODUCT_OUT_OF_STOCK_TAG}>Tạm hết</span>
            </div>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <p className="truncate text-3xs font-bold uppercase tracking-wider text-neutral-500">
            {[product.brand ?? 'Chính hãng', product.category].filter(Boolean).join(' · ')}
          </p>
          <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-neutral-950 sm:text-base">
            <Link href={href} className="focus-ring hover:text-brand-600">
              {product.name}
            </Link>
          </h3>
          {product.shortDescription && (
            <p className="mt-1.5 line-clamp-2 hidden text-xs leading-relaxed text-neutral-600 sm:block">
              {product.shortDescription}
            </p>
          )}
        </div>
      </div>

      {/* Cột phải riêng cho Giá, Tồn kho và Hành động — lấp kín 50% khoảng trống trước đây */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3 sm:w-52 sm:shrink-0 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0 sm:text-right">
        <div>
          <div className="flex flex-wrap items-baseline gap-x-2 sm:justify-end">
            {flash ? (
              <>
                <strong className="text-lg font-bold tabular-nums tracking-tight text-brand-600">{flash.priceLabel}</strong>
                <span className="text-xs text-neutral-500 line-through">
                  {flash.originalPriceLabel ?? product.displayPrice}
                </span>
              </>
            ) : (
              <strong
                className={`text-lg font-bold tabular-nums tracking-tight ${productPriceTone(product.inStock, product.hasPrice)}`}
              >
                {product.displayPrice}
              </strong>
            )}
          </div>
        </div>

        {onBuyNow && (
          <div className="flex items-center gap-1.5 sm:justify-end">
            {onAddToCart && (
              <Button
                variant="secondary"
                size="icon"
                onClick={(e) => onAddToCart(product, e)}
                disabled={unavailable}
                className="size-9 shrink-0 rounded-lg"
                title={product.canQuickAdd ? 'Thêm vào giỏ' : 'Mở chi tiết để chọn phiên bản'}
                aria-label={`Thêm ${product.name} vào giỏ`}
              >
                <ShoppingCart aria-hidden className="size-4" />
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              onClick={(e) => onBuyNow(product, e)}
              disabled={unavailable}
              className="h-9 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold"
              aria-label={`Mua ngay ${product.name}`}
            >
              {product.inStock === false ? 'Tạm hết hàng' : 'Mua ngay'}
            </Button>
          </div>
        )}
      </div>
    </article>
  );
});
