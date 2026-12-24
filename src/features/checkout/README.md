# Storefront checkout — maintenance note

> **Document version:** 2.5.0
>
> **Last updated:** 2026-12-02
>
> **Change summary:** Bỏ bộ chọn "Gửi hàng từ" ở thanh toán; chi nhánh chọn ở trang sản phẩm (lưu session) hoặc Backend chọn (Hà Nội). Trước đó: bước 2 có bộ chọn "Gửi hàng từ" (`CheckoutPickupPicker`): chi nhánh kèm tồn, hết hàng thì mờ; đổi chi nhánh báo giá lại kèm `pickupBranchId`, mặc định để Backend chọn (Hà Nội). Trước đó: `useCheckoutQuote`: `releaseHeldReservation`/`invalidateQuote`/`handleCheckoutError`/`retryQuote` ổn định bằng `useCallback`; bỏ eslint-disable ở effect huỷ báo giá khi giỏ đổi. Không đổi hành vi. Trước đó: Báo giá gắn với chữ ký dòng giỏ (`checkoutLinesKey`): giỏ đổi sau báo giá (tab khác, xoá dòng) thì huỷ báo giá + trả hàng đang giữ rồi báo giá lại; `run()` chặn đặt đơn khi chữ ký lệch. Trước đó đơn được tạo theo dòng CŨ trong khi trang hiện dòng mới. Chỉ mở cổng thanh toán qua `trustedPaymentRedirectUrl`.

## Nơi gửi hàng (2026-12-02)

- `useCheckoutPickupOptions(lines)` gọi `listCheckoutPickupOptions` (tồn từng chi nhánh cho đúng các dòng đang đặt, cache 15 giây); `toPickupOptionViews` ánh xạ sang `PickupOptionView` (nhãn tồn: "Còn N", "Chỉ còn N, cần M", "Hết hàng", "Đủ hàng cho cả giỏ").
- `useCheckoutForm.pickupBranchId` (`null` = Backend chọn, mặc định Hà Nội). Đổi chi nhánh: có báo giá thì `invalidateQuote(true)` (giữ số cũ mờ) để `useAutoQuote` báo giá lại kèm `pickupBranchId`; phí/tổng luôn do Backend tính, client không tự tính.
- 409 `CHECKOUT_PICKUP_BRANCH_UNAVAILABLE` (chi nhánh vừa hết hàng): bỏ lựa chọn, báo giá lại theo chi nhánh còn hàng và báo khách.
- Bộ chọn chỉ hiện khi có từ hai chi nhánh và không ở chế độ "Shop gửi". Sau khi đặt đơn không đổi được (nhân viên đổi ở Admin).

## Luồng 3 bước (2026-09-26)

| Bước | Nội dung | Điều kiện sang bước sau |
| --- | --- | --- |
| 1. Địa chỉ nhận hàng | Khách đăng nhập chọn từ sổ địa chỉ (`listCustomerAddresses`, điền sẵn địa chỉ mặc định) hoặc "Giao tới địa chỉ khác"; khách vãng lai nhập tay | Đủ người nhận, SĐT, số nhà và chọn tới phường/xã |
| 2. Vận chuyển & thanh toán | "Giao hàng tiêu chuẩn" hiện phí từ báo giá tự động ("Đang tính phí…" khi chờ, "Thử lại" khi lỗi, không bao giờ hiện 0 ₫ tạm) hoặc "Shop gửi"; chọn COD hay VNPay | Đã có báo giá |
| 3. Xác nhận đơn | Xem lại địa chỉ, chi nhánh, vận chuyển, thanh toán (nút Sửa quay về bước tương ứng); đồng ý điều khoản | Tích điều khoản; báo giá không ở trạng thái chờ tư vấn |

- Nút đặt hàng chỉ nằm ở tóm tắt đơn của bước 3. Bấm thì `confirm` (giữ hàng 30 phút) rồi `place` với idempotency key giữ nguyên khi thử lại.
- VNPay: đặt đơn xong đọc `instruction.redirectUrl` của thanh toán (`getAccountPayment` / `getGuestPayment` với token truy cập đơn đã lưu) và chuyển thẳng sang cổng. Không lấy được URL thì hiện trang đặt hàng thành công; khách thanh toán lại ở trang đơn.
- Lệnh checkout (báo giá, xác nhận, đặt đơn, tải lại báo giá) dùng timeout 30 giây: báo giá đo được ~10,4 giây trên production, đúng bằng timeout 10 giây mặc định của fetcher.
- `StorefrontLayout` chỉ bọc `div`, nên `checkout-page` tự render `<main>` (một landmark duy nhất).
- Mobile (< `lg`): CTA đặt hàng duy nhất là thanh dính đáy trong `CheckoutOrderSummary` (tổng + nút submit); desktop dùng nút trong thẻ tóm tắt. Loading dùng `CheckoutSkeleton` (route Suspense fallback + chờ hydrate giỏ).

