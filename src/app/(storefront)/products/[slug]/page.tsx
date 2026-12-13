import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ProductDetailPage } from '@/features/catalog/pages/product-detail-page';
import { toProductSeoDescription } from '@/features/catalog';
import { toVariantFlashPrices } from '@/features/promotions';
import { ProductBranchStock } from '@/widgets/product-branch-stock';
import { ProductShippingEstimate } from '@/widgets/product-shipping-estimate';
import type { getCatalogProduct } from '@/generated/api/catalog/catalog';
import { ApiError } from '@/lib/api/fetcher';
import { buildPageMetadata } from '@/lib/seo/page-metadata';
import { toOgImageUrl } from '@/lib/seo/og-image';
import { loadCatalogProduct } from '../../_data/catalog-product';
import { getActiveFlashSales, getPublicCategories } from '../../_data/public-data';

// ISR 5 phút (= layout storefront và cache dữ liệu công khai; Next lấy giá trị nhỏ nhất): trang public
// đọc nhiều, giá ở đây chỉ để tham khảo vì bước báo giá checkout luôn tính lại. 120s trước đây làm
// trang dựng lại gấp 2,5 lần, tốn Active CPU của Vercel. `revalidate = 0` trước nữa gọi API mỗi lượt xem.
export const revalidate = 300;

// Không build trước slug nào; trả mảng rỗng để Next render lần đầu theo yêu cầu rồi cache theo
// `revalidate` (ISR). Thiếu hàm này route `[slug]` bị coi là dynamic và bỏ qua `revalidate`.
export function generateStaticParams() {
  return [];
}

// Layout, `generateMetadata` và page chạy trong cùng một request; `cache` (trong `_data/catalog-product`) gộp làm một.
const loadProduct = loadCatalogProduct;

/**
 * `ProductDetailDto` chỉ có tên danh mục chính, trong khi lọc sản phẩm liên quan cần slug.
 * Tra theo tên trong cây danh mục; không khớp hoặc API lỗi thì trả undefined (liên quan chung).
 */
const loadCategories = getPublicCategories;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  // CONTRACT: metadata đọc thẳng từ API. API lỗi thì trả metadata tối thiểu,
  // không dựng tên/mô tả/ảnh của một sản phẩm không tồn tại.
  let product: Awaited<ReturnType<typeof getCatalogProduct>> | undefined;
  try {
    product = await loadProduct(slug);
  } catch {
    return { title: 'Sản phẩm' };
  }

  // Không gắn "Trả Góp 0%" vào tiêu đề: contract không có gói trả góp theo sản phẩm.
  // Sản phẩm chưa có ảnh thì bỏ hẳn thẻ ảnh thay vì chèn ảnh của sản phẩm khác.
  return buildPageMetadata({
    title: product.name,
    description: toProductSeoDescription(product.name, product.shortDescription),
    path: `/products/${product.slug}`,
    images: product.imageUrl ? [toOgImageUrl(product.imageUrl)] : undefined,
  });
}

export default async function ProductDetailRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // Danh mục không phụ thuộc sản phẩm: tải song song thay vì chờ sản phẩm xong mới gọi.
  // `loadCategories` không bao giờ reject nên lỗi của `loadProduct` vẫn đi đúng nhánh dưới.
  const categoriesPromise = loadCategories();
  // Không bao giờ reject (lỗi → undefined = không có giá flash).
  const flashSalesPromise = getActiveFlashSales();
  let product: Awaited<ReturnType<typeof getCatalogProduct>>;
  try {
    [product] = await Promise.all([loadProduct(slug), categoriesPromise]);
  } catch (error) {
    // Không còn fallback sang dữ liệu mẫu: hiển thị sản phẩm không tồn tại còn
    // tệ hơn báo lỗi, vì khách có thể đặt mua thứ cửa hàng không bán.
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const primaryCategory = product.primaryCategory;
  const relatedCategorySlug = primaryCategory
    ? (await categoriesPromise)?.find((item) => item.name === primaryCategory)?.slug
    : undefined;

  // Catalog chỉ có giá niêm yết; checkout áp giá flash theo biến thể nên trang phải hiện cùng giá đó.
  const flashPrices = toVariantFlashPrices(await flashSalesPromise, product.slug);

  return (
    <ProductDetailPage
      product={product}
      slug={slug}
      relatedCategorySlug={relatedCategorySlug}
      flashPrices={flashPrices}
      BranchStock={ProductBranchStock}
      ShippingEstimate={ProductShippingEstimate}
    />
  );
}
