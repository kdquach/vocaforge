-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('LEARNER', 'ADMIN');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'DEACTIVATED');

-- CreateEnum
CREATE TYPE "CefrLevel" AS ENUM ('A1', 'A2', 'B1', 'B2', 'C1', 'C2');

-- CreateEnum
CREATE TYPE "VocabularySource" AS ENUM ('SYSTEM', 'USER');

-- CreateEnum
CREATE TYPE "PartOfSpeech" AS ENUM ('NOUN', 'VERB', 'ADJECTIVE', 'ADVERB', 'PRONOUN', 'PREPOSITION', 'CONJUNCTION', 'DETERMINER', 'INTERJECTION', 'PHRASE', 'OTHER');

-- CreateEnum
CREATE TYPE "VocabularyRelationType" AS ENUM ('SYNONYM', 'ANTONYM', 'WORD_FAMILY', 'RELATED');

-- CreateEnum
CREATE TYPE "LearningStatus" AS ENUM ('NEW', 'LEARNING', 'REVIEWING', 'MASTERED');

-- CreateEnum
CREATE TYPE "SessionType" AS ENUM ('LEARN', 'REVIEW', 'FLASHCARD', 'QUIZ');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "SessionSource" AS ENUM ('TODAY', 'TOPIC', 'DECK', 'MANUAL');

-- CreateEnum
CREATE TYPE "ReviewRating" AS ENUM ('AGAIN', 'HARD', 'GOOD', 'EASY');

-- CreateEnum
CREATE TYPE "QuizType" AS ENUM ('PRACTICE', 'TOPIC', 'DECK', 'REVIEW');

-- CreateEnum
CREATE TYPE "QuestionType" AS ENUM ('MULTIPLE_CHOICE', 'ENGLISH_TO_VIETNAMESE', 'VIETNAMESE_TO_ENGLISH', 'FILL_BLANK', 'LISTENING', 'CONTEXT');

-- CreateEnum
CREATE TYPE "AttemptStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "XpSourceType" AS ENUM ('LEARN_VOCAB', 'REVIEW_CORRECT', 'MASTER_VOCAB', 'DAILY_GOAL', 'QUIZ_COMPLETE', 'QUIZ_PERFECT', 'STREAK_BONUS', 'ACHIEVEMENT', 'ADMIN_ADJUSTMENT');

-- CreateEnum
CREATE TYPE "AchievementConditionType" AS ENUM ('WORDS_LEARNED', 'WORDS_MASTERED', 'STREAK_DAYS', 'QUIZ_ACCURACY', 'TOTAL_XP');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('REVIEW_DUE', 'DAILY_REMINDER', 'STREAK_WARNING', 'ACHIEVEMENT_UNLOCKED', 'SYSTEM_ANNOUNCEMENT');

-- CreateEnum
CREATE TYPE "ThemeMode" AS ENUM ('SYSTEM', 'LIGHT', 'DARK');

-- CreateEnum
CREATE TYPE "WritingEvaluationStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "display_name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "avatar_url" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'LEARNER',
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "onboarding_completed_at" TIMESTAMPTZ(6),
    "leaderboard_visible" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "account_id" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,
    "access_token" TEXT,
    "refresh_token" TEXT,
    "access_token_expires_at" TIMESTAMPTZ(6),
    "refresh_token_expires_at" TIMESTAMPTZ(6),
    "scope" TEXT,
    "id_token" TEXT,
    "password" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verifications" (
    "id" UUID NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "topics" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "image_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "topics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vocabularies" (
    "id" UUID NOT NULL,
    "word" VARCHAR(160) NOT NULL,
    "ipa" VARCHAR(160),
    "part_of_speech" "PartOfSpeech" NOT NULL,
    "cefr_level" "CefrLevel",
    "audio_url" TEXT,
    "source" "VocabularySource" NOT NULL DEFAULT 'SYSTEM',
    "owner_user_id" UUID,
    "created_by_user_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "vocabularies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vocabulary_senses" (
    "id" UUID NOT NULL,
    "vocabulary_id" UUID NOT NULL,
    "definition_en" TEXT NOT NULL,
    "meaning_vi" TEXT NOT NULL,
    "sense_order" SMALLINT NOT NULL DEFAULT 1,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "vocabulary_senses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vocabulary_examples" (
    "id" UUID NOT NULL,
    "vocabulary_id" UUID NOT NULL,
    "sense_id" UUID,
    "sentence_en" TEXT NOT NULL,
    "translation_vi" TEXT,
    "source" TEXT,
    "is_ai_generated" BOOLEAN NOT NULL DEFAULT false,
    "display_order" SMALLINT NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vocabulary_examples_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vocabulary_collocations" (
    "id" UUID NOT NULL,
    "vocabulary_id" UUID NOT NULL,
    "phrase" VARCHAR(255) NOT NULL,
    "meaning_vi" TEXT,
    "example_sentence" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vocabulary_collocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vocabulary_relations" (
    "id" UUID NOT NULL,
    "vocabulary_id" UUID NOT NULL,
    "related_vocabulary_id" UUID NOT NULL,
    "relation_type" "VocabularyRelationType" NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vocabulary_relations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vocabulary_topics" (
    "vocabulary_id" UUID NOT NULL,
    "topic_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vocabulary_topics_pkey" PRIMARY KEY ("vocabulary_id","topic_id")
);

