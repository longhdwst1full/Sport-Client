import { useCallback, useState, type SetStateAction } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCustomerAuth } from '@/features/auth';
import { useListAccountOrders } from '@/generated/api/orders/orders';
import { apiErrorMessage } from '@/lib/api/error-message';
import { parseAccountOrderTab, type AccountOrderTab } from '../model/order.constants';
import { toOrderListItemView, type OrderListItemView } from '../model/order.mapper';

function errorMessage(error: unknown): string {
  return apiErrorMessage(error, 'Không tải được danh sách đơn hàng. Vui lòng thử lại.');
}

/**
 * Query + phân trang danh sách đơn của tài khoản; trang render chỉ nhận view state.
 * Tab nằm trong URL (`?tab=`, RULE-LIST-02) nên reload/chia sẻ link giữ đúng tab; đổi tab về trang 1.
 */
export function useAccountOrders() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = parseAccountOrderTab(searchParams.get('tab'));
  const [pageState, setPageState] = useState({ tab, page: 1 });
  // Đổi tab (kể cả bằng nút Back) thì trang quay về 1, derive từ tab hiện tại thay vì đồng bộ qua effect.
  const page = pageState.tab === tab ? pageState.page : 1;
  const setPage = useCallback(
    (next: SetStateAction<number>) =>
      setPageState((previous) => {
        const current = previous.tab === tab ? previous.page : 1;
        return { tab, page: typeof next === 'function' ? next(current) : next };
      }),
    [tab],
  );
  const limit = 10;
  const { isAuthenticated, isLoaded } = useCustomerAuth();
  const orders = useListAccountOrders(
    { page, limit, ...(tab === 'ALL' ? {} : { tab }) },
    { query: { enabled: isLoaded && isAuthenticated, retry: false } },
  );

  const selectTab = useCallback(
    (next: AccountOrderTab) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next === 'ALL') params.delete('tab');
      else params.set('tab', next);
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const items: OrderListItemView[] = orders.data?.items.map(toOrderListItemView) ?? [];
  const total = orders.data?.total ?? 0;
  const totalPages = Math.ceil(total / limit);

  return {
    tab,
    selectTab,
    page,
    setPage,
    limit,
    isLoaded,
    isAuthenticated,
    isLoading: orders.isLoading,
    isError: orders.isError,
    errorMessage: orders.isError ? errorMessage(orders.error) : null,
    isFetching: orders.isFetching,
    items,
    total,
    totalPages,
    hasData: Boolean(orders.data),
  };
}
