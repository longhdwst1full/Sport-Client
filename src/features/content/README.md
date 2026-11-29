# Storefront Content — maintenance note

> **Document version:** 2.9.0
>
> **Last updated:** 2026-11-29
>
> **Change summary:** `/news` phân trang số `?page=` + lọc loại bài `?type=` (link thật, server render theo URL, 12 bài/trang, trang 1 có bài nổi bật); bỏ "Xem thêm" và hook `usePaginatedContentPosts`; số trang vượt tổng → chuyển về trang cuối. Trước đó: `PolicyArticles` (nội dung nhiều bài chính sách, tải lười) thay `PolicyDialogLink`/`PolicyDialog`.

## Phạm vi

| Trong phạm vi | Ngoài phạm vi |
| --- | --- |
| Trang `/news`, rail bài viết trên trang chủ | Soạn/duyệt nội dung — thuộc Admin |
| Map DTO bài viết sang view model của list/rail | SEO chi tiết bài — thuộc `app/news/[slug]` |

## Server/client boundary

`pages/news-list-page.tsx` là server component (h1, breadcrumb; route `/news` lấy trang 1 ở server, ISR 300s) và chỉ bọc island client `components/news-list-feed.tsx` (bộ lọc + "Xem thêm" từ trang 2; server lỗi thì island tự tải trang 1). `components/content-stories.tsx` dùng `initialPosts` từ server, không gọi lại API khi đã có. `BannerPicture` dùng `<picture>` + `getImageProps` để chỉ tải một nguồn ảnh (mobile/desktop).

## Public entry

`index.ts` — `NewsListPage`, `ContentStories`, `useContentStories`.

## Generated operation

| Dùng | Nguồn |
| --- | --- |
| `useListPublishedPosts` | `src/generated/api/content/content.ts` |

Chưa dùng: `getPublishedPost` (trang chi tiết `/news/[slug]`).

## Đã gỡ hết mock

`MOCK_CURATED_STORIES`, `MOCK_FALLBACK_ARTICLES`, `MOCK_NEWS_CATEGORIES` đã xoá. Backend giờ có model `ContentPost` thật.

| Trước (bịa) | Nay (thật) |
| --- | --- |
| `date: '05/09/2026'` cứng cho mọi bài | `publishedAt` từ API |
| `readTime: '6 phút'` cứng | ước lượng từ độ dài bài thật |
| `views: 1200 + idx * 150` | **đã gỡ** — backend không đếm lượt xem, hiển thị là bịa dữ liệu tương tác |
| Danh sách category cố định | dựng từ `postType` của bài đang có |
| Ảnh bìa mock khi API thiếu | dùng `coverUrl` thật |

`model/content-post.mapper.ts` là nơi duy nhất đọc field DTO; nhãn tiếng Việt của `postType` map riêng nên đổi chữ không làm hỏng bộ lọc.

## Cache, ISR và lọc

- `/news/[slug]`, `/chinh-sach`, `/chinh-sach/[slug]` dùng ISR 300s (`generateStaticParams` rỗng + React `cache()`); chỉ API 404 mới thành `notFound`, lỗi tạm thời ném ra để ISR giữ bản tốt trước đó.
- Bài vừa đăng/sửa hiện ngay khi API gọi `POST /api/revalidate` với `{ "resource": "post", "slug": "<slug>" }` và header `x-revalidate-secret` (`src/app/api/revalidate/route.ts`). Không gọi thì chậm tối đa 5 phút (ISR) + 5 phút (cache SW cho `GET /content/posts`).
- Client hooks dùng `CACHE_POLICY.LOOKUP` (không refetch khi quay lại tab).
- `PolicyBody` hiển thị thân bài chính sách (Markdown tối giản `## `/`- ` → tiêu đề/gạch đầu dòng, không render HTML) cho cả trang `/chinh-sach/<slug>` và `PolicyDialogLink`.
- `PolicyDialogLink`: link mở modal đọc chính sách tại chỗ (tải bài khi mở, lỗi thì đưa link trang đầy đủ, modal qua portal để không bật checkbox chứa nó). Route `/checkout` ghép vào ô đồng ý điều khoản vì `checkout` không được import `content`.
- Lọc theo loại bài (`postType`) và loại trang chính sách chạy trên client **trên toàn bộ danh sách**: `listPublishedPosts` không phân trang, nên kết quả đúng. Khi API thêm phân trang, phải chuyển bộ lọc sang tham số `postType` của API.

## Banner (CMS-02)

