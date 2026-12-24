# Storefront Cart — maintenance note

> **Document version:** 2.8.0
>
> **Last updated:** 2026-11-16
>
> **Change summary:** Đồng bộ giỏ giữa nhiều tab: `Providers` nghe sự kiện `storage` của `LocalStorageKey.CART` và `hydrateCart` lại, để tab cũ không ghi đè (máy và giỏ tài khoản) món vừa thêm ở tab khác. Test KB5 ở `tests/scenarios/partial-checkout-cart.scenario.test.tsx`.

## Phạm vi

| Trong phạm vi | Ngoài phạm vi |
| --- | --- |
| Trang `/cart`, token giỏ hàng khách vãng lai | Quote/reserve/confirm — thuộc `features/checkout` |
| Hiển thị snapshot tên/giá đã lưu | Tính số tiền phải trả cuối cùng |

## Server/client boundary

`pages/cart-page.tsx` là client (đọc Redux). Route `/cart` chỉ là vỏ.

## Public entry

`index.ts` — `CartPage` + `model/guest-cart-token.store`.

## Gộp giỏ khi đăng nhập / đăng ký

`api/merge-guest-cart.ts` gọi `mergeGuestCartIntoAccount` ngay sau khi login hoặc register thành công.

**Kịch bản:** khách duyệt web, bỏ hàng vào giỏ, đến lúc thanh toán mới tạo tài khoản. Không gộp thì giỏ vừa chọn biến mất đúng lúc khách sắp mua.

| Tình huống | Kết quả |
| --- | --- |
| Cùng biến thể ở cả hai giỏ | **Cộng dồn số lượng** — khách đã chủ động chọn ở cả hai phiên |
| Biến thể chỉ có ở giỏ vãng lai | Tạo dòng mới trong giỏ tài khoản |
| Gọi lại lần hai cùng token | Không cộng thêm — giỏ vãng lai đã chuyển `CONVERTED` |
| Token sai hoặc hết hạn | Không lỗi, trả giỏ tài khoản hiện tại |

Guest token vẫn chỉ tồn tại trên cùng trình duyệt. Sau khi đăng nhập, `account cart` trên server là nguồn chung: thiết bị đẩy thay đổi qua API và lần đăng nhập ở thiết bị khác pull lại cùng giỏ.

**Lỗi khi gộp không chặn đăng nhập.** Khách đã xác thực xong rồi; hỏng việc gộp giỏ thì cùng lắm mất giỏ tạm, không được làm mất phiên.

## Generated operation

| Dùng | Ở đâu |
| --- | --- |
| `mergeGuestCartIntoAccount` | `api/merge-guest-cart.ts` |
| `getAccountCart`, `setAccountCartItem`, `removeAccountCartItem` | `api/cart-sync.ts` |
| `createGuestCart`, `setGuestCartItem`, quote/reserve/confirm | `features/checkout/api/checkout.workflow.ts` |

`api/cart-sync.ts` reconcile từng dòng server, bỏ dòng không còn ở local, xử lý SKU ngừng bán và pull `account cart` về Redux sau đăng nhập. Redux giữ state tương tác của tab hiện tại; API là authority đồng bộ tài khoản.

## State owner

Redux + Saga (`src/app/store/cart.slice.ts`, `root.saga.ts`) — đây là ngoại lệ duy nhất được phép giữ state thương mại tương tác (`07-state-tools-performance.md`).

Persist allowlist: `productId, variantId, sku, productType, name, price, quantity`. Hydration loại field lạ qua `createBrowserStore` + `isCartItem`.

## Cache / offline

- Giỏ lưu local **không phải** đơn đã đặt hay chỗ đã giữ. Tên/giá chỉ là snapshot hiển thị; checkout tải lại dữ liệu thật (`04-offline-commerce-ux.md`).
- `cart-summary` chỉ hiện **tạm tính** theo snapshot giá của các dòng đã chọn; phí vận chuyển ghi "tính ở bước thanh toán", không ước lượng ở giỏ. Phí ship, khuyến mãi và tổng phải trả do checkout quote (`features/checkout`) quyết định.
- Token guest cart lưu chuỗi thô (không JSON-encode) — đổi format sẽ làm khách mất giỏ sau deploy.

## Checklist khi sửa

- [ ] Không tính tiền phải trả từ snapshot đã lưu.
- [ ] Không thêm field PII/thanh toán vào allowlist persist.
- [ ] Đổi khoá lưu trữ phải có đường migrate, không được im lặng làm mất giỏ.

