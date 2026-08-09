# VocaForge Design System — Master

> This is the global source of truth for VocaForge UI. Before designing or
> implementing a page, read this file and then check
> `design-system/vocaforge/pages/[page-name].md`. A page file overrides only the
> rules it explicitly changes; all other Master rules still apply.

**Status:** Initial design direction for review  
**Generated with:** UI UX Pro Max, then reviewed against the VocaForge product context  
**Design dials:** Variance 5/10 · Motion 3/10 · Density 5/10  
**Scope:** Design specification only; no application code or dependencies have been changed

---

## 1. Direction: Editorial Learning Workspace

VocaForge should feel like a well-made study desk: structured, calm, purposeful,
and rewarding to return to. The system combines Swiss-grid clarity with subtle
editorial cues and modular learning surfaces. It is friendly without looking like a
children's game and distinctive without becoming visually noisy.

### Design principles

1. **Words are the hero.** Headwords, meanings, examples, and review actions receive
   more emphasis than decorative chrome.
2. **Warm rigor.** Clear grids and strong hierarchy are softened by warm neutrals,
   rounded corners, and encouraging language.
3. **Progress is legible.** Show the next useful action and explain status; never use
   color alone to communicate learning state.
4. **One purposeful accent.** Use brand color to guide attention, not to tint every
   surface.
5. **Adult, not austere.** Avoid childish illustrations, candy palettes, and excessive
   gamification, but retain energy through concise copy, strong typography, and small
   moments of acknowledgment.

### Visual signature

- Strong headword typography and language metadata (part of speech, CEFR, IPA).
- Thin editorial rules, compact annotations, and restrained color blocks.
- Mostly flat surfaces with borders; shadows are reserved for overlays and meaningful
  elevation.
- Occasional offset/asymmetric composition on marketing pages only. Product workflows
  remain predictable and grid-aligned.
- No decorative glassmorphism. No large ambient gradients. A subtle solid tint or
  low-contrast line pattern may be used as a brand field when it does not compete with
  content.

---

## 2. Color System

Use semantic tokens in components. Raw palette values belong in the theme layer, not
inside individual page implementations.

### Brand palette

| Role | Token | Light value | Purpose |
|---|---|---:|---|
| Forge Teal | `--brand-primary` | `#0F766E` | Primary actions, active navigation, progress |
| Forge Teal hover | `--brand-primary-hover` | `#115E59` | Hover/pressed action state |
| Forge Teal soft | `--brand-primary-soft` | `#CCFBF1` | Selected and supportive surfaces |
| Scholar Indigo | `--brand-secondary` | `#4338CA` | Secondary brand moments, mastery, links |
| Scholar Indigo hover | `--brand-secondary-hover` | `#3730A3` | Hover/pressed secondary state |
| Scholar Indigo soft | `--brand-secondary-soft` | `#E0E7FF` | Secondary selected surfaces |
| Ember Amber | `--brand-accent` | `#B45309` | Due items, emphasis, memorable highlights |
| Ember Amber soft | `--brand-accent-soft` | `#FEF3C7` | Warning/due backgrounds |

White text contrast is 5.47:1 on Forge Teal, 7.90:1 on Scholar Indigo, and
5.02:1 on Ember Amber. These pairs meet WCAG AA for normal text.

### Light semantic tokens

| Semantic role | Token | Value |
|---|---|---:|
| Page background | `--background` | `#F7F9F8` |
| Primary surface | `--surface` | `#FFFFFF` |
| Subtle surface | `--surface-subtle` | `#F0F4F3` |
| Elevated surface | `--surface-elevated` | `#FFFFFF` |
| Primary foreground | `--foreground` | `#17211F` |
| Secondary foreground | `--foreground-muted` | `#52605C` |
| Disabled foreground | `--foreground-disabled` | `#7D8B87` |
| Default border | `--border` | `#D8E1DE` |
| Strong border | `--border-strong` | `#AAB9B4` |
| Primary action | `--primary` | `#0F766E` |
| On primary | `--primary-foreground` | `#FFFFFF` |
| Secondary action | `--secondary` | `#4338CA` |
| On secondary | `--secondary-foreground` | `#FFFFFF` |
| Focus ring | `--ring` | `#0F766E` |
| Selection | `--selection` | `#CCFBF1` |

