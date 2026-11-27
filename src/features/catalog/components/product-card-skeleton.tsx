import { Skeleton } from '@/foundation/components/feedback';
import { PRODUCT_CARD_SHELL, PRODUCT_CARD_STAGE } from './product-card.styles';

/**
 * Khung chờ cùng hộp với `ProductCard` (RULE-SKEL-03, CLS = 0): chung vỏ/bục ảnh qua
 * `product-card.styles`, danh mục 1 dòng `text-xs`, tiêu đề 2 dòng `min-h-10`,
 * giá `h-6`, cụm nút `h-10`.
 */
export function ProductCardSkeleton({ withAction = true }: { withAction?: boolean } = {}) {
  return (
    <div aria-hidden className={`flex flex-col ${PRODUCT_CARD_SHELL}`}>
      <Skeleton className={`${PRODUCT_CARD_STAGE} block rounded-none`} />
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <Skeleton className="h-3.5 w-20 rounded-full" />
        <div className="mb-3 mt-1.5 min-h-[2.5rem] space-y-1.5">
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-2/3 rounded" />
        </div>
        <div className="mt-auto flex flex-col gap-2.5 border-t border-neutral-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-6 w-24 rounded" />
          {withAction && (
            <div className="flex items-center gap-1.5">
              <Skeleton className="size-9 shrink-0 rounded-lg" />
              <Skeleton className="h-9 flex-1 rounded-lg sm:w-20 sm:flex-initial" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
