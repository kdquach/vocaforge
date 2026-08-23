# ADR-001 — Adopt Collections-first Learning Architecture

**Status:** Accepted  
**Date:** 2026-08-23

## Context

The original product design emphasized Vocabulary discovery, manual Add to Learning, and learner-owned Decks. That architecture was internally consistent, but it made the product trend toward a dictionary plus saved-word list.

The intended VocaForge product is a structured vocabulary learning platform with curated and later community-created vocabulary sets such as IELTS, TOEIC, CEFR, Topic and custom Collections.

## Decision

Adopt a Collections-first architecture.

Primary flow:

`Explore Collections -> Save / Join -> Study Collection -> Learning Session -> Review / SRS -> Progress`

Dictionary/manual Add to Learning remains a secondary path.

Introduce the target concepts:

- `Collection`
- `CollectionVocabulary`
- `UserCollection`

Preserve:

- `Vocabulary` as canonical content;
- `UserVocabulary` as the single global learner-specific state for a Vocabulary;
- `ReviewLog` as historical review data;
- existing LearningSession infrastructure where compatible.

A Vocabulary may belong to multiple Collections without creating multiple learner SRS states.

## Consequences

1. Personal Deck functionality should be unified under USER Collections.
2. SYSTEM Collections can represent official IELTS/TOEIC/CEFR/Topic/general sets.
3. Public/community USER Collection publication can be Phase 2.
4. Current Deck-aware Prisma/session/quiz fields require a reviewed migration strategy.
5. Existing L-42/L-43 session mechanics remain useful, but the final daily-learning candidate source must become Collection-first after the Collection domain exists.
6. Historical reference documents describing the old primary flow no longer override current v1.1 product decisions.

## Migration Safety

This ADR does not itself authorize a Prisma migration.

TECH-05 must inspect existing persisted Deck/session/quiz data and produce a backward-compatible migration plan before schema changes are applied.
