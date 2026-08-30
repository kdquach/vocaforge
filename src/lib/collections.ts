import type {
  CefrLevel,
  CollectionKind,
  CollectionSource,
  CollectionVisibility,
  LearningStatus,
  PartOfSpeech,
  Prisma,
  UserCollectionStatus,
} from "@/generated/prisma/client";

export const COLLECTIONS_PATH = "/collections";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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

const LEARNING_STATUS_LABELS: Record<LearningStatus, string> = {
  NEW: "Mới thêm",
  LEARNING: "Đang học",
  REVIEWING: "Đang ôn tập",
  MASTERED: "Đã thành thạo",
};

const USER_COLLECTION_STATUS_LABELS: Record<UserCollectionStatus, string> = {
  SAVED: "Đã lưu",
  ACTIVE: "Đang học",
  COMPLETED: "Đã hoàn thành",
};

export type CollectionQueryNow = Date;

export type PublicCollectionRow = {
  id: string;
  title: string;
  slug: string | null;
  description: string | null;
  source: CollectionSource;
  visibility: CollectionVisibility;
  kind: CollectionKind;
  targetCefrLevel: CefrLevel | null;
  isActive: boolean;
  publishedAt: Date | null;
  _count: {
    collectionVocabularies: number;
  };
};

export type PublicCollectionCard = {
  id: string;
  title: string;
  slug: string;
  href: string;
  description: string;
  sourceLabel: string;
  kind: CollectionKind;
  kindLabel: string;
  targetCefrLevel: CefrLevel | null;
  vocabularyCount: number;
};

export type CollectionDetailVocabularyRow = {
  position: number;
  vocabulary: {
    id: string;
    word: string;
    ipa: string | null;
    audioUrl: string | null;
    partOfSpeech: PartOfSpeech;
    cefrLevel: CefrLevel | null;
    senses: {
      id: string;
      definitionEn: string;
      meaningVi: string;
      senseOrder: number;
      isPrimary: boolean;
    }[];
    vocabularyTopics: {
      topic: {
        id: string;
        name: string;
        slug: string;
        isActive: boolean;
      };
    }[];
  };
};

export type CollectionDetailRow = PublicCollectionRow & {
  collectionVocabularies: CollectionDetailVocabularyRow[];
  userCollections?: {
    userId: string;
    status: UserCollectionStatus;
    joinedAt: Date | null;
    completedAt: Date | null;
  }[];
};

export type CollectionDetailItem = PublicCollectionCard & {
  vocabulary: {
    position: number;
    id: string;
    word: string;
    ipa: string | null;
    audioUrl: string | null;
    partOfSpeech: PartOfSpeech;
    partOfSpeechLabel: string;
    cefrLevel: CefrLevel | null;
    meaningVi: string;
    definitionEn: string | null;
    topics: { id: string; name: string; slug: string }[];
  }[];
  membership: {
    status: UserCollectionStatus;
    statusLabel: string;
    joinedAt: Date | null;
    completedAt: Date | null;
  } | null;
  progress: CollectionProgress | null;
};

export type CollectionProgress = {
  totalWords: number;
  wordsWithState: number;
  new: number;
  learning: number;
  reviewing: number;
  mastered: number;
  learned: number;
  learnedPercent: number;
  masteredPercent: number;
};

export type UserVocabularyProgressRow = {
  vocabularyId: string;
  status: LearningStatus;
};

export type CollectionMembershipInput = {
  collectionId?: unknown;
  slug?: unknown;
};

export type CollectionMembershipValidationResult =
  | { success: true; data: { collectionId: string; slug: string } }
  | { success: false; message: string };

export type ExistingUserCollectionRecord = {
  status: UserCollectionStatus;
  joinedAt: Date | null;
  completedAt: Date | null;
};

export type UserCollectionMutationPlan =
  | {
      action: "create";
      data: {
        userId: string;
        collectionId: string;
        status: UserCollectionStatus;
        joinedAt?: Date;
      };
    }
  | {
      action: "update";
      where: {
        userId_collectionId: {
          userId: string;
          collectionId: string;
        };
      };
      data: {
        status: UserCollectionStatus;
        joinedAt?: Date;
      };
    }
  | { action: "unchanged"; reason: "already-desired" | "preserve-active" | "preserve-completed" };

export const publicCollectionSelect = {
  id: true,
  title: true,
  slug: true,
  description: true,
  source: true,
  visibility: true,
  kind: true,
  targetCefrLevel: true,
  isActive: true,
  publishedAt: true,
  _count: {
    select: {
      collectionVocabularies: true,
    },
  },
} satisfies Prisma.CollectionSelect;

