# VocaForge Vocabulary Catalog

## Purpose

The Vocabulary Catalog is the production content baseline for learner vocabulary
discovery. Version `1.0.0` contains 120 system Vocabulary entries, with 20 entries
assigned to each approved Topic: Education, Environment, Health, Society, Technology,
and Work.

This prerequisite prepares content and a safe bootstrap pipeline only. It does not
implement `/vocabulary`, create learner progress, or count a catalog word as learned.

## Source and permitted use

Catalog source: **VocaForge Internal Editorial Catalog**.

- English headwords, short English definitions, and Vietnamese meanings were authored
  specifically for VocaForge.
- The catalog does not copy Oxford, Cambridge, commercial dictionaries, scraped sites,
  or another redistributed word list.
- No IPA, audio URL, example sentence, owner, or creator is invented.
- The repository may use and revise this catalog as first-party VocaForge product
  content.

The JSON metadata records this provenance because the current Prisma schema has no
catalog-provenance field. No schema change is required for the bootstrap.

## Files and structure

- `data/vocabulary-catalog.v1.json` contains reviewable catalog metadata and content.
- `scripts/bootstrap-vocabulary.mjs` validates, plans, and optionally applies it.
- `scripts/bootstrap-vocabulary.test.mjs` verifies content and safety rules.

Each JSON item contains:

- normalized English `word`;
- Prisma `partOfSpeech` and `cefrLevel` enum values;
- fixed `source: SYSTEM` and `isActive: true` values;
- one original English definition and Vietnamese meaning;
- one or more approved Topic slugs.

The initial version deliberately uses one primary sense and one precise Topic per entry.
It creates the sense with `senseOrder = 1` and `isPrimary = true`.

## Editorial rules

### Word and part of speech

Words use Unicode NFC, lowercase display form, trimmed edges, and collapsed internal
whitespace. The catalog identity is normalized `word + partOfSpeech`; the same spelling
may appear under another part of speech only when it represents a genuinely distinct
entry.

Because `Vocabulary.partOfSpeech` is scalar, a word used as multiple parts of speech is
represented by separate Vocabulary records. Multiple meanings for one part of speech
belong to ordered `VocabularySense` records. Version 1 starts with one focused primary
sense per entry.

### Vietnamese meanings

Meanings should be concise, natural Vietnamese and match the selected part of speech and
English definition. Reviewers should check:

1. semantic accuracy and lack of ambiguity;
2. natural Vietnamese wording;
3. consistency between word, part of speech, and definition;
4. usefulness for university students and adult learners;
5. absence of copied dictionary phrasing.

### CEFR

CEFR values are internal editorial estimates based on adult-learner usefulness,
frequency in general study/work contexts, and lexical complexity. They are not claimed
as reproduced ratings from a commercial list. A human content reviewer must approve
CEFR changes and complete a final catalog review before any production apply. Items with
uncertain levels should be discussed in review rather than silently changed during
bootstrap.

## Deterministic identity and idempotency

The schema intentionally remains unchanged and does not have a unique constraint for
`word + partOfSpeech`. The pipeline compensates as follows:

- a stable UUID is derived from catalog ID plus normalized word and part of speech;
- the primary sense receives a second stable UUID;
- catalog duplicates are rejected before a database connection is used;
- apply locks Topic, Vocabulary, VocabularySense, and VocabularyTopic tables while the
  plan is re-read and written in one transaction;
- the final state is read again before commit and must produce only `unchanged` actions.

Changing a word or part of speech changes its identity and therefore requires explicit
manual review. Do not use such a change to replace an existing entry implicitly.

## Planning and conflicts

Every item is classified as:

- `create`: no matching deterministic ID or normalized identity exists;
- `update`: the deterministic catalog record exists but managed CEFR, primary-sense
  content, or required Topic relation needs a non-destructive update;
- `unchanged`: all managed fields already match;
- `conflict`: automatic change would be unsafe.

Conflicts include a matching word/POS under another ID, a USER Vocabulary collision,
an inactive catalog record, owner/creator data, unmanaged pronunciation metadata,
additional senses, or additional Topic relations. Apply stops before writes when any
conflict exists. The pipeline never deletes or deactivates existing Vocabulary and never
modifies USER Vocabulary, UserVocabulary, XP, streaks, or learning history.

## Commands

Validate the catalog, inspect current database state, and print a plan without writes:

```powershell
npm run vocabulary:bootstrap
```

Run tests:

```powershell
npm run test:vocabulary-bootstrap
```

An intentional apply is available only after review:

```powershell
npm run vocabulary:bootstrap -- --apply
```

Do **not** run apply against production or a shared database without explicit approval,
a reviewed diff, a current backup/recovery plan, and a verified dry-run with zero
conflicts. This implementation task must not run production apply.

## Extending the catalog

For a later version:

1. keep `catalogId` stable and increment `version`;
2. add or revise entries in the JSON data file, never inside importer logic;
3. maintain normalized word/POS uniqueness;
4. add additional senses only after extending validation/planning rules deliberately;
5. maintain accurate Topic distribution requirements for the approved release;
6. run tests and dry-run, then obtain human editorial and production approval.

Do not use the bootstrap to remove content. Content retirement belongs to an approved
admin/deactivation workflow that preserves learner history.
