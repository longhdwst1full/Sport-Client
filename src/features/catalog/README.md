# Storefront Catalog — maintenance note

> **Document version:** 1.19.0 (1.19.0: chi tiết sản phẩm nhận slot `BranchStock` (widget `ProductBranchStock` do route ghép, catalog không import checkout) hiện tồn biến thể đang chọn theo chi nhánh; 1.18.0: `/products` phân trang số theo `?page=` thay nút "Xem thêm" (hook `useCatalogProductPage`, `CatalogPagination` dùng `<Link>` thật, đổi bộ lọc về trang 1, trang vượt quá tự về trang cuối), bỏ dòng "Hiển thị X / Y sản phẩm"; lưới trưng bày trang chủ/danh mục vẫn "Xem thêm". 1.17.0: slug sản phẩm/danh mục không tồn tại trả HTTP 404 thật — kiểm tra ở `layout.tsx` của `products/[slug]` và `category/[slug]`, trước ranh giới `loading.tsx`; skeleton danh sách chuyển vào nhóm route `products/(list)`. 1.16.0: `ProductCard`/skeleton dùng `Button` (primary/secondary icon, 44px), token màu/chữ, chung vỏ qua `product-card.styles.ts`, thêm dòng Hãng · Danh mục + hàng tồn kho `h-5` cố định (skeleton khớp); giữ bục ảnh có đệm + hover ảnh như cũ. 1.14.0: view switcher `?view=list`, trên route ISR `/category/[slug]` HTML tĩnh luôn là lưới nên `?view=list` áp dụng sau hydrate; "Xoá bộ lọc" giữ `?view=list`)
>
> **Last updated:** 2026-12-02
>
> **Lọc giá (1.15.0):** thay nút khoảng giá cố định bằng `PriceRangeSlider` (2 `input[type=range]` + 2 ô nhập, miền 0–50 triệu, bước 100K, tay phải ở cuối = không giới hạn). URL: `?minPrice=&maxPrice=` (VND nguyên, tự do, min>max thì đảo) thắng `?price=<id>`; link ngân sách trang chủ `?price=<id>` vẫn chạy. Kéo debounce 300ms/commit khi thả; ghi URL xoá `price`. Logic thuần ở `model/catalog-price-range.ts`.
>
> **Perf (1.13.0):** `/products` dùng `FlashSaleSectionLazy`; drawer lọc mobile tách chunk (`next/dynamic`, chỉ mount khi mở); `useCardBuyNow`/`useCardAddToCart` trả callback ổn định (ref cho `addItem`, giá flash, toast) để `memo(ProductCard)` không render lại cả lưới.
>
> **Change summary:** Server-first route loading cho /products, alias /catalog và /category/[slug]; fallback riêng cho PDP để không kế thừa skeleton lưới. Skeleton dùng foundation cùng bố cục responsive, không render lại shell. Ba màu chữ phụ trên ProductCard đổi neutral-400 → neutral-600; bật lại contrast gate trong E2E. Không đổi giá/tồn/API.

## Phạm vi và ranh giới

- App Router pages sở hữu server fetch/SEO; component trong `features/catalog/components` sở hữu tương tác mua hàng và related products.
- Dữ liệu sản phẩm thật đọc qua generated Catalog SDK. Không sửa DTO/path trong `src/generated/api`.
- Product detail dùng gallery ảnh thật, thông tin bảo hành/xác thực và purchase panel; không tải Three.js ở route này.
- `/products` là route canonical; `/catalog` là alias tương thích cho menu/campaign cũ và không sở hữu logic riêng.
- Theme dùng CSS token `--dc-*` kế thừa có kiểm soát từ hệ Admin/Dragon Web và Noto Sans Vietnamese subset.

## Cache và lỗi

- Product detail và `/category/[slug]` dùng ISR 120s; `getCatalogProduct`/`listCatalogCategories` bọc React `cache()` để metadata và page dùng chung một lượt gọi. API 404 map sang Next `notFound`.

## Bán được hay không

