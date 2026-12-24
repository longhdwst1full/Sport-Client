'use client';

import Link from 'next/link';
import { useState, useEffect, useMemo, useRef, type ComponentType } from 'react';
import { useRouter } from 'next/navigation';
import { clampToStock, maxOrderableQuantity, useCartActions, useCartItems } from '@/features/cart';
import type { ProductPurchaseView } from '../model/product.mapper';
import type { VariantFlashPrices } from '../model/variant-flash-price';
import { useLiveVariantFlashPrices } from '../hooks/use-variant-flash-prices';
import { useIsMounted } from '@/shared/hooks';
import { useToast } from '@/shared/components/global-toast';
import { ProductPriceHeader } from './product-price-header';
import { VariantSelector } from './variant-selector';
import { BundleBreakdown } from './bundle-breakdown';
import { PurchaseActions, StickyBuyBar } from './purchase-actions';
import { StorePolicyLinks } from './store-policy-links';
import { stockLabel } from '../model/stock-label';

const ADDED_TOAST_MS = 2500;

export function ProductPurchasePanel({
  product,
  flashPrices,
  productNo,
  brand,
  categoryName,
  categorySlug,
  highlights,
  BranchStock,
  ShippingEstimate,
}: {
  product: ProductPurchaseView;
  flashPrices?: VariantFlashPrices;
  productNo?: string;
  brand?: string | null;
  categoryName?: string | null;
  categorySlug?: string;
  highlights?: Array<{ label: string; value: string }>;
  /** Widget tồn theo chi nhánh do route ghép (catalog không import checkout); nhận biến thể đang chọn. */
  BranchStock?: ComponentType<{
    variantId: string;
    selectedBranchId?: string | null;
    onSelectBranch?: (branchId: string | null) => void;
    onBranchStockChange?: (availableQuantity: number | null) => void;
  }>;
  /** Ước tính phí giao theo tỉnh/quận do route ghép; nhận biến thể, số lượng và chi nhánh đang chọn. */
  ShippingEstimate?: ComponentType<{ variantId: string; quantity: number; pickupBranchId?: string | null }>;
}) {
  const { addItem } = useCartActions();
  const cartItems = useCartItems();
  const router = useRouter();
  const { cart: toastCart, toast } = useToast();
  const isMounted = useIsMounted();

  const variants = product.variants;
  // Mặc định chọn biến thể bán được đầu tiên; chọn biến thể chưa có giá làm mặc định là
  // khoá nút mua dù sản phẩm vẫn có phiên bản khác đang bán.
  const [selectedVariantId, setSelectedVariantId] = useState(
    () => (variants.find(({ sellable }) => sellable) ?? variants[0])?.id ?? '',
  );
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [branchAvailableQuantity, setBranchAvailableQuantity] = useState<number | null>(null);
  const [requestedQuantity, setQuantity] = useState(1);
  const [isAddedToast, setIsAddedToast] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const ctaRef = useRef<HTMLDivElement>(null);
  const [showStickyBar, setShowStickyBar] = useState(false);

  useEffect(() => {
    router.prefetch('/checkout');
    router.prefetch('/cart');
  }, [router]);

  // Thanh mua dính đáy chỉ hiện khi nhóm nút chính đã cuộn lên khỏi màn hình (không hiện khi
  // nút chính còn ở dưới, tránh hai bộ nút cùng lúc lúc mới vào trang).
  useEffect(() => {
    const target = ctaRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      setShowStickyBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  // Hẹn giờ ẩn toast phải huỷ khi rời trang, nếu không sẽ setState trên component đã gỡ.
  useEffect(() => () => clearTimeout(toastTimerRef.current), []);

  const selectedVariant = variants.find(({ id }) => id === selectedVariantId) ?? variants[0];
  // Khi widget chi nhánh đang mở, nhãn tồn cạnh giá & giới hạn đặt hiển thị theo chi nhánh đang chọn;
  // ngược lại dùng tồn tổng của biến thể.
  const availableQuantity = branchAvailableQuantity ?? selectedVariant?.availableQuantity ?? null;
  const maxQuantity = maxOrderableQuantity(availableQuantity);
  const quantity = Math.max(1, Math.min(requestedQuantity, maxQuantity));
  // Giá flash của biến thể đang chọn. HTML ISR có thể cũ tới vài phút: sau khi mount mới so mốc kết
  // thúc với đồng hồ máy (trước đó giữ như server render để không lệch hydrate). Checkout vẫn báo giá lại.
  // Query flash sale client (sống) thắng dữ liệu route (ISR, có thể cũ vài phút): chiến dịch vừa mở
  // hiện ngay, vừa đóng/hết suất thì bỏ. Chưa có dữ liệu sống thì dùng bản server.
  const liveFlashPrices = useLiveVariantFlashPrices();
  const sourceFlashPrices = liveFlashPrices ?? flashPrices;
  const activeFlashPrices = useMemo(() => {
    if (!sourceFlashPrices || !isMounted) return sourceFlashPrices;
    const now = Date.now();
    return Object.fromEntries(Object.entries(sourceFlashPrices).filter(([, deal]) => deal.endsAtMs > now));
  }, [sourceFlashPrices, isMounted]);
  const flash = selectedVariant?.sellable ? activeFlashPrices?.[selectedVariant.id] : undefined;
  // INVARIANT (khớp checkout `snapshotItems`): vượt số suất còn lại → phần trong suất giá flash, phần dư
  // giá thường (checkout tách hai dòng). Giỏ lưu giá flash làm ảnh chụp; giỏ/checkout tự tách khi hiển thị.
  const flashSplit =
    flash && selectedVariant && quantity > flash.availableQuantity && selectedVariant.priceAmount !== null
      ? {
          flashQuantity: flash.availableQuantity,
          regularQuantity: quantity - flash.availableQuantity,
          total: flash.availableQuantity * flash.price + (quantity - flash.availableQuantity) * selectedVariant.priceAmount,
        }
      : undefined;
  // INVARIANT: chỉ đưa vào giỏ biến thể ACTIVE có giá hiệu lực (`sellable` do mapper tính).
  // Không có giá thì không có "giá 0": giỏ và checkout sẽ báo giá lệch hẳn với màn này.
  const price = selectedVariant?.sellable ? (flash?.price ?? selectedVariant.priceAmount) : null;
  const priceLabel = flash?.priceLabel ?? selectedVariant?.priceLabel;
  // Số đã có trong giỏ vượt tồn chi nhánh đang chọn: không cắt giỏ, chỉ báo để khách chọn chi nhánh đủ hàng.
  const inCartQuantity = cartItems.find(({ variantId }) => variantId === selectedVariant?.id)?.quantity ?? 0;
  const branchShort =
    branchAvailableQuantity !== null && inCartQuantity > 0 && inCartQuantity > branchAvailableQuantity
      ? branchAvailableQuantity
      : null;
  const canAdd = Boolean(selectedVariant?.sellable && price !== null && maxQuantity >= 1);
  // Hết hàng vẫn hiện giá (có giá thật) nhưng khoá mua: không đưa hàng không có sẵn vào checkout.
  const outOfStock =
    (selectedVariant?.inStock === false || availableQuantity === 0) && selectedVariant?.priceAmount !== null;

  /** Đưa biến thể đang chọn vào giỏ; trả `false` khi không mua được để hai nút dừng sớm. */
  const addSelectedToCart = () => {
    if (!selectedVariant || !canAdd || price === null) return false;
    // CONTRACT: giỏ không gắn chi nhánh, một đơn lấy từ MỘT chi nhánh. Trần của dòng giỏ là số đặt được ở kho tốt
    // nhất (`variant.availableQuantity`, cùng số API/giỏ dùng), không phải tồn chi nhánh vừa chọn: dùng tồn chi nhánh
    // sẽ cắt hụt dòng giỏ vốn vẫn đặt được ở chi nhánh khác (HCM 4, đổi sang HN còn 3 → giỏ 4 bị cắt xuống 3).
    const cartCap = selectedVariant.availableQuantity ?? null;
    const inCart = cartItems.find(({ variantId }) => variantId === selectedVariant.id)?.quantity ?? 0;
    if (cartCap !== null && inCart + quantity > maxOrderableQuantity(cartCap)) {
      toast({
        type: 'info',
        title: 'Đã chạm số lượng còn lại',
        message: `Giỏ hàng đã có ${inCart}; chỉ còn ${maxOrderableQuantity(cartCap)} sản phẩm có thể đặt nên giỏ được giữ ở ${maxOrderableQuantity(cartCap)}.`,
      });
    }
    addItem({
      productId: product.id,
      variantId: selectedVariant.id,
      sku: selectedVariant.sku,
      productType: product.productTypeCode,
      name: `${product.name} — ${selectedVariant.name}`,
      slug: product.slug,
      imageUrl: product.imageUrl ?? undefined,
      price,
      regularPrice: selectedVariant.priceAmount ?? undefined,
      quantity,
      availableQuantity: cartCap ?? undefined,
    });
    return true;
  };

  /** Mua vượt số suất flash: báo phần nào giá flash, phần nào giá gốc (checkout tách dòng y vậy). */
  const warnFlashExceeded = () => {
    if (!flashSplit) return;
    toast({
      type: 'info',
      title: 'Vượt số suất flash sale',
      message: `${flashSplit.flashQuantity} sản phẩm giá flash, ${flashSplit.regularQuantity} sản phẩm còn lại tính giá gốc.`,
    });
  };

  const handleAddToCart = () => {
    if (!addSelectedToCart() || !selectedVariant) return;
    warnFlashExceeded();
    setIsAddedToast(true);
    toastCart('Đã thêm vào giỏ hàng', `${product.name} (${selectedVariant.name}) x${quantity}`);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setIsAddedToast(false), ADDED_TOAST_MS);
  };

  const handleBuyNow = () => {
    if (!addSelectedToCart() || !selectedVariant) return;
    warnFlashExceeded();
    const params = new URLSearchParams({ buyNow: selectedVariant.id });
    if (selectedBranchId) params.set('branch', selectedBranchId);
    router.push(`/checkout?${params.toString()}`);
  };

  return (
    <section
      className="flex flex-col gap-4 rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-xs sm:p-6"
      aria-labelledby="purchase-heading"
    >
      {/* Khối Tên & Thông tin định danh nằm ngay trên Panel Mua hàng (không tách lên trên Grid) */}
      {(brand || categoryName || productNo || product.name) && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-2xs font-semibold text-neutral-600">
            {brand && (
              <span className="rounded-md bg-neutral-100 px-2 py-0.5 font-bold uppercase tracking-wider text-neutral-900">
                {brand}
              </span>
            )}
            {categoryName && (
              categorySlug ? (
                <Link href={`/category/${categorySlug}`} className="hover:text-neutral-950 hover:underline">
                  {categoryName}
                </Link>
              ) : (
                <span>{categoryName}</span>
              )
            )}
            {productNo && (
              <>
                <span aria-hidden className="text-neutral-300">·</span>
                <span className="font-mono">Mã: {productNo}</span>
              </>
            )}
          </div>

          <h1 className="text-xl font-bold leading-snug tracking-tight text-neutral-950 sm:text-2xl">
            {product.name}
          </h1>

          {highlights && highlights.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {highlights.map((item) => (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-1 rounded-lg border border-neutral-200/80 bg-neutral-50 px-2.5 py-1 text-2xs text-neutral-700"
                >
                  <span className="text-neutral-500">{item.label}:</span>
                  <strong className="font-semibold text-neutral-950">{item.value}</strong>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Price & Stock Header */}
      <ProductPriceHeader
        canAdd={canAdd}
        outOfStock={outOfStock}
        stock={selectedVariant?.sellable ? stockLabel(availableQuantity, selectedVariant.inStock) : null}
        priceLabel={priceLabel}
        flash={flash}
        flashSplit={flashSplit}
        regularPriceLabel={selectedVariant?.priceLabel}
      />

      {/* Variant Selector */}
      <VariantSelector
        flashPrices={activeFlashPrices}
        variants={variants}
        selectedVariantId={selectedVariant?.id}
        onSelectVariant={(nextId) => {
          setBranchAvailableQuantity(null);
          setSelectedVariantId(nextId);
        }}
      />

      {BranchStock && selectedVariant && selectedVariant.sellable && (
        <BranchStock
          variantId={selectedVariant.id}
          selectedBranchId={selectedBranchId}
          onSelectBranch={setSelectedBranchId}
          onBranchStockChange={setBranchAvailableQuantity}
        />
      )}

      {branchShort !== null && (
        <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900" role="status">
          Chi nhánh đang chọn chỉ còn {branchShort}. Giỏ của bạn đã có {inCartQuantity}, hãy chọn chi nhánh còn đủ hàng.
        </p>
      )}

      {ShippingEstimate && selectedVariant && selectedVariant.sellable && (
        <ShippingEstimate variantId={selectedVariant.id} quantity={quantity} pickupBranchId={selectedBranchId} />
      )}

      {/* Bundle Breakdown if Variant has Bundle */}
      <BundleBreakdown components={selectedVariant?.bundleComponents ?? []} />

      <PurchaseActions
        quantity={quantity}
        maxQuantity={maxQuantity}
        onDecrementQuantity={() => setQuantity(Math.max(1, quantity - 1))}
        onIncrementQuantity={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
        onCommitQuantity={(value) => {
          const next = clampToStock(value, availableQuantity, quantity);
          setQuantity(next.quantity);
          if (next.clamped) {
            toast({ type: 'info', title: 'Vượt số lượng còn lại', message: `Chỉ còn ${next.max} sản phẩm có thể đặt.` });
          }
        }}
        canAdd={canAdd}
        outOfStock={outOfStock}
        isAddedToast={isAddedToast}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
        ctaRef={ctaRef}
      />

      <StickyBuyBar
        visible={showStickyBar}
        priceLabel={priceLabel ?? 'Liên hệ báo giá'}
        canAdd={canAdd}
        outOfStock={outOfStock}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
      />

      {/* Chính sách chung của cửa hàng: desktop đặt cân đối dưới Gallery; mobile giữ ngay dưới CTA. */}
      <div className="lg:hidden">
        <StorePolicyLinks />
      </div>
    </section>
  );
}
