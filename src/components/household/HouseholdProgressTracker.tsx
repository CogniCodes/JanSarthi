import React from 'react';
import { Check } from 'lucide-react';
import { calculateStepProgressPercent } from '../../utils/householdCalculations';
import { useI18n } from '../../i18n/useI18n';
import type { MessageKey } from '../../i18n/messages';

export interface HouseholdStepMeta {
  number: number;
  title: string;
  shortSubtitle: string;
}

export const HOUSEHOLD_STEPS: HouseholdStepMeta[] = [
  { number: 1, title: 'Family Details', shortSubtitle: 'Family members, age, gender, etc.' },
  { number: 2, title: 'Occupation & Income', shortSubtitle: 'Work, employment and income details' },
  { number: 3, title: 'Household Conditions', shortSubtitle: 'Living conditions and basic facilities' },
  { number: 4, title: 'Location Details', shortSubtitle: 'Residence and workplace information' },
  { number: 5, title: 'Government Documents', shortSubtitle: 'Available identity and category documents' },
  { number: 6, title: 'Existing Government Benefits', shortSubtitle: 'Applied, receiving or past benefits' },
  { number: 7, title: 'Loans & Financial Status', shortSubtitle: 'Ongoing loans and financial details' },
  { number: 8, title: 'Assets & Vehicles', shortSubtitle: 'Vehicles, land and other major assets' },
  { number: 9, title: 'Review & Submit', shortSubtitle: 'Check your information and submit' },
];

interface HouseholdProgressTrackerProps {
  currentStep: number;
  completedSteps: number[];
  onStepSelect: (stepNumber: number) => void;
}

export function HouseholdProgressTracker({
  currentStep,
  completedSteps,
  onStepSelect,
}: HouseholdProgressTrackerProps) {
  const { t } = useI18n();
  const percent = calculateStepProgressPercent(currentStep, HOUSEHOLD_STEPS.length);
  const titleOf = (n: number) => t(`hh${n}` as MessageKey);
  const subtitleOf = (n: number) => t(`hh${n}s` as MessageKey);

  return (
    <aside aria-label="Household questionnaire progress" className="w-full">
      {/* Mobile / Tablet Compact Stacked Progress Card */}
      <div className="lg:hidden bg-white border border-[#E5E7EF] rounded-2xl p-4 mb-5 shadow-2xs">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-sm font-extrabold text-[#22256F]">
            {t('hhProgress', {
              n: currentStep,
              total: HOUSEHOLD_STEPS.length,
              title: titleOf(currentStep),
            })}
          </span>
          <span className="text-xs font-bold text-[#16834B] tabular-nums">
            {t('hhComplete', { n: percent })}
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-[#EEF0F7] overflow-hidden mb-3">
          <div
            className="h-full rounded-full bg-[#16834B] transition-all"
            style={{ width: `${percent}%` }}
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {HOUSEHOLD_STEPS.map((step) => {
            const isCurrent = step.number === currentStep;
            const isDone = completedSteps.includes(step.number) && !isCurrent;
            const canClick = isDone || step.number < currentStep;
            return (
              <button
                key={step.number}
                type="button"
                disabled={!canClick && !isCurrent}
                onClick={() => (canClick ? onStepSelect(step.number) : undefined)}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={t('hhProgress', {
                  n: step.number,
                  total: HOUSEHOLD_STEPS.length,
                  title: titleOf(step.number),
                })}
                className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                  isCurrent
                    ? 'bg-[#22256F] text-white'
                    : isDone
                    ? 'bg-[#16834B] text-white'
                    : 'bg-[#F3F4F9] text-[#68718A] border border-[#E5E7EF]'
                }`}
              >
                {isDone ? <Check className="w-4 h-4" /> : step.number}
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Left Vertical Progress Card matching JanSarthi Reference */}
      <div className="hidden lg:block bg-white border border-[#E5E7EF] rounded-2xl p-5 shadow-2xs sticky top-28">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h2 className="text-base font-extrabold text-[#22256F]">{titleOf(currentStep)}</h2>
          <span className="text-xs font-semibold text-[#68718A] tabular-nums">
            {t('hhProgress', {
              n: currentStep,
              total: HOUSEHOLD_STEPS.length,
              title: '',
            }).replace(/:\s*$/, '')}
          </span>
        </div>

        <div className="w-full h-2.5 rounded-full bg-[#EEF0F7] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#16834B] transition-all"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="text-right text-xs font-semibold text-[#68718A] tabular-nums mt-1.5 mb-5">
          {t('hhComplete', { n: percent })}
        </p>

        <ol className="relative space-y-1">
          {HOUSEHOLD_STEPS.map((step, index) => {
            const isCurrent = step.number === currentStep;
            const isDone = completedSteps.includes(step.number) && !isCurrent;
            const canNavigate = isDone || step.number < currentStep;
            const isLast = index === HOUSEHOLD_STEPS.length - 1;

            return (
              <li key={step.number} className="relative">
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className={`absolute left-[22px] top-10 bottom-0 w-px ${
                      isDone ? 'bg-[#16834B]/45' : 'bg-[#E5E7EF]'
                    }`}
                  />
                )}
                <button
                  type="button"
                  disabled={!canNavigate && !isCurrent}
                  onClick={() => (canNavigate ? onStepSelect(step.number) : undefined)}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`w-full text-left flex items-start gap-3 p-2.5 rounded-xl transition-colors ${
                    isCurrent
                      ? 'bg-[#EEF0FA]'
                      : canNavigate
                      ? 'hover:bg-[#FFFCF7] cursor-pointer'
                      : 'cursor-default opacity-80'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${
                      isCurrent
                        ? 'bg-[#22256F] text-white'
                        : isDone
                        ? 'bg-[#16834B] text-white'
                        : 'bg-white border border-[#CFD5E3] text-[#68718A]'
                    }`}
                  >
                    {isDone ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : step.number}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-[13px] leading-snug ${
                        isCurrent
                          ? 'font-extrabold text-[#22256F]'
                          : isDone
                          ? 'font-bold text-[#252A42]'
                          : 'font-semibold text-[#252A42]'
                      }`}
                    >
                      {titleOf(step.number)}
                    </p>
                    <p className="text-[11px] text-[#68718A] mt-0.5 leading-snug">
                      {subtitleOf(step.number)}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </aside>
  );
}
