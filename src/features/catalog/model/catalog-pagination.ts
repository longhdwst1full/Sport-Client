/** Một ô trong dải số trang: số trang hoặc dấu "…" (ở đầu/cuối dải). */
export type CatalogPageItem = number | 'start-gap' | 'end-gap';

/** Số ô tối đa của dải; luôn đủ 7 ô khi nhiều trang nên thanh phân trang không nhảy độ rộng khi chuyển trang. */
const MAX_SLOTS = 7;

/**
 * Dải số trang gọn: 1 … trang-1 trang trang+1 … cuối. Từ 7 trang trở xuống hiện hết; nhiều hơn thì luôn
 * đúng 7 ô (trang đầu, trang cuối, cửa sổ quanh trang hiện tại, tối đa hai dấu "…").
 */
export function getCatalogPageItems(page: number, totalPages: number): CatalogPageItem[] {
  if (totalPages <= MAX_SLOTS) return Array.from({ length: totalPages }, (_, index) => index + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, 'end-gap', totalPages];
  if (page >= totalPages - 3) {
    return [1, 'start-gap', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, 'start-gap', page - 1, page, page + 1, 'end-gap', totalPages];
}

/**
 * Link tới một trang, giữ nguyên mọi tham số lọc khác trên URL. Trang 1 bỏ `?page=` để chỉ có một URL
 * chuẩn cho trang đầu (không có `?page=1` trùng nội dung).
 */
export function toCatalogPageHref(pathname: string, searchParams: URLSearchParams, page: number): string {
  const next = new URLSearchParams(searchParams.toString());
  if (page > 1) next.set('page', String(page));
  else next.delete('page');
  const query = next.toString();
  return query ? `${pathname}?${query}` : pathname;
}