-- CreateTable
CREATE TABLE "user_learning_preferences" (
    "user_id" UUID NOT NULL,
    "current_cefr_level" "CefrLevel",
    "target_cefr_level" "CefrLevel",
    "ielts_target" DECIMAL(2,1),
    "daily_vocab_goal" SMALLINT NOT NULL DEFAULT 10,
    "daily_study_minutes" SMALLINT NOT NULL DEFAULT 20,
    "reminder_enabled" BOOLEAN NOT NULL DEFAULT false,
    "reminder_time" TIME(6),
    "timezone" VARCHAR(64) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
    "auto_play_audio" BOOLEAN NOT NULL DEFAULT true,
    "sound_enabled" BOOLEAN NOT NULL DEFAULT true,
    "theme" "ThemeMode" NOT NULL DEFAULT 'SYSTEM',
    "ui_language" VARCHAR(10) NOT NULL DEFAULT 'vi',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_learning_preferences_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "user_interested_topics" (
    "user_id" UUID NOT NULL,
    "topic_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_interested_topics_pkey" PRIMARY KEY ("user_id","topic_id")
);

-- CreateTable
CREATE TABLE "placement_test_attempts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "status" "AttemptStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "total_questions" SMALLINT NOT NULL DEFAULT 0,
    "correct_answers" SMALLINT NOT NULL DEFAULT 0,
    "score" DECIMAL(5,2),
    "suggested_cefr_level" "CefrLevel",
    "answers" JSONB NOT NULL DEFAULT '[]',
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ(6),

    CONSTRAINT "placement_test_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_vocabularies" (
    "user_id" UUID NOT NULL,
    "vocabulary_id" UUID NOT NULL,
    "status" "LearningStatus" NOT NULL DEFAULT 'NEW',
    "is_favorite" BOOLEAN NOT NULL DEFAULT false,
    "personal_note" TEXT,
    "introduced_at" TIMESTAMPTZ(6),
    "last_reviewed_at" TIMESTAMPTZ(6),
    "next_review_at" TIMESTAMPTZ(6),
    "review_count" INTEGER NOT NULL DEFAULT 0,
    "correct_count" INTEGER NOT NULL DEFAULT 0,
    "incorrect_count" INTEGER NOT NULL DEFAULT 0,
    "consecutive_correct" INTEGER NOT NULL DEFAULT 0,
    "interval_days" INTEGER NOT NULL DEFAULT 0,
    "ease_factor" DECIMAL(4,2) NOT NULL DEFAULT 2.50,
    "lapse_count" INTEGER NOT NULL DEFAULT 0,
    "mastered_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_vocabularies_pkey" PRIMARY KEY ("user_id","vocabulary_id")
);

-- CreateTable
CREATE TABLE "decks" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "decks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deck_vocabularies" (
    "deck_id" UUID NOT NULL,
    "vocabulary_id" UUID NOT NULL,
    "added_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "deck_vocabularies_pkey" PRIMARY KEY ("deck_id","vocabulary_id")
);

-- CreateTable
CREATE TABLE "learning_sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "session_type" "SessionType" NOT NULL,
    "status" "SessionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "source" "SessionSource" NOT NULL DEFAULT 'TODAY',
    "topic_id" UUID,
    "deck_id" UUID,
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ(6),
    "total_items" SMALLINT NOT NULL DEFAULT 0,
    "completed_items" SMALLINT NOT NULL DEFAULT 0,
    "correct_items" SMALLINT NOT NULL DEFAULT 0,
    "duration_seconds" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "learning_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_session_items" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "vocabulary_id" UUID NOT NULL,
    "item_order" SMALLINT NOT NULL,
    "completed_at" TIMESTAMPTZ(6),
    "was_correct" BOOLEAN,
    "review_rating" "ReviewRating",
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "learning_session_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "review_logs" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "vocabulary_id" UUID NOT NULL,
    "session_id" UUID,
    "rating" "ReviewRating" NOT NULL,
    "previous_status" "LearningStatus" NOT NULL,
    "new_status" "LearningStatus" NOT NULL,
    "previous_interval_days" INTEGER NOT NULL,
    "new_interval_days" INTEGER NOT NULL,
    "previous_ease_factor" DECIMAL(4,2) NOT NULL,
    "new_ease_factor" DECIMAL(4,2) NOT NULL,
    "previous_next_review_at" TIMESTAMPTZ(6),
    "new_next_review_at" TIMESTAMPTZ(6),
    "reviewed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "review_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quiz_attempts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "quiz_type" "QuizType" NOT NULL DEFAULT 'PRACTICE',
    "status" "AttemptStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "topic_id" UUID,
    "deck_id" UUID,
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ(6),
    "total_questions" SMALLINT NOT NULL DEFAULT 0,
    "correct_answers" SMALLINT NOT NULL DEFAULT 0,
    "score" DECIMAL(5,2),

    CONSTRAINT "quiz_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quiz_attempt_items" (
    "id" UUID NOT NULL,
    "quiz_attempt_id" UUID NOT NULL,
    "vocabulary_id" UUID,
    "question_type" "QuestionType" NOT NULL,
    "question" TEXT NOT NULL,
    "options" JSONB,
    "user_answer" TEXT,
    "correct_answer" TEXT NOT NULL,
    "explanation" TEXT,
    "is_correct" BOOLEAN,
    "item_order" SMALLINT NOT NULL,
    "answered_at" TIMESTAMPTZ(6),

    CONSTRAINT "quiz_attempt_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "writing_attempts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "vocabulary_id" UUID NOT NULL,
    "sentence" TEXT NOT NULL,
    "evaluation_status" "WritingEvaluationStatus" NOT NULL DEFAULT 'PENDING',
    "grammar_score" SMALLINT,
    "word_usage_score" SMALLINT,
    "naturalness_score" SMALLINT,
    "context_score" SMALLINT,
    "feedback" JSONB,
    "corrected_sentence" TEXT,
    "is_saved" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "evaluated_at" TIMESTAMPTZ(6),

    CONSTRAINT "writing_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "xp_transactions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "source_type" "XpSourceType" NOT NULL,
    "source_reference" UUID,
    "event_key" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "xp_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "achievements" (
    "id" UUID NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" TEXT NOT NULL,
    "icon_url" TEXT,
    "condition_type" "AchievementConditionType" NOT NULL,
    "condition_value" DECIMAL(12,2) NOT NULL,
    "xp_reward" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "achievements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_achievements" (
    "user_id" UUID NOT NULL,
    "achievement_id" UUID NOT NULL,
    "unlocked_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_achievements_pkey" PRIMARY KEY ("user_id","achievement_id")
);

-- CreateTable
CREATE TABLE "user_daily_stats" (
    "user_id" UUID NOT NULL,
    "activity_date" DATE NOT NULL,
    "words_learned" INTEGER NOT NULL DEFAULT 0,
    "words_mastered" INTEGER NOT NULL DEFAULT 0,
    "reviews_completed" INTEGER NOT NULL DEFAULT 0,
    "correct_reviews" INTEGER NOT NULL DEFAULT 0,
    "quizzes_completed" INTEGER NOT NULL DEFAULT 0,
    "study_seconds" INTEGER NOT NULL DEFAULT 0,
    "xp_earned" INTEGER NOT NULL DEFAULT 0,
    "daily_goal_completed" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_daily_stats_pkey" PRIMARY KEY ("user_id","activity_date")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "message" TEXT NOT NULL,
    "action_url" TEXT,
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_audit_logs" (
    "id" UUID NOT NULL,
    "admin_id" UUID,
    "action" VARCHAR(80) NOT NULL,
    "entity_type" VARCHAR(80) NOT NULL,
    "entity_id" UUID,
    "old_data" JSONB,
    "new_data" JSONB,
    "ip_address" INET,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_users_email" ON "users"("email");

-- CreateIndex
CREATE INDEX "idx_users_role_status" ON "users"("role", "status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_sessions_token" ON "sessions"("token");

-- CreateIndex
CREATE INDEX "idx_sessions_user" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "idx_sessions_expires" ON "sessions"("expires_at");

-- CreateIndex
CREATE INDEX "idx_accounts_user" ON "accounts"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_accounts_provider_account" ON "accounts"("provider_id", "account_id");

-- CreateIndex
CREATE INDEX "idx_verifications_identifier" ON "verifications"("identifier");

-- CreateIndex
CREATE INDEX "idx_verifications_expires" ON "verifications"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_topics_name" ON "topics"("name");

-- CreateIndex
CREATE UNIQUE INDEX "uq_topics_slug" ON "topics"("slug");

-- CreateIndex
CREATE INDEX "idx_vocabularies_word" ON "vocabularies"("word");

-- CreateIndex
CREATE INDEX "idx_vocabularies_cefr_active" ON "vocabularies"("cefr_level", "is_active");

-- CreateIndex
CREATE INDEX "idx_vocabularies_pos_active" ON "vocabularies"("part_of_speech", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "uq_vocabulary_sense_order" ON "vocabulary_senses"("vocabulary_id", "sense_order");

-- CreateIndex
CREATE UNIQUE INDEX "uq_vocabulary_sense_identity" ON "vocabulary_senses"("id", "vocabulary_id");

-- CreateIndex
CREATE INDEX "idx_vocabulary_examples_vocab" ON "vocabulary_examples"("vocabulary_id", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "uq_vocabulary_collocation" ON "vocabulary_collocations"("vocabulary_id", "phrase");

-- CreateIndex
CREATE INDEX "idx_vocabulary_relations_related" ON "vocabulary_relations"("related_vocabulary_id", "relation_type");

-- CreateIndex
CREATE UNIQUE INDEX "uq_vocabulary_relation" ON "vocabulary_relations"("vocabulary_id", "related_vocabulary_id", "relation_type");

-- CreateIndex
CREATE INDEX "idx_vocabulary_topics_topic" ON "vocabulary_topics"("topic_id", "vocabulary_id");

-- CreateIndex
CREATE INDEX "idx_user_interested_topics_topic" ON "user_interested_topics"("topic_id", "user_id");

-- CreateIndex
CREATE INDEX "idx_placement_attempts_user_date" ON "placement_test_attempts"("user_id", "started_at");

-- CreateIndex
CREATE INDEX "idx_user_vocabularies_status" ON "user_vocabularies"("user_id", "status");

-- CreateIndex
CREATE INDEX "idx_user_vocabularies_due" ON "user_vocabularies"("user_id", "next_review_at");

-- CreateIndex
CREATE INDEX "idx_user_vocabularies_favorite" ON "user_vocabularies"("user_id", "is_favorite");

-- CreateIndex
CREATE INDEX "idx_decks_user_active" ON "decks"("user_id", "is_archived");

-- CreateIndex
CREATE UNIQUE INDEX "uq_user_deck_name" ON "decks"("user_id", "name");

-- CreateIndex
CREATE INDEX "idx_deck_vocabularies_vocab" ON "deck_vocabularies"("vocabulary_id", "deck_id");

-- CreateIndex
CREATE INDEX "idx_learning_sessions_user_date" ON "learning_sessions"("user_id", "started_at");

-- CreateIndex
CREATE INDEX "idx_learning_sessions_user_status" ON "learning_sessions"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_session_item_order" ON "learning_session_items"("session_id", "item_order");

-- CreateIndex
CREATE UNIQUE INDEX "uq_session_vocabulary" ON "learning_session_items"("session_id", "vocabulary_id");

-- CreateIndex
CREATE INDEX "idx_review_logs_user_date" ON "review_logs"("user_id", "reviewed_at");

-- CreateIndex
CREATE INDEX "idx_review_logs_user_vocab_date" ON "review_logs"("user_id", "vocabulary_id", "reviewed_at");

-- CreateIndex
CREATE INDEX "idx_quiz_attempts_user_date" ON "quiz_attempts"("user_id", "started_at");

-- CreateIndex
CREATE INDEX "idx_quiz_attempt_items_vocab" ON "quiz_attempt_items"("vocabulary_id", "is_correct");

-- CreateIndex
CREATE UNIQUE INDEX "uq_quiz_item_order" ON "quiz_attempt_items"("quiz_attempt_id", "item_order");

-- CreateIndex
CREATE INDEX "idx_writing_attempts_user_date" ON "writing_attempts"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "idx_writing_attempts_user_vocab" ON "writing_attempts"("user_id", "vocabulary_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_xp_event_key" ON "xp_transactions"("event_key");

-- CreateIndex
CREATE INDEX "idx_xp_transactions_user_date" ON "xp_transactions"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "idx_xp_transactions_date" ON "xp_transactions"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_achievements_code" ON "achievements"("code");

-- CreateIndex
CREATE INDEX "idx_user_achievements_date" ON "user_achievements"("user_id", "unlocked_at");

-- CreateIndex
CREATE INDEX "idx_user_daily_stats_date" ON "user_daily_stats"("activity_date", "user_id");

-- CreateIndex
CREATE INDEX "idx_notifications_user_read" ON "notifications"("user_id", "read_at", "created_at");

-- CreateIndex
CREATE INDEX "idx_admin_audit_logs_admin_date" ON "admin_audit_logs"("admin_id", "created_at");

-- CreateIndex
CREATE INDEX "idx_admin_audit_logs_entity" ON "admin_audit_logs"("entity_type", "entity_id", "created_at");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "topics" ADD CONSTRAINT "topics_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vocabularies" ADD CONSTRAINT "vocabularies_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vocabularies" ADD CONSTRAINT "vocabularies_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vocabulary_senses" ADD CONSTRAINT "vocabulary_senses_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "vocabularies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vocabulary_examples" ADD CONSTRAINT "vocabulary_examples_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "vocabularies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vocabulary_examples" ADD CONSTRAINT "vocabulary_examples_sense_id_vocabulary_id_fkey" FOREIGN KEY ("sense_id", "vocabulary_id") REFERENCES "vocabulary_senses"("id", "vocabulary_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vocabulary_collocations" ADD CONSTRAINT "vocabulary_collocations_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "vocabularies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vocabulary_relations" ADD CONSTRAINT "vocabulary_relations_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "vocabularies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vocabulary_relations" ADD CONSTRAINT "vocabulary_relations_related_vocabulary_id_fkey" FOREIGN KEY ("related_vocabulary_id") REFERENCES "vocabularies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vocabulary_topics" ADD CONSTRAINT "vocabulary_topics_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "vocabularies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vocabulary_topics" ADD CONSTRAINT "vocabulary_topics_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_learning_preferences" ADD CONSTRAINT "user_learning_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_interested_topics" ADD CONSTRAINT "user_interested_topics_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_interested_topics" ADD CONSTRAINT "user_interested_topics_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_test_attempts" ADD CONSTRAINT "placement_test_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_vocabularies" ADD CONSTRAINT "user_vocabularies_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_vocabularies" ADD CONSTRAINT "user_vocabularies_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "vocabularies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "decks" ADD CONSTRAINT "decks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deck_vocabularies" ADD CONSTRAINT "deck_vocabularies_deck_id_fkey" FOREIGN KEY ("deck_id") REFERENCES "decks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deck_vocabularies" ADD CONSTRAINT "deck_vocabularies_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "vocabularies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_sessions" ADD CONSTRAINT "learning_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_sessions" ADD CONSTRAINT "learning_sessions_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "topics"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_sessions" ADD CONSTRAINT "learning_sessions_deck_id_fkey" FOREIGN KEY ("deck_id") REFERENCES "decks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_session_items" ADD CONSTRAINT "learning_session_items_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "learning_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_session_items" ADD CONSTRAINT "learning_session_items_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "vocabularies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_logs" ADD CONSTRAINT "review_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_logs" ADD CONSTRAINT "review_logs_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "vocabularies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_logs" ADD CONSTRAINT "review_logs_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "learning_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "topics"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_deck_id_fkey" FOREIGN KEY ("deck_id") REFERENCES "decks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_attempt_items" ADD CONSTRAINT "quiz_attempt_items_quiz_attempt_id_fkey" FOREIGN KEY ("quiz_attempt_id") REFERENCES "quiz_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_attempt_items" ADD CONSTRAINT "quiz_attempt_items_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "vocabularies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "writing_attempts" ADD CONSTRAINT "writing_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "writing_attempts" ADD CONSTRAINT "writing_attempts_vocabulary_id_fkey" FOREIGN KEY ("vocabulary_id") REFERENCES "vocabularies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "xp_transactions" ADD CONSTRAINT "xp_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_achievements" ADD CONSTRAINT "user_achievements_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_achievements" ADD CONSTRAINT "user_achievements_achievement_id_fkey" FOREIGN KEY ("achievement_id") REFERENCES "achievements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_daily_stats" ADD CONSTRAINT "user_daily_stats_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_audit_logs" ADD CONSTRAINT "admin_audit_logs_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
