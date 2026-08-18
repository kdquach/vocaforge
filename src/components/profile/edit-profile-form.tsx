"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { updateProfileName } from "@/app/settings/profile/actions";
import { FormAlert, FormField, SubmitButton } from "@/components/auth/form-controls";
import { CheckIcon } from "@/components/icons";
import {
  AUTH_LIMITS,
  validateDisplayName,
} from "@/lib/auth-validation";

export function EditProfileForm({
  initialName,
  email,
}: {
  initialName: string;
  email: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [nameError, setNameError] = useState("");
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionStarted = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submissionStarted.current) {
      return;
    }

    const validation = validateDisplayName(name);
    setFormError("");
    setSuccessMessage("");

    if (!validation.success) {
      setNameError(validation.error);
      requestAnimationFrame(() => document.getElementById("display-name")?.focus());
      return;
    }

    submissionStarted.current = true;
    setIsSubmitting(true);
    setNameError("");

    try {
      const result = await updateProfileName({ name: validation.name });

      if (!result.success) {
        setFormError(result.message);

        if (result.fieldError) {
          setNameError(result.fieldError);
          requestAnimationFrame(() => document.getElementById("display-name")?.focus());
        }
        return;
      }

      setName(result.name);
      setSuccessMessage("Your display name has been updated.");
      router.refresh();
    } catch {
      setFormError("We could not update your profile right now. Please try again.");
    } finally {
      submissionStarted.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={isSubmitting} className="space-y-5">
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

      <FormField
        id="display-name"
        name="name"
        type="text"
        label="Display name"
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          if (nameError) setNameError("");
          if (successMessage) setSuccessMessage("");
        }}
        autoComplete="name"
        minLength={AUTH_LIMITS.nameMin}
        maxLength={AUTH_LIMITS.nameMax}
        required
        disabled={isSubmitting}
        error={nameError}
        hint={`${AUTH_LIMITS.nameMin}-${AUTH_LIMITS.nameMax} characters. Leading and trailing spaces are removed.`}
      />

      <FormField
        id="profile-email"
        type="email"
        label="Email address"
        value={email}
        readOnly
        aria-readonly="true"
        tabIndex={0}
        className="bg-surface-subtle text-foreground-muted"
        hint="Email changes are not available in this profile milestone."
      />

      <SubmitButton
        pending={isSubmitting}
        idleLabel="Save display name"
        pendingLabel="Saving name..."
      />
    </form>
  );
}
