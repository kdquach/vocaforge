-- Vocabulary Learning Platform
-- PostgreSQL 15+ reference schema
-- Generated from the agreed Functional Specification and ERD design.
--
-- Design principles:
--   1. Global vocabulary content is separated from per-user learning state.
--   2. User <-> Vocabulary and Vocabulary <-> Topic are many-to-many.
--   3. SRS current state lives in user_vocabularies; immutable review history
--      lives in review_logs.
--   4. XP is event-based. Leaderboards are derived from learning/XP events.
--   5. Deactivation/soft-delete is preferred for shared learning content.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- ENUMS
-- ---------------------------------------------------------------------------

CREATE TYPE user_role AS ENUM ('LEARNER', 'ADMIN');
CREATE TYPE user_status AS ENUM ('ACTIVE', 'SUSPENDED', 'DEACTIVATED');
CREATE TYPE auth_provider AS ENUM ('LOCAL', 'GOOGLE');
CREATE TYPE auth_token_type AS ENUM ('VERIFY_EMAIL', 'RESET_PASSWORD', 'REFRESH_TOKEN');
CREATE TYPE cefr_level AS ENUM ('A1', 'A2', 'B1', 'B2', 'C1', 'C2');
CREATE TYPE vocabulary_source AS ENUM ('SYSTEM', 'USER');
CREATE TYPE part_of_speech AS ENUM (
  'NOUN', 'VERB', 'ADJECTIVE', 'ADVERB', 'PRONOUN', 'PREPOSITION',
  'CONJUNCTION', 'DETERMINER', 'INTERJECTION', 'PHRASE', 'OTHER'
);
CREATE TYPE vocabulary_relation_type AS ENUM ('SYNONYM', 'ANTONYM', 'WORD_FAMILY', 'RELATED');
CREATE TYPE learning_status AS ENUM ('NEW', 'LEARNING', 'REVIEWING', 'MASTERED');
CREATE TYPE session_type AS ENUM ('LEARN', 'REVIEW', 'FLASHCARD', 'QUIZ');
CREATE TYPE session_status AS ENUM ('IN_PROGRESS', 'COMPLETED', 'ABANDONED');
CREATE TYPE session_source AS ENUM ('TODAY', 'TOPIC', 'DECK', 'MANUAL');
CREATE TYPE review_rating AS ENUM ('AGAIN', 'HARD', 'GOOD', 'EASY');
CREATE TYPE quiz_type AS ENUM ('PRACTICE', 'TOPIC', 'DECK', 'REVIEW');
CREATE TYPE question_type AS ENUM (
  'MULTIPLE_CHOICE', 'ENGLISH_TO_VIETNAMESE', 'VIETNAMESE_TO_ENGLISH',
  'FILL_BLANK', 'LISTENING', 'CONTEXT'
);
CREATE TYPE attempt_status AS ENUM ('IN_PROGRESS', 'COMPLETED', 'ABANDONED');
CREATE TYPE xp_source_type AS ENUM (
  'LEARN_VOCAB', 'REVIEW_CORRECT', 'MASTER_VOCAB', 'DAILY_GOAL',
  'QUIZ_COMPLETE', 'QUIZ_PERFECT', 'STREAK_BONUS', 'ACHIEVEMENT', 'ADMIN_ADJUSTMENT'
);
CREATE TYPE achievement_condition_type AS ENUM (
  'WORDS_LEARNED', 'WORDS_MASTERED', 'STREAK_DAYS', 'QUIZ_ACCURACY', 'TOTAL_XP'
);
CREATE TYPE notification_type AS ENUM (
  'REVIEW_DUE', 'DAILY_REMINDER', 'STREAK_WARNING', 'ACHIEVEMENT_UNLOCKED',
  'SYSTEM_ANNOUNCEMENT'
);
CREATE TYPE theme_mode AS ENUM ('SYSTEM', 'LIGHT', 'DARK');
CREATE TYPE writing_evaluation_status AS ENUM ('PENDING', 'COMPLETED', 'FAILED');

