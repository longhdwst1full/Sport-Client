// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CatalogPagination } from './catalog-pagination';

const hrefForPage = (page: number) => (page > 1 ? `/products?category=gym&page=${page}` : '/products?category=gym');

afterEach(cleanup);

describe('CatalogPagination', () => {
  it('một trang thì không hiện gì', () => {
    const { container } = render(<CatalogPagination page={1} totalPages={1} hrefForPage={hrefForPage} />);
    expect(container.firstChild).toBeNull();
  });

  it('mỗi ô là link thật giữ bộ lọc; trang hiện tại có aria-current', () => {
    render(<CatalogPagination page={3} totalPages={5} hrefForPage={hrefForPage} />);
    const nav = screen.getByRole('navigation', { name: 'Phân trang sản phẩm' });
    expect(nav).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Trang 3' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Trang 2' }).getAttribute('href')).toBe('/products?category=gym&page=2');
    expect(screen.getByRole('link', { name: 'Trang 1' }).getAttribute('href')).toBe('/products?category=gym');
    expect(screen.getByRole('link', { name: 'Trang trước' }).getAttribute('href')).toBe('/products?category=gym&page=2');
    expect(screen.getByRole('link', { name: 'Trang sau' }).getAttribute('href')).toBe('/products?category=gym&page=4');
  });

  it('trang đầu/cuối: nút trước/sau là ô mờ không bấm được', () => {
    const { rerender } = render(<CatalogPagination page={1} totalPages={4} hrefForPage={hrefForPage} />);
    expect(screen.getByLabelText('Trang trước').getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByLabelText('Trang trước').getAttribute('href')).toBeNull();
    expect(screen.getByRole('link', { name: 'Trang sau' })).toBeTruthy();
    rerender(<CatalogPagination page={4} totalPages={4} hrefForPage={hrefForPage} />);
    expect(screen.getByLabelText('Trang sau').getAttribute('aria-disabled')).toBe('true');
  });

  it('nhiều trang: dải gọn có dấu … và luôn có trang đầu, trang cuối', () => {
    render(<CatalogPagination page={25} totalPages={50} hrefForPage={hrefForPage} />);
    const labels = screen.getAllByRole('link').map((link) => link.getAttribute('aria-label'));
    expect(labels).toEqual(['Trang trước', 'Trang 1', 'Trang 24', 'Trang 25', 'Trang 26', 'Trang 50', 'Trang sau']);
    expect(screen.getAllByText('…')).toHaveLength(2);
  });

  it('đang chờ trang mới: khoá mọi link', () => {
    render(<CatalogPagination page={2} totalPages={4} disabled hrefForPage={hrefForPage} />);
    expect(screen.getByLabelText('Trang trước').getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByRole('link', { name: 'Trang 3' }).getAttribute('aria-disabled')).toBe('true');
  });
});
