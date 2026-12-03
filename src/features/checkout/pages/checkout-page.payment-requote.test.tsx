// @vitest-environment jsdom
import * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';

// checkout-page.tsx (như phần lớn file trong repo) dựa vào automatic JSX runtime của Next và không tự
// `import React`; vitest.config.ts không có plugin react nên esbuild dùng classic transform, cần
// biến toàn cục `React`. Chỉ set cho phạm vi test này, không đổi source.
(globalThis as unknown as { React: typeof React }).React = React;

/**
 * Owner 2026-10-09: phí giao tính MỘT lần theo địa chỉ + giỏ. Đổi phương thức thanh toán hay bật/tắt
 * "Nhờ shop gửi" không gọi API báo giá; lựa chọn cuối đi kèm bước xác nhận (`confirmCheckout`).
 */

const searchParamsState = vi.hoisted(() => ({ value: new URLSearchParams() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => searchParamsState.value,
}));

vi.mock('@/features/cart', () => ({
  useCartActions: () => ({ addItem: vi.fn(), removeItem: vi.fn(), updateQuantity: vi.fn(), clear: vi.fn() }),
  // 0 = tắt ngưỡng miễn phí giao: test này chỉ khoá luồng báo giá, không phải nhắc ngưỡng.
  useFreeShippingThreshold: () => 0,
  FreeShippingProgress: () => null,
  useCartLinePricing: () => (item: { price: number; quantity: number }) => ({
    lineTotal: item.price * item.quantity,
    promo: null,
    flashQuantity: 0,
    flashUnitPrice: item.price,
    regularQuantity: item.quantity,
    regularUnitPrice: item.price,
  }),
  useCartItems: () => cartItems.value,
  useCartHydrated: () => true,
  // Khôi phục giỏ tài khoản sau checkout một phần (đã test riêng ở cart); ở đây khách vãng lai nên no-op.
  restoreAccountCartFromDevice: async () => undefined,
  useCartStockLimits: () => () => stockLimit.value,
  isOverStock: (quantity: number, available: number | undefined) => available !== undefined && quantity > available,
}));
const stockLimit: { value: number | undefined } = vi.hoisted(() => ({ value: undefined }));
const ONE_ITEM_CART = vi.hoisted(() => [
  { variantId: 'v1', sku: 'TEST-SKU-01', name: 'Sản phẩm kiểm thử', imageUrl: null, quantity: 1, price: 100000 },
]);
// Giỏ đổi được giữa test (mô phỏng tab khác sửa giỏ → `hydrateCart`); mặc định 1 dòng v1 × 1.
const cartItems = vi.hoisted(() => ({ value: ONE_ITEM_CART as Array<Record<string, unknown>> }));

vi.mock('@/features/auth', () => ({
  useCustomerAuth: () => ({ isAuthenticated: false, isLoaded: true }),
}));

vi.mock('@/features/site-config', () => ({
  usePublicNumberParameter: () => 10,
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ data: undefined }),
  useQueryClient: () => ({ setQueryData: vi.fn(), invalidateQueries: vi.fn() }),
}));

// Tồn từng chi nhánh do test điều khiển; mặc định hai chi nhánh, Hưng Yên hết hàng.
const pickupOptions = {
  value: [
    { branchId: '11', name: 'Chi nhánh Hà Nội', address: null, isDefault: true, selectable: true, stockLabel: 'Còn 9' },
    { branchId: '12', name: 'Chi nhánh Hưng Yên', address: null, isDefault: false, selectable: true, stockLabel: 'Còn 5' },
    { branchId: '13', name: 'Chi nhánh Bắc Ninh', address: null, isDefault: false, selectable: false, stockLabel: 'Hết hàng' },
  ],
};
vi.mock('../hooks/use-checkout-pickup-options', () => ({
  useCheckoutPickupOptions: () => ({ options: pickupOptions.value, isPending: false, isError: false, refetch: vi.fn() }),
}));

// Giữ helper thuần thật (`EMPTY_SELECTED_ADDRESS`, `toSelectedAddressData`); chỉ giả query + selector.
vi.mock('@/features/address', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/address/model/selected-address')>()),
  useCustomerAddressList: () => ({ data: undefined }),
  VietnamAddressSelector: ({ onChange }: { onChange: (data: unknown) => void }) => (
    <button
      type="button"
      onClick={() =>
        onChange({
          provinceCode: '01',
          provinceName: 'Hà Nội',
          districtCode: '001',
          districtName: 'Ba Đình',
          wardCode: '00001',
          wardName: 'Phúc Xá',
          streetAddress: '123 Test',
          fullAddress: '123 Test, Phúc Xá, Ba Đình, Hà Nội',
        })
      }
    >
      chọn địa chỉ test
    </button>
  ),
}));

