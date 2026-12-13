import type { ComponentType } from 'react';
import { sanitizeRichText } from '@/lib/security/sanitize-rich-text';
import {
  ProductImageGallery,
  ProductPurchasePanel,
  ProductRelatedSection,
  ProductSpecifications,
} from '@/features/catalog';
import {
  hasOfferPrice,
  toDisplayBrand,
  toProductGalleryView,
  toProductPurchaseView,
} from '@/features/catalog';
import { ProductReviewSection } from '@/features/reviews';
import type { ProductDetailDto } from '@/generated/api/catalog/catalog.schemas';
import { Breadcrumb } from '@/foundation/components/navigation';
import { toBreadcrumbJsonLd, toProductBreadcrumbItems, toProductJsonLd } from '../model/product-json-ld';
import { serializeJsonLd } from '@/lib/seo/json-ld';
import { ProductDescriptionCollapsible } from '../components/product-description-collapsible';
import { StorePolicyLinks } from '../components/store-policy-links';
import type { VariantFlashPrice, VariantFlashPrices } from '../model/variant-flash-price';

/** Thông số API → cặp nhãn/giá trị (nhãn/đơn vị đã ghép sẵn), dùng cho bảng thông số và chip nổi bật. */
function toSpecItem(spec: ProductDetailDto['specifications'][number]) {
  return { label: spec.name, value: spec.values.map(({ label }) => label).join(' / ') };
}

const SECTION_NAV_LINK =
  'rounded-lg px-2.5 py-1.5 transition hover:bg-neutral-100 hover:text-neutral-950 focus-ring-tight';

interface ProductDetailPageProps {
  product: ProductDetailDto;
  slug: string;
  relatedCategorySlug: string | undefined;
  /** Giá flash đang mở theo biến thể (route lấy từ promotions); rỗng khi không có chiến dịch. */
  flashPrices?: VariantFlashPrices;
  /** Tồn theo chi nhánh của biến thể đang chọn (widget do route ghép). */
  BranchStock?: ComponentType<{ variantId: string }>;
  /** Ước tính phí giao do route ghép (catalog không import address/checkout). */
  ShippingEstimate?: ComponentType<{ variantId: string; quantity: number; pickupBranchId?: string | null }>;
}