export const collectionDetailSelect = {
  ...publicCollectionSelect,
  collectionVocabularies: {
    orderBy: [{ position: "asc" }, { vocabularyId: "asc" }],
    select: {
      position: true,
      vocabulary: {
        select: {
          id: true,
          word: true,
          ipa: true,
          audioUrl: true,
          partOfSpeech: true,
          cefrLevel: true,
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
        },
      },
    },
  },
} satisfies Prisma.CollectionSelect;

export function isValidCollectionSlug(value: string) {
  return SLUG_PATTERN.test(value) && value.length <= 160;
}

export function buildCollectionHref(slug: string): `/${string}` {
  return `${COLLECTIONS_PATH}/${slug}`;
}

export function buildPublicOfficialCollectionsWhere(
  now: CollectionQueryNow,
): Prisma.CollectionWhereInput {
  return {
    source: "SYSTEM",
    visibility: "PUBLIC",
    isActive: true,
    ownerUserId: null,
    slug: { not: null },
    publishedAt: { lte: now },
  };
}

export function buildPublicOfficialCollectionDetailWhere({
  slug,
  now,
}: {
  slug: string;
  now: CollectionQueryNow;
}): Prisma.CollectionWhereInput {
  return {
    ...buildPublicOfficialCollectionsWhere(now),
    slug,
  };
}

export function mapPublicCollectionCard(
  row: PublicCollectionRow,
): PublicCollectionCard | null {
  if (!row.slug) {
    return null;
  }

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    href: buildCollectionHref(row.slug),
    description: row.description?.trim() || "Bộ sưu tập từ vựng chính thức của VocaForge.",
    sourceLabel: "Chính thức",
    kind: row.kind,
    kindLabel: getCollectionKindLabel(row.kind),
    targetCefrLevel: row.targetCefrLevel,
    vocabularyCount: row._count.collectionVocabularies,
  };
}

export function mapPublicCollectionCards(rows: readonly PublicCollectionRow[]) {
  return rows
    .map(mapPublicCollectionCard)
    .filter((item): item is PublicCollectionCard => Boolean(item));
}

export function selectCollectionDisplaySense(
  senses: CollectionDetailVocabularyRow["vocabulary"]["senses"],
) {
  return (
    senses.find((sense) => sense.isPrimary) ??
    [...senses].sort((left, right) => left.senseOrder - right.senseOrder)[0] ??
    null
  );
}

export function deriveCollectionProgress({
  vocabularyIds,
  userVocabularies,
}: {
  vocabularyIds: readonly string[];
  userVocabularies: readonly UserVocabularyProgressRow[];
}): CollectionProgress {
  const uniqueVocabularyIds = [...new Set(vocabularyIds)];
  const collectionVocabularyIds = new Set(uniqueVocabularyIds);
  const statusByVocabularyId = new Map<string, LearningStatus>();

  for (const row of userVocabularies) {
    if (collectionVocabularyIds.has(row.vocabularyId)) {
      statusByVocabularyId.set(row.vocabularyId, row.status);
    }
  }

  let newCount = 0;
  let learning = 0;
  let reviewing = 0;
  let mastered = 0;

  for (const status of statusByVocabularyId.values()) {
    if (status === "NEW") newCount += 1;
    if (status === "LEARNING") learning += 1;
    if (status === "REVIEWING") reviewing += 1;
    if (status === "MASTERED") mastered += 1;
  }

  const totalWords = uniqueVocabularyIds.length;
  const learned = learning + reviewing + mastered;

  return {
    totalWords,
    wordsWithState: statusByVocabularyId.size,
    new: newCount,
    learning,
    reviewing,
    mastered,
    learned,
    learnedPercent: totalWords > 0 ? Math.round((learned / totalWords) * 100) : 0,
    masteredPercent: totalWords > 0 ? Math.round((mastered / totalWords) * 100) : 0,
  };
}

