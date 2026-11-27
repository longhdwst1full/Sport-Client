'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Expand, X, ZoomIn } from 'lucide-react';
import { useDialogA11y } from '@/foundation/components/overlay/use-dialog-a11y';
import { PRODUCT_PLACEHOLDER_IMAGE } from '@/shared/constants';
import type { ProductGalleryImageView } from '../model/product.mapper';

/**
 * Ảnh chính + dải ảnh nhỏ của trang chi tiết.
 * Hỗ trợ phóng to theo con trỏ chuột và mở Lightbox toàn màn hình.
 */
const GALLERY_ARROWS = [
  { delta: -1, label: 'Ảnh trước', side: 'left-3', Icon: ChevronLeft },
  { delta: 1, label: 'Ảnh sau', side: 'right-3', Icon: ChevronRight },
] as const;

export function ProductImageGallery({
  images,
  productName,
}: {
  images: ProductGalleryImageView[];
  productName: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isZooming, setIsZooming] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const markFailed = useCallback((id: string) => {
    setFailedUrls((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);
  const containerRef = useRef<HTMLDivElement>(null);
  const zoomLayerRef = useRef<HTMLDivElement>(null);

  const active = images[activeIndex] ?? images[0];
  const hasMany = images.length > 1;
  const imageCount = images.length;
  // Ổn định (chỉ đổi khi số ảnh đổi) để Lightbox gắn phím ←/→ một lần, không cần tắt exhaustive-deps.
  const step = useCallback(
    (delta: number) => {
      setIsZooming(false);
      setActiveIndex((current) => (current + delta + imageCount) % imageCount);
    },
    [imageCount],
  );
  const closeLightbox = useCallback(() => setLightboxOpen(false), []);
  const srcOf = (image: ProductGalleryImageView) => (failedUrls[image.id] ? PRODUCT_PLACEHOLDER_IMAGE : image.url);

  // Tâm phóng to ghi thẳng vào DOM: đặt qua state thì mỗi lần chuột nhích lại render lại cả bộ ảnh + dải ảnh nhỏ.
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    const layer = zoomLayerRef.current;
    if (!container || !layer) return;
    const rect = container.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    layer.style.transformOrigin = `${x}% ${y}%`;
  };

  if (!active) return null;

  return (
    <>
      <div
        ref={containerRef}
        onMouseEnter={() => setIsZooming(true)}
        onMouseLeave={() => setIsZooming(false)}
        onMouseMove={handleMouseMove}
        className="group relative aspect-[4/3] overflow-hidden bg-white cursor-zoom-in"
      >
        <div
          ref={zoomLayerRef}
          className="relative size-full pointer-events-none will-change-transform"
          style={{
            transform: isZooming ? 'scale(2.2)' : 'scale(1)',
            transition: isZooming ? 'none' : 'transform 0.25s ease-out',
          }}
        >
          {/* Mọi ảnh dựng sẵn chồng lên nhau, chỉ ảnh đang chọn hiện: ảnh sau tải nền (ưu tiên thấp) nên bấm
              chuyển là có ngay, không phải tải lại và không bị trắng khung giữa hai ảnh. */}
          {images.map((image, index) => (
            <Image
              key={image.id}
              src={srcOf(image)}
              alt={image.alt}
              fill
              priority={index === 0}
              fetchPriority={index === 0 ? 'high' : 'low'}
              aria-hidden={index !== activeIndex}
              sizes="(max-width: 1024px) 100vw, (max-width: 1280px) 58vw, 740px"
              onError={() => markFailed(image.id)}
              className={`object-contain p-3 sm:p-5 select-none transition-opacity duration-150 ${
                index === activeIndex ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}
        </div>

        {/* Lightbox Trigger */}
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="Phóng to toàn màn hình"
          title="Xem ảnh toàn màn hình"
          className="focus-ring-tight absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full border border-neutral-200 bg-white/90 text-neutral-700 shadow-xs transition hover:bg-white hover:text-neutral-950"
        >
          <Expand aria-hidden className="size-4" />
        </button>

        {/* Zoom Hint Badge */}
        {!isZooming && (
          <span className="pointer-events-none absolute bottom-3 left-3 hidden items-center gap-1.5 rounded-full bg-neutral-900/60 px-2.5 py-1 text-2xs font-medium text-white/90 backdrop-blur-xs sm:inline-flex transition-opacity group-hover:opacity-0">
            <ZoomIn className="size-3.5" aria-hidden="true" /> Rê chuột để phóng to
          </span>
        )}

        {hasMany && (
          <>
            {GALLERY_ARROWS.map(({ delta, label, side, Icon }) => (
              <button
                key={delta}
                type="button"
                onClick={() => step(delta)}
                className={`absolute ${side} top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-neutral-200 bg-white/95 text-neutral-800 shadow transition hover:bg-white focus-ring`}
                aria-label={label}
              >
                <Icon aria-hidden className="size-5" />
              </button>
            ))}
            <span className="absolute bottom-3 right-3 z-10 rounded-full bg-neutral-900/75 px-2.5 py-1 text-2xs font-bold tabular-nums text-white">
              {activeIndex + 1}/{images.length}
            </span>
          </>
        )}
      </div>
      {hasMany && (
        <ul className="flex gap-2 overflow-x-auto border-t border-neutral-100 bg-neutral-50/40 p-2.5 sm:gap-2.5 sm:p-3">
          {images.map((image, index) => {
            const selected = index === activeIndex;
            return (
              <li key={image.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Xem ảnh ${index + 1} của ${productName}`}
                  aria-current={selected ? 'true' : undefined}
                  className={`relative block size-16 overflow-hidden rounded-xl border-2 bg-white transition focus-ring sm:size-20 ${
                    selected
                      ? 'border-neutral-950 shadow-xs'
                      : 'border-neutral-200 hover:border-neutral-400'
                  }`}
                >
                  <Image
                    src={srcOf(image)}
                    alt={image.alt}
                    fill
                    sizes="80px"
                    onError={() => markFailed(image.id)}
                    className="object-contain p-1"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {lightboxOpen && (
        <GalleryLightbox
          image={active}
          src={srcOf(active)}
          productName={productName}
          hasMany={hasMany}
          onStep={step}
          onClose={closeLightbox}
          onImageError={markFailed}
        />
      )}
    </>
  );
}

/**
 * Lightbox toàn màn hình: chỉ mount khi mở nên "mở" = mount. `useDialogA11y` đưa focus vào nút Đóng
 * (phần tử bấm được đầu tiên), giữ Tab trong hộp, Esc để đóng và trả focus về nút mở khi đóng.
 * Khoá cuộn trang nền trong lúc mở và khôi phục giá trị cũ khi đóng/gỡ.
 */
function GalleryLightbox({
  image,
  src,
  productName,
  hasMany,
  onStep,
  onClose,
  onImageError,
}: {
  image: ProductGalleryImageView;
  src: string;
  productName: string;
  hasMany: boolean;
  onStep: (delta: number) => void;
  onClose: () => void;
  onImageError: (id: string) => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogA11y(dialogRef, { onClose, trapFocus: true });

  useEffect(() => {
    const { body } = document;
    const previousOverflow = body.style.overflow;
    body.style.overflow = 'hidden';
    return () => {
      body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    if (!hasMany) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') onStep(-1);
      else if (event.key === 'ArrowRight') onStep(1);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [hasMany, onStep]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Ảnh sản phẩm ${productName}`}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-neutral-950/90 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng xem ảnh"
        className="focus-ring-inverse absolute right-4 top-4 z-10 grid size-11 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
      >
        <X aria-hidden className="size-5" />
      </button>
      <div className="relative h-[75vh] w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
        <Image
          src={src}
          alt={image.alt}
          fill
          sizes="90vw"
          onError={() => onImageError(image.id)}
          className="object-contain"
        />
        {hasMany && GALLERY_ARROWS.map(({ delta, label, side, Icon }) => (
          <button
            key={delta}
            type="button"
            onClick={() => onStep(delta)}
            className={`focus-ring-inverse absolute ${side} top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/20 text-white transition hover:bg-white/35`}
            aria-label={label}
          >
            <Icon aria-hidden className="size-6" />
          </button>
        ))}
      </div>
    </div>
  );
}
