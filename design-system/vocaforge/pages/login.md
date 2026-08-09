# Login Page Overrides

> **Project:** VocaForge  
> **Route:** `/login`  
> These rules override `design-system/vocaforge/MASTER.md` only where stated.

## Purpose

Return an existing learner to study with minimal friction while communicating security,
calm, and continuity. Authentication remains the only task on this page.

## Layout

- Mobile: single column, 16px gutter, form first, brand link above.
- Desktop: optional 55/45 split. The supporting panel may contain one concise learning
  message or vocabulary specimen; it must not compete with the form.
- Form column max width: 440px. Keep essential form content visible without scrolling at
  common laptop heights.
- Do not show application navigation, dashboard metrics, testimonials, or feature grids.

## Form hierarchy

1. “Welcome back” eyebrow.
2. “Continue learning” page heading.
3. Short explanatory sentence.
4. Form-level error when present.
5. Email and password fields.
6. One full-width primary “Log in” action.
7. Register cross-link as quiet secondary text.

## States and accessibility

- Preserve visible labels and autofill semantics.
- Use a 48px input/button height and 16px mobile input text.
- Show field errors below fields. Authentication failure uses `role="alert"` and a
  recovery-oriented message without revealing account internals.
- On submit: lock duplicate submission, retain button width, show spinner plus
  “Logging in…”, and preserve values on failure.
- Focus the first invalid field after client validation. Keep the register link after the
  form in keyboard order.
- If a password visibility control is added later, give it a 44px target and accessible
  pressed/name state.

## Visual overrides

- Prefer surface white over the Master page background; supporting panel may use
  primary-soft with fine editorial rules.
- No glass panel, ambient gradient, large illustration, or animated background.
- Shadows are unnecessary for the form; use spacing and borders for hierarchy.

