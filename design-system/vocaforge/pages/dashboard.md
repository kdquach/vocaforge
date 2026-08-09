# Dashboard Page Overrides

> **Project:** VocaForge  
> **Route:** `/dashboard`  
> These rules override `design-system/vocaforge/MASTER.md` only where stated.

## Purpose

Orient the learner around today’s plan and make the next study action obvious. The
dashboard is a learning command center, not a generic analytics console.

## Information priority

1. Current day/context and one primary study action.
2. Reviews due and new-word plan.
3. Daily goal progress.
4. Streak, learned vocabulary, and accuracy context.
5. Secondary history or recommendations only when those features are in scope.

## Layout

- Mobile: single column; next study action and due count appear before statistics.
- Tablet: 8-column grid; daily plan spans full width, supporting metrics form two columns.
- Desktop: 12-column grid with a stable app shell. Daily plan occupies 7–8 columns and
  supporting progress occupies 4–5 columns.
- Content max width: 1280px; gutters follow Master.
- When primary navigation expands, use a desktop sidebar and a labeled mobile pattern;
  do not mix sidebar and bottom navigation at the same breakpoint.

## Components

- **Daily plan panel:** one clear CTA, due/new counts, and a compact progress indicator.
- **Metric cards:** label → value → plain-language context. Avoid decorative trend arrows
  when there is no meaningful comparison period.
- **Learning status:** NEW, LEARNING, REVIEWING, MASTERED always use text plus color.
- **Review ratings:** Again, Hard, Good, Easy retain labels and keyboard-accessible
  controls if surfaced.
- **Empty state:** explain that learning data will appear after study and offer the next
  valid action; never show fake zeros as achievement.

## Density and visuals

- Density remains 5/10. Compact metric regions may use 6/10, but primary actions retain
  44–48px targets.
- Use surface borders and selective primary-soft/secondary-soft backgrounds. Do not make
  every section a floating card.
- Reserve Ember Amber for due/attention states, not every statistic.
- Charts are not required for the initial dashboard. When introduced, provide a text
  summary/data alternative and simplify axes on mobile.

## Motion and loading

- No decorative count-up animations. Values should be readable immediately.
- Use layout-matched skeletons for server data over 1s and reserve space to avoid CLS.
- A completed daily action may receive one 150–220ms success acknowledgment; no confetti
  by default.
- Reduced motion removes transforms and animated progress interpolation.

## Avoid

- Generic four-KPI row, unexplained percentages, fake activity graphs, or placeholder
  leaderboard content.
- Dark gradient hero banners, glass cards, neon glows, or motivational clutter.
- Hiding logout/account status only in an unlabeled avatar menu.
- Implementing onboarding, leaderboard, AI recommendations, or Phase 2 analytics merely
  because the layout has room for them.