-- ---------------------------------------------------------------------------
-- 1. IDENTITY / AUTHENTICATION
-- ---------------------------------------------------------------------------

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(320) NOT NULL,
  password_hash TEXT,
  display_name VARCHAR(100) NOT NULL,
  avatar_url TEXT,
  role user_role NOT NULL DEFAULT 'LEARNER',
  status user_status NOT NULL DEFAULT 'ACTIVE',
  email_verified_at TIMESTAMPTZ,
  onboarding_completed_at TIMESTAMPTZ,
  leaderboard_visible BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT users_email_not_blank CHECK (btrim(email) <> ''),
  CONSTRAINT users_display_name_not_blank CHECK (btrim(display_name) <> '')
);

-- Email addresses are treated case-insensitively without requiring citext.
CREATE UNIQUE INDEX uq_users_email_lower ON users (lower(email));
CREATE INDEX idx_users_role_status ON users (role, status);

CREATE TABLE oauth_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider auth_provider NOT NULL,
  provider_user_id VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT oauth_provider_not_local CHECK (provider <> 'LOCAL'),
  CONSTRAINT uq_oauth_provider_identity UNIQUE (provider, provider_user_id),
  CONSTRAINT uq_oauth_user_provider UNIQUE (user_id, provider)
);

CREATE TABLE auth_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_type auth_token_type NOT NULL,
  token_hash VARCHAR(128) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_auth_token_hash UNIQUE (token_hash),
  CONSTRAINT auth_token_expiry_valid CHECK (expires_at > created_at)
);

CREATE INDEX idx_auth_tokens_user_type ON auth_tokens (user_id, token_type);
CREATE INDEX idx_auth_tokens_expiry ON auth_tokens (expires_at) WHERE revoked_at IS NULL;

-- ---------------------------------------------------------------------------
-- 2. VOCABULARY CONTENT
-- ---------------------------------------------------------------------------

CREATE TABLE topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(120) NOT NULL,
  description TEXT,
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_topics_name UNIQUE (name),
  CONSTRAINT uq_topics_slug UNIQUE (slug),
  CONSTRAINT topics_name_not_blank CHECK (btrim(name) <> ''),
  CONSTRAINT topics_slug_not_blank CHECK (btrim(slug) <> '')
);

CREATE TABLE vocabularies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  word VARCHAR(160) NOT NULL,
  ipa VARCHAR(160),
  part_of_speech part_of_speech NOT NULL,
  cefr_level cefr_level,
  audio_url TEXT,
  source vocabulary_source NOT NULL DEFAULT 'SYSTEM',
  owner_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT vocabularies_word_not_blank CHECK (btrim(word) <> ''),
  CONSTRAINT vocabularies_source_owner_consistency CHECK (
    (source = 'SYSTEM' AND owner_user_id IS NULL)
    OR (source = 'USER' AND owner_user_id IS NOT NULL)
  )
);

-- A Vocabulary row is a learnable headword + part-of-speech entry.
-- Multiple meanings/senses belong in vocabulary_senses.
CREATE UNIQUE INDEX uq_system_vocabulary_word_pos
  ON vocabularies (lower(word), part_of_speech)
  WHERE source = 'SYSTEM';

CREATE UNIQUE INDEX uq_user_vocabulary_word_pos
  ON vocabularies (owner_user_id, lower(word), part_of_speech)
  WHERE source = 'USER';

CREATE INDEX idx_vocabularies_word_lower ON vocabularies (lower(word));
CREATE INDEX idx_vocabularies_cefr_active ON vocabularies (cefr_level, is_active);
CREATE INDEX idx_vocabularies_pos_active ON vocabularies (part_of_speech, is_active);

CREATE TABLE vocabulary_senses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vocabulary_id UUID NOT NULL REFERENCES vocabularies(id) ON DELETE CASCADE,
  definition_en TEXT NOT NULL,
  meaning_vi TEXT NOT NULL,
  sense_order SMALLINT NOT NULL DEFAULT 1,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT vocabulary_sense_order_positive CHECK (sense_order > 0),
  CONSTRAINT vocabulary_definition_not_blank CHECK (btrim(definition_en) <> ''),
  CONSTRAINT vocabulary_meaning_not_blank CHECK (btrim(meaning_vi) <> ''),
  CONSTRAINT uq_vocabulary_sense_order UNIQUE (vocabulary_id, sense_order),
  CONSTRAINT uq_vocabulary_sense_identity UNIQUE (id, vocabulary_id)
);