- Server-only: `api/active-banners.ts` (`loadActiveBanners(placement, categoryId?)`) gọi `listActiveBanners`, map qua `model/banner.mapper.ts` (`BannerView`). API lỗi → `[]`, nơi gọi giữ giao diện mặc định.
- Nơi dùng: `features/home` (HOME_HERO thành slide đứng đầu slider, HOME_PROMO thay hai thẻ bên phải, tối đa 2), `widgets/site-footer/footer-newsletter-banner.tsx` (FOOTER: dải banner đầu tiên phía trên khối nhận tin, khối nhận tin luôn giữ), `app/(storefront)/category/[slug]` (`CategoryTopBanners` trên lưới sản phẩm, không có thì không render).
- Ảnh: `BannerPicture` (`next/image` `fill`; ảnh mobile dưới `md` nếu có). Host Cloudinary đã có trong `next.config` `remotePatterns`.
- Cache: trang chủ ISR 300s; layout storefront đặt `revalidate = 300` vì footer đọc banner bằng Axios (không tự gắn ISR); trang danh mục giữ 120s.
- GAP: `CatalogCategoryDto` công khai chưa có `id`, nên CATEGORY_TOP hiện chỉ lấy banner áp cho mọi danh mục (không gửi `categoryId`). Cần API bổ sung `id` (hoặc lọc theo slug) để hiện banner riêng từng danh mục.

## Ảnh bìa

- `components/cover-image.tsx` bọc `next/image`: `coverUrl` rỗng hoặc tải lỗi thì hiện `PRODUCT_PLACEHOLDER_IMAGE`; ảnh tải
  được hiển thị y như cũ. Dùng ở danh sách tin, bài nổi bật, chi tiết bài, `ContentStories`, bài liên quan.
- Host ảnh bìa: API chỉ nhận host thuộc `images.remotePatterns` của `next.config.ts` (400 `CMS_COVER_URL_NOT_ALLOWED`,
  hằng `CMS_COVER_IMAGE_HOSTS` bên API). Thêm host thì sửa cả hai nơi.
- og:image `/news/[slug]`: `toOgImageUrl` chèn `f_jpg,w_1200,h_630,c_fill` cho URL Cloudinary; URL khác giữ nguyên.

## Dữ liệu có cấu trúc (JSON-LD)

`ArticleDetailPage`/`PolicyDetailPage` tự render `Article` + `BreadcrumbList` qua `lib/seo/json-ld.ts` (`serializeJsonLd` bắt buộc). Input lấy từ view model (`publishedAtIso`), không đọc DTO trong component. Nhãn breadcrumb JSON-LD phải khớp breadcrumb hiển thị. `/news` không phân trang qua URL ("Xem thêm" ở client) nên canonical giữ `/news`.

## State owner

TanStack Query. Không mirror dữ liệu bài viết vào Redux hay `useState`.

## Checklist khi sửa

- [ ] Giữ đủ 6 trạng thái của list page (`18-list-page-pattern.md`).
- [ ] Mock phải gắn nhãn non-production, không trộn lẫn với dữ liệu API trong cùng danh sách mà không phân biệt được.
- [ ] Ảnh bài viết qua `next/image` kèm kích thước (`17-image-usage.md`).

## Revision history

| Version | Date | Change summary |
| --- | --- | --- |
| 2.8.0 | 2026-10-17 | Thêm `PolicyArticles` + `PolicyArticlesBody` (đánh dấu `aria-busy` khi đang tải) cho modal đồng ý ở checkout; gỡ `PolicyDialogLink`, `PolicyDialog`. |
| 2.7.0 | 2026-10-12 | Thêm `PolicyBody` (hiện tiêu đề/gạch đầu dòng thay ký tự Markdown thô) và `PolicyDialogLink` (modal chính sách ở checkout). |
| 2.6.0 | 2026-10-09 | `NewsletterSignup` gọi `createNewsletterSubscription` (honeypot, `source`); tab tin tức cố định `EDITORIAL_POST_TYPES`; danh sách không hiện "phút đọc" (summary không có body); CTA bài viết dùng `ContactActions`. |
| 2.4.0 | 2026-10-06 | `/news` server-first + island `NewsListFeed`; `ContentStories` bỏ fetch trùng; `BannerPicture` art direction một ảnh; `/chinh-sach` ném lỗi lúc chạy (giữ bản ISR tốt), `[slug]` gọi song song. |
| 2.3.0 | 2026-10-03 | `CoverImage` fallback ảnh bìa, og:image JPEG 1200×630 cho Cloudinary. |
| 2.2.0 | 2026-10-02 | Banner CMS-02: loader server, mapper, `BannerPicture`, `CategoryTopBanners`; fallback giữ nguyên UI khi không có banner. |
| 2.1.0 | 2026-09-27 | ISR 300s + `/api/revalidate` cho trang bài viết/chính sách; ghi nhận phạm vi lọc client. |
| 1.0.0 | 2026-09-13 | Tạo note, ghi nhận CMS backend in-memory. |
