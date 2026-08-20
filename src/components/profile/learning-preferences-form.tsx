"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { updateLearningPreferences } from "@/app/settings/learning/actions";
import { FormAlert } from "@/components/auth/form-controls";
import {
  AlertCircleIcon,
  BookOpenIcon,
  CheckIcon,
  TargetIcon,
} from "@/components/icons";
import {
  CEFR_LEVEL_OPTIONS,
  DAILY_GOAL_OPTIONS,
  validateLearningPreferencesInput,
  type CefrLevelValue,
  type DailyGoalValue,
  type LearningPreferenceFieldErrors,
} from "@/lib/learning-preferences";

type TopicOption = {
  id: string;
  name: string;
  description: string | null;
};

export function LearningPreferencesForm({
  topics,
  initialCefrLevel,
  initialDailyGoal,
  initialTopicIds,
}: {
  topics: TopicOption[];
  initialCefrLevel: CefrLevelValue | null;
  initialDailyGoal: DailyGoalValue | null;
  initialTopicIds: string[];
}) {
  const router = useRouter();
  const [currentCefrLevel, setCurrentCefrLevel] =
    useState<CefrLevelValue | null>(initialCefrLevel);
  const [dailyVocabGoal, setDailyVocabGoal] =
    useState<DailyGoalValue | null>(initialDailyGoal);
  const [topicIds, setTopicIds] = useState<string[]>(initialTopicIds);
  const [fieldErrors, setFieldErrors] = useState<LearningPreferenceFieldErrors>({});
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionStarted = useRef(false);

  function clearFeedback(field: keyof LearningPreferenceFieldErrors) {
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setFormError("");
    setSuccessMessage("");
  }

  function focusFirstError(errors: LearningPreferenceFieldErrors) {
    const targetId = errors.currentCefrLevel
      ? "learning-cefr-A1"
      : errors.dailyVocabGoal
        ? "learning-goal-5"
        : errors.topicIds
          ? "learning-topic-0"
          : null;

    if (targetId) {
      requestAnimationFrame(() => document.getElementById(targetId)?.focus());
    }
  }

  function toggleTopic(topicId: string) {
    setTopicIds((current) =>
      current.includes(topicId)
        ? current.filter((currentId) => currentId !== topicId)
        : [...current, topicId],
    );
    clearFeedback("topicIds");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submissionStarted.current) {
      return;
    }

    const validation = validateLearningPreferencesInput({
      currentCefrLevel,
      dailyVocabGoal,
      topicIds,
    });

    setFormError("");
    setSuccessMessage("");

    if (!validation.success) {
      setFieldErrors(validation.fieldErrors);
      setFormError(
        validation.message ??
          "Hãy kiểm tra các lựa chọn được đánh dấu trước khi lưu thay đổi.",
      );
      focusFirstError(validation.fieldErrors);
      return;
    }

    submissionStarted.current = true;
    setIsSubmitting(true);
    setFieldErrors({});

    try {
      const result = await updateLearningPreferences(validation.data);

      if (!result.success) {
        setFormError(result.message);
        setFieldErrors(result.fieldErrors ?? {});
        focusFirstError(result.fieldErrors ?? {});
        return;
      }

      setSuccessMessage("Đã lưu cài đặt học tập của bạn.");
      router.refresh();
    } catch {
      setFormError("Hiện chưa thể lưu cài đặt học tập. Vui lòng thử lại.");
    } finally {
      submissionStarted.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={isSubmitting}
      className="space-y-8"
    >
      <FormAlert message={formError} />

      {successMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-3 rounded-[var(--radius-md)] border border-success-strong/30 bg-success-soft px-4 py-3 text-sm leading-6 text-success-foreground"
        >
          <CheckIcon className="mt-0.5 size-5 shrink-0" />
          <span>{successMessage}</span>
        </div>
      ) : null}

      <fieldset
        aria-describedby={
          fieldErrors.currentCefrLevel
            ? "learning-cefr-description learning-cefr-error"
            : "learning-cefr-description"
        }
        className="border-b border-border pb-8"
      >
        <legend className="font-heading text-xl font-semibold text-foreground">
          Trình độ tiếng Anh hiện tại
        </legend>
        <p id="learning-cefr-description" className="mt-2 max-w-2xl leading-6 text-foreground-muted">
          Chọn mô tả gần nhất với khả năng hiện tại của bạn. CEFR này giúp VocaForge
          sắp xếp nội dung học phù hợp hơn.
        </p>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {CEFR_LEVEL_OPTIONS.map((option) => {
            const isSelected = currentCefrLevel === option.value;

            return (
              <label key={option.value} className="relative cursor-pointer">
                <input
                  id={`learning-cefr-${option.value}`}
                  type="radio"
                  name="currentCefrLevel"
                  value={option.value}
                  checked={isSelected}
                  onChange={() => {
                    setCurrentCefrLevel(option.value);
                    clearFeedback("currentCefrLevel");
                  }}
                  disabled={isSubmitting}
                  className="peer sr-only"
                />
                <span
                  className={`flex min-h-28 gap-4 rounded-[var(--radius-md)] border p-4 transition-colors duration-[var(--motion-fast)] peer-disabled:cursor-not-allowed peer-disabled:opacity-60 peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring sm:p-5 ${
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
        <FieldError id="learning-cefr-error" message={fieldErrors.currentCefrLevel} />
      </fieldset>

      <fieldset
        aria-describedby={
          fieldErrors.dailyVocabGoal
            ? "learning-goal-description learning-goal-error"
            : "learning-goal-description"
        }
        className="border-b border-border pb-8"
      >
        <legend className="font-heading text-xl font-semibold text-foreground">
          Mục tiêu từ vựng mỗi ngày
        </legend>
        <p id="learning-goal-description" className="mt-2 max-w-2xl leading-6 text-foreground-muted">
          Chọn lượng từ mới phù hợp với lịch học của bạn. Bạn có thể điều chỉnh lại bất
          cứ lúc nào.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {DAILY_GOAL_OPTIONS.map((goal) => {
            const isSelected = dailyVocabGoal === goal;

            return (
              <label key={goal} className="relative cursor-pointer">
                <input
                  id={`learning-goal-${goal}`}
                  type="radio"
                  name="dailyVocabGoal"
                  value={goal}
                  checked={isSelected}
                  onChange={() => {
                    setDailyVocabGoal(goal);
                    clearFeedback("dailyVocabGoal");
                  }}
                  disabled={isSubmitting}
                  className="peer sr-only"
                />
                <span
                  className={`flex min-h-28 flex-col justify-between rounded-[var(--radius-md)] border p-4 transition-colors duration-[var(--motion-fast)] peer-disabled:cursor-not-allowed peer-disabled:opacity-60 peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring ${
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
        <FieldError id="learning-goal-error" message={fieldErrors.dailyVocabGoal} />
      </fieldset>

      <fieldset
        aria-describedby={
          fieldErrors.topicIds
            ? "learning-topics-description learning-topics-error"
            : "learning-topics-description"
        }
      >
        <legend className="font-heading text-xl font-semibold text-foreground">
          Chủ đề quan tâm
        </legend>
        <p id="learning-topics-description" className="mt-2 max-w-2xl leading-6 text-foreground-muted">
          Chọn ít nhất một chủ đề bạn muốn ưu tiên. Chỉ các chủ đề đang hoạt động mới
          xuất hiện tại đây.
        </p>

        {topics.length > 0 ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {topics.map((topic, index) => {
              const isSelected = topicIds.includes(topic.id);

              return (
                <label key={topic.id} className="relative cursor-pointer">
                  <input
                    id={`learning-topic-${index}`}
                    type="checkbox"
                    name="topicIds"
                    value={topic.id}
                    checked={isSelected}
                    onChange={() => toggleTopic(topic.id)}
                    disabled={isSubmitting}
                    className="peer sr-only"
                  />
                  <span
                    className={`flex min-h-28 items-start gap-3 rounded-[var(--radius-md)] border p-4 transition-colors duration-[var(--motion-fast)] peer-disabled:cursor-not-allowed peer-disabled:opacity-60 peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring ${
                      isSelected
                        ? "border-primary bg-primary-soft"
                        : "border-border bg-surface hover:border-border-strong hover:bg-surface-subtle"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-[var(--radius-xs)] border ${
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border-strong bg-surface"
                      }`}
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
          <div className="mt-5 rounded-[var(--radius-md)] border border-warning-strong/30 bg-warning-soft p-5 sm:p-6">
            <div className="grid size-11 place-items-center rounded-[var(--radius-md)] bg-surface text-warning-foreground">
              <BookOpenIcon className="size-6" />
            </div>
            <h2 className="mt-4 font-heading text-lg font-semibold text-foreground">
              Chưa có chủ đề khả dụng
            </h2>
            <p className="mt-2 leading-6 text-warning-foreground">
              Hiện chưa thể cập nhật cài đặt học tập vì không có chủ đề đang hoạt động.
              Vui lòng thử lại sau.
            </p>
          </div>
        )}
        <FieldError id="learning-topics-error" message={fieldErrors.topicIds} />
      </fieldset>

      <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/profile"
          className="inline-flex min-h-12 items-center justify-center rounded-[var(--radius-md)] border border-border-strong bg-surface px-5 text-base font-semibold text-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-surface-subtle"
        >
          Quay lại hồ sơ
        </Link>
        <button
          type="submit"
          disabled={isSubmitting || topics.length === 0}
          aria-busy={isSubmitting}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--shadow-xs)] transition-colors duration-[var(--motion-fast)] hover:bg-primary-hover disabled:bg-surface-subtle disabled:text-foreground-disabled sm:min-w-48"
        >
          {isSubmitting ? (
            <span
              className="size-4 animate-spin rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground"
              aria-hidden="true"
            />
          ) : (
            <TargetIcon className="size-5" />
          )}
          <span>{isSubmitting ? "Đang lưu thay đổi..." : "Lưu thay đổi"}</span>
        </button>
      </div>
    </form>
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
