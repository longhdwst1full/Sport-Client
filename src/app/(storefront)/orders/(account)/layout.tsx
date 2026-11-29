import type { ReactNode } from 'react';
import { AccountShell } from '@/widgets/account-sidebar';

export default function Layout({ children }: { children: ReactNode }) {
  return <AccountShell>{children}</AccountShell>;
}
