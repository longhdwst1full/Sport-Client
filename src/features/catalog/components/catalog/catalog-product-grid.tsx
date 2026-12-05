'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ChevronDown, RotateCcw, Search } from 'lucide-react';
import { Button, buttonVariants } from '@/foundation/components/buttons';
import { EmptyState, InlineAlert } from '@/foundation/components/feedback';
import type { ProductShowcaseItem } from '../../model/product.mapper';
import { trimToFullRows } from '@/shared/grid/full-rows';
import { useCardAddToCart, useCardBuyNow } from '../../hooks/use-card-buy-now';
import { ProductCard, ProductCardSkeleton } from '../product-card';
import { ProductListItem } from '../product-list-item';
import { ProductListItemSkeleton } from '../product-list-item-skeleton';
import type { CatalogViewMode } from '../../hooks/use-catalog-view-mode';

/** Props trạng thái trùng tên với kết quả `useProductShowcase` để nơi gọi spread thẳng. */
interface CatalogProductGridProps {
  isPending: boolean;
  isError: boolean;
  /** Đang hiện kết quả của bộ lọc trước trong lúc chờ kết quả mới: giữ lưới, làm mờ. */
  isShowingPreviousResults?: boolean;
  refetch: () => void;
  products: ProductShowcaseItem[];
  /** Tổng số sản phẩm từ API để tính thanh tiến độ (progress bar) khi tải thêm. */
  total?: number;
  /**
   * Hiện "Đang hiển thị X trên Y" + thanh tiến độ dưới lưới. Tắt ở màn đã có số đếm trên thanh công cụ
   * (danh sách sản phẩm: `CatalogToolbar`) để không lặp hai lần.
   */
  showProgress?: boolean;
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
  /** Tải nối ("Xem thêm"): chỉ lưới trưng bày trang chủ/danh mục dùng; `/products` phân trang nên bỏ trống. */
  hasMore?: boolean;
  isLoadingMore?: boolean;
  isLoadMoreError?: boolean;
  loadMore?: () => void;
  /**
   * Có thì "Xem thêm" là liên kết sang màn danh sách (không tải nối tại chỗ). Trang chủ dùng để đưa khách
   * sang `/products` có phân trang, bộ lọc và URL chia sẻ được.
   */
  viewAllHref?: string;
  /** Lưới cột/khoảng cách riêng của nơi dùng (lưới trưng bày trang chủ rộng hơn, không có sidebar). */
  gridClassName?: string;
  errorTitle?: string;
  /** Thay khối "không tìm thấy" mặc định (vd. lưới trưng bày không có bộ lọc để xoá). */
  emptyState?: ReactNode;
  /** Mặc định `grid`; `list` hiện thẻ ngang một cột (cùng dữ liệu, cùng trạng thái). */
  viewMode?: CatalogViewMode;
}

const GRID_CLASS = 'grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3';
/** Bội của số cột (2 → 3) của mọi lưới sản phẩm dùng component này; cũng là số thẻ khung chờ. */
const FULL_ROW_MULTIPLE = 12;
const LIST_CLASS = 'flex flex-col gap-3 sm:gap-4';
/** Danh sách một cột: khung chờ vừa một màn hình, không cần bội số hàng. */
const LIST_SKELETON_COUNT = 6;