Chưa làm (cần Backend): gọi lại GHN khi đặt đơn và báo `SHIPPING_FEE_CHANGED`, nhận tại cửa hàng, timeline và mã vận đơn ở trang đơn, tự tạo vận đơn sau khi thanh toán.

## Quy tắc hiển thị (2026-09-25)

- Tự gọi báo giá (`quote*Checkout`) sau 700 ms khi đủ tên, SĐT, số nhà và chọn tới phường/xã; lượt cũ bị bỏ qua theo `quoteSeq`. Sửa bất kỳ trường nào thì báo giá cũ bị huỷ.
- Freeship dưới 10 km là luật `BRANCH_FREE` của Backend, chỉ áp khi khách bấm "Dùng vị trí hiện tại" (có toạ độ). Chưa có luật theo quận nội thành.
- Email người nhận **bắt buộc** (2026-12-22, `emailError(..., { required: true })`); Backend vẫn coi email là tùy chọn.
- "Shop gửi" (2026-10-09) là state cục bộ: báo giá luôn là giao thường (phí hãng); bật thì tóm tắt hiện phí "Shop báo riêng" và tổng = tiền hàng, tắt thì hiện lại phí hãng của lượt báo giá đầu — không gọi API. Lúc đặt đơn gửi `shippingArrangement: 'SHOP_ARRANGED'` trong body confirm để Backend chuyển phiên sang SHOP_ARRANGED; khách **đặt được đơn ngay**, shop gọi thống nhất và thu cước riêng. Chỗ nào hiện phí phải ghi "Shop báo riêng", không bao giờ hiện 0 ₫/"Miễn phí".
- `requestShippingConsultation: true` vẫn còn trong hợp đồng và vẫn nghĩa là "chờ nhân viên chốt cước mới đặt được"; Storefront hiện không có nút nào chọn đường đó, nhưng vẫn phải xử lý báo giá `requiresShippingConsultation` do Backend trả về.
- `resolveCheckoutQuoteGate` là nơi duy nhất quyết định có cho đặt hàng: `CONSULTATION_PENDING` (chờ tư vấn cước) chặn, `shippingFeePending` không bao giờ chặn.
- Thanh toán storefront chỉ còn `COD` và `VNPAY`; `BANK_TRANSFER` vẫn tồn tại ở Backend cho POS.
- Sản phẩm `inStock = false` bị chặn từ catalog nên không vào được checkout; Backend vẫn là chốt chặn cuối.
- Dòng có `quantity > availableQuantity` (số từ `useCartStockLimits` của cart) hiện khối lỗi `checkout-overstock`, không chạy báo giá tự động và khoá nút đặt hàng; khách quay lại giỏ để sửa. Không biết số thì không chặn; lỗi 409/422 hết hàng từ Backend xử lý như cũ.

## Phạm vi

Checkout thực hiện hai bước rõ ràng:

1. `prepareCheckout`: đồng bộ cart lên Backend và lấy quote đã kiểm tra giá, tồn kho, branch và phí giao.
2. `confirmCheckout`: khách chấp nhận quote để Backend tạo reservation giữ hàng có TTL.
3. `placeOrder`: chuyển checkout đã confirm thành Order duy nhất; từ đây cancel/payment/fulfillment sở hữu vòng đời reservation.

Order mới ở `PENDING_CONFIRMATION`, chưa ghi nhận doanh thu và chưa đồng nghĩa Payment đã thu. Các bước Payment/Fulfillment tiếp tục dùng API/state machine của Sprint tương ứng.

## Cấu trúc

