"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { completeOnboarding } from "@/app/onboarding/actions";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  BookOpenIcon,
  CheckIcon,
} from "@/components/icons";
import {
  CEFR_LEVEL_OPTIONS,
  DAILY_GOAL_OPTIONS,
  type CefrLevelValue,
  type DailyGoalValue,
  type OnboardingFieldErrors,
} from "@/lib/onboarding";

type TopicOption = {
  id: string;
  name: string;
  description: string | null;
};

type OnboardingWizardProps = {
  topics: TopicOption[];
  initialCefrLevel: CefrLevelValue | null;
  initialDailyGoal: DailyGoalValue | null;
  initialTopicIds: string[];
};

const TOTAL_STEPS = 3;

export function OnboardingWizard({
  topics,
  initialCefrLevel,
  initialDailyGoal,
  initialTopicIds,
}: OnboardingWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [currentCefrLevel, setCurrentCefrLevel] =
    useState<CefrLevelValue | null>(initialCefrLevel);
  const [dailyVocabGoal, setDailyVocabGoal] =
    useState<DailyGoalValue | null>(initialDailyGoal);
  const [topicIds, setTopicIds] = useState<string[]>(initialTopicIds);
  const [fieldErrors, setFieldErrors] = useState<OnboardingFieldErrors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const submissionStarted = useRef(false);

  function focusStepHeading(nextStep: number) {
    requestAnimationFrame(() => {
      document.getElementById(`onboarding-step-${nextStep}-heading`)?.focus();
    });
  }

  function goToStep(nextStep: number) {
    setFormError("");
    setStep(nextStep);
    focusStepHeading(nextStep);
  }

  function continueFromLevel() {
    if (!currentCefrLevel) {
      setFieldErrors((current) => ({
        ...current,
        currentCefrLevel: "Chọn trình độ tiếng Anh hiện tại của bạn.",
      }));
      requestAnimationFrame(() => document.getElementById("cefr-A1")?.focus());
      return;
    }

    setFieldErrors((current) => ({ ...current, currentCefrLevel: undefined }));
    goToStep(2);
  }

  function continueFromGoal() {
    if (!dailyVocabGoal) {
      setFieldErrors((current) => ({
        ...current,
        dailyVocabGoal: "Chọn mục tiêu từ vựng hằng ngày.",
      }));
      requestAnimationFrame(() => document.getElementById("daily-goal-5")?.focus());
      return;
    }

    setFieldErrors((current) => ({ ...current, dailyVocabGoal: undefined }));
    goToStep(3);
  }

  function toggleTopic(topicId: string) {
    setTopicIds((current) =>
      current.includes(topicId)
        ? current.filter((currentId) => currentId !== topicId)
        : [...current, topicId],
    );
    setFieldErrors((current) => ({ ...current, topicIds: undefined }));
    setFormError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (step !== TOTAL_STEPS || submissionStarted.current) {
      return;
    }

    if (topicIds.length === 0) {
      setFieldErrors((current) => ({
        ...current,
        topicIds: "Chọn ít nhất một chủ đề.",
      }));
      requestAnimationFrame(() => document.getElementById("topic-0")?.focus());
      return;
    }

    if (!currentCefrLevel) {
      setFieldErrors({ currentCefrLevel: "Chọn trình độ tiếng Anh hiện tại của bạn." });
      goToStep(1);
      return;
    }

    if (!dailyVocabGoal) {
      setFieldErrors({ dailyVocabGoal: "Chọn mục tiêu từ vựng hằng ngày." });
      goToStep(2);
      return;
    }

    submissionStarted.current = true;
    setIsSubmitting(true);
    setFormError("");

    try {
      const result = await completeOnboarding({
        currentCefrLevel,
        dailyVocabGoal,
        topicIds,
      });

      if (!result.success) {
        setFormError(result.message);
        setFieldErrors(result.fieldErrors ?? {});

        if (result.fieldErrors?.currentCefrLevel) {
          goToStep(1);
        } else if (result.fieldErrors?.dailyVocabGoal) {
          goToStep(2);
        }
        return;
      }

      setIsComplete(true);
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setFormError("Hiện chưa thể lưu lựa chọn của bạn. Vui lòng thử lại.");
    } finally {
      submissionStarted.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
      <div className="border-b border-border pb-6">
        <div className="flex items-center justify-between gap-4">
          <p className="font-heading text-sm font-semibold text-primary">
            Bước {step}/{TOTAL_STEPS}
          </p>
          <p className="text-sm text-foreground-muted">Các lựa chọn sẽ được lưu ở bước cuối</p>
        </div>
        <div
          className="mt-3 grid grid-cols-3 gap-2"
          role="progressbar"
          aria-label="Tiến trình thiết lập"
          aria-valuemin={1}
          aria-valuemax={TOTAL_STEPS}
          aria-valuenow={step}
        >
          {Array.from({ length: TOTAL_STEPS }, (_, index) => (
            <span
              key={index}
              aria-hidden="true"
              className={`h-1.5 rounded-[var(--radius-xs)] ${
                index < step ? "bg-primary" : "bg-surface-subtle"
              }`}
            />
          ))}
        </div>
      </div>

      {formError ? (
        <div
          role="alert"
          aria-live="assertive"
          className="mt-6 flex items-start gap-3 rounded-[var(--radius-md)] border border-error-strong/30 bg-error-soft px-4 py-3 text-sm leading-6 text-error-foreground"
        >
          <AlertCircleIcon className="mt-0.5 size-5 shrink-0" />
          <span>{formError}</span>
        </div>
      ) : null}

      <div className="py-7 sm:py-8">
        {step === 1 ? (
          <fieldset aria-describedby={fieldErrors.currentCefrLevel ? "cefr-error" : undefined}>
            <legend className="sr-only">Trình độ tiếng Anh hiện tại</legend>
            <h2
              id="onboarding-step-1-heading"
              tabIndex={-1}
              className="font-heading text-2xl font-semibold leading-8 text-foreground focus:outline-none"
            >
              Trình độ tiếng Anh hiện tại của bạn là gì?
            </h2>
            <p className="mt-2 max-w-2xl leading-7 text-foreground-muted">
              Chọn mô tả phù hợp nhất với khả năng hiện tại. Bước thiết lập này không có
              bài kiểm tra xếp lớp.
            </p>

            <div className="mt-6 grid gap-3 md:grid-cols-2">
              {CEFR_LEVEL_OPTIONS.map((option) => {
                const isSelected = currentCefrLevel === option.value;

                return (
                  <label key={option.value} className="relative cursor-pointer">
                    <input
                      id={`cefr-${option.value}`}
                      type="radio"
                      name="currentCefrLevel"
                      value={option.value}
                      checked={isSelected}
                      onChange={() => {
                        setCurrentCefrLevel(option.value);
                        setFieldErrors((current) => ({
                          ...current,
                          currentCefrLevel: undefined,
                        }));
                      }}
                      disabled={isSubmitting}
                      className="peer sr-only"
                    />
                    <span
                      className={`flex min-h-32 gap-4 rounded-[var(--radius-md)] border p-4 transition-colors duration-[var(--motion-fast)] peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring sm:p-5 ${
                        isSelected
                          ? "border-primary bg-primary-soft"
                          : "border-border bg-surface hover:border-border-strong hover:bg-surface-subtle"
                      }`}
                    >
                      <span
                        className={`grid size-10 shrink-0 place-items-center rounded-[var(--radius-sm)] border font-heading text-sm font-bold ${
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border-strong bg-surface-subtle text-foreground"
                        }`}
                      >
                        {option.value}
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
                          {option.label}
                          {isSelected ? <CheckIcon className="size-5 text-primary" /> : null}
                        </span>
                        <span className="mt-1 block text-sm leading-6 text-foreground-muted">
                          {option.description}
                        </span>
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            <FieldError id="cefr-error" message={fieldErrors.currentCefrLevel} />
          </fieldset>
        ) : null}

        {step === 2 ? (
          <fieldset aria-describedby={fieldErrors.dailyVocabGoal ? "goal-error" : undefined}>
            <legend className="sr-only">Mục tiêu từ vựng hằng ngày</legend>
            <h2
              id="onboarding-step-2-heading"
              tabIndex={-1}
              className="font-heading text-2xl font-semibold leading-8 text-foreground focus:outline-none"
            >
              Bạn muốn học bao nhiêu từ mới mỗi ngày?
            </h2>
            <p className="mt-2 max-w-2xl leading-7 text-foreground-muted">
              Chọn mục tiêu phù hợp với lịch học của bạn. Duy trì đều đặn quan trọng hơn
              việc chọn con số lớn nhất.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {DAILY_GOAL_OPTIONS.map((goal) => {
                const isSelected = dailyVocabGoal === goal;

                return (
                  <label key={goal} className="relative cursor-pointer">
                    <input
                      id={`daily-goal-${goal}`}
                      type="radio"
                      name="dailyVocabGoal"
                      value={goal}
                      checked={isSelected}
                      onChange={() => {
                        setDailyVocabGoal(goal);
                        setFieldErrors((current) => ({
                          ...current,
                          dailyVocabGoal: undefined,
                        }));
                      }}
                      disabled={isSubmitting}
                      className="peer sr-only"
                    />
                    <span
                      className={`flex min-h-32 flex-col justify-between rounded-[var(--radius-md)] border p-4 transition-colors duration-[var(--motion-fast)] peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring sm:p-5 ${
                        isSelected
                          ? "border-primary bg-primary-soft"
                          : "border-border bg-surface hover:border-border-strong hover:bg-surface-subtle"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-heading text-3xl font-bold tabular-nums text-foreground">
                          {goal}
                        </span>
                        {isSelected ? <CheckIcon className="size-5 text-primary" /> : null}
                      </span>
                      <span className="text-sm font-semibold text-foreground-muted">
                        từ mỗi ngày
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            <FieldError id="goal-error" message={fieldErrors.dailyVocabGoal} />
          </fieldset>
        ) : null}

        {step === 3 ? (
          <fieldset aria-describedby={fieldErrors.topicIds ? "topics-error" : undefined}>
            <legend className="sr-only">Chủ đề quan tâm</legend>
            <h2
              id="onboarding-step-3-heading"
              tabIndex={-1}
              className="font-heading text-2xl font-semibold leading-8 text-foreground focus:outline-none"
            >
              Bạn muốn học về chủ đề nào?
            </h2>
            <p className="mt-2 max-w-2xl leading-7 text-foreground-muted">
              Chọn một hoặc nhiều chủ đề. Các lựa chọn này sẽ giúp sắp xếp trải nghiệm
              học tập của bạn trong tương lai.
            </p>

            {topics.length > 0 ? (
              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {topics.map((topic, index) => {
                  const isSelected = topicIds.includes(topic.id);

                  return (
                    <label key={topic.id} className="relative cursor-pointer">
                      <input
                        id={`topic-${index}`}
                        type="checkbox"
                        name="topicIds"
                        value={topic.id}
                        checked={isSelected}
                        onChange={() => toggleTopic(topic.id)}
                        disabled={isSubmitting}
                        className="peer sr-only"
                      />
                      <span
                        className={`flex min-h-28 items-start gap-3 rounded-[var(--radius-md)] border p-4 transition-colors duration-[var(--motion-fast)] peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring ${
                          isSelected
                            ? "border-primary bg-primary-soft"
                            : "border-border bg-surface hover:border-border-strong hover:bg-surface-subtle"
                        }`}
                      >
                        <span
                          className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-[var(--radius-xs)] border ${
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border-strong bg-surface"
                          }`}
                          aria-hidden="true"
                        >
                          {isSelected ? <CheckIcon className="size-4" /> : null}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-heading font-semibold text-foreground">
                            {topic.name}
                          </span>
                          {topic.description ? (
                            <span className="mt-1 block text-sm leading-5 text-foreground-muted">
                              {topic.description}
                            </span>
                          ) : null}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <div className="mt-6 rounded-[var(--radius-md)] border border-warning-strong/30 bg-warning-soft p-5 sm:p-6">
                <div className="grid size-11 place-items-center rounded-[var(--radius-md)] bg-surface text-warning-foreground">
                  <BookOpenIcon className="size-6" />
                </div>
                <h3 className="mt-4 font-heading text-lg font-semibold text-foreground">
                  Chưa có chủ đề khả dụng
                </h3>
                <p className="mt-2 max-w-2xl leading-6 text-warning-foreground">
                  Bạn chưa thể hoàn tất thiết lập cho đến khi có ít nhất một chủ đề đang
                  hoạt động. Vui lòng thử lại sau.
                </p>
              </div>
            )}
            <FieldError id="topics-error" message={fieldErrors.topicIds} />
          </fieldset>
        ) : null}
      </div>

      {isComplete ? (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 flex items-start gap-3 rounded-[var(--radius-md)] border border-success-strong/30 bg-success-soft px-4 py-3 text-sm leading-6 text-success-foreground"
        >
          <CheckIcon className="mt-0.5 size-5 shrink-0" />
          <span>Đã lưu lựa chọn. Đang mở trang học tập...</span>
        </div>
      ) : null}

      <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => goToStep(step - 1)}
            disabled={isSubmitting}
            className="inline-flex min-h-12 items-center justify-center rounded-[var(--radius-md)] border border-border-strong bg-surface px-5 text-base font-semibold text-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-surface-subtle disabled:border-border disabled:bg-surface-subtle disabled:text-foreground-disabled"
          >
            Quay lại
          </button>
        ) : (
          <span aria-hidden="true" />
        )}

        {step === 1 ? (
          <ContinueButton onClick={continueFromLevel} label="Tiếp tục đến mục tiêu hằng ngày" />
        ) : step === 2 ? (
          <ContinueButton onClick={continueFromGoal} label="Tiếp tục đến chủ đề" />
        ) : (
          <button
            type="submit"
            disabled={isSubmitting || topics.length === 0 || isComplete}
            aria-busy={isSubmitting}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover disabled:bg-surface-subtle disabled:text-foreground-disabled sm:min-w-56"
          >
            {isSubmitting ? (
              <span
                className="size-4 animate-spin rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground"
                aria-hidden="true"
              />
            ) : (
              <CheckIcon className="size-5" />
            )}
            <span>{isSubmitting ? "Đang lưu lựa chọn..." : "Hoàn tất thiết lập"}</span>
          </button>
        )}
      </div>
    </form>
  );
}

function ContinueButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover sm:min-w-56"
    >
      <span>{label}</span>
      <ArrowRightIcon className="size-5" />
    </button>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) {
    return null;
  }

  return (
    <p
      id={id}
      role="alert"
      className="mt-3 flex items-start gap-2 text-sm leading-5 text-error-foreground"
    >
      <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </p>
  );
}
