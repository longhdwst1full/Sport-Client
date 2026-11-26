'use client';

import { useId, useState } from 'react';
import { Save } from 'lucide-react';
import type { CustomerProfileDto } from '@/generated/api/customer/customer.schemas';
import { InlineAlert } from '@/foundation/components/feedback';
import { Checkbox, Field, FieldError, TextInput } from '@/foundation/components/field-system';
import { emailError, phoneError } from '@/shared/validation';
import { PROFILE_LABEL_CLASS, ProfileSubmitButton } from './profile-form-field';
import { useUpdateProfile } from '../hooks/use-update-profile';

/**
 * Form khởi tạo một lần từ hồ sơ; refetch (focus lại tab, sau khi lưu) không ghi đè chữ khách đang gõ.
 * Nơi gọi đặt `key={profile.id}` để đổi tài khoản thì form khởi tạo lại.
 */
export function ProfileInfoForm({ profile }: { profile: CustomerProfileDto }) {
  const [form, setForm] = useState(() => ({
    name: profile.name,
    email: profile.email ?? '',
    phone: profile.phone ?? '',
    marketingConsent: profile.marketingConsent,
    currentPassword: '',
  }));
  const { mutation: updateProfile, notice: profileNotice, error: profileError } = useUpdateProfile();
  const fieldId = useId();
  const [touched, setTouched] = useState({ email: false, phone: false });
  // Hồ sơ cũ có thể chưa có SĐT/email: chỉ bắt buộc định dạng khi khách nhập.
  const emailMessage = touched.email ? emailError(form.email) : undefined;
  const phoneMessage = touched.phone ? phoneError(form.phone, { required: false }) : undefined;
  // SECURITY: email/SĐT là định danh đăng nhập; API bắt nhập lại mật khẩu khi đổi (CURRENT_PASSWORD_REQUIRED).
  // So sánh lỏng (email không phân biệt hoa thường, SĐT chỉ xét chữ số) — backend vẫn quyết định cuối.
  const identityChanged =
    form.email.trim().toLowerCase() !== (profile.email ?? '').trim().toLowerCase()
    || form.phone.replace(/\D/g, '') !== (profile.phone ?? '').replace(/\D/g, '');

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setTouched({ email: true, phone: true });
        if (emailError(form.email) || phoneError(form.phone, { required: false })) return;
        updateProfile.mutate({
          data: {
            // Version đọc từ hồ sơ đang xem: hai tab mở cùng lúc thì tab cũ nhận lỗi thay vì
            // ghi đè im lặng lên thay đổi của tab kia.
            expectedVersion: profile.version,
            name: form.name.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
            marketingConsent: form.marketingConsent,
            ...(identityChanged ? { currentPassword: form.currentPassword } : {}),
          },
        }, {
          // Không giữ mật khẩu trong state sau khi gửi xong.
          onSettled: () => setForm((c) => ({ ...c, currentPassword: '' })),
        });
      }}
    >
      <div>
        <Field label="Họ và tên" labelClassName={PROFILE_LABEL_CLASS}>
          <TextInput
            id={`${fieldId}-name`}
            required
            autoComplete="name"
            maxLength={255}
            value={form.name}
            onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            size="md"
            className="mt-1.5"
          />
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Field label="Email đăng nhập" labelClassName={PROFILE_LABEL_CLASS}>
            <TextInput
              id={`${fieldId}-email`}
              type="email"
              autoComplete="email"
              maxLength={255}
              value={form.email}
              onChange={(event) => setForm((c) => ({ ...c, email: event.target.value }))}
              onBlur={() => setTouched((c) => ({ ...c, email: true }))}
              invalid={Boolean(emailMessage)}
              aria-describedby={emailMessage ? `${fieldId}-email-error` : undefined}
              size="md"
              className="mt-1.5"
            />
          </Field>
          <FieldError id={`${fieldId}-email-error`} message={emailMessage} />
        </div>
        <div>
          <Field label="Số điện thoại" labelClassName={PROFILE_LABEL_CLASS}>
            <TextInput
              id={`${fieldId}-phone`}
              type="tel"
              autoComplete="tel"
              maxLength={32}
              value={form.phone}
              inputMode="tel"
              onChange={(event) => setForm((c) => ({ ...c, phone: event.target.value }))}
              onBlur={() => setTouched((c) => ({ ...c, phone: true }))}
              invalid={Boolean(phoneMessage)}
              aria-describedby={phoneMessage ? `${fieldId}-phone-error` : undefined}
              size="md"
              className="mt-1.5"
            />
          </Field>
          <FieldError id={`${fieldId}-phone-error`} message={phoneMessage} />
        </div>
      </div>

      {/* Email và SĐT cũng là thông tin đăng nhập; nói rõ để khách không đổi rồi mới biết. */}
      <p className="rounded-xl bg-neutral-50 px-3 py-2 text-2xs leading-relaxed text-neutral-600">
        Email và số điện thoại cũng là thông tin dùng để đăng nhập. Đổi xong, lần sau bạn cần
        dùng thông tin mới để vào tài khoản.
      </p>

      {identityChanged && (
        <div>
          <Field label="Mật khẩu hiện tại" labelClassName={PROFILE_LABEL_CLASS}>
            <TextInput
              id={`${fieldId}-current-password`}
              required
              type="password"
              autoComplete="current-password"
              maxLength={128}
              value={form.currentPassword}
              onChange={(event) => setForm((c) => ({ ...c, currentPassword: event.target.value }))}
              aria-describedby={`${fieldId}-current-password-hint`}
              size="md"
              className="mt-1.5"
            />
          </Field>
          <p id={`${fieldId}-current-password-hint`} className="mt-1 text-2xs text-neutral-600">
            Đổi email hoặc số điện thoại cần xác nhận bằng mật khẩu hiện tại.
          </p>
        </div>
      )}

      <Checkbox
        checked={form.marketingConsent}
        onChange={(event) => setForm((c) => ({ ...c, marketingConsent: event.target.checked }))}
        wrapperClassName="items-center gap-2 py-0"
        label={<span className="text-xs font-medium text-neutral-600">Nhận email về khuyến mãi và sản phẩm mới</span>}
      />

      {profileNotice && (
        <InlineAlert as="p" role="status" className="rounded-xl bg-success-50 px-3 py-2 text-xs font-semibold text-success-800">
          {profileNotice}
        </InlineAlert>
      )}
      {profileError && (
        <InlineAlert as="p" role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
          {profileError}
        </InlineAlert>
      )}

      <ProfileSubmitButton pending={updateProfile.isPending} icon={<Save className="size-4" aria-hidden />}>
        Lưu thông tin
      </ProfileSubmitButton>
    </form>
  );
}
