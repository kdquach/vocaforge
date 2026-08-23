import type {
  CefrLevel,
  LearningStatus,
  PartOfSpeech,
  Prisma,
  SessionSource,
  SessionStatus,
  SessionType,
  VocabularySource,
} from "@/generated/prisma/client";

export const DAILY_LEARNING_SESSION_PATH = "/learning/session";
export const DAILY_LEARNING_EMPTY_PARAM = "daily";
export const DAILY_LEARNING_EMPTY_VALUE = "empty";

export const DAILY_LEARNING_SESSION_TYPE: SessionType = "LEARN";
export const DAILY_LEARNING_SESSION_SOURCE: SessionSource = "TODAY";
export const DAILY_LEARNING_IN_PROGRESS_STATUS: SessionStatus = "IN_PROGRESS";
export const DAILY_LEARNING_COMPLETED_STATUS: SessionStatus = "COMPLETED";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const CEFR_ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
const NULL_CEFR_DISTANCE = 99;

const PART_OF_SPEECH_LABELS: Record<PartOfSpeech, string> = {
  NOUN: "Danh từ",
  VERB: "Động từ",
  ADJECTIVE: "Tính từ",
  ADVERB: "Trạng từ",
  PRONOUN: "Đại từ",
  PREPOSITION: "Giới từ",
  CONJUNCTION: "Liên từ",
  DETERMINER: "Từ hạn định",
  INTERJECTION: "Thán từ",
  PHRASE: "Cụm từ",
  OTHER: "Khác",
};

export type DailyLearningTopic = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
};

export type DailyLearningSenseRow = {
  id: string;
  definitionEn: string;
  meaningVi: string;
  senseOrder: number;
  isPrimary: boolean;
};

export type DailyLearningExampleRow = {
  id: string;
  sentenceEn: string;
  translationVi: string | null;
  displayOrder: number;
};

export type DailyLearningCandidateRow = {
  userId: string;
  vocabularyId: string;
  status: LearningStatus;
  createdAt: Date;
  vocabulary: {
    id: string;
    word: string;
    ipa: string | null;
    audioUrl: string | null;
    partOfSpeech: PartOfSpeech;
    cefrLevel: CefrLevel | null;
    isActive: boolean;
    source: VocabularySource;
    senses: DailyLearningSenseRow[];
    examples: DailyLearningExampleRow[];
    vocabularyTopics: {
      topic: DailyLearningTopic;
    }[];
  };
};

export type LearningSessionItemRow = {
  id: string;
  vocabularyId: string;
  itemOrder: number;
  completedAt: Date | null;
  vocabulary: DailyLearningCandidateRow["vocabulary"];
};

export type LearningSessionViewRow = {
  id: string;
  userId: string;
  sessionType: SessionType;
  status: SessionStatus;
  source: SessionSource;
  startedAt: Date;
  completedAt: Date | null;
  totalItems: number;
  completedItems: number;
  items: LearningSessionItemRow[];
};

export type DailyLearningVocabularyItem = {
  id: string;
  vocabularyId: string;
  itemOrder: number;
  completedAt: Date | null;
  word: string;
  ipa: string | null;
  audioUrl: string | null;
  partOfSpeechLabel: string;
  cefrLevel: CefrLevel | null;
  primaryMeaningVi: string;
  primaryDefinitionEn: string | null;
  examples: DailyLearningExampleRow[];
  topics: Omit<DailyLearningTopic, "isActive">[];
};

export type LearningSessionView = {
  id: string;
  status: SessionStatus;
  startedAt: Date;
  completedAt: Date | null;
  totalItemCount: number;
  completedItemCount: number;
  currentItem: DailyLearningVocabularyItem | null;
  remainingItemCount: number;
};

export type LearningItemCompletionPlan =
  | {
      status: "not-found";
    }
  | {
      status: "already-completed" | "completed";
      itemCompletedAt: Date;
      completedItemCount: number;
      isSessionComplete: boolean;
    };

export type UserVocabularyTransitionInput = {
  status: LearningStatus;
  introducedAt: Date | null;
};

