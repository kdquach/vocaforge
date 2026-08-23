# VocaForge

VocaForge is a full-stack English vocabulary learning platform for Vietnamese learners.

## Product Direction

VocaForge uses a **Collections-first** learning architecture.

Primary flow:

`Explore Collections -> Save / Join -> Study Collection -> Learning Session -> Review / SRS -> Progress`

Examples of planned official Collections include IELTS, TOEIC, CEFR, Topic and general vocabulary sets. Learner-created Collections are also part of the product direction, with public/community sharing planned for a later phase.

The Vocabulary Catalog remains available as a Dictionary / Explore Vocabulary experience and supports manual Add to Learning as a secondary path.

## Stack

- Next.js
- TypeScript
- App Router
- Tailwind CSS
- shadcn/ui
- Better Auth
- Prisma
- PostgreSQL / Neon
- Netlify

## Documentation

Before architecture, database, learning or Collection changes, read:

- `AGENTS.md`
- `docs/PROJECT_CONTEXT.md`
- `docs/REQUIREMENTS.md`
- `docs/DATABASE.md`
- `docs/COLLECTION_ARCHITECTURE.md`
- `docs/decisions/ADR-001-collections-first.md`

Files under `docs/references/` are historical/reference material and do not override current Architecture v1.1 decisions.

## Database Safety

`prisma/schema.prisma` is the source of truth for the schema currently implemented in the database.

The Collections-first models described in current documentation are target architecture until the reviewed TECH-05 Prisma migration is implemented.

Do not execute reference SQL files directly as migrations.

## Development

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open `http://localhost:3000`.

Inspect `package.json` for the current test, lint, build and project-specific scripts before running verification commands.
