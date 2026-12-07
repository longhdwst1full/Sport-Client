import { AccountSupportTicketDetailPage } from '@/features/support';
import { NOINDEX_ROBOTS } from '@/lib/seo/page-metadata';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Chi tiết yêu cầu hỗ trợ', robots: NOINDEX_ROBOTS };

export default async function SupportTicketPage({ params }: { params: Promise<{ ticketNo: string }> }) {
  const { ticketNo } = await params;
  return <AccountSupportTicketDetailPage ticketNo={safeDecode(ticketNo)} />;
}

/** FE-04: `%` hỏng trong URL làm `decodeURIComponent` ném lỗi (trang 500); giữ chuỗi gốc để trang báo không tìm thấy. */
function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
