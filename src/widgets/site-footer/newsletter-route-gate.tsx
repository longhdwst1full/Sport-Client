'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Luồng thanh toán, giỏ hàng, liên hệ và tài khoản: ẩn banner nhận tin / tư vấn để tránh lặp nội dung & phân tâm.
 * Một biểu thức thay cho danh sách regex: một lần `test` mỗi lần đổi route.
 */
const NEWSLETTER_HIDDEN_ROUTE =
  /^\/(?:checkout|cart|contact|orders|returns|account|profile|login|register|forgot-password|reset-password)(?:\/|$)/;

/**
 * `FooterNewsletterBanner` là server component async nên không đọc được pathname; layout bọc nó bằng
 * gate client này (children vẫn render ở server, gate chỉ quyết định có hiện hay không).
 */
export function NewsletterRouteGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (NEWSLETTER_HIDDEN_ROUTE.test(pathname ?? '')) return null;
  return children;
}
