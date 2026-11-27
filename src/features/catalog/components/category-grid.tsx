import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { CategoryCardView } from '../model/category.mapper';
import { Skeleton, SkeletonText } from '@/foundation/components/feedback';

export function CategoryGrid({ items }: { items: CategoryCardView[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((category) => {
        const Icon = category.icon;
        return (
          <div
            key={category.slug}
            className="group flex flex-col justify-between rounded-2xl border border-neutral-200/80 bg-white transition-all duration-200 hover:border-neutral-300 hover:shadow-[0_12px_28px_-8px_rgba(0,0,0,0.08)]"
          >
            <Link href={`/category/${category.slug}`} className="focus-ring flex flex-col rounded-2xl p-5">
              {category.imageUrl ? (
                <div className="relative mb-4 aspect-[16/9] overflow-hidden rounded-xl bg-neutral-100">
                  <Image
                    src={category.imageUrl}
                    alt={category.title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
              ) : null}

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-neutral-200/80 bg-neutral-50 text-neutral-800 transition-colors group-hover:border-brand-200 group-hover:bg-brand-50 group-hover:text-brand-600">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-neutral-950 transition-colors group-hover:text-brand-600">
                      {category.title}
                    </h2>
                    <span className="mt-0.5 block text-xs font-medium text-neutral-600">
                      {category.itemCountLabel}
                    </span>
                  </div>
                </div>
                <ChevronRight
                  className="mt-1 size-4 shrink-0 text-neutral-400 transition group-hover:translate-x-0.5 group-hover:text-brand-600"
                  aria-hidden
                />
              </div>
            </Link>

            {category.subcategories && category.subcategories.length > 0 && (
              <ul
                className="flex flex-wrap gap-1.5 border-t border-neutral-100 px-5 pb-4 pt-3"
                aria-label={`Danh mục con của ${category.title}`}
              >
                {category.subcategories.map((sub) => (
                  <li key={sub.slug}>
                    <Link
                      href={`/category/${sub.slug}`}
                      className="focus-ring inline-flex min-h-8 items-center rounded-lg border border-neutral-200 bg-neutral-50/70 px-2.5 text-2xs font-medium text-neutral-700 transition hover:border-neutral-900 hover:bg-white hover:text-neutral-950"
                    >
                      {sub.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Khớp đúng hộp của `CategoryGrid` để không gây layout shift (RULE-SKEL-03). */
export function CategoryGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="card-interactive flex flex-col"
        >
          <Skeleton className="aspect-[16/10] rounded-none" />
          <div className="flex flex-1 flex-col justify-between p-6">
            <div>
              <Skeleton className="h-6 w-2/3" />
              <SkeletonText lines={2} className="mt-3" />
            </div>
            <Skeleton className="mt-6 h-4 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