export function ProductDetailPage({ product, slug, relatedCategorySlug, flashPrices, BranchStock, ShippingEstimate }: ProductDetailPageProps) {
  // CONTRACT: `ProductDetailDto` chưa có trường thông số kỹ thuật. Bản trước
  // hiển thị một bảng cố định cho MỌI sản phẩm — gồm cả tải trọng, kích thước và
  // chứng nhận CE/EN957 — tức là công bố thông số và chứng nhận không có thật.
  // Chỉ hiển thị những gì API thực sự trả về.
  const brand = toDisplayBrand(product.brand);
  const specItems = product.specifications.map(toSpecItem);
  const techSpecs: Array<{ label: string; value: string }> = [
    ...(brand ? [{ label: 'Thương hiệu', value: brand }] : []),
    ...(product.primaryCategory ? [{ label: 'Phân loại', value: product.primaryCategory }] : []),
    // Thông số từ từ điển thuộc tính của API (nhãn/đơn vị đã ghép sẵn), theo thứ tự Admin sắp.
    ...specItems,
    { label: 'Mã sản phẩm', value: product.productNo },
    ...(product.variants.length > 1
      ? [{ label: 'Số phiên bản', value: `${product.variants.length} phiên bản` }]
      : []),
  ];

  const purchaseView = toProductPurchaseView(product);
  const gallery = toProductGalleryView(product);
  // SECURITY/CONTRACT: `description` là HTML đã được API làm sạch theo allowlist (CKEditor ở Admin
  // lưu HTML tuỳ ý) — chỉ render HTML từ trường này, không từ trường văn bản thuần nào khác. Chạy lại
  // allowlist ở server (`sanitizeRichText`) làm lớp thứ hai vì CSP còn `unsafe-inline`; không tốn JS client.
  // Bỏ phần mô tả dài nếu nội dung chữ trùng nguyên văn mô tả ngắn.
  const shortDescription = product.shortDescription?.trim();
  const longDescriptionHtml = sanitizeRichText(product.description) || undefined;
  const longDescriptionText = longDescriptionHtml?.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const showLongDescription = Boolean(
    longDescriptionHtml && longDescriptionText !== shortDescription?.replace(/\s+/g, ' '),
  );
  // Có biến thể mở bán mới khai `offers`; `minPrice` có thể thuộc biến thể đã ngừng bán.
  const hasPrice =
    hasOfferPrice(product.minPrice) && purchaseView.variants.some(({ sellable }) => sellable);
  // Giá flash thấp nhất trong các biến thể mở bán (route lấy lúc render, cùng chu kỳ ISR).
  const sellableIds = new Set(purchaseView.variants.filter(({ sellable }) => sellable).map(({ id }) => id));
  const lowestFlash = Object.entries(flashPrices ?? {}).reduce<VariantFlashPrice | undefined>(
    (lowest, [variantId, deal]) =>
      sellableIds.has(variantId) && (!lowest || deal.price < lowest.price) ? deal : lowest,
    undefined,
  );
  const productJsonLd = toProductJsonLd(product, brand, hasPrice, lowestFlash);
  // Breadcrumb hiển thị và JSON-LD dùng chung một danh sách (qua danh mục chính) để không lệch nhau.
  const breadcrumbItems = toProductBreadcrumbItems(product, relatedCategorySlug);
  const breadcrumbJsonLd = toBreadcrumbJsonLd(breadcrumbItems);

  const keyHighlights = specItems.slice(0, 4);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      {/* `<main>` duy nhất của trang (layout chỉ render `div`); pb-28 trên mobile chừa chỗ cho thanh mua dính đáy. */}
      <main className="bg-neutral-50/40 pb-28 lg:pb-20">
        <Breadcrumb
          className="mx-auto max-w-7xl px-4 pb-2 pt-4 sm:px-6 lg:px-8"
          items={breadcrumbItems}
        />

        {/* Top Hero Stage: Gallery + Chính sách bên trái cân bằng chiều cao với Buy Box bên phải */}
        <div className="page-container mt-2 grid gap-6 py-2 lg:grid-cols-[1.08fr_0.92fr] lg:items-start lg:gap-8">
          <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white">
              <ProductImageGallery images={gallery} productName={product.name} />
            </div>
            <div className="hidden lg:block">
              <StorePolicyLinks standalone />
            </div>
          </div>

          <div className="lg:sticky lg:top-28">
            <ProductPurchasePanel
              product={purchaseView}
              flashPrices={flashPrices}
              productNo={product.productNo}
              brand={brand}
              categoryName={product.primaryCategory}
              categorySlug={relatedCategorySlug}
              highlights={keyHighlights}
              BranchStock={BranchStock}
              ShippingEstimate={ShippingEstimate}
            />
          </div>
        </div>

        {/* Detail Content Stage: Thanh neo nhanh + Bố cục 2 cột cân đối (Thông số & Mô tả | Đánh giá), bỏ khoảng trắng trống cột phải */}
        <div className="page-container mt-6 space-y-6">
          <nav
            aria-label="Mục lục chi tiết sản phẩm"
            className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200/80 bg-white px-3 py-2 text-xs font-semibold text-neutral-700"
          >
            {techSpecs.length > 0 && (
              <a href="#specs" className={SECTION_NAV_LINK}>
                Thông số ({techSpecs.length})
              </a>
            )}
            {(shortDescription || showLongDescription) && (
              <a href="#description" className={SECTION_NAV_LINK}>
                Mô tả chi tiết
              </a>
            )}
            <a href="#reviews" className={SECTION_NAV_LINK}>
              Đánh giá khách hàng
            </a>
          </nav>

          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            <div className="space-y-6 lg:col-span-7">
              <ProductSpecifications specs={techSpecs} initialLimit={6} />
              <ProductDescriptionCollapsible
                shortDescription={shortDescription}
                longDescriptionHtml={showLongDescription ? longDescriptionHtml : null}
              />
            </div>

            <div className="lg:col-span-5">
              <ProductReviewSection productName={product.name} productSlug={slug} />
            </div>
          </div>
        </div>

        {/* Related Products ("Cùng loại") */}
        <ProductRelatedSection currentSlug={product.slug} categorySlug={relatedCategorySlug} />
      </main>
    </>
  );
}
