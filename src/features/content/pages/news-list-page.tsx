import { Breadcrumb } from '@/foundation/components/navigation';
import { NewsListFeed } from '../components/news-list-feed';
import type { ContentPostView } from '../model/content-post.mapper';
import type { NewsListParams } from '../model/news-list-params';

/**
 * Server component: h1, breadcrumb, phần giới thiệu và trang bài viết hiện tại (route lấy ở server theo
 * `?page=`/`?type=`) có sẵn trong HTML cho SEO. `isError` khi API lỗi lúc render.
 */
export function NewsListPage({
  posts,
  params,
  totalPages,
  isError,
}: {
  posts: ContentPostView[];
  params: NewsListParams;
  totalPages: number;
  isError?: boolean;
}) {
  return (
    <div className="page-shell">
      <main className="page-container">
        <Breadcrumb
          className="mb-6"
          items={[
            { label: 'Trang chủ', href: '/' },
            { label: 'Kiến thức luyện tập & Tin tức' },
          ]}
        />

        <div className="max-w-2xl">
          <span className="rounded-full bg-neutral-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-neutral-900">
            Bảo An Sport Journal
          </span>
          <h1 className="mt-3 text-3xl font-bold text-ink sm:text-5xl">
            Kiến thức tập luyện & Tin tức thể thao
          </h1>
        </div>

        <NewsListFeed posts={posts} params={params} totalPages={totalPages} isError={isError} />
      </main>
    </div>
  );
}
