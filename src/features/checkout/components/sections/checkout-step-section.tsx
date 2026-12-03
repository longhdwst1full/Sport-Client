import type { ComponentType, ReactNode, SVGProps } from 'react';

/** Thẻ lựa chọn (địa chỉ, phương thức giao/thanh toán) dùng chung cho các section. */
export const optionClass = (selected: boolean) =>
  `rounded-xl border p-3 text-left transition ${selected ? 'border-selected-border bg-selected ring-1 ring-selected-border' : 'border-control-border bg-control hover:border-control-border-strong'} focus-ring`;

/** Khung chung cho các bước 1–3 của checkout: thẻ trắng gọn gàng + số bước + tiêu đề có icon. */
export function CheckoutStepSection({
  step,
  icon: Icon,
  title,
  description,
  children,
}: {
  step: number;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="surface-card p-3 shadow-sm transition hover:border-neutral-300 sm:p-4">
      <div className="flex items-center gap-2 border-b border-neutral-100 pb-2.5">
        <span className="grid size-6 shrink-0 place-items-center rounded-md bg-neutral-900 text-2xs font-bold text-white">
          {step}
        </span>
        <div className="min-w-0">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-neutral-900">
            <Icon aria-hidden className="size-4 shrink-0 text-neutral-900" /> {title}
          </h2>
          {description && <p className="text-2xs text-neutral-500">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}