## Chặn theo tồn (2026-11-07)

- `model/stock-limit.ts`: `maxOrderableQuantity`, `clampToStock`, `isOverStock`, `MAX_LINE_QUANTITY` (999), `LOW_STOCK_THRESHOLD` (10) — dùng chung cho PDP, giỏ, checkout qua barrel.
- Nguồn số đặt được của một dòng: `useCartStockLimits` đọc giỏ server (chỉ ĐỌC: `getAccountCart` khi đăng nhập, `getGuestCart` khi khách còn token) lấy `CartItemDto.availableQuantity`; SKU chưa có trên giỏ server rơi về ảnh chụp `CartItem.availableQuantity` (lưu lúc thêm từ PDP / tải giỏ tài khoản, có trong allowlist localStorage); không có cả hai thì không chặn. Không tạo giỏ khách mới chỉ để xem tồn.
- Slice: `addCartItem` có `availableQuantity` thì kẹp tổng (kể cả cộng dồn) về số đó và bỏ qua khi = 0; `updateQuantity` chỉ kẹp 999 — trang giỏ tự kẹp theo số mới nhất.
- Trang giỏ: nút + khoá khi chạm max, gõ tay vượt thì kẹp + toast; dòng `quantity > availableQuantity` hiện cảnh báo đỏ và nút "Đặt hàng" khoá tới khi khách sửa/xoá dòng đã chọn đó.

## Khôi phục giỏ tài khoản sau checkout một phần (2026-11-16)

Báo giá tài khoản đọc **toàn bộ** giỏ server (contract `CreateCheckoutQuoteDto` không nhận danh sách dòng), nên "Mua ngay" hoặc chọn một phần giỏ phải cắt giỏ server còn đúng các dòng đang thanh toán. Trước bản sửa, các dòng còn lại bị mất:

| Đường đi | Vì sao mất |
| --- | --- |
| Bỏ ngang checkout, mở lại app | `Providers` pull giỏ server (đã cắt) về đè giỏ máy |
| Đặt đơn VNPay | Đặt đơn chuyển giỏ server sang `CONVERTED`; trang sang cổng trước khi lệnh ghi debounce 400ms kịp chạy |

Cách sửa (`api/account-cart-restore.ts`):

- `syncAccountCartForCheckout` (thay `syncAccountCart` ở `checkout.workflow`) đặt cờ `LocalStorageKey.ACCOUNT_CART_RESTORE_PENDING` **trước** khi cắt, chỉ khi giỏ máy có dòng ngoài lượt thanh toán.
- `restoreAccountCartFromDevice` đẩy giỏ máy đã persist lên (lenient, local thắng) rồi bỏ cờ; lỗi mạng giữ cờ để thử lại. Gọi ở: rời trang checkout (unmount), sau khi đặt đơn tài khoản (trước khi sang VNPay), và `Providers` lúc mở app thay cho pull khi còn cờ.
- Đăng xuất / đổi tài khoản bỏ cờ (`clearAccountCartRestore`): giỏ máy vừa bị xoá, đẩy nó lên sẽ xoá giỏ của tài khoản kế tiếp.

Giới hạn còn lại: đăng xuất khi giỏ server đang bị cắt thì các dòng chưa đẩy lại vẫn mất (giỏ máy bị xoá, không còn phiên để ghi). Hướng triệt để là backend nhận danh sách dòng trong báo giá.

## Nhắc miễn phí giao theo ngưỡng (2026-11-07)

- Ngưỡng `SHIPPING_FREE_ORDER_MIN_AMOUNT` (tham số công khai, 0 = tắt) do `site-config` đọc; `cart` là kernel nên không import `site-config` — route giỏ/checkout bọc `FreeShippingBridge` (`app/(storefront)/_components`) cấp số qua `FreeShippingThresholdProvider`/`useFreeShippingThreshold`.
- `FreeShippingProgress` (giỏ + tóm tắt checkout) chỉ là NHẮC theo tạm tính client; có miễn phí hay không do báo giá checkout (`freeDeliveryReason = ORDER_AMOUNT_THRESHOLD`) quyết định.

## Giỏ và chi nhánh lấy hàng (2026-12-24)

