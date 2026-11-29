'use client';

import Link from 'next/link';
import { ArrowRight, Clock, Flame, RefreshCw } from 'lucide-react';
import { Button, buttonVariants } from '@/foundation/components/buttons';
import { EmptyState } from '@/foundation/components/feedback';
import { Breadcrumb } from '@/foundation/components/navigation';
import { PaginationControls } from '@/shared/components/pagination-controls';
import { FlashSaleLiveCountdown } from '../components/flash-sale-countdown';
import { FLASH_SALE_FOCUS_RING, FlashSaleDealCard, FlashSaleDealCardSkeleton } from '../components/flash-sale-deal-card';
import { useFlashSalePage } from '../hooks/use-flash-sale';
import { useFlashSaleCart } from '../hooks/use-flash-sale-cart';
import type { FlashSaleCampaignView } from '../model/flash-sale.mapper';

const PILL = `rounded-full px-5 ${FLASH_SALE_FOCUS_RING}`;
const PRODUCTS_HREF = '/products';
const PRODUCTS_LABEL = 'Xem tất cả sản phẩm';
type CampaignSectionProps = {
  campaign: FlashSaleCampaignView;
  onAddToCart: React.ComponentProps<typeof FlashSaleDealCard>['onAddToCart'];
  onBuyNow: React.ComponentProps<typeof FlashSaleDealCard>['onBuyNow'];
};

function FlashSaleCampaignSection({ campaign, onAddToCart, onBuyNow }: CampaignSectionProps) {
  return (
    <section className="mt-12">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold sm:text-2xl">{campaign.name}</h2>
          {campaign.description ? <p className="mt-1 text-sm text-neutral-600">{campaign.description}</p> : null}
        </div>
        <span className="shrink-0 text-xs font-bold text-neutral-500">{campaign.totalDeals} suất bán</span>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
        {campaign.deals.map((deal) => (
          <FlashSaleDealCard key={deal.id} deal={deal} onAddToCart={onAddToCart} onBuyNow={onBuyNow} />
        ))}
      </div>
    </section>
  );
}

export function FlashSalePage() {
  const { addToCart, buyNow } = useFlashSaleCart();
  const { campaigns, serverTime, page, setPage, totalPages, isPending, isFetching, isError, retry } = useFlashSalePage();

  return (
      <div className="bg-white pb-20 pt-8 text-neutral-950">
        <main className="page-container">
          <Breadcrumb
            className="mb-6"
            items={[{ label: 'Trang chủ', href: '/' }, { label: 'Flash Sale' }]}
          />

          <div className="flex flex-col gap-6 border-b border-neutral-200 pb-6 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="eyebrow inline-flex items-center gap-1.5 text-brand-600">
                <Flame className="size-4" aria-hidden="true" />
                Flash sale
              </div>
              <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Flash Sale đang diễn ra</h1>
              <p className="mt-2 text-sm text-neutral-600">
                Số suất có hạn; suất được giữ khi thanh toán, không phải khi thêm vào giỏ.
              </p>
            </div>

            <FlashSaleLiveCountdown endsAtMs={campaigns[0]?.endsAtMs} serverTime={serverTime} onExpired={retry} tone="light">
              {(timer) => (
                <div className="flex items-center justify-between gap-4 rounded-2xl border border-brand-100 bg-brand-50 px-4 py-3 md:justify-start">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-brand-700">
                    <Clock className="size-4" aria-hidden="true" />
                    Kết thúc sau
                  </span>
                  {timer}
                </div>
              )}
            </FlashSaleLiveCountdown>
          </div>

          {isPending ? (
            <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4" aria-busy="true" aria-label="Đang tải suất flash sale">
              {Array.from({ length: 8 }, (_, index) => (
                <FlashSaleDealCardSkeleton key={index} />
              ))}
            </div>
          ) : isError && campaigns.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-red-200 bg-red-50 p-10 text-center" role="alert">
              <h2 className="text-lg font-bold">Không tải được chương trình flash sale</h2>
              <p className="mt-2 text-sm text-neutral-600">
                Vui lòng thử lại sau ít phút hoặc xem toàn bộ sản phẩm đang bán.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Button variant="primary" onClick={() => void retry()} className={PILL}>
                  <RefreshCw className="size-4" aria-hidden="true" />
                  Thử lại
                </Button>
                <Link
                  href={PRODUCTS_HREF}
                  className={buttonVariants({
                    variant: 'secondary',
                    className: PILL,
                  })}
                >
                  {PRODUCTS_LABEL}
                </Link>
              </div>
            </div>
          ) : campaigns.length === 0 ? (
            <EmptyState
              className="mt-10 rounded-2xl bg-neutral-50 p-12 text-center"
              titleClassName="text-lg font-bold"
              title="Hiện chưa có chương trình nào đang chạy"
              descriptionClassName="mt-2 text-sm text-neutral-600"
              description="Các khung giờ vàng sẽ được thông báo trước khi mở bán."
              actions={
                <Link href={PRODUCTS_HREF} className={buttonVariants({ variant: 'primary', className: `mt-6 ${PILL}` })}>
                  {PRODUCTS_LABEL}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              }
            />
          ) : (
            campaigns.map((campaign) => (
              <FlashSaleCampaignSection key={campaign.code} campaign={campaign} onAddToCart={addToCart} onBuyNow={buyNow} />
            ))
          )}
          {totalPages > 1 && (
            <PaginationControls
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
              disabled={isFetching}
              ariaLabel="Phân trang flash sale"
            />
          )}
        </main>
      </div>
  );
}
