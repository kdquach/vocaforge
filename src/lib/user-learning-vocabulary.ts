import type {
  CefrLevel,
  LearningStatus,
  PartOfSpeech,
  Prisma,
} from "@/generated/prisma/client";

export const LEARNING_LIST_PATH = "/learning";

export type UserLearningVocabularyQueryInput = Record<
  string,
  string | string[] | undefined
>;

export type UserLearningVocabularySenseRow = {
  id: string;
  definitionEn: string;
  meaningVi: string;
  senseOrder: number;
  isPrimary: boolean;
};

export type UserLearningVocabularyTopicOption = {
  id: string;
  name: string;
  slug: string;
};

export type UserLearningVocabularyRow = {
  vocabularyId: string;
  status: LearningStatus;
  createdAt: Date;
  vocabulary: {
    id: string;
    word: string;
    partOfSpeech: PartOfSpeech;
    cefrLevel: CefrLevel | null;
    senses: UserLearningVocabularySenseRow[];
    vocabularyTopics: {
      topic: UserLearningVocabularyTopicOption;
    }[];
  };
};

export type UserLearningVocabularyItem = {
  vocabularyId: string;
  word: string;
  meaningVi: string;
  partOfSpeechLabel: string;
  cefrLevel: CefrLevel | null;
  status: LearningStatus;
  statusLabel: string;
  createdAt: Date;
  topics: UserLearningVocabularyTopicOption[];
};

const LEARNING_STATUS_LABELS: Record<LearningStatus, string> = {
  NEW: "Mới thêm",
  LEARNING: "Đang học",
  REVIEWING: "Đang ôn tập",
  MASTERED: "Đã thành thạo",
};

export const USER_LEARNING_STATUS_FILTERS = [
  "NEW",
  "LEARNING",
  "REVIEWING",
  "MASTERED",
] as const satisfies readonly LearningStatus[];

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

export const userLearningVocabularySelect = {
  vocabularyId: true,
  status: true,
  createdAt: true,
  vocabulary: {
    select: {
      id: true,
      word: true,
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
            },
          },
        },
      },
    },
  },
} satisfies Prisma.UserVocabularySelect;

export function getLearningStatusLabel(status: LearningStatus) {
  return LEARNING_STATUS_LABELS[status];
}

export function isUserLearningStatus(value: string): value is LearningStatus {
  return USER_LEARNING_STATUS_FILTERS.includes(value as LearningStatus);
}

function getFirstQueryValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }

  return value ?? "";
}

export function resolveUserLearningVocabularySearch(
  query: UserLearningVocabularyQueryInput,
) {
  return getFirstQueryValue(query.q)
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 80);
}

export function resolveUserLearningVocabularyStatus(
  query: UserLearningVocabularyQueryInput,
) {
  const requestedStatus = getFirstQueryValue(query.status).trim().toUpperCase();

  return isUserLearningStatus(requestedStatus) ? requestedStatus : null;
}

export function selectUserLearningDisplaySense(
  senses: readonly UserLearningVocabularySenseRow[],
) {
  return (
    senses.find((sense) => sense.isPrimary) ??
    [...senses].sort((left, right) => left.senseOrder - right.senseOrder)[0] ??
    null
  );
}

export function buildUserLearningVocabularyWhere({
  authenticatedUserId,
  searchQuery,
  selectedStatus,
}: {
  authenticatedUserId: string;
  searchQuery: string;
  selectedStatus?: LearningStatus | null;
}): Prisma.UserVocabularyWhereInput {
  const where: Prisma.UserVocabularyWhereInput = {
    userId: authenticatedUserId,
  };

  if (selectedStatus) {
    where.status = selectedStatus;
  }

  if (searchQuery) {
    where.vocabulary = {
      word: {
        contains: searchQuery,
        mode: "insensitive",
      },
    };
  }

  return where;
}

export function buildUserLearningVocabularyHref({
  searchQuery,
  status,
}: {
  searchQuery?: string | null;
  status?: LearningStatus | null;
}) {
  const params = new URLSearchParams();
  const normalizedSearch = getFirstQueryValue(searchQuery ?? undefined)
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 80);

  if (normalizedSearch) {
    params.set("q", normalizedSearch);
  }

  if (status) {
    params.set("status", status);
  }

  const query = params.toString();

  return query ? `${LEARNING_LIST_PATH}?${query}` : LEARNING_LIST_PATH;
}

export function mapUserLearningVocabularyItem(
  row: UserLearningVocabularyRow,
): UserLearningVocabularyItem {
  const sense = selectUserLearningDisplaySense(row.vocabulary.senses);
  const topicsById = new Map<string, UserLearningVocabularyTopicOption>();

  for (const relation of row.vocabulary.vocabularyTopics) {
    topicsById.set(relation.topic.id, relation.topic);
  }

  return {
    vocabularyId: row.vocabularyId,
    word: row.vocabulary.word,
    meaningVi: sense?.meaningVi.trim() ?? "",
    partOfSpeechLabel: PART_OF_SPEECH_LABELS[row.vocabulary.partOfSpeech],
    cefrLevel: row.vocabulary.cefrLevel,
    status: row.status,
    statusLabel: getLearningStatusLabel(row.status),
    createdAt: row.createdAt,
    topics: [...topicsById.values()].sort((left, right) =>
      left.name.localeCompare(right.name, "vi"),
    ),
  };
}

export function mapUserLearningVocabularyItems(
  rows: readonly UserLearningVocabularyRow[],
) {
  return rows.map(mapUserLearningVocabularyItem);
}
