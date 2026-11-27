import { Check, Clock, X } from 'lucide-react';
import type { OrderMilestoneView } from '../../model/order.mapper';

/** Tiến trình đơn gọn: stepper ngang từ `sm` trở lên và dạng dọc trên mobile. */
export function OrderMilestoneStepper({ milestones }: { milestones: OrderMilestoneView[] | undefined }) {
  return (
    <>
      {/* Desktop / Tablet Horizontal Stepper (sm+) */}
      <div className="hidden sm:block mt-3 mb-1">
        <div className="relative grid grid-cols-5 gap-2">
          {(milestones ?? []).map((milestone, index, list) => {
            const isDone = milestone.state === 'done';
            const isCurrent = milestone.state === 'current';
            const isFailed = milestone.state === 'failed';

            return (
              <div key={milestone.key} className="relative flex flex-col items-center px-1 text-center">
                {index < list.length - 1 && (
                  <div
                    className={`absolute left-1/2 top-3.5 z-0 h-0.5 w-full -translate-y-1/2 ${
                      isDone
                        ? 'bg-success-500'
                        : isCurrent
                        ? 'bg-gradient-to-r from-success-500 to-neutral-200'
                        : 'bg-neutral-200'
                    }`}
                  />
                )}

                <div className="relative z-10 grid size-7 place-items-center rounded-full bg-white">
                  {isDone ? (
                    <span className="grid size-7 place-items-center rounded-full bg-success-600 text-white">
                      <Check aria-hidden className="size-3.5 stroke-[2.5]" />
                    </span>
                  ) : isCurrent ? (
                    <span className="relative flex size-7 items-center justify-center rounded-full border-2 border-neutral-950 bg-white ring-2 ring-neutral-200">
                      <span className="size-2.5 rounded-full bg-neutral-950" />
                    </span>
                  ) : isFailed ? (
                    <span className="grid size-7 place-items-center rounded-full bg-red-600 text-white">
                      <X aria-hidden className="size-3.5 stroke-[2.5]" />
                    </span>
                  ) : (
                    <span className="grid size-7 place-items-center rounded-full border border-neutral-200 bg-white">
                      <span className="size-2 rounded-full bg-neutral-200" />
                    </span>
                  )}
                </div>

                <div className="mt-2 w-full">
                  <strong
                    className={`block text-xs leading-snug ${
                      isCurrent
                        ? 'font-bold text-neutral-950'
                        : isDone
                        ? 'font-semibold text-neutral-900'
                        : isFailed
                        ? 'font-bold text-red-700'
                        : 'font-medium text-neutral-600'
                    }`}
                  >
                    {milestone.label}
                  </strong>
                  {milestone.occurredLabel && (
                    <p className="mt-0.5 text-2xs text-neutral-600">{milestone.occurredLabel}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile Vertical Stepper (< sm) */}
      <div className="mt-4 block sm:hidden">
        <ol className="space-y-0">
          {(milestones ?? []).map((milestone, index, list) => {
            const isDone = milestone.state === 'done';
            const isCurrent = milestone.state === 'current';
            const isFailed = milestone.state === 'failed';

            return (
              <li key={milestone.key} aria-current={isCurrent ? 'step' : undefined} className="relative flex gap-3 pb-4 last:pb-0">
                {index < list.length - 1 && (
                  <span
                    aria-hidden
                    className={`absolute left-[11px] top-6 h-[calc(100%-1rem)] w-0.5 ${
                      isDone ? 'bg-success-500' : 'bg-neutral-200'
                    }`}
                  />
                )}
                <span className="relative grid size-6 shrink-0 place-items-center rounded-full bg-white">
                  {isDone ? (
                    <span className="grid size-6 place-items-center rounded-full bg-success-600 text-white">
                      <Check aria-hidden className="size-3.5 stroke-[2.5]" />
                    </span>
                  ) : isCurrent ? (
                    <span className="grid size-6 place-items-center rounded-full border-2 border-neutral-950 bg-white">
                      <span className="size-2 rounded-full bg-neutral-950" />
                    </span>
                  ) : isFailed ? (
                    <span className="grid size-6 place-items-center rounded-full bg-red-600 text-white">
                      <X aria-hidden className="size-3.5 stroke-[2.5]" />
                    </span>
                  ) : (
                    <span className="grid size-6 place-items-center rounded-full border border-neutral-200 bg-white">
                      <span className="size-1.5 rounded-full bg-neutral-200" />
                    </span>
                  )}
                </span>

                <div className="min-w-0 pt-0.5">
                  <strong
                    className={`text-xs ${
                      isCurrent
                        ? 'font-bold text-neutral-950'
                        : isDone
                        ? 'font-semibold text-neutral-900'
                        : isFailed
                        ? 'font-bold text-red-700'
                        : 'font-medium text-neutral-600'
                    }`}
                  >
                    {milestone.label}
                  </strong>
                  {milestone.occurredLabel && (
                    <p className="mt-0.5 flex items-center gap-1 text-2xs text-neutral-600">
                      <Clock aria-hidden className="size-3 text-neutral-600" />
                      {milestone.occurredLabel}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}
