import { redirect } from 'next/navigation';
import { NEWS_PAGE_SIZE, NewsListPage, parseNewsListParams, toNewsHref, toNewsPostViews } from '@/features/content';
import { listPublishedPosts } from '@/generated/api/content/content';
import { buildPageMetadata } from '@/lib/seo/page-metadata';

export const metadata = buildPageMetadata({
  title: 'Tin tức & Kiến thức thể thao',
  description:
    'Bài viết kỹ thuật tập luyện, cẩm nang chọn thiết bị tập gym, xe đạp tập, bóng bàn và kinh nghiệm bảo dưỡng từ Bảo An Sport.',
  path: '/news',
});

/** Trang bài viết theo `?page=`/`?type=`; lỗi API thì trả `undefined` để trang hiện khối lỗi thay vì lỗi 500. */
async function loadPage(params: ReturnType<typeof parseNewsListParams>) {
  try {
    const result = await listPublishedPosts({ page: params.page, limit: NEWS_PAGE_SIZE, ...(params.type ? { postType: params.type } : {}) });
    return { posts: toNewsPostViews(result.items), totalPages: Math.ceil(result.meta.total / result.meta.limit) };
  } catch {
    return undefined;
  }
}

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string | string[]; type?: string | string[] }> }) {
  const params = parseNewsListParams(await searchParams);
  const result = await loadPage(params);
  // Số trang vượt tổng (link cũ, gõ tay): về trang cuối thay vì danh sách trống.
  if (result && result.totalPages > 0 && params.page > result.totalPages) {
    redirect(toNewsHref({ ...params, page: result.totalPages }));
  }
  return (
    <NewsListPage posts={result?.posts ?? []} params={params} totalPages={result?.totalPages ?? 0} isError={!result} />
  );
}
