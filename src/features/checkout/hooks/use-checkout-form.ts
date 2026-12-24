'use client';

import { useState } from 'react';
import { EMPTY_SELECTED_ADDRESS, type SelectedAddressData } from '@/features/address';
import { emailError, phoneError } from '@/shared/validation';
import type { CheckoutPaymentMethod, ConfirmCheckoutDto } from '@/generated/api/checkout/checkout.schemas';

/** Trạng thái form nhận hàng + lựa chọn giao/thanh toán, và payload báo giá dựng từ đúng các giá trị đó. */
export function useCheckoutForm() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [address, setAddress] = useState<SelectedAddressData>(EMPTY_SELECTED_ADDRESS);
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>('COD');
  /**
   * "Nhờ shop tư vấn & gửi chành": shop tự sắp xếp nhà xe và báo/thu cước riêng ngoài hệ thống.
   *
   * CONTRACT (owner 2026-10-09): chỉ là state cục bộ — bật/tắt KHÔNG báo giá lại. Báo giá luôn là giao
   * thường (phí hãng); lựa chọn cuối gửi kèm bước xác nhận (`confirmSelection`) để Backend chuyển phiên sang
   * `SHOP_ARRANGED` (phí chờ shop báo, tổng = tiền hàng). KHÔNG phải `requestShippingConsultation` — đường
   * đó vẫn nghĩa là "chờ nhân viên chốt cước mới đặt được" và Storefront không có nút nào chọn.
   */
  const [shopArranged, setShopArranged] = useState(false);
  /**
   * Chi nhánh khách chọn làm nơi gửi hàng (`null` = để Backend chọn: mặc định Hà Nội). Đổi thì báo giá lại vì
   * phí giao tính theo kho đã chọn (khác "Nhờ shop gửi" ở trên, chỉ là state cục bộ).
   */
  const [pickupBranchId, setPickupBranchId] = useState<string | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  // Đổi `key` để bộ chọn địa chỉ nạp lại dữ liệu khi khách chọn một địa chỉ đã lưu.
  const [addressFormKey, setAddressFormKey] = useState(0);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  // Chỉ hiện lỗi tên/SĐT/email sau khi khách rời ô (hoặc bấm đặt hàng), không báo đỏ khi đang gõ dở.
  const [touched, setTouched] = useState({ name: false, phone: false, email: false });
  const markTouched = (field: keyof typeof touched) =>
    setTouched((current) => (current[field] ? current : { ...current, [field]: true }));
  const touchAll = () => setTouched({ name: true, phone: true, email: true });
  // Tên người nhận bắt buộc: báo đỏ như ô SĐT khi để trống. Backend vẫn là nơi chuẩn hoá cuối.
  const nameInvalid = name.trim() ? undefined : 'Vui lòng nhập tên người nhận.';
  const phoneInvalid = phoneError(phone);
  const emailInvalid = emailError(email, { required: true });

  const buildInput = () => ({
    recipient: {
      recipient: name.trim(),
      phone: phone.trim(),
      ...(email.trim() ? { email: email.trim() } : {}),
      addressLine: address.streetAddress.trim(),
      ward: address.wardName,
      district: address.districtName,
      province: address.provinceName,
      provinceCode: address.provinceCode ?? '',
      districtCode: address.districtCode ?? undefined,
      wardCode: address.wardCode ?? undefined,
    },
    // CONTRACT: phí tính một lần theo địa chỉ + giỏ (Backend báo giá GHN với `cod_value = 0`), nên
    // phương thức thanh toán ở đây chỉ là giá trị khởi tạo của phiên; lựa chọn cuối đi theo bước xác nhận.
    paymentMethod,
    shippingArrangement: 'STANDARD' as const,
    ...(pickupBranchId ? { pickupBranchId } : {}),
    ...(note.trim() ? { note: note.trim() } : {}),
  });

  /** Lựa chọn cuối gửi kèm `confirm*Checkout`; Backend áp lên phiên mà không báo giá lại. */
  const confirmSelection = (): ConfirmCheckoutDto => ({
    paymentMethod,
    shippingArrangement: shopArranged ? 'SHOP_ARRANGED' : 'STANDARD',
  });

  // Đủ người nhận + địa chỉ tới phường/xã thì tự báo giá: khách thấy phí giao (miễn phí shop tự giao
  // trong 10 km khi đã chia sẻ vị trí, hoặc phí GHN) mà không phải bấm "Kiểm tra". Dùng đúng API
  // báo giá hiện có nên số hiển thị là số Backend sẽ chốt.
  // SĐT/email sai thì không báo giá: Backend chuẩn hoá SĐT khi báo giá và trả lỗi, khách chỉ thấy
  // "chưa có phí" thay vì biết ô nào sai.
  const contactValid = !phoneInvalid && !emailInvalid;
  const readyToQuote = Boolean(
    name.trim() && contactValid && address.streetAddress.trim()
    && address.provinceCode && address.districtCode && address.wardCode,
  );

  return {
    name, setName,
    phone, setPhone,
    email, setEmail,
    note, setNote,
    address, setAddress,
    paymentMethod, setPaymentMethod,
    shopArranged, setShopArranged,
    pickupBranchId, setPickupBranchId,
    acceptedTerms, setAcceptedTerms,
    addressFormKey, setAddressFormKey,
    selectedAddressId, setSelectedAddressId,
    nameError: touched.name ? nameInvalid : undefined,
    phoneError: touched.phone ? phoneInvalid : undefined,
    emailError: touched.email ? emailInvalid : undefined,
    contactError: phoneInvalid ?? emailInvalid,
    markTouched,
    touchAll,
    buildInput,
    confirmSelection,
    readyToQuote,
  };
}

export type CheckoutForm = ReturnType<typeof useCheckoutForm>;
