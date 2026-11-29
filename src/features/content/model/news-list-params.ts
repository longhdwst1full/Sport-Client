import { EDITORIAL_POST_TYPES } from './content-post.mapper';

export type NewsPostTypeFilter = (typeof EDITORIAL_POST_TYPES)[number];

/** Trần của API (`page` tối đa 10000); URL gõ tay vượt trần thì kẹp lại để không bị 400. */
export const NEWS_MAX_PAGE = 10_000;

export interface NewsListParams {
  page: number;
  /** `undefined` = "Tất cả". Chỉ nhận loại bài biên tập; giá trị lạ bị bỏ qua. */
  type?: NewsPostTypeFilter;
}

/** `?page=` và `?type=` do người dùng gõ được nên không tin: sai định dạng → trang 1 / Tất cả. */
export function parseNewsListParams(raw: { page?: string | string[]; type?: string | string[] }): NewsListParams {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const page = Number(first(raw.page));
  const type = EDITORIAL_POST_TYPES.find((entry) => entry === first(raw.type));
  return {
    page: Number.isSafeInteger(page) && page >= 1 ? Math.min(page, NEWS_MAX_PAGE) : 1,
    ...(type ? { type } : {}),
  };
}

/** Link tới một trang/bộ lọc của `/news`; trang 1 và "Tất cả" bỏ tham số để mỗi nội dung chỉ có một URL chuẩn. */
export function toNewsHref({ page, type }: NewsListParams): string {
  const params = new URLSearchParams();
  if (type) params.set('type', type);
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return query ? `/news?${query}` : '/news';
}
