'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Breadcrumb } from '@/foundation/components/navigation';
import { Search } from 'lucide-react';
import { Skeleton } from '@/foundation/components/feedback';
import { ProductsCatalogView } from '../components/products-catalog-view';
import { ProductCardSkeleton } from '../components/product-card';

function SearchContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';

  return (
    <div className="bg-neutral-50/40 pb-20 pt-5 sm:pt-6">
      <main className="page-container">
        <Breadcrumb
          className="mb-4"
          items={[{ label: 'Trang chủ', href: '/' }, { label: 'Tìm kiếm sản phẩm' }]}
        />

        {/* Header tìm kiếm gọn nhẹ: nối thẳng sang ProductsCatalogView đầy đủ lọc giá, hãng, tồn kho & sắp xếp */}
        <div className="mb-6 flex flex-wrap items-center gap-3 border-b border-neutral-200/80 pb-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-neutral-200 bg-white text-brand-600">
            <Search aria-hidden className="size-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-neutral-950 sm:text-2xl">
              {query ? (
                <>
                  Kết quả tìm kiếm: <span className="text-brand-600">&ldquo;{query}&rdquo;</span>
                </>
              ) : (
                'Tìm kiếm sản phẩm thể thao'
              )}
            </h1>
            <p className="mt-0.5 text-xs text-neutral-600">
              Lọc thêm theo danh mục, khoảng giá, thương hiệu hoặc tình trạng còn hàng bên dưới.
            </p>
          </div>
        </div>

        <ProductsCatalogView />
      </main>
    </div>
  );
}

/** Khung chờ trùng bố cục SearchContent */
function SearchPageSkeleton() {
  return (
    <div className="page-shell" role="status" aria-label="Đang tải kết quả tìm kiếm">
      <div className="page-container">
        <Skeleton className="mb-6 h-4 w-48 rounded" />
        <Skeleton className="h-24 rounded-3xl sm:h-28" />
        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 12 }, (_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function SearchPage() {
  return (
    <Suspense fallback={<SearchPageSkeleton />}>
      <SearchContent />
    </Suspense>
  );
}
