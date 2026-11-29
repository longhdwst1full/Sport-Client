import { NumberedPagination, type NumberedPaginationProps } from '@/shared/components/numbered-pagination';

export type CatalogPaginationProps = Omit<NumberedPaginationProps, 'ariaLabel'>;

/** Phân trang số của `/products`: chỉ gắn tên vùng điều hướng; hành vi nằm ở `NumberedPagination`. */
export function CatalogPagination(props: CatalogPaginationProps) {
  return <NumberedPagination {...props} ariaLabel="Phân trang sản phẩm" />;
}
