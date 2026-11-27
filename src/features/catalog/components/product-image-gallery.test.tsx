// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProductImageGallery } from './product-image-gallery';

vi.mock('next/image', () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt, onError }: { src: string; alt: string; onError?: () => void }) => (
    <img src={src} alt={alt} onError={onError} />
  ),
}));

const images = [
  { id: 'a', url: '/a.jpg', alt: 'Ảnh A' },
  { id: 'b', url: '/b.jpg', alt: 'Ảnh B' },
];

afterEach(cleanup);

describe('ProductImageGallery lightbox', () => {
  it('đưa focus vào nút Đóng, khoá cuộn nền, Esc đóng và trả focus về nút mở', () => {
    render(<ProductImageGallery images={images} productName="Máy chạy bộ" />);
    const trigger = screen.getByRole('button', { name: 'Phóng to toàn màn hình' });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole('dialog');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Đóng xem ảnh' }));
    expect(document.body.style.overflow).toBe('hidden');
    expect(dialog.querySelector('img')?.getAttribute('alt')).toBe('Ảnh A');

    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(dialog.querySelector('img')?.getAttribute('alt')).toBe('Ảnh B');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(trigger);
  });

  it('ảnh lỗi trong lightbox chuyển sang ảnh thay thế', () => {
    render(<ProductImageGallery images={images} productName="Máy chạy bộ" />);
    fireEvent.click(screen.getByRole('button', { name: 'Phóng to toàn màn hình' }));
    const lightboxImage = screen.getByRole('dialog').querySelector('img')!;
    fireEvent.error(lightboxImage);
    expect(screen.getByRole('dialog').querySelector('img')?.getAttribute('src')).not.toBe('/a.jpg');
  });
});