export const dailyLearningVocabularySelect = {
  id: true,
  word: true,
  ipa: true,
  audioUrl: true,
  partOfSpeech: true,
  cefrLevel: true,
  isActive: true,
  source: true,
  senses: {
    orderBy: [{ isPrimary: "desc" }, { senseOrder: "asc" }],
    select: {
      id: true,
      definitionEn: true,
      meaningVi: true,
      senseOrder: true,
      isPrimary: true,
    },
  },
  examples: {
    orderBy: [{ displayOrder: "asc" }],
    select: {
      id: true,
      sentenceEn: true,
      translationVi: true,
      displayOrder: true,
    },
  },
  vocabularyTopics: {
    where: { topic: { isActive: true } },
    select: {
      topic: {
        select: {
          id: true,
          name: true,
          slug: true,
          isActive: true,
        },
      },
    },
  },
} satisfies Prisma.VocabularySelect;

export const dailyLearningCandidateSelect = {
  userId: true,
  vocabularyId: true,
  status: true,
  createdAt: true,
  vocabulary: {
    select: dailyLearningVocabularySelect,
  },
} satisfies Prisma.UserVocabularySelect;

export const learningSessionViewSelect = {
  id: true,
  userId: true,
  sessionType: true,
  status: true,
  source: true,
  startedAt: true,
  completedAt: true,
  totalItems: true,
  completedItems: true,
  items: {
    orderBy: [{ itemOrder: "asc" }],
    select: {
      id: true,
      vocabularyId: true,
      itemOrder: true,
      completedAt: true,
      vocabulary: {
        select: dailyLearningVocabularySelect,
      },
    },
  },
} satisfies Prisma.LearningSessionSelect;

export function isValidLearningSessionId(value: string) {
  return UUID_PATTERN.test(value);
}

export function buildDailyLearningSessionHref(sessionId: string) {
  return `${DAILY_LEARNING_SESSION_PATH}/${sessionId}`;
}

export function buildDailyLearningEmptyHref() {
  return `/learning?${DAILY_LEARNING_EMPTY_PARAM}=${DAILY_LEARNING_EMPTY_VALUE}`;
}

export function buildActiveDailyLearningSessionWhere(
  authenticatedUserId: string,
): Prisma.LearningSessionWhereInput {
  return {
    userId: authenticatedUserId,
    sessionType: DAILY_LEARNING_SESSION_TYPE,
    source: DAILY_LEARNING_SESSION_SOURCE,
    status: DAILY_LEARNING_IN_PROGRESS_STATUS,
  };
}

export function buildEligibleDailyLearningVocabularyWhere(
  authenticatedUserId: string,
): Prisma.UserVocabularyWhereInput {
  return {
    userId: authenticatedUserId,
    status: "NEW",
    vocabulary: {
      isActive: true,
      source: "SYSTEM",
    },
  };
}

export function buildLearningSessionViewWhere({
  authenticatedUserId,
  sessionId,
}: {
  authenticatedUserId: string;
  sessionId: string;
}): Prisma.LearningSessionWhereInput {
  return {
    id: sessionId,
    userId: authenticatedUserId,
    sessionType: DAILY_LEARNING_SESSION_TYPE,
    source: DAILY_LEARNING_SESSION_SOURCE,
  };
}

export function validateLearningItemCompletionInput(input: {
  sessionId?: unknown;
  itemId?: unknown;
}) {
  if (
    typeof input.sessionId !== "string" ||
    !isValidLearningSessionId(input.sessionId) ||
    typeof input.itemId !== "string" ||
    !isValidLearningSessionId(input.itemId)
  ) {
    return { success: false } as const;
  }

  return {
    success: true,
    data: {
      sessionId: input.sessionId,
      itemId: input.itemId,
    },
  } as const;
}

export function filterEligibleDailyLearningCandidates({
  rows,
  authenticatedUserId,
}: {
  rows: readonly DailyLearningCandidateRow[];
  authenticatedUserId: string;
}) {
  const seenVocabularyIds = new Set<string>();
  const eligible: DailyLearningCandidateRow[] = [];

  for (const row of rows) {
    if (
      row.userId !== authenticatedUserId ||
      row.status !== "NEW" ||
      !row.vocabulary.isActive ||
      row.vocabulary.source !== "SYSTEM" ||
      seenVocabularyIds.has(row.vocabularyId)
    ) {
      continue;
    }

    seenVocabularyIds.add(row.vocabularyId);
    eligible.push(row);
  }

  return eligible;
}

export function hasActiveInterestedTopicMatch({
  candidate,
  interestedTopicIds,
}: {
  candidate: DailyLearningCandidateRow;
  interestedTopicIds: ReadonlySet<string>;
}) {
  if (interestedTopicIds.size === 0) {
    return false;
  }

  return candidate.vocabulary.vocabularyTopics.some(
    ({ topic }) => topic.isActive && interestedTopicIds.has(topic.id),
  );
}