CREATE UNIQUE INDEX uq_vocabulary_primary_sense
  ON vocabulary_senses (vocabulary_id)
  WHERE is_primary = TRUE;

CREATE TABLE vocabulary_examples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vocabulary_id UUID NOT NULL REFERENCES vocabularies(id) ON DELETE CASCADE,
  sense_id UUID,
  sentence_en TEXT NOT NULL,
  translation_vi TEXT,
  source TEXT,
  is_ai_generated BOOLEAN NOT NULL DEFAULT FALSE,
  display_order SMALLINT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT vocabulary_example_not_blank CHECK (btrim(sentence_en) <> ''),
  CONSTRAINT vocabulary_example_order_positive CHECK (display_order > 0),
  CONSTRAINT fk_vocabulary_example_sense
    FOREIGN KEY (sense_id, vocabulary_id)
    REFERENCES vocabulary_senses(id, vocabulary_id)
    ON DELETE CASCADE
);

CREATE INDEX idx_vocabulary_examples_vocab ON vocabulary_examples (vocabulary_id, display_order);

CREATE TABLE vocabulary_collocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vocabulary_id UUID NOT NULL REFERENCES vocabularies(id) ON DELETE CASCADE,
  phrase VARCHAR(255) NOT NULL,
  meaning_vi TEXT,
  example_sentence TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT collocation_phrase_not_blank CHECK (btrim(phrase) <> ''),
  CONSTRAINT uq_vocabulary_collocation UNIQUE (vocabulary_id, phrase)
);

CREATE TABLE vocabulary_relations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vocabulary_id UUID NOT NULL REFERENCES vocabularies(id) ON DELETE CASCADE,
  related_vocabulary_id UUID NOT NULL REFERENCES vocabularies(id) ON DELETE CASCADE,
  relation_type vocabulary_relation_type NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT vocabulary_relation_not_self CHECK (vocabulary_id <> related_vocabulary_id),
  CONSTRAINT uq_vocabulary_relation UNIQUE (vocabulary_id, related_vocabulary_id, relation_type)
);

CREATE INDEX idx_vocabulary_relations_related ON vocabulary_relations (related_vocabulary_id, relation_type);

CREATE TABLE vocabulary_topics (
  vocabulary_id UUID NOT NULL REFERENCES vocabularies(id) ON DELETE CASCADE,
  topic_id UUID NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (vocabulary_id, topic_id)
);

CREATE INDEX idx_vocabulary_topics_topic ON vocabulary_topics (topic_id, vocabulary_id);

-- ---------------------------------------------------------------------------
-- 3. LEARNER PROFILE / ONBOARDING
-- ---------------------------------------------------------------------------

CREATE TABLE user_learning_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  current_cefr_level cefr_level,
  target_cefr_level cefr_level,
  ielts_target NUMERIC(2,1),
  daily_vocab_goal SMALLINT NOT NULL DEFAULT 10,
  daily_study_minutes SMALLINT NOT NULL DEFAULT 20,
  reminder_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  reminder_time TIME,
  timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  auto_play_audio BOOLEAN NOT NULL DEFAULT TRUE,
  sound_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  theme theme_mode NOT NULL DEFAULT 'SYSTEM',
  ui_language VARCHAR(10) NOT NULL DEFAULT 'vi',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ielts_target_range CHECK (ielts_target IS NULL OR ielts_target BETWEEN 0 AND 9),
  CONSTRAINT daily_vocab_goal_range CHECK (daily_vocab_goal BETWEEN 1 AND 100),
  CONSTRAINT daily_study_minutes_range CHECK (daily_study_minutes BETWEEN 1 AND 480),
  CONSTRAINT reminder_time_when_enabled CHECK (NOT reminder_enabled OR reminder_time IS NOT NULL)
);

CREATE TABLE user_interested_topics (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topic_id UUID NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, topic_id)
);

CREATE INDEX idx_user_interested_topics_topic ON user_interested_topics (topic_id, user_id);