### Semantic feedback

| State | Strong | Soft background | Text/icon |
|---|---:|---:|---:|
| Success | `#15803D` | `#DCFCE7` | `#166534` |
| Warning | `#A16207` | `#FEF3C7` | `#854D0E` |
| Error/destructive | `#B91C1C` | `#FEE2E2` | `#991B1B` |
| Information | `#1D4ED8` | `#DBEAFE` | `#1E40AF` |

Every feedback state must pair color with text and, where useful, an icon. Learning
ratings must always retain their labels:

| Review rating | Color family | Required label |
|---|---|---|
| Again | Error/rose | “Again” |
| Hard | Warning/amber | “Hard” |
| Good | Primary/teal | “Good” |
| Easy | Secondary/indigo | “Easy” |

### Dark semantic tokens

| Semantic role | Token | Dark value |
|---|---|---:|
| Page background | `--background` | `#0B1211` |
| Primary surface | `--surface` | `#121C1A` |
| Subtle surface | `--surface-subtle` | `#182422` |
| Elevated surface | `--surface-elevated` | `#1D2B28` |
| Primary foreground | `--foreground` | `#ECF4F1` |
| Secondary foreground | `--foreground-muted` | `#94A39E` |
| Disabled foreground | `--foreground-disabled` | `#6F7E79` |
| Default border | `--border` | `#2B3B37` |
| Strong border | `--border-strong` | `#435650` |
| Primary action | `--primary` | `#5EEAD4` |
| On primary | `--primary-foreground` | `#052E2B` |
| Secondary action | `--secondary` | `#A5B4FC` |
| On secondary | `--secondary-foreground` | `#1E1B4B` |
| Accent | `--accent` | `#FBBF24` |
| On accent | `--accent-foreground` | `#422006` |
| Focus ring | `--ring` | `#5EEAD4` |

### Dark-mode strategy

- Use a `.dark` class for explicit theme selection; system preference may provide the
  initial default when theme controls are implemented.
- Do not invert light colors mechanically. Dark surfaces use restrained green-black
  tones and slightly desaturated semantic colors.
- Prefer tonal elevation and visible borders over large shadows in dark mode.
- Never use pure black for the main canvas or pure white for large text areas.
- Test light and dark contrast independently, including hover, disabled, focus, and
  chart states.

---

## 3. Typography

### Selected family

- **Headings and learning highlights:** Lexend, 500–700. It is distinctive, highly
  readable, and appropriate for learning without appearing childish.
- **Body and interface text:** Source Sans 3, 400–600. It supports dense educational
  content and long reading comfortably.
- **Data/timers:** tabular numerals from Source Sans 3. Use monospace only for genuinely
  code-like content, never as the default dashboard voice.
- **Fallback while the design is unimplemented:** current Geist/system sans stack.
  When implementation is approved, load selected fonts through `next/font`; do not use
  runtime CSS `@import`.

### Type scale

| Role | Desktop size / line | Mobile size / line | Weight | Use |
|---|---|---|---:|---|
| Display | 56 / 64px | 40 / 48px | 700 | Landing hero only |
| Heading 1 | 40 / 48px | 32 / 40px | 700 | Page title |
| Heading 2 | 32 / 40px | 28 / 36px | 650–700 | Major section |
| Heading 3 | 24 / 32px | 22 / 30px | 600 | Card group/section |
| Title | 20 / 28px | 20 / 28px | 600 | Card/dialog title |
| Headword | 32 / 40px | 28 / 36px | 650–700 | Vocabulary word |
| Body large | 18 / 28px | 18 / 28px | 400 | Lead text |
| Body | 16 / 24px | 16 / 24px | 400 | Default content |
| Body small | 14 / 20px | 14 / 20px | 400 | Supporting UI copy |
| Label | 14 / 20px | 14 / 20px | 600 | Fields and controls |
| Caption | 12 / 16px | 12 / 16px | 500 | Metadata only |

### Typography rules

- Keep body copy between 45 and 75 characters per line; use a `720px` reading width.
- Use sentence case for headings, labels, and buttons. Reserve uppercase with modest
  tracking for short metadata such as CEFR badges.
- Do not use text smaller than 12px. Form inputs are at least 16px on mobile.
- IPA, examples, and translations need sufficient line height and must wrap; do not
  truncate learning content by default.
