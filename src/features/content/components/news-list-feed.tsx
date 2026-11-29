import Link from 'next/link';
import { ArrowRight, Calendar, ChevronRight, Clock } from 'lucide-react';
import { EmptyState } from '@/foundation/components/feedback';
import { toggleChipClassName } from '@/foundation/components/tabs-chips';
import { NumberedPagination } from '@/shared/components/numbered-pagination';
import { CoverImage } from './cover-image';
import { CONTENT_POST_TYPE_LABELS, type ContentPostView, EDITORIAL_POST_TYPES } from '../model/content-post.mapper';
import { toNewsHref, type NewsListParams } from '../model/news-list-params';

const FOCUS_RING =
  'focus-ring';

/**
 * Danh sách `/news` (server component): bộ lọc loại bài và phân trang số đều là link thật tới
 * `/news?type=…&page=N`, nên mỗi trang/bộ lọc là một URL riêng, crawler đi được và không cần JS.
 * Bài đầu của trang 1 (xem "Tất cả") là bài nổi bật; các trang sau hiện lưới đầy đủ.
 */
export function NewsListFeed({
  posts,
  params,
  totalPages,
  isError = false,
}: {
  posts: ContentPostView[];
  params: NewsListParams;
  totalPages: number;
  /** API lỗi lúc server render: hiện khối lỗi kèm link tải lại, không để trang trắng. */
  isError?: boolean;
}) {
  const { page, type } = params;
  const featured = page === 1 && !type ? posts[0] : undefined;
  // Bài nổi bật đã hiện to ở trên thì lưới không lặp lại nó.
  const gridItems = featured ? posts.slice(1) : posts;

  return (
    <>
      {/* Category Filter */}
      <nav className="mt-8 flex flex-wrap gap-2" aria-label="Lọc theo loại bài viết">
        {[undefined, ...EDITORIAL_POST_TYPES].map((entry) => (
          <Link
            key={entry ?? 'ALL'}
            href={toNewsHref({ page: 1, type: entry })}
            aria-current={type === entry ? 'page' : undefined}
            className={toggleChipClassName(type === entry, 'px-5')}
          >
            {entry ? (CONTENT_POST_TYPE_LABELS[entry] ?? entry) : 'Tất cả'}
          </Link>
        ))}
      </nav>

      {/* Featured Hero Article */}
      {featured && (
        <article className="mt-10 overflow-hidden surface-card shadow-sm transition hover:shadow-lg lg:grid lg:grid-cols-[1.2fr_0.8fr] lg:rounded-4xl">
          <Link
            href={`/news/${featured.slug}`}
            className="relative aspect-[16/10] bg-neutral-100 block overflow-hidden lg:aspect-auto lg:min-h-[420px]"
            tabIndex={-1}
            aria-hidden="true"
          >
            <CoverImage
              src={featured.coverUrl}
              alt={featured.title}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 60vw"
              className="object-cover transition duration-500 hover:scale-105"
            />
          </Link>
          <div className="flex flex-col justify-between p-6 sm:p-10 lg:p-12">
            <div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-neutral-900">
                <span className="rounded-full bg-neutral-50 px-2.5 py-0.5 uppercase tracking-wider">
                  {featured.categoryLabel}
                </span>
                {featured.readTimeLabel && (
                  <span className="flex items-center gap-1 text-neutral-500">
                    <Clock className="size-3.5" aria-hidden="true" /> {featured.readTimeLabel}
                  </span>
                )}
              </div>

              <h2 className="mt-4 text-2xl font-bold leading-tight text-ink sm:text-3xl">
                <Link href={`/news/${featured.slug}`} className={`rounded hover:text-neutral-900 ${FOCUS_RING}`}>
                  {featured.title}
                </Link>
              </h2>

              <p className="mt-4 text-sm leading-relaxed text-neutral-600 sm:text-base">
                {featured.excerpt}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-6">
              <span className="text-xs font-bold text-neutral-500">{featured.publishedLabel}</span>
              <Link
                href={`/news/${featured.slug}`}
                className={`inline-flex min-h-11 items-center gap-2 rounded text-sm font-bold text-neutral-900 hover:text-neutral-950 ${FOCUS_RING}`}
              >
                <span>Đọc toàn bộ bài viết</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </article>
      )}

      {/* Grid of Articles */}
      <h2 className="sr-only">Danh sách bài viết</h2>
      {isError ? (
        <div role="alert" className="mt-12 rounded-4xl border border-dashed border-neutral-300 bg-white p-8 text-center sm:p-12">
          <h3 className="text-lg font-bold text-ink">Không tải được bài viết</h3>
          <p className="mt-2 text-sm text-neutral-500">Vui lòng thử lại sau ít phút.</p>
          <Link href={toNewsHref(params)} className={`mt-6 inline-flex min-h-11 items-center rounded-full border border-control-border bg-control px-6 text-sm font-bold text-on-control ${FOCUS_RING}`}>
            Thử lại
          </Link>
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          className="mt-12 rounded-4xl border border-dashed border-neutral-300 bg-white p-8 text-center sm:p-12"
          titleAs="h3"
          titleClassName="text-lg font-bold text-ink"
          title="Chưa có bài viết trong mục này"
          descriptionClassName="mt-2 text-sm text-neutral-500"
          description="Nội dung đang được cập nhật."
        />
      ) : gridItems.length > 0 ? (
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {gridItems.map((item) => (
            <article
              key={item.id}
              className="group flex flex-col overflow-hidden rounded-4xl border border-neutral-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              <Link
                href={`/news/${item.slug}`}
                className="relative aspect-[16/10] overflow-hidden bg-neutral-100 block"
                tabIndex={-1}
                aria-hidden="true"
              >
                <CoverImage
                  src={item.coverUrl}
                  alt={item.title}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-neutral-800 shadow-sm backdrop-blur">
                  {item.categoryLabel}
                </div>
              </Link>

              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="flex items-center gap-2 text-xs text-neutral-500">
                  <Calendar className="size-3.5" aria-hidden="true" />
                  <span>{item.publishedLabel}</span>
                  {item.readTimeLabel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <Clock className="size-3.5" aria-hidden="true" />
                      <span>{item.readTimeLabel}</span>
                    </>
                  )}
                </div>

                <h3 className="mt-3 text-lg font-bold leading-snug text-ink transition group-hover:text-neutral-900">
                  <Link href={`/news/${item.slug}`} className={`rounded ${FOCUS_RING}`}>
                    {item.title}
                  </Link>
                </h3>

                <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-neutral-500">
                  {item.excerpt}
                </p>

                <div className="mt-auto flex items-center justify-between border-t border-neutral-100 pt-3">
                  <span className="text-2xs font-bold uppercase tracking-wider text-neutral-500">
                    {item.categoryLabel}
                  </span>
                  <Link
                    href={`/news/${item.slug}`}
                    aria-label={`Chi tiết: ${item.title}`}
                    className={`inline-flex min-h-11 items-center gap-1 rounded px-1 text-xs font-bold text-neutral-900 underline-offset-2 transition hover:underline ${FOCUS_RING}`}
                  >
                    Đọc tiếp <ChevronRight className="size-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {!isError && (
        <NumberedPagination
          page={page}
          totalPages={totalPages}
          hrefForPage={(target) => toNewsHref({ page: target, type })}
          ariaLabel="Phân trang bài viết"
        />
      )}
    </>
  );
}
