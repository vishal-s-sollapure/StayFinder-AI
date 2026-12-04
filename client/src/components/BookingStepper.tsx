import { Check } from 'lucide-react';

export type BookingStepKey = 'select' | 'review' | 'confirm';

interface BookingStepperProps {
  currentStep: BookingStepKey;
  isCancelled?: boolean;
}

const STEPS: Array<{ key: BookingStepKey; label: string }> = [
  { key: 'select', label: 'Select Stay & Dates' },
  { key: 'review', label: 'Review Demo Estimate' },
  { key: 'confirm', label: 'Simulated Confirmation' },
];

export function BookingStepper({
  currentStep,
  isCancelled = false,
}: BookingStepperProps) {
  const currentIndex = STEPS.findIndex((step) => step.key === currentStep);

  return (
    <nav
      aria-label="Simulated booking progress"
      className="rounded-2xl border border-sand/80 bg-ivory-soft px-4 py-3 sm:px-6"
    >
      <ol className="flex flex-wrap items-center justify-between gap-3">
        {STEPS.map((step, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;

          return (
            <li
              key={step.key}
              aria-current={isCurrent ? 'step' : undefined}
              className="flex items-center gap-2.5"
            >
              <span
                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                  isCurrent && isCancelled
                    ? 'border border-terracotta/50 bg-terracotta-light text-terracotta-dark'
                    : isCurrent
                      ? 'bg-terracotta text-[var(--accent-primary-text)]'
                      : isCompleted
                        ? 'bg-sage text-[var(--accent-primary-text)]'
                        : 'border border-sand bg-ivory text-charcoal-muted'
                }`}
              >
                {isCompleted ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </span>

              <span
                className={`text-xs font-medium sm:text-sm ${
                  isCurrent
                    ? 'font-semibold text-charcoal'
                    : isCompleted
                      ? 'text-sage-dark'
                      : 'text-charcoal-muted'
                }`}
              >
                {isCurrent && step.key === 'confirm' && isCancelled
                  ? 'Booking Cancelled'
                  : step.label}
              </span>

              {index < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className="ml-2 hidden h-px w-8 bg-sand sm:inline-block"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
