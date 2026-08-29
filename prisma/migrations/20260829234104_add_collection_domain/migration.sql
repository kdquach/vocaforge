-- ExtendEnum
ALTER TYPE "SessionSource" ADD VALUE IF NOT EXISTS 'COLLECTION';

-- ExtendEnum
ALTER TYPE "QuizType" ADD VALUE IF NOT EXISTS 'COLLECTION';

-- CreateEnum
CREATE TYPE "CollectionSource" AS ENUM ('SYSTEM', 'USER');

-- CreateEnum
CREATE TYPE "CollectionVisibility" AS ENUM ('PRIVATE', 'UNLISTED', 'PUBLIC');

-- CreateEnum
CREATE TYPE "CollectionKind" AS ENUM ('GENERAL', 'IELTS', 'TOEIC', 'CEFR', 'TOPIC', 'CUSTOM');

-- CreateEnum
CREATE TYPE "UserCollectionStatus" AS ENUM ('SAVED', 'ACTIVE', 'COMPLETED');

-- CreateTable
CREATE TABLE "collections" (
    "id" UUID NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(160),
    "description" TEXT,
    "source" "CollectionSource" NOT NULL,
    "visibility" "CollectionVisibility" NOT NULL DEFAULT 'PRIVATE',
    "kind" "CollectionKind" NOT NULL DEFAULT 'GENERAL',
    "owner_user_id" UUID,
    "target_cefr_level" "CefrLevel",
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "published_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "collections_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_collections_source_owner" CHECK (
        ("source" = 'SYSTEM' AND "owner_user_id" IS NULL)
        OR ("source" = 'USER' AND "owner_user_id" IS NOT NULL)
    )
);

-- CreateTable
CREATE TABLE "collection_vocabularies" (
    "collection_id" UUID NOT NULL,
    "vocabulary_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "added_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "collection_vocabularies_pkey" PRIMARY KEY ("collection_id","vocabulary_id"),
    CONSTRAINT "chk_collection_vocabularies_position_positive" CHECK ("position" > 0)
);

-- CreateTable
CREATE TABLE "user_collections" (
    "user_id" UUID NOT NULL,
    "collection_id" UUID NOT NULL,
    "status" "UserCollectionStatus" NOT NULL DEFAULT 'SAVED',
    "joined_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_collections_pkey" PRIMARY KEY ("user_id","collection_id")
);

-- AlterTable
ALTER TABLE "learning_sessions" ADD COLUMN "collection_id" UUID;

-- AlterTable
ALTER TABLE "quiz_attempts" ADD COLUMN "collection_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "uq_collections_slug" ON "collections"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "uq_collections_owner_title" ON "collections"("owner_user_id", "title");

-- CreateIndex
CREATE INDEX "idx_collections_source_visibility_active" ON "collections"("source", "visibility", "is_active");

-- CreateIndex
CREATE INDEX "idx_collections_owner" ON "collections"("owner_user_id");

-- CreateIndex
CREATE INDEX "idx_collections_kind_cefr" ON "collections"("kind", "target_cefr_level");

-- CreateIndex
CREATE UNIQUE INDEX "uq_collection_vocabulary_position" ON "collection_vocabularies"("collection_id", "position");

-- CreateIndex
CREATE INDEX "idx_collection_vocabularies_vocab" ON "collection_vocabularies"("vocabulary_id", "collection_id");

-- CreateIndex
CREATE INDEX "idx_user_collections_user_status" ON "user_collections"("user_id", "status");

-- CreateIndex
CREATE INDEX "idx_user_collections_collection_status" ON "user_collections"("collection_id", "status");

-- CreateIndex
CREATE INDEX "idx_learning_sessions_collection_date" ON "learning_sessions"("collection_id", "started_at");

-- CreateIndex
CREATE INDEX "idx_quiz_attempts_collection_date" ON "quiz_attempts"("collection_id", "started_at");

-- AddForeignKey
ALTER TABLE "collections" ADD CONSTRAINT "collections_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_vocabularies" ADD CONSTRAINT "collection_vocabularies_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_vocabularies" ADD CONSTRAINT "collection_vocabularies_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "vocabularies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_collections" ADD CONSTRAINT "user_collections_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_collections" ADD CONSTRAINT "user_collections_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_sessions" ADD CONSTRAINT "learning_sessions_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill legacy Deck rows as USER/private/custom Collections.
INSERT INTO "collections" (
    "id",
    "title",
    "slug",
    "description",
    "source",
    "visibility",
    "kind",
    "owner_user_id",
    "target_cefr_level",
    "is_active",
    "published_at",
    "created_at",
    "updated_at"
)
SELECT
    "id",
    "name",
    NULL,
    "description",
    'USER',
    'PRIVATE',
    'CUSTOM',
    "user_id",
    NULL,
    NOT "is_archived",
    NULL,
    "created_at",
    "updated_at"
FROM "decks"
ON CONFLICT DO NOTHING;

-- Backfill legacy DeckVocabulary rows with deterministic positive positions.
INSERT INTO "collection_vocabularies" (
    "collection_id",
    "vocabulary_id",
    "position",
    "added_at"
)
SELECT
    "deck_id",
    "vocabulary_id",
    ROW_NUMBER() OVER (
        PARTITION BY "deck_id"
        ORDER BY "added_at", "vocabulary_id"
    )::INTEGER AS "position",
    "added_at"
FROM "deck_vocabularies"
WHERE EXISTS (
    SELECT 1
    FROM "collections"
    WHERE "collections"."id" = "deck_vocabularies"."deck_id"
)
ON CONFLICT DO NOTHING;

-- Preserve historical DECK semantics while enabling Collection relation lookup.
UPDATE "learning_sessions"
SET "collection_id" = "deck_id"
WHERE "deck_id" IS NOT NULL
  AND "collection_id" IS NULL
  AND EXISTS (
      SELECT 1
      FROM "collections"
      WHERE "collections"."id" = "learning_sessions"."deck_id"
  );

UPDATE "quiz_attempts"
SET "collection_id" = "deck_id"
WHERE "deck_id" IS NOT NULL
  AND "collection_id" IS NULL
  AND EXISTS (
      SELECT 1
      FROM "collections"
      WHERE "collections"."id" = "quiz_attempts"."deck_id"
  );