export function mapCollectionDetailItem({
  row,
  authenticatedUserId,
  userVocabularies = [],
}: {
  row: CollectionDetailRow;
  authenticatedUserId: string | null;
  userVocabularies?: readonly UserVocabularyProgressRow[];
}): CollectionDetailItem | null {
  const card = mapPublicCollectionCard(row);
  if (!card) {
    return null;
  }

  const membership =
    authenticatedUserId && row.userCollections
      ? row.userCollections.find(
          (userCollection) => userCollection.userId === authenticatedUserId,
        ) ?? null
      : null;

  const vocabulary = row.collectionVocabularies.map((entry) => {
    const displaySense = selectCollectionDisplaySense(entry.vocabulary.senses);
    const topicsById = new Map<string, { id: string; name: string; slug: string }>();

    for (const relation of entry.vocabulary.vocabularyTopics) {
      if (relation.topic.isActive) {
        topicsById.set(relation.topic.id, {
          id: relation.topic.id,
          name: relation.topic.name,
          slug: relation.topic.slug,
        });
      }
    }

    return {
      position: entry.position,
      id: entry.vocabulary.id,
      word: entry.vocabulary.word,
      ipa: entry.vocabulary.ipa,
      audioUrl: entry.vocabulary.audioUrl,
      partOfSpeech: entry.vocabulary.partOfSpeech,
      partOfSpeechLabel: PART_OF_SPEECH_LABELS[entry.vocabulary.partOfSpeech],
      cefrLevel: entry.vocabulary.cefrLevel,
      meaningVi: displaySense?.meaningVi.trim() ?? "",
      definitionEn: displaySense?.definitionEn.trim() || null,
      topics: [...topicsById.values()].sort((left, right) =>
        left.name.localeCompare(right.name, "vi"),
      ),
    };
  });

  return {
    ...card,
    vocabulary,
    membership: membership
      ? {
          status: membership.status,
          statusLabel: USER_COLLECTION_STATUS_LABELS[membership.status],
          joinedAt: membership.joinedAt,
          completedAt: membership.completedAt,
        }
      : null,
    progress: authenticatedUserId
      ? deriveCollectionProgress({
          vocabularyIds: vocabulary.map((item) => item.id),
          userVocabularies,
        })
      : null,
  };
}

export function validateCollectionMembershipInput(
  input: CollectionMembershipInput,
): CollectionMembershipValidationResult {
  const collectionId = input.collectionId;
  const slug = input.slug;

  if (typeof collectionId !== "string" || !isUuid(collectionId)) {
    return {
      success: false,
      message: "Bộ sưu tập không hợp lệ hoặc không còn khả dụng.",
    };
  }

  if (typeof slug !== "string" || !isValidCollectionSlug(slug)) {
    return {
      success: false,
      message: "Đường dẫn bộ sưu tập không hợp lệ.",
    };
  }

  return { success: true, data: { collectionId, slug } };
}

export function isCollectionJoinable(
  collection: {
    id: string;
    source: CollectionSource;
    visibility: CollectionVisibility;
    isActive: boolean;
    ownerUserId: string | null;
    publishedAt: Date | null;
  } | null,
  now: Date,
) {
  return Boolean(
    collection &&
      collection.source === "SYSTEM" &&
      collection.visibility === "PUBLIC" &&
      collection.isActive &&
      collection.ownerUserId === null &&
      collection.publishedAt &&
      collection.publishedAt <= now,
  );
}

export function buildUserCollectionMutationPlan({
  authenticatedUserId,
  collectionId,
  desiredStatus,
  existing,
  now,
}: {
  authenticatedUserId: string;
  collectionId: string;
  desiredStatus: Extract<UserCollectionStatus, "SAVED" | "ACTIVE">;
  existing: ExistingUserCollectionRecord | null;
  now: Date;
}): UserCollectionMutationPlan {
  if (!existing) {
    return {
      action: "create",
      data: {
        userId: authenticatedUserId,
        collectionId,
        status: desiredStatus,
        ...(desiredStatus === "ACTIVE" ? { joinedAt: now } : {}),
      },
    };
  }

  if (existing.status === "COMPLETED") {
    return { action: "unchanged", reason: "preserve-completed" };
  }

  if (desiredStatus === "SAVED" && existing.status === "ACTIVE") {
    return { action: "unchanged", reason: "preserve-active" };
  }

  if (
    existing.status === desiredStatus &&
    (desiredStatus !== "ACTIVE" || existing.joinedAt)
  ) {
    return { action: "unchanged", reason: "already-desired" };
  }

  return {
    action: "update",
    where: {
      userId_collectionId: {
        userId: authenticatedUserId,
        collectionId,
      },
    },
    data: {
      status: desiredStatus,
      ...(desiredStatus === "ACTIVE" && !existing.joinedAt ? { joinedAt: now } : {}),
    },
  };
}

export function getCollectionKindLabel(kind: CollectionKind) {
  const labels: Record<CollectionKind, string> = {
    GENERAL: "Tổng quát",
    IELTS: "IELTS",
    TOEIC: "TOEIC",
    CEFR: "CEFR",
    TOPIC: "Theo chủ đề",
    CUSTOM: "Tùy chỉnh",
  };

  return labels[kind];
}

export function getLearningStatusLabel(status: LearningStatus) {
  return LEARNING_STATUS_LABELS[status];
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}