CREATE TABLE placement_test_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status attempt_status NOT NULL DEFAULT 'IN_PROGRESS',
  total_questions SMALLINT NOT NULL DEFAULT 0,
  correct_answers SMALLINT NOT NULL DEFAULT 0,
  score NUMERIC(5,2),
  suggested_cefr_level cefr_level,
  answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  CONSTRAINT placement_counts_valid CHECK (
    total_questions >= 0 AND correct_answers >= 0 AND correct_answers <= total_questions
  ),
  CONSTRAINT placement_score_range CHECK (score IS NULL OR score BETWEEN 0 AND 100)
);

CREATE INDEX idx_placement_attempts_user_date ON placement_test_attempts (user_id, started_at DESC);

-- ---------------------------------------------------------------------------
-- 4. PERSONAL LEARNING STATE / SRS
-- ---------------------------------------------------------------------------

CREATE TABLE user_vocabularies (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vocabulary_id UUID NOT NULL REFERENCES vocabularies(id) ON DELETE CASCADE,
  status learning_status NOT NULL DEFAULT 'NEW',
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  personal_note TEXT,
  introduced_at TIMESTAMPTZ,
  last_reviewed_at TIMESTAMPTZ,
  next_review_at TIMESTAMPTZ,
  review_count INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  incorrect_count INTEGER NOT NULL DEFAULT 0,
  consecutive_correct INTEGER NOT NULL DEFAULT 0,
  interval_days INTEGER NOT NULL DEFAULT 0,
  ease_factor NUMERIC(4,2) NOT NULL DEFAULT 2.50,
  lapse_count INTEGER NOT NULL DEFAULT 0,
  mastered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, vocabulary_id),
  CONSTRAINT srs_counts_nonnegative CHECK (
    review_count >= 0 AND correct_count >= 0 AND incorrect_count >= 0
    AND consecutive_correct >= 0 AND interval_days >= 0 AND lapse_count >= 0
  ),
  CONSTRAINT srs_counts_consistent CHECK (correct_count + incorrect_count <= review_count),
  CONSTRAINT srs_ease_factor_range CHECK (ease_factor BETWEEN 1.30 AND 5.00),
  CONSTRAINT mastered_timestamp_consistency CHECK (status <> 'MASTERED' OR mastered_at IS NOT NULL)
);

CREATE INDEX idx_user_vocabularies_status ON user_vocabularies (user_id, status);
CREATE INDEX idx_user_vocabularies_due
  ON user_vocabularies (user_id, next_review_at)
  WHERE status IN ('LEARNING', 'REVIEWING');
CREATE INDEX idx_user_vocabularies_favorite
  ON user_vocabularies (user_id, is_favorite)
  WHERE is_favorite = TRUE;

CREATE TABLE decks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  description TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT decks_name_not_blank CHECK (btrim(name) <> ''),
  CONSTRAINT uq_user_deck_name UNIQUE (user_id, name)
);

CREATE INDEX idx_decks_user_active ON decks (user_id, is_archived);

CREATE TABLE deck_vocabularies (
  deck_id UUID NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
  vocabulary_id UUID NOT NULL REFERENCES vocabularies(id) ON DELETE CASCADE,
  added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (deck_id, vocabulary_id)
);

CREATE INDEX idx_deck_vocabularies_vocab ON deck_vocabularies (vocabulary_id, deck_id);

CREATE TABLE learning_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_type session_type NOT NULL,
  status session_status NOT NULL DEFAULT 'IN_PROGRESS',
  source session_source NOT NULL DEFAULT 'TODAY',
  topic_id UUID REFERENCES topics(id) ON DELETE SET NULL,
  deck_id UUID REFERENCES decks(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  total_items SMALLINT NOT NULL DEFAULT 0,
  completed_items SMALLINT NOT NULL DEFAULT 0,
  correct_items SMALLINT NOT NULL DEFAULT 0,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT learning_session_counts_valid CHECK (
    total_items >= 0 AND completed_items >= 0 AND correct_items >= 0
    AND completed_items <= total_items AND correct_items <= completed_items
  ),
  CONSTRAINT learning_session_duration_nonnegative CHECK (duration_seconds >= 0),
  CONSTRAINT learning_session_source_consistency CHECK (
    (source = 'TOPIC' AND topic_id IS NOT NULL AND deck_id IS NULL)
    OR (source = 'DECK' AND deck_id IS NOT NULL AND topic_id IS NULL)
    OR (source IN ('TODAY', 'MANUAL') AND topic_id IS NULL AND deck_id IS NULL)
  )
);

