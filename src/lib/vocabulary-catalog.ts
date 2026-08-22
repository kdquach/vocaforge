import type { CefrLevel, PartOfSpeech, Prisma } from "@/generated/prisma/client";

export const VOCABULARY_CATALOG_PATH = "/vocabulary";

export type VocabularyCatalogTopicOption = {
  id: string;
  name: string;
  slug: string;
};

export type VocabularyCatalogTopicRecord = VocabularyCatalogTopicOption & {
  isActive: boolean;
};

export type VocabularyCatalogQueryInput = Record<
  string,
  string | string[] | undefined
>;

export type VocabularyCatalogFilters = {
  searchQuery: string;
  selectedTopicSlug: string | null;
  selectedTopic: VocabularyCatalogTopicOption | null;
  selectedCefrLevel: CefrLevel | null;
};

export type VocabularyCatalogSenseRow = {
  id: string;
  definitionEn: string;
  meaningVi: string;
  senseOrder: number;
  isPrimary: boolean;
};

export type VocabularyCatalogRow = {
  id: string;
  word: string;
  ipa: string | null;
  audioUrl: string | null;
  partOfSpeech: PartOfSpeech;
  cefrLevel: CefrLevel | null;
  senses: VocabularyCatalogSenseRow[];
  vocabularyTopics: {
    topic: VocabularyCatalogTopicOption;
  }[];
};

export type VocabularyCatalogItem = {
  id: string;
  word: string;
  ipa: string | null;
  audioUrl: string | null;
  partOfSpeech: PartOfSpeech;
  partOfSpeechLabel: string;
  cefrLevel: CefrLevel | null;
  meaningVi: string;
  definitionEn: string | null;
  topics: VocabularyCatalogTopicOption[];
};

export const vocabularyCatalogSelect = {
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
        },
      },
    },
  },
} satisfies Prisma.VocabularySelect;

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

export const VOCABULARY_CEFR_LEVELS = [
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "C2",
] as const satisfies readonly CefrLevel[];

export function isVocabularyCefrLevel(value: string): value is CefrLevel {
  return VOCABULARY_CEFR_LEVELS.includes(value as CefrLevel);
}

function getFirstQueryValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }

  return value ?? "";
}

export function normalizeVocabularySearch(value: string | string[] | undefined) {
  return getFirstQueryValue(value).normalize("NFC").trim().replace(/\s+/g, " ").slice(0, 80);
}

export function getActiveTopicOptions(
  topics: readonly VocabularyCatalogTopicRecord[],
) {
  return topics
    .filter((topic) => topic.isActive)
    .map(({ id, name, slug }) => ({ id, name, slug }))
    .sort((left, right) => left.name.localeCompare(right.name, "vi"));
}

export function resolveVocabularyCatalogFilters({
  query,
  activeTopics,
}: {
  query: VocabularyCatalogQueryInput;
  activeTopics: readonly VocabularyCatalogTopicOption[];
}): VocabularyCatalogFilters {
  const searchQuery = normalizeVocabularySearch(query.q);
  const requestedTopicSlug = getFirstQueryValue(query.topic).trim();
  const requestedCefrLevel = getFirstQueryValue(query.cefr).trim().toUpperCase();
  const selectedTopic =
    activeTopics.find((topic) => topic.slug === requestedTopicSlug) ?? null;

  return {
    searchQuery,
    selectedTopicSlug: selectedTopic?.slug ?? null,
    selectedTopic,
    selectedCefrLevel: isVocabularyCefrLevel(requestedCefrLevel)
      ? requestedCefrLevel
      : null,
  };
}

export function buildVocabularyCatalogWhere(
  filters: Pick<
    VocabularyCatalogFilters,
    "searchQuery" | "selectedTopicSlug" | "selectedCefrLevel"
  >,
): Prisma.VocabularyWhereInput {
  const where: Prisma.VocabularyWhereInput = {
    isActive: true,
    source: "SYSTEM",
  };

  if (filters.searchQuery) {
    where.word = {
      contains: filters.searchQuery,
      mode: "insensitive",
    };
  }

  if (filters.selectedTopicSlug) {
    where.vocabularyTopics = {
      some: {
        topic: {
          isActive: true,
          slug: filters.selectedTopicSlug,
        },
      },
    };
  }

  if (filters.selectedCefrLevel) {
    where.cefrLevel = filters.selectedCefrLevel;
  }

  return where;
}

export function selectDisplaySense(
  senses: readonly VocabularyCatalogSenseRow[],
) {
  return (
    senses.find((sense) => sense.isPrimary) ??
    [...senses].sort((left, right) => left.senseOrder - right.senseOrder)[0] ??
    null
  );
}

export function dedupeVocabularyCatalogRows(
  rows: readonly VocabularyCatalogRow[],
) {
  const seen = new Set<string>();
  const deduped: VocabularyCatalogRow[] = [];

  for (const row of rows) {
    if (seen.has(row.id)) {
      continue;
    }

    seen.add(row.id);
    deduped.push(row);
  }

  return deduped;
}

export function mapVocabularyCatalogItem(
  vocabulary: VocabularyCatalogRow,
): VocabularyCatalogItem {
  const sense = selectDisplaySense(vocabulary.senses);
  const topicsById = new Map<string, VocabularyCatalogTopicOption>();

  for (const relation of vocabulary.vocabularyTopics) {
    topicsById.set(relation.topic.id, relation.topic);
  }

  return {
    id: vocabulary.id,
    word: vocabulary.word,
    ipa: vocabulary.ipa,
    audioUrl: vocabulary.audioUrl,
    partOfSpeech: vocabulary.partOfSpeech,
    partOfSpeechLabel: PART_OF_SPEECH_LABELS[vocabulary.partOfSpeech],
    cefrLevel: vocabulary.cefrLevel,
    meaningVi: sense?.meaningVi.trim() ?? "",
    definitionEn: sense?.definitionEn.trim() || null,
    topics: [...topicsById.values()].sort((left, right) =>
      left.name.localeCompare(right.name, "vi"),
    ),
  };
}

export function mapVocabularyCatalogItems(
  rows: readonly VocabularyCatalogRow[],
) {
  return dedupeVocabularyCatalogRows(rows).map(mapVocabularyCatalogItem);
}

export function buildVocabularyCatalogHref({
  topicSlug,
  searchQuery,
  cefrLevel,
}: {
  topicSlug?: string | null;
  searchQuery?: string | null;
  cefrLevel?: CefrLevel | null;
}) {
  const params = new URLSearchParams();
  const normalizedSearch = normalizeVocabularySearch(searchQuery ?? undefined);

  if (topicSlug) {
    params.set("topic", topicSlug);
  }

  if (normalizedSearch) {
    params.set("q", normalizedSearch);
  }

  if (cefrLevel) {
    params.set("cefr", cefrLevel);
  }

  const query = params.toString();

  return query ? `${VOCABULARY_CATALOG_PATH}?${query}` : VOCABULARY_CATALOG_PATH;
}