export function CatalogProductGrid({
  isPending,
  isError,
  isShowingPreviousResults = false,
  refetch,
  products,
  total,
  showProgress = false,
  hasActiveFilters = false,
  onResetFilters,
  hasMore = false,
  isLoadingMore = false,
  isLoadMoreError = false,
  loadMore,
  viewAllHref,
  gridClassName = GRID_CLASS,
  errorTitle = 'Không thể tải danh sách sản phẩm lúc này.',
  emptyState,
  viewMode = 'grid',
}: CatalogProductGridProps) {
  const isList = viewMode === 'list';
  const layoutClass = isList ? LIST_CLASS : gridClassName;
  const onBuyNow = useCardBuyNow();
  const onAddToCart = useCardAddToCart();
  const hasProducts = products.length > 0;
  // Còn trang sau thì không để thẻ lẻ ở hàng cuối; hết hàng thì hiện đủ.
  const visibleProducts = isList ? products : trimToFullRows(products, FULL_ROW_MULTIPLE, hasMore);

  // RULE-SKEL-05: skeleton chỉ khi chưa có gì để hiện; có dữ liệu thì giữ lưới.
  if (!hasProducts && isPending) {
    return (
      <div className={layoutClass} role="status" aria-label="Đang tải danh sách sản phẩm">
        {Array.from({ length: isList ? LIST_SKELETON_COUNT : FULL_ROW_MULTIPLE }, (_, index) =>
          isList ? <ProductListItemSkeleton key={index} /> : <ProductCardSkeleton key={index} />,
        )}
      </div>
    );
  }

  const retryButton = (
    <Button
      variant="primary"
      size="sm"
      onClick={refetch}
      className="rounded-full px-5 text-xs font-bold"
    >
      <RotateCcw aria-hidden className="size-3.5" /> Thử lại
    </Button>
  );

  if (!hasProducts && isError) {
    return (
      <InlineAlert role="alert" className="rounded-3xl border border-red-200 bg-red-50/70 p-8 text-center text-red-800">
        <p className="font-bold">{errorTitle}</p>
        <div className="mt-4">{retryButton}</div>
      </InlineAlert>
    );
  }

  if (!hasProducts) {
    return (
      emptyState ?? (
        <EmptyState
          className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-neutral-300 bg-white px-4 py-16 text-center"
          iconWrapClassName="mb-4 grid size-14 place-items-center rounded-2xl bg-neutral-50 text-neutral-900"
          icon={<Search aria-hidden className="size-6" />}
          titleAs="h3"
          titleClassName="text-base font-bold text-neutral-900"
          title="Không tìm thấy sản phẩm phù hợp"
          descriptionClassName="mt-1 max-w-sm text-xs text-neutral-600"
          description="Rất tiếc không có thiết bị nào đáp ứng các bộ lọc hiện tại. Bạn vui lòng thử xóa bớt bộ lọc hoặc tìm kiếm từ khóa khác."
          actions={
            hasActiveFilters && onResetFilters ? (
              <Button size="sm" onClick={onResetFilters} className="mt-5 gap-1.5 rounded-full px-5 text-xs font-bold shadow-sm">
                <RotateCcw aria-hidden className="size-3.5" />
                <span>Xóa tất cả bộ lọc</span>
              </Button>
            ) : null
          }
        />
      )
    );
  }

  return (
    <>
      {/* Làm mới thất bại nhưng vẫn còn dữ liệu cũ: giữ lưới, báo lỗi gọn phía trên. */}
      {isError && (
        <InlineAlert
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50/70 px-4 py-3 text-sm text-red-800"
        >
          <span className="font-semibold">Chưa cập nhật được danh sách mới nhất.</span>
          {retryButton}
        </InlineAlert>
      )}

      <div
        className={`${layoutClass} transition-opacity ${isShowingPreviousResults ? 'opacity-60' : ''}`}
        aria-busy={isShowingPreviousResults}
      >
        {visibleProducts.map((product) =>
          isList ? (
            <ProductListItem key={product.id} product={product} onBuyNow={onBuyNow} onAddToCart={onAddToCart} />
          ) : (
            <ProductCard key={product.id} product={product} onBuyNow={onBuyNow} onAddToCart={onAddToCart} />
          ),
        )}
      </div>

      {hasMore && !isShowingPreviousResults && (
        <div className="mt-10 flex flex-col items-center gap-3.5">
          {showProgress && total !== undefined && total > 0 && (
            <div className="w-full max-w-xs text-center space-y-1.5">
              <div className="text-xs font-semibold text-neutral-500">
                Đang hiển thị <span className="font-bold text-neutral-900">{visibleProducts.length}</span> trên <span className="font-bold text-neutral-900">{total}</span> sản phẩm
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200/80">
                <div
                  className="h-full rounded-full bg-neutral-900 transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.round((visibleProducts.length / total) * 100))}%` }}
                />
              </div>
            </div>
          )}

          {isLoadingMore && (
            <div className={`${layoutClass} w-full`} aria-hidden="true">
              {Array.from({ length: isList ? LIST_SKELETON_COUNT : FULL_ROW_MULTIPLE }, (_, i) =>
                isList ? <ProductListItemSkeleton key={i} /> : <ProductCardSkeleton key={i} />,
              )}
            </div>
          )}
          {viewAllHref ? (
            <Link
              href={viewAllHref}
              className={buttonVariants({ variant: 'secondary', className: 'rounded-full px-6' })}
            >
              Xem thêm
              <ChevronDown className="size-4" aria-hidden="true" />
            </Link>
          ) : (
            <Button
              variant="secondary"
              onClick={loadMore}
              disabled={isLoadingMore}
              className="rounded-full px-6 disabled:opacity-60"
            >
              {isLoadingMore
                ? 'Đang tải…'
                : isLoadMoreError
                  ? 'Tải thêm chưa được — thử lại'
                  : 'Xem thêm'}
              {!isLoadingMore && <ChevronDown className="size-4" aria-hidden="true" />}
            </Button>
          )}
        </div>
      )}

      {showProgress && !hasMore && hasProducts && !isShowingPreviousResults && total !== undefined && total > 0 && (
        <div className="mt-12 flex flex-col items-center gap-2 text-center text-xs font-semibold text-neutral-600">
          <div className="h-1 w-12 rounded-full bg-neutral-200" />
          <span>Đã hiển thị toàn bộ {total} sản phẩm</span>
        </div>
      )}
    </>
  );
}
