/**
 * SECURITY (FE-01): URL nhận từ API trước khi gắn vào `href`/`src`. React 19 chặn `javascript:` trong JSX nhưng không
 * chặn `//evil.com` (protocol-relative → open redirect) hay `data:`. Đường dẫn nội bộ phải bắt đầu bằng một `/` duy
 * nhất (không `//`, không `/\`); URL ngoài chỉ nhận `https:`. Sai định dạng trả `null` để UI ẩn link.
 */
export function safeNavigationHref(value: string | null | undefined): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  if (raw.startsWith('/')) return raw.startsWith('//') || raw.startsWith('/\\') ? null : raw;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

/** Chỉ URL `https:` tuyệt đối (file bằng chứng, link tra cứu vận đơn): không nhận đường dẫn nội bộ. */
export function safeExternalHttpsUrl(value: string | null | undefined): string | null {
  const href = safeNavigationHref(value);
  return href && href.startsWith('https://') ? href : null;
}
