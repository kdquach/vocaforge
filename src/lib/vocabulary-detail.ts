import type {
  CefrLevel,
  LearningStatus,
  PartOfSpeech,
  Prisma,
} from "@/generated/prisma/client";

export const VOCABULARY_DETAIL_PATH = "/vocabulary";

export type VocabularyDetailTopic = {
  id: string;
  name: string;
  slug: string;
};

export type VocabularyDetailSense = {
  id: string;
  definitionEn: string;
  meaningVi: string;
  senseOrder: number;
  isPrimary: boolean;
};

export type VocabularyDetailExample = {
  id: string;
  sentenceEn: string;
  translationVi: string | null;
  displayOrder: number;
};

export type VocabularyDetailRow = {
  id: string;
  word: string;
  ipa: string | null;
  audioUrl: string | null;
  partOfSpeech: PartOfSpeech;
  cefrLevel: CefrLevel | null;
  isActive: boolean;
  source: "SYSTEM" | "USER";
  senses: VocabularyDetailSense[];
  examples: VocabularyDetailExample[];
  vocabularyTopics: {
    topic: VocabularyDetailTopic & {
      isActive: boolean;
    };
  }[];
  userVocabularies: {
    userId: string;
    status: LearningStatus;
  }[];
};

export type VocabularyDetailItem = {
  id: string;
  word: string;
  ipa: string | null;
  audioUrl: string | null;
  partOfSpeech: PartOfSpeech;
  partOfSpeechLabel: string;
  cefrLevel: CefrLevel | null;
  senses: VocabularyDetailSense[];
  primaryMeaningVi: string;
  primaryDefinitionEn: string | null;
  examples: VocabularyDetailExample[];
  topics: VocabularyDetailTopic[];
  learnerStatus: LearningStatus | null;
  learnerStatusLabel: string | null;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

export const vocabularyDetailSelect = {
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
  userVocabularies: {
    select: {
      userId: true,
      status: true,
    },
  },
} satisfies Prisma.VocabularySelect;

export function isValidVocabularyId(value: string) {
  return UUID_PATTERN.test(value);
}

export function buildVocabularyDetailWhere(
  vocabularyId: string,
): Prisma.VocabularyWhereInput {
  return {
    id: vocabularyId,
    isActive: true,
    source: "SYSTEM",
  };
}

export function selectVocabularyDetailDisplaySense(
  senses: readonly VocabularyDetailSense[],
) {
  return (
    senses.find((sense) => sense.isPrimary) ??
    [...senses].sort((left, right) => left.senseOrder - right.senseOrder)[0] ??
    null
  );
}

export function mapVocabularyDetailItem({
  row,
  authenticatedUserId,
}: {
  row: VocabularyDetailRow;
  authenticatedUserId: string;
}): VocabularyDetailItem {
  const displaySense = selectVocabularyDetailDisplaySense(row.senses);
  const topicsById = new Map<string, VocabularyDetailTopic>();
  const learnerVocabulary =
    row.userVocabularies.find(
      (userVocabulary) => userVocabulary.userId === authenticatedUserId,
    ) ?? null;

  for (const relation of row.vocabularyTopics) {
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
    word: row.word,
    ipa: row.ipa,
    audioUrl: row.audioUrl,
    partOfSpeech: row.partOfSpeech,
    partOfSpeechLabel: PART_OF_SPEECH_LABELS[row.partOfSpeech],
    cefrLevel: row.cefrLevel,
    senses: [...row.senses].sort((left, right) => {
      if (left.isPrimary !== right.isPrimary) {
        return left.isPrimary ? -1 : 1;
      }

      return left.senseOrder - right.senseOrder;
    }),
    primaryMeaningVi: displaySense?.meaningVi.trim() ?? "",
    primaryDefinitionEn: displaySense?.definitionEn.trim() || null,
    examples: row.examples,
    topics: [...topicsById.values()].sort((left, right) =>
      left.name.localeCompare(right.name, "vi"),
    ),
    learnerStatus: learnerVocabulary?.status ?? null,
    learnerStatusLabel: learnerVocabulary
      ? LEARNING_STATUS_LABELS[learnerVocabulary.status]
      : null,
  };
}

export function buildVocabularyDetailHref(vocabularyId: string) {
  return `${VOCABULARY_DETAIL_PATH}/${vocabularyId}`;
}