| File | Vai trò |
| --- | --- |
| `pages/checkout-page.tsx` | Chỉ ghép hook và section theo bước; không tự giữ logic quote/đặt đơn. |
| `hooks/use-checkout-cart.ts` | Đọc cart đã hydrate, gate cart trống/redirect. |
| `hooks/use-checkout-form.ts` | State form, `buildInput`, `readyToQuote`. |
| `hooks/use-checkout-quote.ts` | `useCheckoutQuote` giữ quote/context, 2 ref idempotency, `quoteSeq`, invalidate/retry/refresh; `useAutoQuote` chạy effect debounce 700 ms. Tách hai hook để effect auto-quote vẫn chạy sau effect điền sẵn địa chỉ như trước. |
| `hooks/use-checkout-saved-addresses.ts` | Query sổ địa chỉ (`['account-addresses']`) và điền sẵn địa chỉ mặc định. |
| `hooks/use-place-order.ts` | Confirm + place order, chuyển VNPay, `placedOrder`. |
| `components/sections/*` | Section bước: thông tin giao hàng, phương thức giao, thanh toán, xác nhận; class `optionClass` dùng chung ở `checkout-step-section.tsx`. |
| `components/checkout-empty-cart.tsx`, `checkout-order-summary.tsx`, `checkout-success.tsx` | Cart trống, tóm tắt đơn + CTA, trạng thái đặt hàng thành công. |
| `@/features/address` | `EMPTY_SELECTED_ADDRESS`, `toSelectedAddressData` (đã chuyển từ `model/checkout-address.ts`). |
| `api/checkout.workflow.ts` | Ghép generated Cart/Checkout/Order operations cho Guest và Account. |
| `index.ts` | Public export duy nhất cho route và feature khác. |

Checkout chỉ được import `orders`, `address`, `site-config` (và `auth`, `cart`) qua barrel; `yarn lint` chặn phần còn lại.

## Guest và Account

- Guest cart token lưu ở `localStorage` và chỉ dùng qua `x-cart-token` header của generated request options.
- Nếu token cũ trả 404, workflow xóa token rồi tạo guest cart mới; các lỗi khác phải nổi lên UI.
- Account dùng access token do shared transport tự gắn; feature không đọc/ghép Authorization header.
- Cart mutation chạy tuần tự vì mỗi response trả `version` mới cho mutation kế tiếp. Không đổi vòng lặp thành `Promise.all`.

## Invariant UI/API

- Mọi thay đổi recipient, địa chỉ, vị trí hoặc yêu cầu tư vấn phải invalidate quote cũ.
- Phí giao tính **một lần** theo địa chỉ + giỏ (owner 2026-10-09; Backend báo giá GHN với `cod_value = 0`). `useAutoQuote` không phụ thuộc `paymentMethod`/`shopArranged`: đổi chúng không gọi API. Lựa chọn cuối (`form.confirmSelection()`) đi kèm `confirmCheckout`; Backend áp vào phiên trong transaction giữ hàng.
- Confirm trả `CHECKOUT_REQUOTE_REQUIRED` hoặc `CHECKOUT_QUOTE_EXPIRED` → `usePlaceOrder` báo giá lại (cùng địa chỉ + giỏ) và xác nhận lại **một lần** với key mới.
- Ngoại lệ: đã bấm đặt hàng một lần (có khoá xác nhận) rồi mới đổi lựa chọn → báo giá lại, giữ số cũ (mờ, "Đang cập nhật") qua `displayQuoteView`, vì Backend băm lựa chọn vào idempotency của confirm và phiên cũ có thể đã giữ hàng.
- Không dùng tổng tiền local để confirm; quote Backend là nguồn đúng cuối cùng.
- Quote cần tư vấn không được confirm cho đến khi Admin chốt và Client reload lại quote.
- `Idempotency-Key` đại diện một ý định quote/confirm/place order. Confirm và Order có key riêng, nhưng mỗi key phải được giữ nguyên khi retry do lỗi mạng.
- Lỗi Backend hiển thị từ error envelope tiếng Việt; lỗi mạng/client mới dùng fallback tại feature.
- Chỉ clear Redux cart sau khi Order tạo thành công; reservation thành công nhưng Order lỗi phải cho phép retry cùng key.
- Chỉ kiểm tra cart trống và redirect sau lượt hydrate đầu tiên để Redux có cơ hội
  khôi phục snapshot từ `localStorage`; không bỏ gate này khi refactor checkout.

## Checklist khi sửa

- [ ] Guest và Account đều chạy được cùng một UI journey.
- [ ] Quote bị hủy khi input ảnh hưởng giá/branch/shipping thay đổi.
- [ ] Không confirm quote đang chờ consultation hoặc đã hết hạn; quote `SHOP_ARRANGED` thì vẫn phải đặt được.
- [ ] Không song song hóa cart mutation có optimistic version.
- [ ] Không cache offline response cart/checkout/reservation.
- [ ] Loading/error/disabled/success và quay lại cart vẫn đúng trên mobile.
- [ ] Chỉ dùng generated API, không tự khai báo DTO/path.

## Revision history