export function getCefrPriority({
  candidateCefrLevel,
  currentCefrLevel,
}: {
  candidateCefrLevel: CefrLevel | null;
  currentCefrLevel: CefrLevel | null;
}) {
  const candidateIndex = candidateCefrLevel
    ? CEFR_ORDER.indexOf(candidateCefrLevel)
    : -1;
  const currentIndex = currentCefrLevel
    ? CEFR_ORDER.indexOf(currentCefrLevel)
    : -1;

  if (candidateIndex < 0) {
    return {
      isKnown: false,
      distance: NULL_CEFR_DISTANCE,
      levelRank: NULL_CEFR_DISTANCE,
    };
  }

  if (currentIndex < 0) {
    return {
      isKnown: true,
      distance: 0,
      levelRank: candidateIndex,
    };
  }

  return {
    isKnown: true,
    distance: Math.abs(candidateIndex - currentIndex),
    levelRank: candidateIndex,
  };
}

export function rankDailyLearningCandidates({
  rows,
  authenticatedUserId,
  interestedTopicIds,
  currentCefrLevel,
}: {
  rows: readonly DailyLearningCandidateRow[];
  authenticatedUserId: string;
  interestedTopicIds: readonly string[];
  currentCefrLevel: CefrLevel | null;
}) {
  const interestedTopicIdSet = new Set(interestedTopicIds);

  return filterEligibleDailyLearningCandidates({
    rows,
    authenticatedUserId,
  }).sort((left, right) => {
    const leftTopicMatch = hasActiveInterestedTopicMatch({
      candidate: left,
      interestedTopicIds: interestedTopicIdSet,
    });
    const rightTopicMatch = hasActiveInterestedTopicMatch({
      candidate: right,
      interestedTopicIds: interestedTopicIdSet,
    });

    if (leftTopicMatch !== rightTopicMatch) {
      return leftTopicMatch ? -1 : 1;
    }

    const leftCefr = getCefrPriority({
      candidateCefrLevel: left.vocabulary.cefrLevel,
      currentCefrLevel,
    });
    const rightCefr = getCefrPriority({
      candidateCefrLevel: right.vocabulary.cefrLevel,
      currentCefrLevel,
    });

    if (leftCefr.isKnown !== rightCefr.isKnown) {
      return leftCefr.isKnown ? -1 : 1;
    }

    if (leftCefr.distance !== rightCefr.distance) {
      return leftCefr.distance - rightCefr.distance;
    }

    if (leftCefr.levelRank !== rightCefr.levelRank) {
      return leftCefr.levelRank - rightCefr.levelRank;
    }

    const createdAtDelta =
      left.createdAt.getTime() - right.createdAt.getTime();

    if (createdAtDelta !== 0) {
      return createdAtDelta;
    }

    const wordDelta = left.vocabulary.word.localeCompare(
      right.vocabulary.word,
      "en",
    );

    if (wordDelta !== 0) {
      return wordDelta;
    }

    return left.vocabulary.id.localeCompare(right.vocabulary.id, "en");
  });
}

export function selectDailyLearningCandidates({
  rows,
  authenticatedUserId,
  interestedTopicIds,
  currentCefrLevel,
  dailyVocabGoal,
}: {
  rows: readonly DailyLearningCandidateRow[];
  authenticatedUserId: string;
  interestedTopicIds: readonly string[];
  currentCefrLevel: CefrLevel | null;
  dailyVocabGoal: number;
}) {
  const safeGoal = Math.max(0, Math.floor(dailyVocabGoal));

  return rankDailyLearningCandidates({
    rows,
    authenticatedUserId,
    interestedTopicIds,
    currentCefrLevel,
  }).slice(0, safeGoal);
}

export function resolveDailyLearningStartPlan({
  activeSessionId,
  selectedCandidateCount,
}: {
  activeSessionId: string | null;
  selectedCandidateCount: number;
}) {
  if (activeSessionId) {
    return { type: "resume", sessionId: activeSessionId } as const;
  }

  if (selectedCandidateCount <= 0) {
    return { type: "empty" } as const;
  }

  return { type: "create" } as const;
}

export function buildDailyLearningSessionCreateData({
  authenticatedUserId,
  selectedCandidates,
}: {
  authenticatedUserId: string;
  selectedCandidates: readonly DailyLearningCandidateRow[];
}): Prisma.LearningSessionCreateInput {
  return {
    user: {
      connect: {
        id: authenticatedUserId,
      },
    },
    sessionType: DAILY_LEARNING_SESSION_TYPE,
    source: DAILY_LEARNING_SESSION_SOURCE,
    totalItems: selectedCandidates.length,
    completedItems: 0,
    items: {
      create: selectedCandidates.map((candidate, index) => ({
        vocabulary: {
          connect: {
            id: candidate.vocabularyId,
          },
        },
        itemOrder: index + 1,
      })),
    },
  };
}

