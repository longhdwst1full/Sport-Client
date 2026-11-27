import type { ComponentType, ReactNode, SVGProps } from 'react';

/** Thẻ khối của trang chi tiết đơn: icon gọn + tiêu đề + (tuỳ chọn) mô tả, `action` nằm phải header. */
export function OrderDetailCard({
  icon: Icon,
  title,
  description,
  action,
  className = '',
  headerClassName = 'flex items-center justify-between gap-3',
  children,
}: {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  headerClassName?: string;
  children: ReactNode;
}) {
  return (
    <section className={`surface-card p-4 sm:p-5 ${className}`}>
      <div className={`border-b border-neutral-100 pb-3 ${headerClassName}`}>
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="grid size-8 shrink-0 place-items-center rounded-xl bg-neutral-100 text-neutral-900">
            <Icon aria-hidden className="size-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-neutral-950 sm:text-base">{title}</h2>
            {description && <p className="text-2xs text-neutral-600">{description}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
