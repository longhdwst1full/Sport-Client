import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { BenefitsStrip } from '@/widgets/benefits-strip/benefits-strip';
import { SectionHeading } from '@/foundation/components/structure/section-heading';
import { CATALOG_PAGE_SIZE, ProductShowcaseLazy, toCategoryCardView, toCategoryRailView } from '@/features/catalog';
import { listCatalogProducts } from '@/generated/api/catalog/catalog';
import type { CatalogCategoryDto } from '@/generated/api/catalog/catalog.schemas';
import { listPublishedPosts } from '@/generated/api/content/content';
import { ContentStoriesLazy, POLICY_POST_TYPE, toContentPostView, type BannerView } from '@/features/content';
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

const byProductCount = (left: CatalogCategoryDto, right: CatalogCategoryDto) =>
  right.productCount - left.productCount;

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
  // Danh mục gốc có sản phẩm, nhiều sản phẩm nhất trước: nguồn chung của rail (tối đa 8, thay vì toàn bộ
  // ~60 danh mục kể cả lá) và thẻ "theo bộ môn". Chưa có ảnh danh mục trong DB nên thẻ bộ môn dùng icon
  // trung tính thay cho ảnh stock (ảnh stock trông như ảnh sản phẩm thật).
  const rootCategories = categories
    .filter((category) => !category.parentSlug && category.productCount > 0)
    .sort(byProductCount);
  const categoryRail = rootCategories.slice(0, CATEGORY_RAIL_COUNT).map(toCategoryRailView);
  const sportCards = rootCategories.slice(0, SPORT_CARD_COUNT).map(toCategoryCardView);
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

        {/* 5. Bộ sưu tập theo bộ môn — khôi phục thẻ nổi bật nền tối + icon thương hiệu bản 3354870~1 */}
        {sportCards.length > 0 && (
          <section id="shop-by-sport" className="page-section">
            <SectionHeading
              eyebrow="Bộ môn phổ biến"
              title="Trang Bị Chuẩn Thi Đấu & Rèn Luyện"
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {sportCards.map(({ slug, title, itemCountLabel, icon: Icon }, index) => {
                const isFeatured = index === 0;
                return (
                  <Link
                    key={slug}
                    href={`/category/${slug}`}
                    className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border transition-all duration-300 hover:-translate-y-1 focus-ring ${
                      isFeatured
                        ? 'border-neutral-800 bg-gradient-to-br from-neutral-950 via-neutral-900 to-neutral-800 p-5 text-white shadow-xl hover:border-brand-500 sm:p-6 min-h-[190px]'
                        : 'border-neutral-200/90 bg-white p-5 text-neutral-900 shadow-sm hover:border-brand-300 hover:shadow-card sm:p-6 min-h-[190px]'
                    }`}
                  >
                    {isFeatured ? (
                      <>
                        <div
                          className="pointer-events-none absolute -right-12 -top-12 size-48 rounded-full bg-brand-600/15 blur-3xl transition-opacity duration-500 group-hover:bg-brand-600/25"
                          aria-hidden="true"
                        />
                        <Icon
                          aria-hidden="true"
                          className="pointer-events-none absolute -bottom-6 -right-6 size-32 text-white/5 transition-all duration-500 group-hover:-rotate-12 group-hover:scale-110 group-hover:text-brand-500/10"
                        />
                        <span
                          className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-brand-500 transition-transform duration-300 group-hover:scale-x-100"
                          aria-hidden="true"
                        />
                      </>
                    ) : (
                      <>
                        <Icon
                          aria-hidden="true"
                          className="pointer-events-none absolute -bottom-5 -right-5 size-28 text-neutral-100 transition-all duration-500 group-hover:-rotate-12 group-hover:scale-110 group-hover:text-brand-50"
                        />
                        <span
                          className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-brand-600 transition-transform duration-300 group-hover:scale-x-100"
                          aria-hidden="true"
                        />
                      </>
                    )}

                    <div className="relative">
                      {isFeatured ? (
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-500/30 bg-brand-500/15 px-3 py-1 text-2xs font-bold uppercase tracking-wider text-brand-300">
                            <Sparkles className="size-3 text-brand-400" aria-hidden="true" />
                            Bộ môn thịnh hành
                          </span>
                          <div className="grid size-11 place-items-center rounded-xl bg-brand-600 text-white shadow-md shadow-brand-600/30 transition-transform duration-300 group-hover:scale-110">
                            <Icon className="size-5" aria-hidden="true" />
                          </div>
                        </div>
                      ) : (
                        <div className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-600 transition-colors duration-300 group-hover:bg-brand-600 group-hover:text-white">
                          <Icon className="size-5" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="relative mt-5">
                      <h3
                        className={`font-bold leading-snug tracking-tight ${
                          isFeatured ? 'text-lg text-white' : 'text-base text-neutral-950'
                        }`}
                      >
                        {title}
                      </h3>
                      <p className={`mt-1 text-xs font-medium ${isFeatured ? 'text-neutral-400' : 'text-neutral-500'}`}>
                        {itemCountLabel}
                      </p>
                      <span
                        className={`mt-3.5 inline-flex items-center gap-1.5 text-xs font-bold transition-all ${
                          isFeatured
                            ? 'text-brand-400 group-hover:text-brand-300'
                            : 'text-brand-700 group-hover:text-brand-600'
                        }`}
                      >
                        {isFeatured ? 'Khám phá bộ sưu tập' : 'Xem ngay'}
                        <ArrowRight
                          className="size-3.5 transition-transform duration-300 group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </Link>
                );
              })}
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