CREATE INDEX idx_learning_sessions_user_date ON learning_sessions (user_id, started_at DESC);
CREATE INDEX idx_learning_sessions_user_status ON learning_sessions (user_id, status);

CREATE TABLE learning_session_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES learning_sessions(id) ON DELETE CASCADE,
  vocabulary_id UUID NOT NULL REFERENCES vocabularies(id) ON DELETE CASCADE,
  item_order SMALLINT NOT NULL,
  completed_at TIMESTAMPTZ,
  was_correct BOOLEAN,
  review_rating review_rating,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT learning_session_item_order_positive CHECK (item_order > 0),
  CONSTRAINT uq_session_item_order UNIQUE (session_id, item_order),
  CONSTRAINT uq_session_vocabulary UNIQUE (session_id, vocabulary_id)
);

CREATE TABLE review_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vocabulary_id UUID NOT NULL REFERENCES vocabularies(id) ON DELETE CASCADE,
  session_id UUID REFERENCES learning_sessions(id) ON DELETE SET NULL,
  rating review_rating NOT NULL,
  previous_status learning_status NOT NULL,
  new_status learning_status NOT NULL,
  previous_interval_days INTEGER NOT NULL,
  new_interval_days INTEGER NOT NULL,
  previous_ease_factor NUMERIC(4,2) NOT NULL,
  new_ease_factor NUMERIC(4,2) NOT NULL,
  previous_next_review_at TIMESTAMPTZ,
  new_next_review_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT review_intervals_nonnegative CHECK (previous_interval_days >= 0 AND new_interval_days >= 0),
  CONSTRAINT review_ease_factors_valid CHECK (
    previous_ease_factor BETWEEN 1.30 AND 5.00 AND new_ease_factor BETWEEN 1.30 AND 5.00
  )
);

CREATE INDEX idx_review_logs_user_date ON review_logs (user_id, reviewed_at DESC);
CREATE INDEX idx_review_logs_user_vocab_date ON review_logs (user_id, vocabulary_id, reviewed_at DESC);

-- ---------------------------------------------------------------------------
-- 5. QUIZ / WRITING PRACTICE
-- ---------------------------------------------------------------------------

CREATE TABLE quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quiz_type quiz_type NOT NULL DEFAULT 'PRACTICE',
  status attempt_status NOT NULL DEFAULT 'IN_PROGRESS',
  topic_id UUID REFERENCES topics(id) ON DELETE SET NULL,
  deck_id UUID REFERENCES decks(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  total_questions SMALLINT NOT NULL DEFAULT 0,
  correct_answers SMALLINT NOT NULL DEFAULT 0,
  score NUMERIC(5,2),
  CONSTRAINT quiz_attempt_counts_valid CHECK (
    total_questions >= 0 AND correct_answers >= 0 AND correct_answers <= total_questions
  ),
  CONSTRAINT quiz_attempt_score_range CHECK (score IS NULL OR score BETWEEN 0 AND 100)
);

CREATE INDEX idx_quiz_attempts_user_date ON quiz_attempts (user_id, started_at DESC);

CREATE TABLE quiz_attempt_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_attempt_id UUID NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  vocabulary_id UUID REFERENCES vocabularies(id) ON DELETE SET NULL,
  question_type question_type NOT NULL,
  question TEXT NOT NULL,
  options JSONB,
  user_answer TEXT,
  correct_answer TEXT NOT NULL,
  explanation TEXT,
  is_correct BOOLEAN,
  item_order SMALLINT NOT NULL,
  answered_at TIMESTAMPTZ,
  CONSTRAINT quiz_question_not_blank CHECK (btrim(question) <> ''),
  CONSTRAINT quiz_correct_answer_not_blank CHECK (btrim(correct_answer) <> ''),
  CONSTRAINT quiz_item_order_positive CHECK (item_order > 0),
  CONSTRAINT uq_quiz_item_order UNIQUE (quiz_attempt_id, item_order)
);

CREATE INDEX idx_quiz_attempt_items_vocab ON quiz_attempt_items (vocabulary_id, is_correct);

