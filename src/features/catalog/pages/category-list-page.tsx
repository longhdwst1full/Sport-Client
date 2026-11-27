import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Breadcrumb } from '@/foundation/components/navigation';
import type { CatalogCategoryDto } from '@/generated/api/catalog/catalog.schemas';
import { CategoryGrid } from '../components/category-grid';
import { toCategoryTreeCardViews } from '../model/category.mapper';

/**
 * Cây danh mục do route truyền vào (cache dùng chung). CONTRACT: API lỗi thì route truyền mảng rỗng,
 * trang render empty state thay vì lỗi 500 và không bịa dữ liệu.
 */
export function CategoryListPage({ categories }: { categories: CatalogCategoryDto[] }) {
  const items = toCategoryTreeCardViews(categories);

  return (
      <main className="bg-neutral-50/40 pb-20 pt-5 sm:pt-6">
        <div className="page-container">
          <Breadcrumb
            className="mb-4"
            items={[{ label: 'Trang chủ', href: '/' }, { label: 'Danh mục thể thao' }]}
          />

          <div className="border-b border-neutral-200/80 pb-5">
            <h1 className="text-xl font-bold tracking-tight text-neutral-950 sm:text-2xl lg:text-3xl">
              Danh mục thiết bị thể thao
            </h1>
            <p className="mt-1 text-xs text-neutral-600 sm:text-sm">
              Chọn nhóm bộ môn hoặc thiết bị chuyên dụng để lọc nhanh sản phẩm chính hãng phù hợp nhu cầu.
            </p>
          </div>

          <div className="mt-6">
            {items.length > 0 ? (
              <CategoryGrid items={items} />
            ) : (
              <div className="rounded-4xl border border-dashed border-neutral-300 bg-white p-12 text-center">
                <h2 className="text-lg font-bold text-ink">Chưa có danh mục nào để hiển thị</h2>
                <p className="mt-2 text-sm text-neutral-500">
                  Danh mục đang được cập nhật.
                </p>
                <Link
                  href="/products"
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-neutral-800"
                >
                  Xem tất cả sản phẩm
                  <ArrowRight aria-hidden className="size-4" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </main>
  );
}
