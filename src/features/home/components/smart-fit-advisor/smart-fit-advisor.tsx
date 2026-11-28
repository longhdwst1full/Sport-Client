'use client';

import { useState, type ReactNode } from 'react';
import { Button } from '@/foundation/components/buttons';
import { Check, Maximize2, RefreshCw, Sparkles } from 'lucide-react';
import { ArrowRight } from 'lucide-react';
import { GOAL_OPTIONS, SPACE_OPTIONS, BUDGET_OPTIONS } from '../../model/smart-fit.constants';
import { AdvisorOptionStep } from './advisor-option-step';
import { AdvisorResults } from './advisor-results';
import { SMART_FIT_CARD_MIN_HEIGHT } from './smart-fit-advisor.layout';

const GOAL_ICON_STYLES: Record<string, string> = {
  muscle: 'border-red-200 bg-red-50 text-red-600',
  fatloss: 'border-amber-200 bg-amber-50 text-amber-600',
  health: 'border-success-200 bg-success-50 text-success-600',
  rehab: 'border-brand-200 bg-brand-50 text-brand-600',
};

/** Ô icon đầu thẻ lựa chọn: giữ màu nhận diện từng mục tiêu khi rảnh, nổi đỏ thương hiệu khi chọn. */
function OptionIconTile({
  isSelected,
  toneClass,
  children,
}: {
  isSelected: boolean;
  toneClass?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`grid size-12 place-items-center rounded-2xl border transition-all duration-300 group-hover:scale-105 ${
        isSelected
          ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
          : toneClass ?? 'border-neutral-200 bg-white text-neutral-700 group-hover:text-neutral-900'
      }`}
    >
      {children}
    </div>
  );
}

/** Nội dung chung của một thẻ lựa chọn: phần đầu + dấu tích khi chọn, nhãn và mô tả. */
function OptionCardContent({
  lead,
  isSelected,
  label,
  desc,
  labelClassName = 'text-sm sm:text-base',
}: {
  lead: ReactNode;
  isSelected: boolean;
  label: string;
  desc: string;
  labelClassName?: string;
}) {
  return (
    <>
      <div className="mb-3 flex items-center justify-between sm:mb-4">
        {lead}
        {isSelected && (
          <div className="grid size-6 place-items-center rounded-full bg-action text-on-action transition-transform duration-200">
            <Check className="size-3.5 stroke-[3]" aria-hidden="true" />
          </div>
        )}
      </div>
      <strong className={`block font-semibold mb-1 text-neutral-950 ${labelClassName}`}>{label}</strong>
      <p className="text-xs text-neutral-600 font-medium leading-snug">{desc}</p>
    </>
  );
}