- Use tabular figures for streaks, goals, timers, quiz results, and aligned metrics.
- Avoid tight negative tracking below 24px.

---

## 4. Spacing, Layout, and Density

The system uses a 4px base with an 8px primary rhythm.

| Token | Value | Typical use |
|---|---:|---|
| `--space-0` | 0 | Reset |
| `--space-1` | 4px | Tight internal offset |
| `--space-2` | 8px | Icon gap, related metadata |
| `--space-3` | 12px | Compact control gap |
| `--space-4` | 16px | Mobile gutter, control padding |
| `--space-5` | 20px | Compact card padding |
| `--space-6` | 24px | Standard card/section padding |
| `--space-8` | 32px | Section separation |
| `--space-10` | 40px | Large component separation |
| `--space-12` | 48px | Page section gap |
| `--space-16` | 64px | Desktop section gap |
| `--space-20` | 80px | Marketing section gap |
| `--space-24` | 96px | Landing hero rhythm |

### Layout tokens

- App shell maximum: `1280px`.
- Standard content maximum: `1120px`.
- Reading maximum: `720px`.
- Authentication/form maximum: `480px`.
- Gutters: 16px mobile, 24px tablet, 32px desktop.
- Grid: 4 columns mobile, 8 tablet, 12 desktop; 16–24px gaps.
- Minimum interactive target: 44×44px; primary controls and form fields target 48px.
- Avoid nested scroll containers and horizontal page scrolling.

### Stacking scale

| Token | Value | Use |
|---|---:|---|
| `--z-base` | 0 | Normal document flow |
| `--z-raised` | 10 | Sticky section controls |
| `--z-navigation` | 20 | App header/sidebar |
| `--z-dropdown` | 30 | Menus, comboboxes, popovers |
| `--z-overlay` | 40 | Modal/sheet scrim |
| `--z-modal` | 50 | Dialog/sheet content |
| `--z-toast` | 60 | Non-blocking notifications |

Create stacking contexts deliberately and keep overlay content and its scrim in the
same managed layer. Do not introduce arbitrary large z-index values.

### Responsive checkpoints

Design mobile-first and explicitly review at 375, 768, 1024, and 1440px.

- `<640px`: single-column priority flow; secondary content follows core action.
- `640–767px`: wider mobile/tablet gutters; two-column cards only when readable.
- `768–1023px`: 8-column layout; navigation remains compact.
- `≥1024px`: 12-column product layout; persistent sidebar may be introduced.
- `≥1280px`: constrain line length and content width; do not stretch cards to fill space.

Use `min-height: 100dvh` for full-height layouts. Preserve zoom and support landscape
without hiding primary actions.

---

## 5. Shape, Borders, and Elevation

### Radius scale

| Token | Value | Use |
|---|---:|---|
| `--radius-xs` | 4px | Small tags/progress segments |
| `--radius-sm` | 8px | Compact controls, tooltips |
| `--radius-md` | 12px | Buttons, inputs, small cards |
| `--radius-lg` | 16px | Default cards, menus |
| `--radius-xl` | 24px | Hero/feature containers |
| `--radius-full` | 9999px | Avatars, badges, status dots only |

Avoid making every container a pill. Nesting should reduce radius: a control inside a
card uses a smaller radius than its parent.

### Shadow scale

| Token | Value | Use |
|---|---|---|
| `--shadow-none` | `none` | Default flat surfaces |
| `--shadow-xs` | `0 1px 2px rgba(23,33,31,.06)` | Raised control |
| `--shadow-sm` | `0 4px 12px rgba(23,33,31,.08)` | Menu/actionable card |
| `--shadow-md` | `0 12px 32px rgba(23,33,31,.12)` | Popover/dialog |
| `--shadow-lg` | `0 24px 64px rgba(23,33,31,.18)` | Modal only |

- Default cards use a 1px border and no shadow.
- Do not add hover elevation to static cards.
- Dark mode uses surface tone plus borders; use shadows only on overlays.

---

## 6. Core Components

### Buttons

Common rules: 48px default height, 44px compact height, 12px radius, 16–20px horizontal
padding, 14–16px semibold label, visible focus ring, and no layout-changing hover.

