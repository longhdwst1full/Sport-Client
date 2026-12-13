'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { getListProductReviewsQueryOptions } from '@/generated/api/reviews/reviews';
import { CACHE_POLICY } from '@/lib/query/query-cache-policy';
import {
  toRatingBreakdown,
  toReviewView,
  type RatingBreakdownRow,
  type ReviewView,
} from '../model/review.mapper';

/** Số đánh giá mỗi lần gọi API; các trang sau chỉ tải khi khách bấm "Xem thêm". */
export const REVIEWS_PAGE_SIZE = 50;

export function useProductReviews(productSlug: string): {
  reviews: ReviewView[];
  total: number;
  averageRating: number;
  breakdown: RatingBreakdownRow[];
  isPending: boolean;
  isError: boolean;
  /** Server còn trang đánh giá chưa tải. */
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMore: () => void;
} {
  const [pageCount, setPageCount] = useState(1);
  const results = useQueries({
    queries: Array.from({ length: pageCount }, (_, index) =>
      getListProductReviewsQueryOptions(
        productSlug,
        { page: index + 1, limit: REVIEWS_PAGE_SIZE },
        // Đánh giá hiển thị ngay sau khi khách gửi nên vẫn dùng mức CATALOG như chi tiết sản phẩm
        // (đủ tươi khi khách đi qua lại giữa các sản phẩm); submit thành công tự invalidate query này.
        { query: { enabled: Boolean(productSlug), ...CACHE_POLICY.CATALOG } },
      ),
    ),
  });

  const first = results[0];
  const last = results[results.length - 1];
  const items = results.flatMap((result) => result.data?.items ?? []);
  const reviews = useMemo(() => items.map(toReviewView), [items]);
  const loadMore = useCallback(() => setPageCount((count) => count + 1), []);

  return {
    reviews,
    total: first?.data?.total ?? 0,
    // Điểm trung bình do server tính trên toàn bộ đánh giá đã duyệt,
    // không tính lại từ các trang đã tải.
    averageRating: first?.data?.averageRating ?? 0,
    breakdown: useMemo(() => toRatingBreakdown(reviews), [reviews]),
    isPending: first?.isPending ?? true,
    isError: Boolean(first?.isError),
    hasMore: Boolean(last?.data?.hasMore),
    isLoadingMore: pageCount > 1 && Boolean(last?.isPending),
    loadMore,
  };
}
