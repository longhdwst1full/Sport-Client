import Image from 'next/image';
import Link from 'next/link';
import { Activity, Bike, Dumbbell, Footprints, HeartPulse, Swords, Trophy, type LucideIcon } from 'lucide-react';
import type { CategoryRailView } from '@/features/catalog';

/** Một kiểu nhãn số lượng cho mọi danh mục (trung tính, hover đảo màu); chỉ icon đổi theo tên. */
const COUNT_PILL_CLASS = 'text-neutral-700 bg-neutral-100 border-neutral-200/80 group-hover:bg-neutral-900 group-hover:text-white';

/** Icon thay ảnh khi danh mục chưa có ảnh: so từ khoá trong tên, theo thứ tự ưu tiên. */
const CATEGORY_ICON_RULES: ReadonlyArray<{ keywords: readonly string[]; Icon: LucideIcon }> = [
  { keywords: ['gym', 'tạ'], Icon: Dumbbell },
  { keywords: ['chạy', 'đi bộ'], Icon: Footprints },
  { keywords: ['bóng bàn', 'bóng rổ', 'bóng chuyền', 'cầu lông', 'tennis', 'pickleball'], Icon: Trophy },
  { keywords: ['võ', 'boxing', 'đấm'], Icon: Swords },
  { keywords: ['xe đạp'], Icon: Bike },
  { keywords: ['yoga'], Icon: HeartPulse },
  { keywords: ['thể dục', 'bơi'], Icon: Activity },
];

function categoryIconOf(name: string): LucideIcon {
  const n = name.toLowerCase();
  return CATEGORY_ICON_RULES.find(({ keywords }) => keywords.some((keyword) => n.includes(keyword)))?.Icon ?? Dumbbell;
}

export function CategoryRailItem({ category }: { category: CategoryRailView }) {
  const Icon = categoryIconOf(category.name);

  return (
    // Nhấc + phóng nhẹ khi hover, đường cong vượt ngưỡng nhẹ thay spring của framer-motion.
    <div className="shrink-0 snap-start transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-2 hover:scale-[1.03] motion-reduce:transition-none">
      <Link
        href={category.href}
        className="group relative flex flex-col items-center justify-between p-4 sm:p-5 w-[160px] sm:w-[190px] md:w-[200px] rounded-3xl border border-neutral-200/90 bg-white shadow-sm transition-all duration-300 hover:border-neutral-300 hover:shadow-xl hover:shadow-neutral-950/10 text-center focus-ring animate-shine overflow-hidden"
      >
        {/* Ultra-Rounded Glowing Circular Image Avatar */}
        <div className="relative mt-2 size-24 sm:size-28 rounded-full bg-gradient-to-br from-neutral-50 via-white to-neutral-100 p-2 border-2 border-neutral-200/80 group-hover:border-neutral-400 group-hover:ring-4 group-hover:ring-neutral-200/50 shadow-inner transition-all duration-300 overflow-hidden">
          {category.imageUrl ? (
            <Image
              src={category.imageUrl}
              alt={category.name}
              fill
              sizes="112px"
              className="object-contain p-2 transition-transform duration-500 group-hover:scale-115"
            />
          ) : (
            <div className="absolute inset-0 grid place-items-center bg-neutral-50 text-neutral-800 transition-transform duration-300 group-hover:scale-115">
              <Icon className="size-10 stroke-[1.75]" aria-hidden="true" />
            </div>
          )}
        </div>

        {/* Category Name & Count with Pill Tag */}
        <div className="mt-4 w-full">
          <h3 className="text-xs sm:text-sm font-bold text-neutral-900 transition-colors group-hover:text-neutral-950 line-clamp-1 leading-snug">
            {category.name}
          </h3>
          <div className={`mt-2 inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold shadow-2xs transition-all duration-300 ${COUNT_PILL_CLASS}`}>
            {category.count}
          </div>
        </div>
      </Link>
    </div>
  );
}