CREATE TABLE writing_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vocabulary_id UUID NOT NULL REFERENCES vocabularies(id) ON DELETE CASCADE,
  sentence TEXT NOT NULL,
  evaluation_status writing_evaluation_status NOT NULL DEFAULT 'PENDING',
  grammar_score SMALLINT,
  word_usage_score SMALLINT,
  naturalness_score SMALLINT,
  context_score SMALLINT,
  feedback JSONB,
  corrected_sentence TEXT,
  is_saved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  evaluated_at TIMESTAMPTZ,
  CONSTRAINT writing_sentence_not_blank CHECK (btrim(sentence) <> ''),
  CONSTRAINT writing_scores_range CHECK (
    (grammar_score IS NULL OR grammar_score BETWEEN 0 AND 5)
    AND (word_usage_score IS NULL OR word_usage_score BETWEEN 0 AND 5)
    AND (naturalness_score IS NULL OR naturalness_score BETWEEN 0 AND 5)
    AND (context_score IS NULL OR context_score BETWEEN 0 AND 5)
  )
);

CREATE INDEX idx_writing_attempts_user_date ON writing_attempts (user_id, created_at DESC);
CREATE INDEX idx_writing_attempts_user_vocab ON writing_attempts (user_id, vocabulary_id);

-- ---------------------------------------------------------------------------
-- 6. GAMIFICATION / LEADERBOARD
-- ---------------------------------------------------------------------------

CREATE TABLE xp_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  source_type xp_source_type NOT NULL,
  source_reference UUID,
  event_key VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT xp_amount_nonzero CHECK (amount <> 0),
  CONSTRAINT uq_xp_event_key UNIQUE (event_key)
);

CREATE INDEX idx_xp_transactions_user_date ON xp_transactions (user_id, created_at DESC);
CREATE INDEX idx_xp_transactions_date ON xp_transactions (created_at DESC);

CREATE TABLE achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(80) NOT NULL,
  name VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  icon_url TEXT,
  condition_type achievement_condition_type NOT NULL,
  condition_value NUMERIC(12,2) NOT NULL,
  xp_reward INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_achievements_code UNIQUE (code),
  CONSTRAINT achievement_condition_positive CHECK (condition_value > 0),
  CONSTRAINT achievement_xp_nonnegative CHECK (xp_reward >= 0)
);

CREATE TABLE user_achievements (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, achievement_id)
);

CREATE INDEX idx_user_achievements_date ON user_achievements (user_id, unlocked_at DESC);

-- Derived per-day cache for heatmaps/streak/dashboard. Event tables remain the source of truth.
CREATE TABLE user_daily_stats (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_date DATE NOT NULL,
  words_learned INTEGER NOT NULL DEFAULT 0,
  words_mastered INTEGER NOT NULL DEFAULT 0,
  reviews_completed INTEGER NOT NULL DEFAULT 0,
  correct_reviews INTEGER NOT NULL DEFAULT 0,
  quizzes_completed INTEGER NOT NULL DEFAULT 0,
  study_seconds INTEGER NOT NULL DEFAULT 0,
  xp_earned INTEGER NOT NULL DEFAULT 0,
  daily_goal_completed BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, activity_date),
  CONSTRAINT daily_stats_nonnegative CHECK (
    words_learned >= 0 AND words_mastered >= 0 AND reviews_completed >= 0
    AND correct_reviews >= 0 AND quizzes_completed >= 0 AND study_seconds >= 0
  ),
  CONSTRAINT daily_review_counts_valid CHECK (correct_reviews <= reviews_completed)
);

CREATE INDEX idx_user_daily_stats_date ON user_daily_stats (activity_date DESC, user_id);

-- ---------------------------------------------------------------------------
-- 7. NOTIFICATIONS / ADMIN AUDIT
-- ---------------------------------------------------------------------------

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  action_url TEXT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT notification_title_not_blank CHECK (btrim(title) <> ''),
  CONSTRAINT notification_message_not_blank CHECK (btrim(message) <> '')
);

CREATE INDEX idx_notifications_user_unread
  ON notifications (user_id, created_at DESC)
  WHERE read_at IS NULL;

CREATE TABLE admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id UUID,
  old_data JSONB,
  new_data JSONB,
  ip_address INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT audit_action_not_blank CHECK (btrim(action) <> ''),
  CONSTRAINT audit_entity_type_not_blank CHECK (btrim(entity_type) <> '')
);