| Variant | Default | Hover/pressed | Use |
|---|---|---|---|
| Primary | Forge Teal + white | darker teal | One main action per view |
| Secondary | white/surface + strong border | subtle surface | Alternative action |
| Tertiary | transparent + primary text | primary-soft fill | Low emphasis |
| Accent | Ember Amber + white | darker amber | Time-sensitive learning action only |
| Destructive | error strong + white | darker error | Confirmed destructive action |
| Icon | transparent, 44px target | subtle surface | Utility action with accessible name |

States:

- **Loading:** retain width, replace/precede label with a 16px spinner, set disabled,
  and announce state when necessary.
- **Disabled:** use semantic `disabled`, reduce emphasis, and remove hover/press response;
  never rely on opacity alone for explanation.
- **Focus:** 3px ring with 2px surface offset.
- **Pressed:** use color/elevation change; optional `scale(.98)` only if it does not
  shift layout and reduced motion is respected.

### Inputs and forms

- Input height: 48px; textarea minimum: 112px.
- Visible label above every field. Placeholder is an example, not the label.
- Default: surface fill, 1px border. Hover: strong border. Focus: primary border plus
  3px focus ring. Do not remove outline without a replacement.
- Error: error border, error icon where useful, and specific recovery text directly
  below the field. Also expose `aria-invalid` and `aria-describedby`.
- Success: use only when confirmation adds value; never show success on every keystroke.
- Disabled: muted surface and semantic disabled state. Read-only looks distinct and
  remains selectable.
- Validate on blur or submit, not while the user is still typing. On failed submit,
  focus the first invalid field and provide an error summary for multi-error forms.
- Password controls should support show/hide, autofill, and password-manager semantics
  when implemented.

### Cards

- **Content card:** 16px radius, border, 20–24px padding, no hover if static.
- **Action card:** same base plus clear affordance, hover border/surface change, and
  full keyboard activation.
- **Vocabulary card:** headword first, metadata second, meaning/example third, action
  last. Avoid decorative information competing with the word.
- **Metric card:** label → value → context. Trends include text/icon, not color alone.
- **Selected card:** primary-soft surface plus primary border and visible selection
  control/state.

### Navigation

- Public navigation: brand, a small set of plain-language destinations, one primary CTA.
- Product navigation: at desktop, prefer a stable sidebar when the route set grows;
  at mobile, use a top bar plus a maximum of five labeled top-level destinations.
- Active state uses icon + label + tonal background or indicator. Never use color alone.
- Keep navigation placement stable across product pages.
- Separate logout and destructive account actions spatially from everyday navigation.
- Provide a skip link on nav-heavy pages and move focus to main content after route
  changes where appropriate.

### Icons

- Target visual language: Lucide-compatible outline SVGs, 24px grid, 2px stroke,
  round caps/joins. This aligns with shadcn patterns.
- No icon dependency is added by this design-only task. Until an icon package is
  explicitly approved, use local inline SVGs drawn to the same grid.
- Sizes: 16px compact, 20px default inline, 24px navigation, 32px empty state.
- Icon-only controls require an accessible name and 44×44px hit area.
- Do not use emoji, mixed icon families, arbitrary stroke widths, or raster interface
  icons.

---

## 7. Feedback and System States

### Loading

- Under 300ms: no indicator required; avoid flicker.
- 300ms–1s: inline spinner or local pending state.
- Over 1s: skeleton matching final layout; reserve dimensions to prevent CLS.
- Long tasks: determinate progress when measurable and clear explanatory text.
- Never show an empty chart frame or disable the whole page for a local request.

### Success

- Confirm consequential actions with concise text and a check icon.
- Toasts use `aria-live="polite"`, remain 3–5 seconds, and do not steal focus.
- Learning completion may use one subtle acknowledgment; avoid confetti by default.

### Warning

- State what needs attention and the consequence. Provide the next action.
- Amber is not a generic decoration color; reserve it for due/attention states.

### Error

- State what happened in plain language and how to recover.
- Preserve entered data. Offer retry when the action is safe to repeat.
- Use `role="alert"` for immediate form/authentication errors.
- Never reveal internal identifiers, provider records, database errors, or secrets.

### Empty and offline states

- Explain why the area is empty and give one useful next action.
- Use a restrained 32px line icon or typographic marker, not a large decorative scene.
- Offline/network states distinguish unavailable data from genuinely empty data.

---

## 8. Motion

