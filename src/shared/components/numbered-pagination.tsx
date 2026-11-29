import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getPageItems } from '@/shared/pagination/page-items';

export interface NumberedPaginationProps {
  /** Trang đang xem (từ 1). */
  page: number;
  totalPages: number;
  /** Đang chờ trang mới: khoá điều hướng để khách không bấm chồng. */
  disabled?: boolean;
  /** Link tới một trang, giữ nguyên bộ lọc trên URL (`toCatalogPageHref`). */
  hrefForPage: (page: number) => string;
  /** Tên vùng điều hướng cho trình đọc màn hình, ví dụ "Phân trang sản phẩm". */
  ariaLabel: string;
}

/** Ô vuông 44px (vùng chạm tối thiểu); kiểu khớp `PaginationControls` của các trang tài khoản. */
const CELL_CLASS =
  'grid size-11 place-items-center rounded-xl border text-sm font-bold tabular-nums transition-colors focus-ring';
const IDLE_CLASS = 'border-control-border bg-control text-on-control hover:border-control-border-strong hover:bg-control-hover';
const CURRENT_CLASS = 'border-selected-border bg-selected text-on-selected';
const DISABLED_CLASS = 'pointer-events-none border-neutral-200 bg-white text-neutral-400 opacity-40';

/**
 * Phân trang số dùng chung (sản phẩm, tin tức). Mỗi ô là `<Link href="?page=N">` thật nên crawler đi được từng trang và
 * chuyển trang giữ nguyên bộ lọc; trang hiện tại là `aria-current="page"`. Ẩn khi chỉ có một trang.
 */
export function NumberedPagination({ page, totalPages, disabled = false, hrefForPage, ariaLabel }: NumberedPaginationProps) {
  if (totalPages <= 1) return null;

  const items = getPageItems(page, totalPages);
  const blocked = (target: number) => disabled || target < 1 || target > totalPages;

  return (
    <nav aria-label={ariaLabel} className="mt-10 flex flex-wrap items-center justify-center gap-2">
      <PageLink label="Trang trước" href={hrefForPage(page - 1)} inactive={blocked(page - 1)}>
        <ChevronLeft aria-hidden className="size-4" />
      </PageLink>

      {items.map((item) =>
        typeof item === 'number' ? (
          <Link
            key={item}
            href={hrefForPage(item)}
            aria-label={`Trang ${item}`}
            aria-current={item === page ? 'page' : undefined}
            aria-disabled={disabled || undefined}
            tabIndex={disabled ? -1 : undefined}
            className={`${CELL_CLASS} ${item === page ? CURRENT_CLASS : IDLE_CLASS} ${disabled ? 'pointer-events-none' : ''}`}
          >
            {item}
          </Link>
        ) : (
          <span key={item} aria-hidden className="grid size-11 place-items-center text-sm font-bold text-neutral-500">
            …
          </span>
        ),
      )}

      <PageLink label="Trang sau" href={hrefForPage(page + 1)} inactive={blocked(page + 1)}>
        <ChevronRight aria-hidden className="size-4" />
      </PageLink>
    </nav>
  );
}

/** Trước/sau: hết trang hoặc đang tải thì là ô mờ không bấm được (không phải link chết). */
function PageLink({
  label,
  href,
  inactive,
  children,
}: {
  label: string;
  href: string;
  inactive: boolean;
  children: React.ReactNode;
}) {
  if (inactive) {
    return (
      <span role="link" aria-disabled="true" aria-label={label} className={`${CELL_CLASS} ${DISABLED_CLASS}`}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} aria-label={label} rel={label === 'Trang trước' ? 'prev' : 'next'} className={`${CELL_CLASS} ${IDLE_CLASS}`}>
      {children}
    </Link>
  );
}
