'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/foundation/components/buttons';
import { DescriptionList } from '@/foundation/components/structure';

export interface ProductSpecItem {
  label: string;
  value: string;
}

interface ProductSpecificationsProps {
  specs: ProductSpecItem[];
  initialLimit?: number;
}

export function ProductSpecifications({
  specs,
  initialLimit = 5,
}: ProductSpecificationsProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!specs || specs.length === 0) return null;

  const hasMore = specs.length > initialLimit;
  const displayedSpecs = isExpanded ? specs : specs.slice(0, initialLimit);
  const remainingCount = specs.length - initialLimit;
  const ToggleIcon = isExpanded ? ChevronUp : ChevronDown;

  return (
    <section id="specs" className="scroll-mt-32 rounded-2xl border border-neutral-200/80 bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3 border-b border-neutral-100 pb-3.5">
        <h2 className="text-lg font-bold text-ink sm:text-xl">Thông số kỹ thuật chi tiết</h2>
        <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-2xs font-bold text-neutral-700">
          {specs.length} thông số
        </span>
      </div>

      <DescriptionList
        items={displayedSpecs.map(({ label, value }) => ({ key: label, label, value }))}
        className="mt-2 gap-0 divide-y divide-neutral-100"
        itemClassName="grid grid-cols-1 gap-1 py-3 text-xs sm:grid-cols-[0.9fr_1.4fr] sm:gap-4 sm:text-sm"
        labelClassName="font-semibold text-neutral-600"
        valueClassName="font-semibold text-neutral-950"
      />

      {hasMore && (
        <div className="mt-4 flex justify-center border-t border-neutral-100 pt-4">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            className="rounded-full text-xs"
          >
            <span>{isExpanded ? 'Thu gọn thông số' : `Xem thêm thông số (${remainingCount} mục)`}</span>
            <ToggleIcon aria-hidden className="size-4" />
          </Button>
        </div>
      )}
    </section>
  );
}
