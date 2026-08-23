# Reference Documents

Files in this directory are retained for historical/design reference.

## Important Architecture Notice

VocaForge Architecture v1.1 adopted a **Collections-first** product direction on 2026-08-23.

Current implementation decisions must primarily follow:

- `/AGENTS.md`
- `/docs/PROJECT_CONTEXT.md`
- `/docs/REQUIREMENTS.md`
- `/docs/DATABASE.md`
- `/docs/COLLECTION_ARCHITECTURE.md`
- `/docs/decisions/ADR-001-collections-first.md`

The older Functional Specification, ERD and PostgreSQL reference schema in this directory describe the original Deck/Dictionary-first design and older authentication assumptions in places.

They are **historical references only when they conflict with current v1.1 documentation**.

Do not use them to:

- revert Better Auth models;
- assume Deck remains the final primary content model;
- bypass TECH-05 migration planning;
- execute old SQL against the current database.

`prisma/schema.prisma` remains authoritative for what is implemented in the runtime database today.