- `model/product.mapper.ts` là nơi duy nhất quyết định: `hasOfferPrice` (null/0 = chưa có giá), `ProductShowcaseItem.isSellable` (có giá + SKU mặc định) và `ProductVariantOptionView.sellable` (biến thể ACTIVE có giá). Component không tự so `minPrice`.
- Tồn kho trên PDP (2026-11-07): `ProductVariantOptionView.availableQuantity` = API `availableQuantity` (số đặt được trong MỘT đơn ở kho chi nhánh tốt nhất, đã trừ hàng giữ, trần 999). Nhãn do `model/stock-label.ts`: ≤ 10 "Chỉ còn N sản phẩm" (màu cảnh báo), 11–998 "Còn N sản phẩm", 999 (trần API) "Còn hàng"; API không trả số thì rơi về `inStock`. Bộ chọn số lượng max = `maxOrderableQuantity` (min(availableQuantity, 999)), nút + khoá khi chạm, gõ tay vượt thì kẹp về max kèm toast nhẹ; 0 = "Tạm hết hàng", khoá Thêm giỏ/Mua ngay. Thêm giỏ gửi kèm ảnh chụp `availableQuantity`; giỏ đã có sẵn thì tổng bị kẹp và có toast. Trang có ISR + API cache 60 s nên số có thể cũ vài phút: checkout giữ hàng mới là chốt cuối. Thẻ danh sách vẫn chỉ có `inStock`.
- Không hiển thị giá gạch, % giảm, quà tặng, trả góp hay cam kết giao/bảo hành theo sản phẩm khi contract không có dữ liệu; purchase panel dẫn sang `STORE_POLICY_PAGES`.

## Phân trang và lọc

- Trang đang xem được server prefetch: `/products` gọi `loadCatalogFirstPage(filters, { page })` theo `searchParams` (`?page=`), `/category/[slug]` gọi `loadCatalogFirstPage({ category })` (trang 1); kết quả truyền xuống làm `initial`/`initialPage` của query client để HTML có sẵn thẻ sản phẩm và link chi tiết, không nháy skeleton.
- **`/products` phân trang số** (không còn "Xem thêm"): `?page=N` do `parseCatalogUrlState` đọc (mặc định 1, kẹp ≤ `CATALOG_MAX_PAGE` = 10000 vì API trả 400 khi vượt; `page` không thuộc `filters`). `useCatalogProductPage` là `useQuery` một trang (`limit` 12, `page` nằm trong query key nên mỗi trang một cache; `keepPreviousData` giữ lưới cũ làm mờ khi chờ). `initial` chỉ dùng khi đúng trang + bộ lọc + `limit`. `CatalogPagination` render `<Link href="?page=N">` thật (crawler đi được, giữ nguyên bộ lọc qua `toCatalogPageHref`, trang 1 không có `?page=`), dải 7 ô `getCatalogPageItems`; ẩn khi ≤ 1 trang. `updateQuery` xoá `page` khi đổi bộ lọc/tìm kiếm/sắp xếp; trang > tổng số trang (URL gõ tay) tự `router.replace` về trang cuối. Canonical của `/products` vẫn là `/products` cho mọi trang.
- `useProductShowcase` (lưới trưng bày trang chủ/danh mục) vẫn dùng `useInfiniteQuery` theo `page` + nút "Xem thêm", `limit` cố định ≤ 100 (API trả 400 khi vượt). Query key thêm hậu tố `'infinite'` để không đè cache một trang của `useListCatalogProducts`.
- `/products`: search debounce 300ms; danh mục, từ khoá, sắp xếp (`sort`) và khoảng giá (`minPrice`/`maxPrice`) đều gửi lên API và nằm trên URL (`RULE-LIST-02`).
- Không có facet thương hiệu và "chỉ còn hàng": API danh sách chưa có tham số `brand`/`inStock`, và lọc trên client chỉ xét trang đã tải nên sai (bỏ sót trang sau, đếm lệch tổng). Thêm lại khi API có tham số.
- Cache: `useProductSearch`, `useProductReviews`, `useProductShowcase` dùng `CACHE_POLICY.CATALOG`; danh mục dùng `LOOKUP`. `QueryClient` còn suy policy từ query key (`cachePolicyForQueryKey`) làm lưới an toàn.
- Catalog public có thể cache theo contract PWA, nhưng cart/checkout/order/customer luôn private hoặc network-only.
- Không biến lỗi API thành dữ liệu đặt hàng giả ở production; fixture chỉ dành Storybook/dev được gắn flag rõ.