| Version | Date | Change summary | Source |
| --- | --- | --- | --- |
| 2.5.0 | 2026-12-02 | Bộ chọn nơi gửi hàng ở bước 2, `pickupBranchId` trong báo giá. | API-20261202-CHECKOUT-PICKUP-BRANCH |
| 2.4.1 | 2026-11-16 | Ổn định action của `useCheckoutQuote` (useCallback); không đổi hành vi. | Perf pass 2026-11-16 |
| 2.4.0 | 2026-11-16 | Báo giá gắn với chữ ký dòng giỏ (`checkoutLinesKey`): giỏ đổi sau báo giá (tab khác, xoá dòng) thì huỷ báo giá + trả hàng đang giữ rồi báo giá lại; `run()` chặn đặt đơn khi chữ ký lệch. Trước đó đơn được tạo theo dòng CŨ trong khi trang hiện dòng mới. Chỉ mở cổng thanh toán qua `trustedPaymentRedirectUrl`. | Rà soát bảo mật/hiệu năng 2026-11-16 |
| 2.3.1 | 2026-11-15 | Sửa contrast nhãn phí giao trong giỏ rỗng; không đổi nghiệp vụ. | CLIENT-20261115-UX-A11Y |
| 2.3.0 | 2026-11-07 | Dòng vượt `availableQuantity` hiện lỗi, không báo giá tự động, khoá nút đặt hàng. | CLIENT-20261107-STOCK-LIMIT |
| 2.2.0 | 2026-10-17 | Dòng hàng hiện "N giá flash + M giá gốc"; `CheckoutLineView.flashSale` từ contract `CheckoutQuoteItemDto.flashSale`. |  |
| 2.1.0 | 2026-10-17 | Tạm tính/dòng hàng theo `useCartLinePricing`; dòng vượt suất flash có ghi chú "tính giá thường". |  |
| 2.0.0 | 2026-10-17 | `CheckoutPolicyDialog`: nội dung chính sách là slot route (`PolicyArticles`), phải cuộn tới cuối mới đóng/đồng ý; `usePlaceOrder({ onTermsRequired })` mở modal thay cho thông báo chặn, `submitAfterAgree` tích ô rồi đặt hàng tiếp. Bỏ `CheckoutPolicyLinks`. |  |
| 1.9.0 | 2026-10-09 | Phí một lần theo địa chỉ + giỏ; thanh toán/"Nhờ shop gửi" không báo giá lại, lựa chọn cuối gửi kèm confirm; tự báo giá lại + xác nhận lại một lần khi `CHECKOUT_REQUOTE_REQUIRED`/`CHECKOUT_QUOTE_EXPIRED`. | Owner requirement 2026-10-09 |
| 1.8.0 | 2026-10-09 | Đổi phương thức thanh toán giữ phí/tổng cũ (mờ) trong lúc báo giá lại thay vì xoá về "Đang tính phí". | Checkout payment requote UX |
| 1.7.0 | 2026-10-06 | Màu thành công dùng `success-*`; thanh CTA dính đáy mobile thay nút trong bước xác nhận; `CheckoutSkeleton` thay spinner; `<main>` landmark; input 16px trên mobile. | UI brand-red pass |
| 1.6.0 | 2026-09-29 | Tách checkout-page thành 5 hook + 4 section, không đổi hành vi; cập nhật bảng Cấu trúc. | Client restructure (checkout split) |
| 1.5.0 | 2026-09-27 | "Nhờ shop gửi" dùng `shippingArrangement: SHOP_ARRANGED` và đặt được đơn ngay; gate thêm `CONSULTATION_PENDING`. | D62 checkout shipping arrangement |
| 1.4.0 | 2026-09-26 | Checkout 3 bước, sổ địa chỉ, tự chuyển VNPay, timeout 30 giây. | Đối chiếu đặc tả checkout/GHN/VNPay |
| 1.3.0 | 2026-09-25 | Tự báo giá theo địa chỉ, "Nhờ shop gửi", COD + VNPay. | Checkout FE-only request |
| 1.2.0 | 2026-09-13 | Đồng bộ SSR/browser trước khi đọc và redirect theo persisted cart. | Browser E2E Sprint 4 |
| 1.1.0 | 2026-09-11 | Thêm bước tạo Order idempotent sau reservation và success state theo Order. | API-20260911-ORDER-FOUNDATION |
| 1.0.0 | 2026-09-09 | Tạo maintenance note cho Storefront Checkout. | DOC-20260909-FEATURE-MAINTENANCE-NOTES |
