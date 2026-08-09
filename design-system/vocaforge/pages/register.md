# Register Page Overrides

> **Project:** VocaForge  
> **Route:** `/register`  
> These rules override `design-system/vocaforge/MASTER.md` only where stated.

## Purpose

Create a learner account clearly and confidently. Registration is not onboarding; do not
ask for learning goals, CEFR level, topics, or preferences on this page.

## Layout

- Mobile: single column with 16px gutter and the form as the first substantive content.
- Desktop: optional 55/45 supporting split matching login for visual continuity.
- Form column max width: 480px. Use 20px gaps between field groups and 28–32px before
  the primary action.
- Supporting copy may explain the learning loop in no more than three short points. It
  must not imply features outside the current scope.

## Form hierarchy

1. “Start your journey” eyebrow.
2. “Create your account” page heading.
3. Short expectation-setting sentence.
4. Form-level error when present.
5. Display name, email, password, confirmation.
6. One full-width primary “Create account” action.
7. Login cross-link as quiet secondary text.

## States and accessibility

- Indicate requirements in helper text before an error occurs; do not rely on placeholder
  copy.
- Validate on blur or submit. Password mismatch belongs beneath confirmation.
- For multiple failures, focus the first invalid field and optionally summarize errors
  with links when the form grows.
- On submit: disable duplicate submission, show spinner plus “Creating account…”, and
  preserve non-password inputs after recoverable failures where safe.
- Duplicate-email errors should suggest logging in without exposing provider/database
  details.
- A future password visibility control follows the same 44px target and accessible-state
  requirements as login.

## Visual overrides

- Match login’s structure, width, typography, and supporting panel placement.
- Use Forge Teal for the sole primary action. Ember Amber is not an urgency device here.
- Do not add progress steppers to this single-step form.
- No social-login divider until an OAuth provider is actually in scope.