## SEO, landmark và PDP mobile

- Layout storefront chỉ render `div#noi-dung-chinh`; mỗi page catalog (`products-page`, `category-list-page`, `product-detail-page`, `search-page`, `/category/[slug]`) tự render đúng một `<main>` và một `<h1>`.
- JSON-LD dựng qua `src/lib/seo/json-ld.ts` (`buildProductJsonLd`, `buildBreadcrumbListJsonLd`) từ adapter `model/product-json-ld.ts`: ảnh = media ACTIVE + `imageUrl` (không dùng ảnh placeholder), `availability` theo `inStock` của API, `offers` chỉ khi có biến thể mở bán. Breadcrumb hiển thị và BreadcrumbList dùng chung một danh sách (PDP đi qua danh mục chính khi tra được slug).
- Mô tả meta thiếu thì dựng câu cụ thể theo tên (`toProductSeoDescription`/`toCategorySeoDescription`); og:image PDP đi qua `toOgImageUrl`.
- PDP mobile: `StickyBuyBar` (`data-sticky-buy-bar`, `lg:hidden`) hiện khi nhóm nút chính cuộn lên khỏi màn hình (IntersectionObserver), dùng lại đúng `handleAddToCart`/`handleBuyNow` của purchase panel. Trang PDP có `pb-28` mobile để nội dung không bị che; widget nút liên hệ nổi tự ẩn dựa vào thuộc tính trên.
- `ProductCard` và `ProductCardSkeleton` phải đổi cùng nhau (ảnh vuông, dòng hãng/danh mục `text-xs`, tiêu đề 2 dòng `min-h-[2.5rem]`).

## Checklist khi sửa

- [ ] Giữ loading/not-found/error/image fallback/mobile purchase states.
- [ ] Thay đổi API phải sửa Nest/OpenAPI rồi sync/regenerate.
- [ ] Không đưa Three.js hoặc animation nặng vào critical path nếu không có measurable benefit.
- [ ] Kiểm tra Core Web Vitals, alt text, keyboard focus và reduced motion.
- [ ] Cập nhật Storybook khi purchase/gallery/layout thay đổi đáng kể.

## Revision history

