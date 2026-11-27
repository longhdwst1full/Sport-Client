'use client';

import React, { memo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ShoppingCart, Sparkles, Zap } from 'lucide-react';
import { Button } from '@/foundation/components/buttons';
import { PRODUCT_PLACEHOLDER_IMAGE } from '@/shared/constants';
import type { ProductShowcaseItem } from '../model/product.mapper';
import { activeFlashPrice, useLiveVariantFlashPrices } from '../hooks/use-variant-flash-prices';
import {
  PRODUCT_CARD_SHELL,
  PRODUCT_CARD_STAGE,
  PRODUCT_OUT_OF_STOCK_IMAGE,
  PRODUCT_OUT_OF_STOCK_SCRIM,
  PRODUCT_OUT_OF_STOCK_TAG,
} from './product-card.styles';

export interface ProductCardProps {
  product: ProductShowcaseItem;
  onBuyNow?: (product: ProductShowcaseItem, e: React.MouseEvent) => void;
  /** Có thì hiện nút giỏ dạng icon cạnh "Mua ngay". */
  onAddToCart?: (product: ProductShowcaseItem, e: React.MouseEvent) => void;
  priority?: boolean;
}

/** Nhãn tooltip/aria của nút mua — tách khỏi JSX để thứ tự ưu tiên trạng thái dễ đọc. */
function buyTitle(product: ProductShowcaseItem): string {
  if (product.inStock === false) return 'Sản phẩm tạm hết hàng';
  if (!product.hasPrice) return 'Sản phẩm chưa có giá';
  return product.isSellable ? 'Mua ngay' : 'Mở chi tiết để chọn phiên bản';
}

/**
 * Thẻ sản phẩm gọn sắc: bỏ hiệu ứng Reveal dễ kẹt ẩn hàng dưới, khung ảnh 4:3 sạch,
 * nhãn thương hiệu + trạng thái tồn kho, mô tả ngắn desktop và cụm giá / nút gọn.
 */
export const ProductCard = memo(function ProductCard({
  product,
  onBuyNow,
  onAddToCart,
  priority = false,
}: ProductCardProps) {
  const unavailable = !product.hasPrice || product.inStock === false;
  const href = `/products/${product.slug}`;
  // Lưu URL đã lỗi thay vì chép `imageUrl` vào state: dữ liệu làm mới đổi ảnh thì thẻ (memo) vẫn theo kịp.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgSrc = failedSrc === product.imageUrl ? PRODUCT_PLACEHOLDER_IMAGE : product.imageUrl;

  // Giá flash của biến thể mặc định (biến thể mà nút giỏ/Mua ngay đưa vào giỏ).
  const flashPrices = useLiveVariantFlashPrices();
  const flash = product.isSellable ? activeFlashPrice(flashPrices, product.defaultVariantId) : undefined;
  const eyebrowLabel = product.brand ?? product.category;

  return (
    <article className={`group relative flex flex-col ${PRODUCT_CARD_SHELL}`}>
      {/* Khung ảnh 4:3 sạch */}
      <div className={PRODUCT_CARD_STAGE}>
        <Link href={href} className="relative block size-full focus-ring" tabIndex={-1} aria-hidden="true">
          <Image
            src={imgSrc}
            alt={product.name}
            fill
            sizes="(max-width: 767px) 50vw, (max-width: 1279px) 33vw, 320px"
            priority={priority}
            onError={() => setFailedSrc(product.imageUrl)}
            className={`object-contain p-2.5 transition-transform duration-300 ease-out sm:p-3 ${
              product.inStock === false ? PRODUCT_OUT_OF_STOCK_IMAGE : 'group-hover:scale-105'
            }`}
          />
        </Link>

        {(flash || product.productType === 'BUNDLE') && (
          <div className="pointer-events-none absolute left-2.5 top-2.5 z-10 flex flex-wrap items-center gap-1.5">
            {flash ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-brand-600 px-2 py-0.5 text-3xs font-bold text-white shadow-xs">
                <Zap aria-hidden className="size-2.5 fill-amber-300 text-amber-300" />
                {flash.discountPercent !== null ? `-${flash.discountPercent}%` : 'FLASH SALE'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-3xs font-bold text-neutral-950 shadow-xs">
                <Sparkles aria-hidden className="size-2.5" />
                COMBO PRO
              </span>
            )}
          </div>
        )}

        {product.inStock === false && (
          <div className={PRODUCT_OUT_OF_STOCK_SCRIM}>
            <span className={PRODUCT_OUT_OF_STOCK_TAG}>Tạm hết</span>
          </div>
        )}
      </div>

      {/* Thông tin */}
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <span className="truncate text-3xs font-bold uppercase tracking-wider text-neutral-500">
          {eyebrowLabel}
        </span>

        <h3 className="mb-3 mt-1.5 line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-5 text-neutral-950 transition-colors group-hover:text-brand-600">
          <Link href={href} className="focus-ring" title={product.name}>
            {product.name}
          </Link>
        </h3>

        <div className="mt-auto flex flex-col gap-2.5 border-t border-neutral-100 pt-3 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
          <div className="min-w-0">
            {flash ? (
              <>
                <strong className="block whitespace-nowrap text-base font-bold tabular-nums tracking-tight text-brand-600 sm:text-lg">
                  {flash.priceLabel}
                </strong>
                <span className="block truncate text-2xs font-medium text-neutral-500 line-through">
                  {flash.originalPriceLabel ?? product.displayPrice}
                </span>
              </>
            ) : (
              <strong
                className={`block whitespace-nowrap text-base font-bold tabular-nums tracking-tight sm:text-lg ${
                  product.hasPrice ? 'text-neutral-950' : 'text-neutral-600'
                }`}
              >
                {product.displayPrice}
              </strong>
            )}
          </div>

          {unavailable ? (
            <Link
              href={href}
              className="focus-ring-tight inline-flex h-9 shrink-0 items-center text-xs font-semibold text-neutral-600 transition group-hover:text-neutral-950"
            >
              Chi tiết →
            </Link>
          ) : onBuyNow ? (
            <div className="relative z-10 flex shrink-0 items-center gap-1.5">
              {onAddToCart && (
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={(e) => onAddToCart(product, e)}
                  className="size-9 rounded-lg"
                  title={product.isSellable ? 'Thêm vào giỏ hàng' : 'Mở chi tiết để chọn phiên bản'}
                  aria-label={`Thêm ${product.name} vào giỏ hàng`}
                >
                  <ShoppingCart aria-hidden className="size-4" />
                </Button>
              )}
              <Button
                variant="primary"
                size="sm"
                onClick={(e) => onBuyNow(product, e)}
                className="h-9 flex-1 whitespace-nowrap rounded-lg px-3 text-xs font-semibold sm:flex-initial"
                title={buyTitle(product)}
                aria-label={`Mua ngay ${product.name}`}
              >
                Mua ngay
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
});

export { ProductCardSkeleton } from './product-card-skeleton';
