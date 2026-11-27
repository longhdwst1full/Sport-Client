import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { BenefitsStrip } from '@/widgets/benefits-strip/benefits-strip';
import { SectionHeading } from '@/foundation/components/structure/section-heading';
import { ProductShowcaseLazy, toCategoryCardView, toCategoryRailView } from '@/features/catalog';
import { CATALOG_PAGE_SIZE } from '@/features/catalog';
import { listCatalogProducts } from '@/generated/api/catalog/catalog';
import type { CatalogCategoryDto } from '@/generated/api/catalog/catalog.schemas';
import { listPublishedPosts } from '@/generated/api/content/content';
import { ContentStoriesLazy } from '@/features/content';
import { POLICY_POST_TYPE, toContentPostView, type BannerView } from '@/features/content';
import { HeroBannerSlider } from '../components/hero-banner-slider';
import { BudgetNavigation } from '../components/budget-navigation';
import { TrustSocialProof } from '../components/trust-social-proof';
import { SmartFitAdvisorLazy } from '../components/smart-fit-advisor/smart-fit-advisor-lazy';
import { CategoryVisualShowcase } from '../components/category-visual-showcase';
import type { FlashSaleInitialData } from '@/features/promotions';
import { HomeTopSection } from '../components/home-top-section';
import { STORE_CONFIG } from '@/shared/constants';

/** Số thẻ "theo bộ môn" và số lối tắt nhóm sản phẩm; chọn theo `productCount` thật. */
const SPORT_CARD_COUNT = 4;
/** Số danh mục lớn trên rail trang chủ. */
const CATEGORY_RAIL_COUNT = 8;
const QUICK_LINK_COUNT = 8;

/** Bài viết đã đăng (trừ trang chính sách) cho slider; API lỗi thì slider dùng slide thương hiệu. */
async function loadHeroPosts() {
  try {
    const { items } = await listPublishedPosts();
    return items.filter((post) => post.postType !== POLICY_POST_TYPE).map(toContentPostView);
  } catch {
    return [];
  }
}

/**
 * Trang 1 của lưới "Tất cả" lấy ở server để HTML SSR có sản phẩm thay vì chỉ có skeleton;
 * cùng `limit` với hook client nên client dùng lại làm `initialData`.
 * API lỗi thì trả undefined: lưới tự tải lại ở client.
 */
async function loadShowcaseFirstPage() {
  try {
    const page = await listCatalogProducts({ page: 1, limit: CATALOG_PAGE_SIZE.SHOWCASE });
    return { page, fetchedAt: Date.now() };
  } catch {
    return undefined;
  }
}

/**
 * Danh mục và banner do route truyền vào (cache dùng chung với layout, xem
 * `app/(storefront)/_data/public-data.ts`). Danh mục rỗng khi API lỗi: các khối dựa trên nó ẩn hẳn.
 */
