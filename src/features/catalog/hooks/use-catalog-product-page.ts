'use client';

import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getListCatalogProductsQueryKey, listCatalogProducts } from '@/generated/api/catalog/catalog';
import type { CatalogBrandFacetDto } from '@/generated/api/catalog/catalog.schemas';
import { CACHE_POLICY } from '@/lib/query/query-cache-policy';
import { useIsMounted } from '@/shared/hooks';
import { isSameCatalogFilters, toListCatalogParams, type CatalogListFilters } from '../model/catalog-filter.constants';
import { CATALOG_PAGE_SIZE, toProductShowcaseItems, type ProductShowcaseItem } from '../model/product.mapper';
import type { CatalogInitialPage } from './use-catalog-filters';

export interface CatalogProductPage {
  products: ProductShowcaseItem[];
  total: number;
  totalPages: number;
  isPending: boolean;
  isError: boolean;
  /** Đang hiện kết quả của trang/bộ lọc trước trong lúc chờ trang mới (giữ lưới, làm mờ). */
  isShowingPreviousResults: boolean;
  /** Thương hiệu kèm số sản phẩm theo bộ lọc hiện tại, cho sidebar. */
  brandFacets: CatalogBrandFacetDto[];
  refetch: () => void;
}

/**
 * Một trang sản phẩm của `/products`, chọn bằng `?page=` (phân trang thật, không tải nối).
 *
 * CONTRACT: `limit` cố định, `page` nằm trong query key (RULE-LIST-03) nên mỗi trang có cache riêng và
 * quay lại trang cũ là tức thì. `initial` là trang server đã lấy: chỉ dùng khi đúng bộ lọc, đúng trang và
 * cùng `limit` — sau mỗi lần chuyển trang route server render lại và đưa trang mới vào đây nên không nháy skeleton.
 */
export function useCatalogProductPage(
  filters: CatalogListFilters,
  page: number,
  initial?: CatalogInitialPage,
): CatalogProductPage {
  const isMounted = useIsMounted();
  const limit = CATALOG_PAGE_SIZE.SCOPED;
  const params = { limit, page, ...toListCatalogParams(filters), includeFacets: true };
  const initialData =
    initial &&
    initial.page.meta.limit === limit &&
    initial.page.meta.page === page &&
    isSameCatalogFilters(initial.filters, filters)
      ? initial.page
      : undefined;

  const query = useQuery({
    queryKey: getListCatalogProductsQueryKey(params),
    queryFn: ({ signal }) => listCatalogProducts(params, undefined, signal),
    initialData,
    initialDataUpdatedAt: initialData ? initial?.fetchedAt : undefined,
    enabled: isMounted,
    // RULE-SKEL-02: đổi trang/bộ lọc thì giữ lưới cũ (làm mờ) tới khi kết quả mới về.
    placeholderData: keepPreviousData,
    ...CACHE_POLICY.CATALOG,
  });

  const data = query.data;
  const products = useMemo(() => toProductShowcaseItems(data ? [data] : []), [data]);

  return {
    products,
    total: data?.meta.total ?? 0,
    totalPages: data?.meta.totalPages ?? 0,
    isPending: query.isPending,
    isError: query.isError && products.length === 0,
    isShowingPreviousResults: query.isPlaceholderData,
    brandFacets: data?.facets?.brands ?? [],
    refetch: () => void query.refetch(),
  };
}