- Giỏ KHÔNG lưu chi nhánh: dòng giỏ chỉ có biến thể + số lượng. Một đơn lấy từ MỘT chi nhánh (luật Backend, `applyPickupPreference`), chi nhánh chọn ở checkout; gắn chi nhánh vào dòng giỏ sẽ buộc tách đơn theo kho.
- Trần số lượng khi thêm từ PDP là `variant.availableQuantity` (kho tốt nhất, số API trả), KHÔNG phải tồn chi nhánh đang chọn: dùng tồn chi nhánh từng cắt giỏ 4 xuống 3 khi đổi sang chi nhánh còn 3 trong khi chi nhánh kia vẫn đủ 4. Tồn chi nhánh chỉ để cảnh báo (`product-purchase-panel`, không cắt giỏ).
- Chi nhánh ưu tiên là một giá trị `sessionStorage` dùng chung (`preferred-pickup-branch`), lần chọn sau cùng thắng; nút đặt hàng ở giỏ không truyền `?branch=`.
- Trang giỏ nhận widget `PickupNotice` qua prop (`widgets/cart-pickup-notice`, ghép ở route; cart không import checkout): chỉ THÔNG BÁO khi chi nhánh ưu tiên không đủ cả giỏ đang chọn hoặc không chi nhánh nào đủ. Không chặn; checkout tự chuyển sang chi nhánh còn hàng hoặc báo 409 `CHECKOUT_PICKUP_BRANCH_UNAVAILABLE`.
- Không chi nhánh nào đủ cả giỏ: Backend trả hết hàng hoặc chuyển "chờ tư vấn" (xem `checkout/README.md`, mục "Tách kho"); cách tránh là bỏ chọn bớt sản phẩm và đặt nhiều đơn.
- Kiểm chứng: test `product-purchase-panel.test.tsx` (nhóm "cart across branches") và `cart-pickup-notice.test.tsx`; mô phỏng Playwright với tồn giả lập. Chưa có kiểm thử với tồn nhiều chi nhánh thật.

## Revision history

| Version | Date | Change summary |
| --- | --- | --- |
| 2.9.0 | 2026-12-24 | Giỏ và chi nhánh: trần theo kho tốt nhất, cảnh báo tồn chi nhánh ở PDP, widget `PickupNotice` ở trang giỏ. |
| 2.8.0 | 2026-11-16 | Đồng bộ giỏ giữa nhiều tab: `Providers` nghe sự kiện `storage` của `LocalStorageKey.CART` và `hydrateCart` lại, để tab cũ không ghi đè (máy và giỏ tài khoản) món vừa thêm ở tab khác. Test KB5 ở `tests/scenarios/partial-checkout-cart.scenario.test.tsx`. |
| 2.7.0 | 2026-11-16 | Khôi phục giỏ tài khoản sau checkout một phần (cờ + `account-cart-restore`), test ở `account-cart-restore.test.ts`. |
| 2.6.0 | 2026-11-15 | Accessible Modal cho xóa toàn giỏ, focus an toàn và test xác nhận/hủy/Escape. |
| 2.5.0 | 2026-11-07 | `CartItem.availableQuantity` (ảnh chụp) + `useCartStockLimits` (đọc giỏ server); dòng vượt tồn bị cảnh báo và khoá "Đặt hàng". |
| 2.4.0 | 2026-10-17 | `CartItem.regularPrice` (giá niêm yết lúc thêm, lưu localStorage); chiến dịch đóng → dòng thêm với giá flash về giá niêm yết; sửa hydration làm rơi `slug`. |
| 2.3.0 | 2026-10-17 | Vượt suất flash: giỏ tách 2 phần (trong suất giá flash + phần dư giá gốc) khớp checkout tách dòng; bỏ nút "giữ giá flash"; toast nêu số lượng mỗi phần. |
| 2.2.0 | 2026-10-17 | Thêm `resolveCartLinePrice` (luật vượt suất của `CheckoutService.snapshotItems`), `CartPromoPriceProvider`/`useCartLinePricing`; dòng giỏ hiện giá flash/giá thường, cảnh báo và nút "Giảm về N để giữ giá flash", toast khi vượt ngưỡng. |
| 2.1.0 | 2026-10-06 | Giỏ hiển thị tạm tính; phí vận chuyển/tổng thanh toán ở checkout. |
| 2.0.0 | 2026-09-28 | Đồng bộ account cart đa thiết bị; merge guest rồi pull server cart sau auth. |
| 1.1.0 | 2026-09-14 | Gộp guest cart vào account khi auth. |
| 1.0.0 | 2026-09-13 | Tạo note, ghi nhận cart SDK chưa được nối. |