CREATE INDEX idx_admin_audit_logs_admin_date ON admin_audit_logs (admin_id, created_at DESC);
CREATE INDEX idx_admin_audit_logs_entity ON admin_audit_logs (entity_type, entity_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- 8. VIEWS FOR PROGRESS / LEADERBOARD
-- ---------------------------------------------------------------------------

CREATE VIEW v_user_learning_stats AS
SELECT
  u.id AS user_id,
  COUNT(uv.vocabulary_id) FILTER (
    WHERE uv.status IN ('LEARNING', 'REVIEWING', 'MASTERED')
  )::BIGINT AS total_learned,
  COUNT(uv.vocabulary_id) FILTER (WHERE uv.status = 'NEW')::BIGINT AS new_count,
  COUNT(uv.vocabulary_id) FILTER (WHERE uv.status = 'LEARNING')::BIGINT AS learning_count,
  COUNT(uv.vocabulary_id) FILTER (WHERE uv.status = 'REVIEWING')::BIGINT AS reviewing_count,
  COUNT(uv.vocabulary_id) FILTER (WHERE uv.status = 'MASTERED')::BIGINT AS mastered_count,
  COALESCE(SUM(uv.correct_count), 0)::BIGINT AS review_correct,
  COALESCE(SUM(uv.incorrect_count), 0)::BIGINT AS review_incorrect
FROM users u
LEFT JOIN user_vocabularies uv ON uv.user_id = u.id
WHERE u.role = 'LEARNER'
GROUP BY u.id;

CREATE VIEW v_leaderboard_all_time AS
SELECT
  u.id AS user_id,
  u.display_name,
  u.avatar_url,
  s.total_learned,
  s.mastered_count,
  COALESCE(x.total_xp, 0)::BIGINT AS total_xp
FROM users u
JOIN v_user_learning_stats s ON s.user_id = u.id
LEFT JOIN (
  SELECT user_id, SUM(amount)::BIGINT AS total_xp
  FROM xp_transactions
  GROUP BY user_id
) x ON x.user_id = u.id
WHERE u.role = 'LEARNER'
  AND u.status = 'ACTIVE'
  AND u.leaderboard_visible = TRUE;

-- Weekly/monthly leaderboard should use xp_transactions with a requested date
-- window rather than storing rank on users. Example weekly query:
--
-- SELECT
--   u.id,
--   u.display_name,
--   COALESCE(SUM(x.amount), 0) AS weekly_xp,
--   DENSE_RANK() OVER (ORDER BY COALESCE(SUM(x.amount), 0) DESC) AS rank
-- FROM users u
-- LEFT JOIN xp_transactions x
--   ON x.user_id = u.id
--  AND x.created_at >= :week_start
--  AND x.created_at <  :week_end
-- WHERE u.role = 'LEARNER'
--   AND u.status = 'ACTIVE'
--   AND u.leaderboard_visible = TRUE
-- GROUP BY u.id, u.display_name;

-- ---------------------------------------------------------------------------
-- 9. CORE QUERY EXAMPLES
-- ---------------------------------------------------------------------------

-- Vocabulary due for review now:
-- SELECT v.*, uv.status, uv.next_review_at
-- FROM user_vocabularies uv
-- JOIN vocabularies v ON v.id = uv.vocabulary_id
-- WHERE uv.user_id = :user_id
--   AND uv.status IN ('LEARNING', 'REVIEWING')
--   AND uv.next_review_at <= now()
--   AND v.is_active = TRUE
-- ORDER BY uv.next_review_at ASC;

-- Vocabulary discovery by topic + level + learning status:
-- SELECT DISTINCT v.*, uv.status
-- FROM vocabularies v
-- JOIN vocabulary_topics vt ON vt.vocabulary_id = v.id
-- LEFT JOIN user_vocabularies uv
--   ON uv.vocabulary_id = v.id AND uv.user_id = :user_id
-- WHERE vt.topic_id = :topic_id
--   AND v.cefr_level = :cefr_level
--   AND v.is_active = TRUE
--   AND COALESCE(uv.status::text, 'UNSEEN') = :learning_status;

COMMIT;