Motion intensity is 3/10: subtle, functional, and never required to understand state.

| Token | Duration | Use |
|---|---:|---|
| `--motion-instant` | 80ms | Press feedback |
| `--motion-fast` | 150ms | Hover/focus/color |
| `--motion-standard` | 220ms | Menu/popover/content swap |
| `--motion-slow` | 320ms | Dialog/sheet entry |

- Enter: `cubic-bezier(.16,1,.3,1)`; exit: `cubic-bezier(.4,0,1,1)` and roughly
  65% of the enter duration.
- Animate opacity and transform only. Do not animate width, height, top, or left.
- Limit each view to one or two meaningful animated regions.
- Avoid auto-playing parallax, scroll-jacking, bouncing controls, decorative number
  count-ups, and animation that delays interaction.
- No GSAP or other motion dependency is part of this design system.

### Reduced motion

Under `prefers-reduced-motion: reduce`, remove transforms and scroll reveals, use near-
instant opacity changes, disable smooth scrolling, and keep all content visible from the
start. Loading indicators may rotate only when needed to communicate active progress.

---

## 9. Accessibility Requirements

- WCAG 2.2 AA minimum; target 4.5:1 for normal text, 3:1 for large text and UI
  boundaries, and 3px visible focus indicators.
- Keyboard order follows the visual order. No keyboard traps. Escape closes dismissible
  overlays and returns focus to the trigger.
- Use semantic elements first; ARIA supplements semantics rather than replacing them.
- Every input has a programmatic label. Every meaningful image has useful alternative
  text; decorative images use empty alt text.
- Do not encode status, correctness, CEFR level, or review rating through color alone.
- Keep touch targets at least 44×44px with 8px separation where possible.
- Support browser zoom to 200%, text reflow, long names/translations, and keyboard-only
  operation without loss of content.
- Headings are sequential. Product pages provide a skip-to-content link when navigation
  precedes substantial content.
- Tooltips must be reachable by keyboard and must not contain essential-only information.
- Charts require a text summary or data-table alternative when introduced.

---

## 10. Content and Brand Voice

- Clear, encouraging, and direct; speak to an adult learner as a capable partner.
- Prefer “Review 12 words” over “Crush your goals!” and “Try again” over blame.
- Use concrete action labels. Avoid “Submit” when “Create account,” “Start review,” or
  “Save deck” is clearer.
- Do not manufacture urgency, fake social proof, or overstate progress.
- Avoid excessive exclamation marks, slang, baby talk, and game-like reward language.

---

## 11. Anti-Patterns to Avoid

- Generic AI/SaaS dashboard: identical KPI tiles, purple-blue gradients, floating glass
  cards, and meaningless sparkles.
- Child-oriented learning visuals: mascot overload, Comic-style fonts, candy colors,
  giant badges, and constant celebration.
- Excessive gradients, glassmorphism, blur, glow, or shadow on ordinary surfaces.
- Emoji used as interface icons or mixed outline/filled icon families.
- Multiple competing primary buttons or amber used as a general brand fill.
- Every panel rendered as a rounded card; use whitespace, rules, and section grouping too.
- Hover-only actions, tiny icon targets, invisible focus, or disabled zoom.
- Placeholder-only form labels, validation on every keystroke, vague errors, or cleared
  form data after failure.
- Color-only learning ratings, status, trends, or quiz correctness.
- Decorative animation, layout-shifting hover, scroll-jacking, and unreduced motion.
- Dense tables or charts on mobile without reflow, summaries, or alternative views.
- Hardcoded hex colors and arbitrary spacing in page components once implementation
  begins; consume semantic tokens instead.

---

## 12. Review Checklist

- [ ] Page override was checked before designing the page.
- [ ] One primary action is visually dominant.
- [ ] Headword/learning content outranks decorative chrome.
- [ ] Light and dark states meet contrast requirements independently.
- [ ] Keyboard focus is visible and order is logical.
- [ ] All interactive targets are at least 44×44px.
- [ ] Loading, empty, success, warning, error, and offline states are considered.
- [ ] Layout works at 375, 768, 1024, and 1440px without horizontal scrolling.
- [ ] Motion is functional and reduced-motion behavior is specified.
- [ ] No emoji icons, excessive gradients, glassmorphism, or generic SaaS decoration.