const prepareCheckout = vi.fn();
const confirmCheckout = vi.fn();
const placeOrder = vi.fn();
vi.mock('../api/checkout.workflow', async () => {
  const actual = await vi.importActual<typeof import('../api/checkout.workflow')>('../api/checkout.workflow');
  return {
    ...actual,
    prepareCheckout: (...args: unknown[]) => prepareCheckout(...args),
    reloadCheckout: vi.fn(),
    confirmCheckout: (...args: unknown[]) => confirmCheckout(...args),
    placeOrder: (...args: unknown[]) => placeOrder(...args),
  };
});
// Màn thành công dùng view model đơn thật; test chỉ cần biết đã tới bước này.
vi.mock('../components/checkout-success', () => ({ CheckoutSuccess: () => <p>đặt hàng xong</p> }));

// API quyết định phương thức hiển thị (công tắc VNPAY_ENABLED/SEPAY_ENABLED): test này cần cả ba lựa chọn.
vi.mock('@/generated/api/checkout/checkout', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useListCheckoutPaymentMethods: () => ({ data: { methods: ['COD', 'VNPAY', 'BANK_TRANSFER'] } }),
}));

vi.mock('@/generated/api/customer/customer', () => ({
  listCustomerAddresses: vi.fn().mockResolvedValue([]),
}));
vi.mock('@/generated/api/payments/payments', () => ({
  getAccountPayment: vi.fn(),
  getGuestPayment: vi.fn(),
}));
vi.mock('@/features/orders', () => ({
  paymentRequest: vi.fn(),
  readGuestOrderAccessToken: vi.fn(),
  trustedPaymentRedirectUrl: (url: string | null | undefined) => url ?? null,
  toOrderDetailView: vi.fn(),
}));
vi.mock('@/shared/components/global-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));

// Header/footer thật kéo theo useGetCustomerProfile (react-query) và nhiều widget không liên quan
// đến báo giá; test này chỉ quan tâm form checkout nên bỏ qua layout thật.
vi.mock('@/layouts/storefront-layout', () => ({
  StorefrontLayout: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import { ApiError } from '@/lib/api/fetcher';
import { CheckoutPage } from './checkout-page';

function readyQuote(checkoutToken = 'tok-1') {
  return {
    checkoutToken,
    status: 'QUOTED',
    branchName: 'Chi nhánh Hà Nội',
    shippingMethod: 'THIRD_PARTY',
    itemSubtotal: '100000',
    shippingTotal: '30000',
    grandTotal: '130000',
    etaMinDays: 1,
    etaMaxDays: 3,
    requiresShippingConsultation: false,
    shippingFeePending: false,
    expiresAt: new Date().toISOString(),
    items: [],
  };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  cartItems.value = ONE_ITEM_CART;
});

async function flush(ms = 800) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
}

/** Điền đủ người nhận + địa chỉ rồi chờ hết debounce để lượt báo giá đầu chạy xong. */
async function renderQuoted() {
  render(<CheckoutPage />);
  fireEvent.change(screen.getByPlaceholderText('Họ và tên người nhận'), { target: { value: 'Nguyễn Test' } });
  fireEvent.change(screen.getByPlaceholderText('Ví dụ: 0912345678'), { target: { value: '0912345678' } });
  fireEvent.click(screen.getByText('chọn địa chỉ test'));
  await flush();
  expect(prepareCheckout).toHaveBeenCalledTimes(1);
}

async function submitOrder() {
  fireEvent.click(screen.getByRole('checkbox'));
  await act(async () => {
    fireEvent.submit(screen.getByRole('checkbox').closest('form')!);
  });
  await flush(0);
}

describe('CheckoutPage – phí giao tính một lần theo địa chỉ + giỏ', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    prepareCheckout.mockResolvedValue({ quote: readyQuote(), context: { mode: 'GUEST', cartToken: 'ct-1' } });
    confirmCheckout.mockResolvedValue({ id: '1', reservationToken: 'r-1', status: 'ACTIVE', expiresAt: '', items: [] });
    placeOrder.mockResolvedValue({ orderNo: 'ORD-1' });
  });

  afterEach(() => {
    window.sessionStorage.clear();
    searchParamsState.value = new URLSearchParams();
    vi.useRealTimers();
  });

  it('nhận ?branch= từ trang sản phẩm: báo giá đầu gửi luôn pickupBranchId đã chọn', async () => {
    searchParamsState.value = new URLSearchParams('branch=12');
    prepareCheckout.mockResolvedValue({ quote: { ...readyQuote(), branchId: '12' }, context: { mode: 'GUEST', cartToken: 'ct-1' } });
    await renderQuoted();

    expect(prepareCheckout.mock.calls[0][1]).toMatchObject({ pickupBranchId: '12' });
    expect(screen.getByRole('radio', { name: /Hưng Yên/ }).getAttribute('aria-checked')).toBe('true');
  });

  it('đổi nơi gửi hàng: ẩn chi nhánh hết hàng và số tồn; chọn nơi mới sẽ báo giá lại kèm pickupBranchId', async () => {
    prepareCheckout.mockResolvedValue({ quote: { ...readyQuote(), branchId: '11' }, context: { mode: 'GUEST', cartToken: 'ct-1' } });
    await renderQuoted();
    expect(prepareCheckout.mock.calls[0][1]).not.toHaveProperty('pickupBranchId');

    const branchGroup = within(screen.getByRole('radiogroup', { name: 'Nơi gửi hàng' }));
    expect(branchGroup.queryByRole('radio', { name: /Bắc Ninh/ })).toBeNull();
    expect(branchGroup.queryByText(/Còn 9|Còn 5|Hết hàng/)).toBeNull();
    expect(branchGroup.getByRole('radio', { name: /Hà Nội/ }).getAttribute('aria-checked')).toBe('true');

    fireEvent.click(branchGroup.getByRole('radio', { name: /Hưng Yên/ }));
    await flush();

    expect(prepareCheckout).toHaveBeenCalledTimes(2);
    expect(prepareCheckout.mock.calls[1][1]).toMatchObject({ pickupBranchId: '12' });
  });

  it('chi nhánh mặc định hết hàng: ẩn mặc định và tự lấy chi nhánh còn hàng cho báo giá', async () => {
    const original = pickupOptions.value;
    pickupOptions.value = [
      { branchId: '11', name: 'Chi nhánh Hà Nội', address: null, isDefault: true, selectable: false, stockLabel: 'Hết hàng' },
      { branchId: '12', name: 'Chi nhánh Hưng Yên', address: null, isDefault: false, selectable: true, stockLabel: 'Còn 5' },
    ];
    try {
      prepareCheckout.mockResolvedValue({ quote: { ...readyQuote(), branchId: '12', branchName: 'Chi nhánh Hưng Yên' }, context: { mode: 'GUEST', cartToken: 'ct-1' } });
      await renderQuoted();

      const branchGroup = within(screen.getByRole('radiogroup', { name: 'Nơi gửi hàng' }));
      expect(branchGroup.queryByRole('radio', { name: /Hà Nội/ })).toBeNull();
      expect(branchGroup.getByRole('radio', { name: /Hưng Yên/ }).getAttribute('aria-checked')).toBe('true');
      expect(prepareCheckout.mock.calls[0][1]).toMatchObject({ pickupBranchId: '12' });
    } finally {
      pickupOptions.value = original;
    }
  });

  it('báo giá đầu là giao thường với phí hãng, kể cả khi đang chọn COD', async () => {
    await renderQuoted();

    expect(prepareCheckout.mock.calls[0][1]).toMatchObject({ paymentMethod: 'COD', shippingArrangement: 'STANDARD' });
    expect(screen.getAllByText(/30\.000/).length).toBeGreaterThan(0);
  });

  it('đổi COD ↔ VNPay không gọi lại API và giữ nguyên phí của lượt báo giá đầu', async () => {
    await renderQuoted();

    fireEvent.click(screen.getByRole('radio', { name: /VNPay/ }));
    await flush();
    fireEvent.click(screen.getByRole('radio', { name: /Thanh toán khi nhận hàng/ }));
    await flush();

    expect(prepareCheckout).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Đang tính phí/)).toBeNull();
    expect(screen.queryByText('Đang cập nhật')).toBeNull();
    expect(screen.getAllByText(/130\.000/).length).toBeGreaterThan(0);
  });

  it('bật/tắt "Nhờ shop gửi" chỉ tính ở client: phí chờ shop báo, tổng = tiền hàng, tắt lại hiện phí cũ', async () => {
    await renderQuoted();

    fireEvent.click(screen.getByRole('radio', { name: /Nhờ shop gửi/ }));
    await flush();
    expect(screen.getByText('Shop báo riêng')).toBeTruthy();
    expect(screen.queryByText(/130\.000/)).toBeNull();

    fireEvent.click(screen.getByRole('radio', { name: /Giao hàng tiêu chuẩn/ }));
    await flush();
    expect(screen.queryByText('Shop báo riêng')).toBeNull();
    expect(screen.getAllByText(/130\.000/).length).toBeGreaterThan(0);

    expect(prepareCheckout).toHaveBeenCalledTimes(1);
  });

  it('gửi lựa chọn cuối (thanh toán + cách giao) kèm bước xác nhận', async () => {
    await renderQuoted();
    fireEvent.click(screen.getByRole('radio', { name: /VNPay/ }));
    fireEvent.click(screen.getByRole('radio', { name: /Nhờ shop gửi/ }));

    await submitOrder();

    expect(prepareCheckout).toHaveBeenCalledTimes(1);
    expect(confirmCheckout).toHaveBeenCalledTimes(1);
    expect(confirmCheckout.mock.calls[0][1]).toBe('tok-1');
    expect(confirmCheckout.mock.calls[0][3]).toEqual({ paymentMethod: 'VNPAY', shippingArrangement: 'SHOP_ARRANGED' });
    expect(placeOrder.mock.calls[0][1]).toBe('tok-1');
  });

  it('CHECKOUT_REQUOTE_REQUIRED: báo giá lại một lần rồi xác nhận phiên mới với key mới', async () => {
    await renderQuoted();
    prepareCheckout.mockResolvedValueOnce({ quote: readyQuote('tok-2'), context: { mode: 'GUEST', cartToken: 'ct-1' } });
    confirmCheckout.mockRejectedValueOnce(new ApiError(409, { code: 'CHECKOUT_REQUOTE_REQUIRED', message: 'x' }));

    await submitOrder();

    expect(prepareCheckout).toHaveBeenCalledTimes(2);
    expect(confirmCheckout).toHaveBeenCalledTimes(2);
    expect(confirmCheckout.mock.calls[1][1]).toBe('tok-2');
    expect(confirmCheckout.mock.calls[1][2]).not.toBe(confirmCheckout.mock.calls[0][2]);
    expect(placeOrder.mock.calls[0][1]).toBe('tok-2');
  });

  it('dòng vượt số còn đặt được: báo lỗi, không báo giá, khoá nút đặt hàng', async () => {
    stockLimit.value = 0;
    try {
      render(<CheckoutPage />);
      fireEvent.change(screen.getByPlaceholderText('Họ và tên người nhận'), { target: { value: 'Nguyễn Test' } });
      fireEvent.change(screen.getByPlaceholderText('Ví dụ: 0912345678'), { target: { value: '0912345678' } });
      fireEvent.click(screen.getByText('chọn địa chỉ test'));
      await flush();

      expect(screen.getByTestId('checkout-overstock').textContent).toContain('sản phẩm đã hết hàng');
      expect(prepareCheckout).not.toHaveBeenCalled();
      const submits = screen.getAllByRole('button', { name: /Sửa số lượng để đặt hàng/ }) as HTMLButtonElement[];
      expect(submits.length).toBeGreaterThan(0);
      expect(submits.every((button) => button.disabled)).toBe(true);
    } finally {
      stockLimit.value = undefined;
    }
  });
  it('giỏ đổi sau báo giá (tab khác tăng số lượng): huỷ báo giá cũ, báo giá lại theo dòng mới, đặt đơn bằng token mới', async () => {
    prepareCheckout
      .mockResolvedValueOnce({ quote: readyQuote('tok-old'), context: { mode: 'GUEST', cartToken: 'ct-1' } })
      .mockResolvedValueOnce({ quote: readyQuote('tok-new'), context: { mode: 'GUEST', cartToken: 'ct-1' } });
    const view = render(<CheckoutPage />);
    fireEvent.change(screen.getByPlaceholderText('Họ và tên người nhận'), { target: { value: 'Nguyễn Test' } });
    fireEvent.change(screen.getByPlaceholderText('Ví dụ: 0912345678'), { target: { value: '0912345678' } });
    fireEvent.click(screen.getByText('chọn địa chỉ test'));
    await flush();
    expect(prepareCheckout.mock.calls[0][0]).toEqual([{ variantId: 'v1', quantity: 1 }]);

    cartItems.value = [{ ...ONE_ITEM_CART[0], quantity: 3 }];
    view.rerender(<CheckoutPage />);
    await flush();

    expect(prepareCheckout).toHaveBeenCalledTimes(2);
    expect(prepareCheckout.mock.calls[1][0]).toEqual([{ variantId: 'v1', quantity: 3 }]);
    await submitOrder();
    expect(confirmCheckout.mock.calls[0][1]).toBe('tok-new');
    expect(placeOrder.mock.calls[0][1]).toBe('tok-new');
  });
});
