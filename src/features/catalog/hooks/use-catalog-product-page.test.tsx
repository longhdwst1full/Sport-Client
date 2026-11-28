// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProductListResponseDto } from '@/generated/api/catalog/catalog.schemas';
import { useCatalogProductPage } from './use-catalog-product-page';

const { listMock } = vi.hoisted(() => ({ listMock: vi.fn() }));
vi.mock('@/generated/api/catalog/catalog', () => ({
  listCatalogProducts: listMock,
  getListCatalogProductsQueryKey: (params: unknown) => ['/api/v1/catalog/products', params],
}));
vi.mock('@/shared/hooks', () => ({ useIsMounted: () => true }));

const item = (id: string) => ({
  id, slug: `sp-${id}`, name: `Sản phẩm ${id}`, productType: 'SIMPLE', brand: null, primaryCategory: null,
  imageUrl: null, minPrice: '100000', maxPrice: '100000', inStock: true,
});
const response = (page: number, ids: string[], totalPages = 3): ProductListResponseDto => ({
  items: ids.map(item),
  meta: { page, limit: 12, total: 30, totalPages },
  facets: { brands: [{ slug: 'b1', name: 'Hãng 1', count: 5 }] },
} as unknown as ProductListResponseDto);

/** Mỗi test một QueryClient riêng và ổn định (không tạo lại mỗi lần render, không dính cache của test khác). */
function createWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe('useCatalogProductPage', () => {
  beforeEach(() => listMock.mockReset());

  it('gọi API đúng trang + bộ lọc + limit cố định, trả riêng dữ liệu của trang đó', async () => {
    listMock.mockResolvedValue(response(2, ['21', '22']));
    const { result } = renderHook(() => useCatalogProductPage({ category: 'gym', brand: 'b1' }, 2), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.products).toHaveLength(2));
    expect(listMock.mock.calls[0]?.[0]).toMatchObject({
      page: 2, limit: 12, category: 'gym', brand: ['b1'], includeFacets: true,
    });
    expect(result.current).toMatchObject({ total: 30, totalPages: 3, isPending: false, isError: false });
    expect(result.current.brandFacets).toEqual([{ slug: 'b1', name: 'Hãng 1', count: 5 }]);
  });

  it('dùng trang server đã lấy khi đúng trang + bộ lọc: không gọi API, không skeleton', () => {
    const initial = { page: response(3, ['31']), fetchedAt: Date.now(), filters: { category: 'gym' } };
    const { result } = renderHook(() => useCatalogProductPage({ category: 'gym' }, 3, initial), { wrapper: createWrapper() });
    expect(result.current.products.map((product) => product.id)).toEqual(['31']);
    expect(result.current.isPending).toBe(false);
    expect(listMock).not.toHaveBeenCalled();
  });

  it('trang server lấy khác trang đang xem thì KHÔNG dùng nhầm', async () => {
    listMock.mockResolvedValue(response(2, ['21']));
    const initial = { page: response(1, ['11']), fetchedAt: Date.now(), filters: {} };
    const { result } = renderHook(() => useCatalogProductPage({}, 2, initial), { wrapper: createWrapper() });
    expect(result.current.products).toHaveLength(0);
    await waitFor(() => expect(result.current.products.map((product) => product.id)).toEqual(['21']));
  });
});