export function selectDailyLearningDisplaySense(
  senses: readonly DailyLearningSenseRow[],
) {
  return (
    senses.find((sense) => sense.isPrimary) ??
    [...senses].sort((left, right) => left.senseOrder - right.senseOrder)[0] ??
    null
  );
}

export function mapLearningVocabularyItem(
  row: LearningSessionItemRow,
): DailyLearningVocabularyItem {
  const sense = selectDailyLearningDisplaySense(row.vocabulary.senses);
  const topicsById = new Map<string, Omit<DailyLearningTopic, "isActive">>();

  for (const relation of row.vocabulary.vocabularyTopics) {
    if (relation.topic.isActive) {
      topicsById.set(relation.topic.id, {
        id: relation.topic.id,
        name: relation.topic.name,
        slug: relation.topic.slug,
      });
    }
  }

  return {
    id: row.id,
    vocabularyId: row.vocabularyId,
    itemOrder: row.itemOrder,
    completedAt: row.completedAt,
    word: row.vocabulary.word,
    ipa: row.vocabulary.ipa,
    audioUrl: row.vocabulary.audioUrl,
    partOfSpeechLabel: PART_OF_SPEECH_LABELS[row.vocabulary.partOfSpeech],
    cefrLevel: row.vocabulary.cefrLevel,
    primaryMeaningVi: sense?.meaningVi.trim() ?? "",
    primaryDefinitionEn: sense?.definitionEn.trim() || null,
    examples: row.vocabulary.examples,
    topics: [...topicsById.values()].sort((left, right) =>
      left.name.localeCompare(right.name, "vi"),
    ),
  };
}

export function getCurrentLearningSessionItem(
  items: readonly LearningSessionItemRow[],
) {
  return (
    [...items]
      .sort((left, right) => left.itemOrder - right.itemOrder)
      .find((item) => !item.completedAt) ?? null
  );
}

export function mapLearningSessionView(
  row: LearningSessionViewRow,
): LearningSessionView {
  const completedItemCount = row.items.filter((item) => item.completedAt).length;
  const currentItem = getCurrentLearningSessionItem(row.items);
  const totalItemCount = row.items.length || row.totalItems;

  return {
    id: row.id,
    status: row.status,
    startedAt: row.startedAt,
    completedAt: row.completedAt,
    totalItemCount,
    completedItemCount,
    currentItem: currentItem ? mapLearningVocabularyItem(currentItem) : null,
    remainingItemCount: Math.max(0, totalItemCount - completedItemCount),
  };
}

export function buildLearningItemCompletionPlan({
  items,
  itemId,
  now,
}: {
  items: readonly Pick<LearningSessionItemRow, "id" | "completedAt">[];
  itemId: string;
  now: Date;
}): LearningItemCompletionPlan {
  const targetItem = items.find((item) => item.id === itemId);

  if (!targetItem) {
    return { status: "not-found" };
  }

  const itemCompletedAt = targetItem.completedAt ?? now;
  const completedItemCount = items.filter((item) =>
    item.id === itemId ? true : Boolean(item.completedAt),
  ).length;
  const isSessionComplete = completedItemCount >= items.length;

  return {
    status: targetItem.completedAt ? "already-completed" : "completed",
    itemCompletedAt,
    completedItemCount,
    isSessionComplete,
  };
}

export function buildUserVocabularyLearningTransitionData({
  userVocabulary,
  now,
}: {
  userVocabulary: UserVocabularyTransitionInput | null;
  now: Date;
}) {
  if (!userVocabulary || userVocabulary.status !== "NEW") {
    return null;
  }

  return {
    status: "LEARNING" as const,
    ...(userVocabulary.introducedAt ? {} : { introducedAt: now }),
  };
}

export function buildLearningSessionProgressUpdateData({
  completedItemCount,
  isSessionComplete,
  now,
}: {
  completedItemCount: number;
  isSessionComplete: boolean;
  now: Date;
}) {
  return {
    completedItems: completedItemCount,
    ...(isSessionComplete
      ? {
          status: DAILY_LEARNING_COMPLETED_STATUS,
          completedAt: now,
        }
      : {}),
  };
}