export function SmartFitAdvisor() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedGoal, setSelectedGoal] = useState<string>('muscle');
  const [selectedSpace, setSelectedSpace] = useState<string>('5-10m2');
  const [selectedBudget, setSelectedBudget] = useState<string>('2-5m');

  const handleReset = () => {
    setStep(1);
    setSelectedGoal('muscle');
    setSelectedSpace('5-10m2');
    setSelectedBudget('2-5m');
  };

  const getGoalLabel = () => GOAL_OPTIONS.find((g) => g.id === selectedGoal)?.label || '';
  const getSpaceLabel = () => SPACE_OPTIONS.find((s) => s.id === selectedSpace)?.label || '';
  const getBudgetLabel = () => BUDGET_OPTIONS.find((b) => b.id === selectedBudget)?.label || '';

  const getRecommendation = () => {
    if (selectedGoal === 'fatloss') {
      return {
        title: 'Gói Cardio Đốt Mỡ & Vóc Dáng Thon Gọn',
        items: ['Máy chạy bộ gia đình xếp gọn', 'Dây nhảy tốc độ & Thảm yoga chống trượt', 'Tạ tay bọc cao su 2-5kg'],
        catalogHref: '/products?category=cardio',
      };
    }
    if (selectedGoal === 'health') {
      return {
        title: 'Gói Vận Động Sức Khỏe Gia Đình Toàn Diện',
        items: ['Xe đạp tập thể lực có tựa lưng', 'Bàn bóng bàn thi đấu gấp gọn', 'Dây kháng lực đa năng'],
        catalogHref: '/products',
      };
    }
    if (selectedGoal === 'rehab') {
      return {
        title: 'Gói Phục Hồi Chức Năng & Vận Động Êm Ái',
        items: ['Xe đạp phục hồi có trợ lực', 'Thảm tập yoga TPE đàn hồi cao', 'Con lăn giãn cơ & bóng massage'],
        catalogHref: '/products',
      };
    }
    return {
      title: 'Gói Tăng Cơ Home Gym Đa Năng Cốt Lõi',
      items: ['Ghế tập tạ đa năng điều chỉnh 7 góc', 'Bộ tạ tay tháo lắp 24kg', 'Đòn tạ thẳng 1m5 & đĩa tạ bọc cao su'],
      catalogHref: '/products?category=gym',
    };
  };

  const recommendation = getRecommendation();

  return (
    <section className="page-section">
      {/* Nền kem-ấm phối ambient tint nhẹ tách biệt hẳn nền trắng trang, vẫn giữ TrustSocialProof là khối tối duy nhất (RULE-DS-05). */}
      <div
        className={`relative overflow-hidden rounded-2xl border border-neutral-200/90 bg-gradient-to-br from-cream via-neutral-50 to-brand-50/40 p-6 shadow-sm sm:p-10 lg:p-12 ${SMART_FIT_CARD_MIN_HEIGHT}`}
      >
        <div
          className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-brand-500/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-amber-400/10 blur-3xl"
          aria-hidden="true"
        />
        {/* Header */}
        <div className="relative z-10 flex flex-col md:flex-row md:items-end md:justify-between gap-6 border-b border-neutral-200/80 pb-8">
          <div>
            <div className="eyebrow inline-flex items-center gap-1.5 text-brand-700">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Smart Fit Advisor
            </div>
            <h2 className="mt-3 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-neutral-950">
              Không Chỉ Bán Thiết Bị. Chúng Tôi Giúp Bạn Chọn Đúng.
            </h2>
            <p className="mt-2 text-sm text-neutral-600 font-medium max-w-2xl leading-relaxed">
              Trả lời vài câu hỏi để nhận gợi ý theo diện tích, mục tiêu và ngân sách.
            </p>
          </div>

          {step < 4 ? (
            <div className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-2xl border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700">
              <span>Bước {step}/3</span>
              <div className="flex gap-1.5" aria-hidden="true">
                {[1, 2, 3].map((s) => (
                  <span
                    key={s}
                    className={`h-2 w-6 rounded-full transition-all duration-300 ${
                      s <= step ? 'bg-brand-600' : 'bg-neutral-200'
                    }`}
                  />
                ))}
              </div>
            </div>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleReset}
              className="gap-1.5 rounded-full px-4"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>Làm lại từ đầu</span>
            </Button>
          )}
        </div>

        {/* Wizard Body: mỗi bước có `key` riêng nên CSS animation chạy lại khi đổi bước */}
        <div className="mt-8">
            {step === 1 && (
              <div
                key="step-1"
                className="animate-step-in"
              >
                <AdvisorOptionStep
                  title="1. Mục tiêu tập luyện ưu tiên của bạn là gì?"
                  options={GOAL_OPTIONS}
                  selectedId={selectedGoal}
                  onSelect={setSelectedGoal}
                  onNext={() => setStep(2)}
                  nextLabel="Tiếp tục: Chọn không gian"
                  NextIcon={ArrowRight}
                  renderCard={(g, isSelected) => {
                    const Icon = g.icon;
                    return (
                      <OptionCardContent
                        isSelected={isSelected}
                        label={g.label}
                        desc={g.desc}
                        lead={
                          <OptionIconTile isSelected={isSelected} toneClass={GOAL_ICON_STYLES[g.id]}>
                            <Icon className="size-6" aria-hidden="true" />
                          </OptionIconTile>
                        }
                      />
                    );
                  }}
                />
              </div>
            )}

            {step === 2 && (
              <div
                key="step-2"
                className="animate-step-in"
              >
                <AdvisorOptionStep
                  title="2. Diện tích không gian dự kiến đặt thiết bị?"
                  options={SPACE_OPTIONS}
                  selectedId={selectedSpace}
                  onSelect={setSelectedSpace}
                  onBack={() => setStep(1)}
                  onNext={() => setStep(3)}
                  nextLabel="Tiếp tục: Chọn ngân sách"
                  NextIcon={ArrowRight}
                  renderCard={(s, isSelected) => (
                    <OptionCardContent
                      isSelected={isSelected}
                      label={s.label}
                      desc={s.desc}
                      lead={
                        <OptionIconTile isSelected={isSelected}>
                          <Maximize2 className="size-6" aria-hidden="true" />
                        </OptionIconTile>
                      }
                    />
                  )}
                />
              </div>
            )}

            {step === 3 && (
              <div
                key="step-3"
                className="animate-step-in"
              >
                <AdvisorOptionStep
                  title="3. Khoảng ngân sách đầu tư bạn mong muốn?"
                  options={BUDGET_OPTIONS}
                  selectedId={selectedBudget}
                  onSelect={setSelectedBudget}
                  onBack={() => setStep(2)}
                  onNext={() => setStep(4)}
                  nextLabel="Xem cấu hình đề xuất"
                  NextIcon={Sparkles}
                  renderCard={(b, isSelected) => (
                    <OptionCardContent
                      isSelected={isSelected}
                      label={b.label}
                      desc={b.desc}
                      labelClassName="text-base sm:text-lg"
                      lead={
                        <span className="rounded-full border border-neutral-200 bg-white px-3.5 py-1 text-xs font-semibold text-neutral-700">
                          {b.label}
                        </span>
                      }
                    />
                  )}
                />
              </div>
            )}

            {step === 4 && (
              <div
                key="step-4"
                className="animate-zoom-in-soft"
              >
                <AdvisorResults
                  recommendation={recommendation}
                  goalLabel={getGoalLabel()}
                  spaceLabel={getSpaceLabel()}
                  budgetLabel={getBudgetLabel()}
                />
              </div>
            )}
        </div>
      </div>
    </section>
  );
}