| Version | Date | Change summary | Source |
| --- | --- | --- | --- |
| 1.18.0 | 2026-11-28 | `/products`: phân trang số theo `?page=` (`useCatalogProductPage`, `CatalogPagination`, `catalog-pagination.ts`), bỏ nút "Xem thêm" và dòng "Hiển thị X / Y sản phẩm"; đổi bộ lọc về trang 1, trang vượt tổng tự về trang cuối; test model/hook/component. | CLIENT-20261128-PAGINATION |
| 1.17.0 | 2026-11-18 | Sửa soft 404: layout của `[slug]` gọi `notFound()` trước `loading.tsx` (trước đó page ném `notFound()` bên trong Suspense nên status đã là 200); `products/loading.tsx` của cả nhánh `/products/*` chuyển vào `products/(list)/` để không bao trùm `[slug]`. | CLIENT-20261118-SOFT404 |
| 1.16.0 | 2026-11-16 | `ProductCard` + skeleton: nút qua `Button`, bỏ gradient/`font-black`, giá thường `neutral-950`, giá flash `brand-600`, chữ phụ `neutral-600`; vỏ/bục ảnh dùng chung `product-card.styles.ts` (CLS = 0); thêm dòng Hãng · Danh mục và chip Còn hàng/Tạm hết hàng (hàng `h-5` cố định). Giữ bục ảnh đệm + hover cũ. | CLIENT-20261116-CARD-DS |
| 1.15.0 | 2026-11-16 | Lọc giá tự do bằng thanh trượt hai tay + ô nhập (`?minPrice/?maxPrice`), giữ tương thích `?price=<id>`; chip giá hiện khoảng tự do. | CLIENT-20261116-PRICE-SLIDER |
| 1.14.0 | 2026-11-16 | Chuyển Lưới/Danh sách ở danh mục: `?view=list` (hook `useCatalogViewMode`, `router.replace` scroll:false, giữ mọi param khác, không vào query key nên không tải lại), `ProductListItem` + skeleton cùng bố cục, `CatalogViewSwitcher` (aria-pressed, 44px). Chỉ dùng trường có thật trên DTO danh sách, không đánh giá/đã bán/thông số. | CLIENT-20261116-VIEW-SWITCH |
| 1.13.0 | 2026-11-16 | Perf client JS: flash sale lazy ở /products, drawer lọc mobile dynamic, handler thẻ sản phẩm ổn định định danh. | CLIENT-20261116-PERF |
| 1.12.0 | 2026-11-15 | Route skeleton server-first cho list/category/PDP, tăng contrast thẻ và bật color-contrast gate. | CLIENT-20261115-UX-A11Y |
| 1.11.0 | 2026-11-07 | PDP hiển thị và chặn theo `availableQuantity` của API: nhãn tồn, bộ chọn số lượng kẹp max, hết hàng khoá mua. | CLIENT-20261107-STOCK-LIMIT |
| 1.10.0 | 2026-10-17 | PDP: vượt suất flash hiện "N × giá flash + M × giá gốc = tổng" và toast tương ứng (khớp checkout tách dòng). |  |
| 1.9.0 | 2026-10-17 | `VariantFlashPriceProvider` (route group cấp từ promotions); `ProductCard` giá flash; giỏ nhận giá flash từ thẻ; PDP: dữ liệu sống thắng ISR, vượt suất tính giá thường + cảnh báo/toast; JSON-LD giá flash thấp nhất + `priceValidUntil`. |  |
| 1.8.0 | 2026-10-17 | `ProductCard.onAddToCart` (`useCardAddToCart`); `CATALOG_PAGE_SIZE` 12, `trimToFullRows` khi còn trang; sản phẩm liên quan lưới 2/4 cột; PDP: `useFlashCountdown`, thanh suất, `VariantSelector` hiện giá flash. | CLIENT-20261017-CATALOG-GRID |
| 1.7.0 | 2026-10-17 | PDP nhận `flashPrices` (route map từ promotions) và hiện giá flash cho biến thể đang chọn; hết giờ (so sau khi mount) thì về giá niêm yết. Checkout vẫn báo giá lại. | CLIENT-20261017-PDP-FLASH-PRICE |
| 1.6.0 | 2026-10-09 | Lọc server-side theo thương hiệu (`?brand=` → `brand[]`, facet `includeFacets`) và còn hàng (`?instock=1` → `inStock`) qua `toListCatalogParams`; khoảng giá dùng chung với trang chủ (`?price=<id>`); chip hiện tên danh mục; `/category` chỉ danh mục gốc + chip con; `/products` bỏ Suspense để lưới nằm trước footer trong HTML. | CLIENT-20261009-CATALOG-FILTERS |
| 1.5.0 | 2026-10-06 | Server prefetch trang 1, sticky buy bar mobile PDP, thẻ sản phẩm gọn, JSON-LD qua `lib/seo/json-ld` + BreadcrumbList danh mục, mô tả meta dự phòng, `<main>` mỗi trang. | CLIENT-20261006-CATALOG-UX-SEO |
| 1.4.0 | 2026-09-27 | Filter server-side, gỡ facet client-side không đúng, CACHE_POLICY cho search/review, canonical/OG theo `buildPageMetadata`. | CLIENT-20260927-CACHE-PWA-SEO |
| 1.3.0 | 2026-09-25 | Helper bán được dùng chung, phân trang theo page, gallery `media[]`, gỡ nội dung bịa, ISR 120s + `cache()`. | CLIENT-20260925-TRUTHFUL-CATALOG |
| 1.2.0 | 2026-09-13 | Nối `defaultVariantId/defaultVariantSku` với cart và vô hiệu quick-add khi API không có offer hợp lệ. | CLIENT-20260913-QUICK-ADD-CONTRACT |
| 1.1.0 | 2026-09-13 | Browser E2E phát hiện `/catalog` 404; thêm alias dùng chung Products page để không nhân đôi behavior. | CLIENT-20260913-CATALOG-ROUTE-E2E |
| 1.0.0 | 2026-09-13 | Theme DC/Noto Sans và product detail image-first không Three.js. | CLIENT-20260913-DC-PRODUCT-DETAIL |
