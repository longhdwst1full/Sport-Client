'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/foundation/components/buttons';

interface ProductDescriptionCollapsibleProps {
  shortDescription?: string | null;
  longDescriptionHtml?: string | null;
}

export function ProductDescriptionCollapsible({
  shortDescription,
  longDescriptionHtml,
}: ProductDescriptionCollapsibleProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!shortDescription && !longDescriptionHtml) return null;

  return (
    <section id="description" className="scroll-mt-32 rounded-2xl border border-neutral-200/80 bg-white p-5 sm:p-6">
      <div className="border-b border-neutral-100 pb-3.5">
        <h2 className="text-lg font-bold text-ink sm:text-xl">Mô tả sản phẩm</h2>
      </div>

      <div className={`relative transition-all duration-300 ${!isExpanded ? 'max-h-72 overflow-hidden' : ''}`}>
        {shortDescription && (
          <p className="mt-4 text-sm font-medium leading-relaxed text-neutral-800 sm:text-base">
            {shortDescription}
          </p>
        )}

        {longDescriptionHtml && (
          <div
            className="mt-4 break-words text-sm leading-relaxed text-neutral-600 [&_a]:font-semibold [&_a]:text-neutral-900 [&_a]:underline [&_h2]:mt-5 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-ink [&_h3]:mt-4 [&_h3]:text-sm [&_h3]:font-bold [&_h3]:text-ink [&_iframe]:my-4 [&_iframe]:aspect-video [&_iframe]:h-auto [&_iframe]:w-full [&_iframe]:max-w-full [&_iframe]:rounded-xl [&_img]:my-4 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-xl [&_li]:mt-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mt-3 [&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-neutral-200 [&_td]:p-2 [&_th]:border [&_th]:border-neutral-200 [&_th]:p-2 [&_ul]:list-disc [&_ul]:pl-5"
            dangerouslySetInnerHTML={{ __html: longDescriptionHtml }}
          />
        )}

        {/* Gradient fade overlay when collapsed */}
        {!isExpanded && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white via-white/85 to-transparent"
          />
        )}
      </div>

      {/* Expand / Collapse Button */}
      <div className="mt-4 flex justify-center border-t border-neutral-100 pt-4">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          className="rounded-full px-5 text-xs font-bold"
        >
          {isExpanded ? (
            <>
              Thu gọn nội dung <ChevronUp aria-hidden className="ml-1 size-3.5" />
            </>
          ) : (
            <>
              Xem thêm chi tiết <ChevronDown aria-hidden className="ml-1 size-3.5" />
            </>
          )}
        </Button>
      </div>
    </section>
  );
}
