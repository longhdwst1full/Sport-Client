import { getPageItems, toPageHref, type PageItem } from '@/shared/pagination/page-items';

/** `/products` dùng chung bộ dựng dải số trang và link trang với các trang danh sách khác (`shared/pagination`). */
export type CatalogPageItem = PageItem;
export const getCatalogPageItems = getPageItems;
export const toCatalogPageHref = toPageHref;
