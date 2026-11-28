'use client';

import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import type { RegisterCustomerDto } from '@/generated/api/auth/auth.schemas';
import { useToast } from '@/shared/components/global-toast';
import { RegisterForm } from '../components/register-form';
import { AuthPageShell } from '../components/auth-page-shell';
import { useRegister } from '../hooks/use-register';
import { registerResolver } from '../model/auth-form.validation';

export function CustomerRegisterPage({
  termsContent,
  privacyContent,
}: {
  termsContent?: ReactNode;
  privacyContent?: ReactNode;
} = {}) {
  const { toast } = useToast();
  const { register, submitError, setSubmitError } = useRegister();
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  const form = useForm<RegisterCustomerDto>({
    resolver: registerResolver,
    defaultValues: { displayName: '', email: '', phone: '', password: '' },
  });

  return (
    <AuthPageShell
      variant="register"
      title="Đăng ký tài khoản"
      submitError={submitError}
    >
      <RegisterForm
        form={form}
        isPending={register.isPending}
        acceptedTerms={acceptedTerms}
        onAcceptedTermsChange={setAcceptedTerms}
        termsContent={termsContent}
        privacyContent={privacyContent}
        onSubmit={(data) => {
          if (!acceptedTerms) {
            toast({
              type: 'warning',
              title: 'Chưa đồng ý điều khoản',
              message: 'Vui lòng xác nhận đồng ý với Điều khoản dịch vụ và Chính sách của Bảo An Sport.',
            });
            return;
          }
          setSubmitError('');
          register.mutate({ data });
        }}
      />
    </AuthPageShell>
  );
}