export async function HomePage({
  categories,
  heroBanners,
  promoBanners,
  flashSales,
}: {
  categories: CatalogCategoryDto[];
  heroBanners: BannerView[];
  promoBanners: BannerView[];
  /** Chiến dịch flash sale đang chạy (server lấy sẵn); có thì flash sale thay hero ở đầu trang. */
  flashSales?: FlashSaleInitialData;
}) {
  const [heroPosts, showcase] = await Promise.all([loadHeroPosts(), loadShowcaseFirstPage()]);
  // Rail chỉ lấy danh mục gốc có sản phẩm (tối đa 8) thay vì toàn bộ ~60 danh mục kể cả lá.
  const categoryRail = categories
    .filter((category) => !category.parentSlug && category.productCount > 0)
    .sort((left, right) => right.productCount - left.productCount)
    .slice(0, CATEGORY_RAIL_COUNT)
    .map(toCategoryRailView);
  const byProductCount = (left: CatalogCategoryDto, right: CatalogCategoryDto) =>
    right.productCount - left.productCount;
  // Thẻ "theo bộ môn": danh mục gốc có sản phẩm, nhiều sản phẩm nhất. Chưa có ảnh danh mục trong
  // DB nên dùng icon trung tính thay cho ảnh stock (ảnh stock trông như ảnh sản phẩm thật).
  const sportCards = categories
    .filter((category) => !category.parentSlug && category.productCount > 0)
    .sort(byProductCount)
    .slice(0, SPORT_CARD_COUNT)
    .map(toCategoryCardView);
  // Lối tắt thay cho "Từ khóa tìm nhiều" viết cứng: API không có thống kê tìm kiếm, nên chỉ
  // liệt kê nhóm sản phẩm con có nhiều sản phẩm nhất và gọi đúng tên như vậy.
  const quickLinks = categories
    .filter((category) => category.parentSlug && category.productCount > 0)
    .sort(byProductCount)
    .slice(0, QUICK_LINK_COUNT);

  return (
    <main>
        {/* H1 duy nhất của trang chủ: hero là slider nhiều slide (mỗi slide một h2, nội dung đổi theo CMS)
            nên không có tiêu đề cố định để làm h1. Ẩn trực quan, giữ cho trình đọc màn hình và SEO. */}
        <h1 className="sr-only">
          {STORE_CONFIG.name} — {STORE_CONFIG.tagline}
        </h1>

        {/* Thứ tự: flash sale (nếu đang chạy) hoặc hero → rail danh mục → bán chạy → khối danh mục
            → tin cậy/showroom → tin tức. (Không có khối đánh giá: API chưa có tổng hợp đánh giá toàn shop, đặt đánh giá của một sản phẩm ở trang chủ dễ gây hiểu nhầm.) */}
        {/* 1. Có flash sale đang chạy thì khối flash sale đứng đầu, hero (banner CMS + bài viết) ngay dưới; không thì chỉ hero. */}
        <HomeTopSection
          initialFlashSales={flashSales}
          banner={<HeroBannerSlider posts={heroPosts} heroBanners={heroBanners} promoBanners={promoBanners} />}
        />

        {/* Dải cam kết dịch vụ ngay dưới hero (vị trí quen thuộc; không lặp lại ở khối tin cậy phía dưới). */}
        <BenefitsStrip />

        {/* 2. Rail icon danh mục (dữ liệu thật từ API). */}
        {categoryRail.length > 0 ? <CategoryVisualShowcase items={categoryRail} /> : null}

        {/* 3. Sản phẩm nổi bật & bán chạy. */}
        {/* Một lối "xem tất cả" cho khối này: banner cuối lưới (sang /products); bỏ link danh mục ở đầu khối
            vì rail danh mục ngay phía trên đã có. */}
        <section id="products" className="page-section">
          <SectionHeading
            eyebrow="Thiết bị bán chạy"
            title="Sản Phẩm Nổi Bật & Bán Chạy"
          />

          <ProductShowcaseLazy
            initialPage={showcase?.page}
            initialPageFetchedAt={showcase?.fetchedAt}
          />
        </section>

        {/* 4. Smart Fit Advisor — Giữ SmartFit là bộ chọn theo nhu cầu duy nhất (bỏ QuickGoalNavigation bị trùng ngay dưới). */}
        <SmartFitAdvisorLazy />

        {/* 5. Bộ sưu tập theo bộ môn (bỏ hiệu ứng lift/bóng nặng, giữ nét sắc gọn) */}
        {sportCards.length > 0 && (
          <section id="shop-by-sport" className="page-section">
            <SectionHeading
              eyebrow="Bộ môn phổ biến"
              title="Trang Bị Chuẩn Thi Đấu & Rèn Luyện"
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {sportCards.map(({ slug, title, itemCountLabel, icon: Icon }) => (
                <Link
                  key={slug}
                  href={`/category/${slug}`}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-neutral-200/80 bg-white p-5 transition-all duration-200 hover:border-brand-300 hover:shadow-[0_12px_24px_-8px_rgba(0,0,0,0.08)] focus-ring"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-neutral-200/80 bg-neutral-50 text-neutral-800 transition-colors group-hover:border-brand-200 group-hover:bg-brand-50 group-hover:text-brand-600">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-3xs font-semibold text-neutral-700">
                      {itemCountLabel}
                    </span>
                  </div>

                  <div className="mt-5">
                    <h3 className="text-base font-bold leading-snug text-neutral-950 transition-colors group-hover:text-brand-600">
                      {title}
                    </h3>
                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-neutral-600 transition-colors group-hover:text-brand-600">
                      Xem thiết bị
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <BudgetNavigation quickLinks={quickLinks} />

        {/* 6. Bằng chứng tin cậy & hệ thống showroom (dải cam kết đã đặt ngay dưới hero). */}
        <TrustSocialProof />

        {/* Đã gỡ dải "thương hiệu đồng hành" và bộ đếm số liệu (showroom, khách hàng, sản phẩm):
            cả hai là số liệu/đối tác viết cứng, không có nguồn dữ liệu nào xác nhận. */}

        {/* 7. Tin tức — chỉ hiển thị khi có bài viết thật. */}
        {heroPosts.length > 0 && (
          <section id="stories" className="page-section">
            <SectionHeading eyebrow="Kiến thức luyện tập" title="Bài viết mới" />
            <ContentStoriesLazy initialPosts={heroPosts} />
          </section>
        )}
    </main>
  );
}
