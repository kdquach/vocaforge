import "server-only";

import { Prisma } from "@/generated/prisma/client";
import {
  buildActiveDailyLearningSessionWhere,
  buildDailyLearningEmptyHref,
  buildDailyLearningSessionCreateData,
  buildDailyLearningSessionHref,
  buildEligibleDailyLearningVocabularyWhere,
  buildLearningItemCompletionPlan,
  buildLearningSessionProgressUpdateData,
  buildUserVocabularyLearningTransitionData,
  dailyLearningCandidateSelect,
  selectDailyLearningCandidates,
} from "@/lib/daily-learning-session";
import { prisma } from "@/lib/prisma";

const MAX_SERIALIZATION_RETRIES = 2;

type DailyLearningStartResult =
  | {
      type: "session";
      href: string;
      sessionId: string;
    }
  | {
      type: "empty";
      href: string;
    };

function isSerializationConflict(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2034"
  );
}

async function withSerializableRetry<T>(operation: () => Promise<T>) {
  let attempt = 0;

  while (true) {
    try {
      return await operation();
    } catch (error: unknown) {
      if (
        attempt >= MAX_SERIALIZATION_RETRIES ||
        !isSerializationConflict(error)
      ) {
        throw error;
      }

      attempt += 1;
    }
  }
}

export async function startOrResumeDailyLearningSession(
  authenticatedUserId: string,
): Promise<DailyLearningStartResult> {
  return withSerializableRetry(async () =>
    prisma.$transaction(
      async (transaction) => {
        const activeSession = await transaction.learningSession.findFirst({
          where: buildActiveDailyLearningSessionWhere(authenticatedUserId),
          orderBy: [{ startedAt: "desc" }, { id: "asc" }],
          select: { id: true },
        });

        if (activeSession) {
          return {
            type: "session",
            href: buildDailyLearningSessionHref(activeSession.id),
            sessionId: activeSession.id,
          };
        }

        const [preference, interestedTopics, candidates] = await Promise.all([
          transaction.userLearningPreference.findUnique({
            where: { userId: authenticatedUserId },
            select: {
              dailyVocabGoal: true,
              currentCefrLevel: true,
            },
          }),
          transaction.userInterestedTopic.findMany({
            where: {
              userId: authenticatedUserId,
              topic: { isActive: true },
            },
            select: { topicId: true },
          }),
          transaction.userVocabulary.findMany({
            where: buildEligibleDailyLearningVocabularyWhere(authenticatedUserId),
            select: dailyLearningCandidateSelect,
          }),
        ]);

        const selectedCandidates = selectDailyLearningCandidates({
          rows: candidates,
          authenticatedUserId,
          interestedTopicIds: interestedTopics.map((topic) => topic.topicId),
          currentCefrLevel: preference?.currentCefrLevel ?? null,
          dailyVocabGoal: preference?.dailyVocabGoal ?? 10,
        });

        const plan = selectedCandidates.length > 0 ? "create" : "empty";

        if (plan === "empty") {
          return {
            type: "empty",
            href: buildDailyLearningEmptyHref(),
          };
        }

        const createdSession = await transaction.learningSession.create({
          data: buildDailyLearningSessionCreateData({
            authenticatedUserId,
            selectedCandidates,
          }),
          select: { id: true },
        });

        return {
          type: "session",
          href: buildDailyLearningSessionHref(createdSession.id),
          sessionId: createdSession.id,
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 5_000,
        timeout: 10_000,
      },
    ),
  );
}

export async function completeDailyLearningSessionItem({
  authenticatedUserId,
  sessionId,
  itemId,
}: {
  authenticatedUserId: string;
  sessionId: string;
  itemId: string;
}) {
  return withSerializableRetry(async () =>
    prisma.$transaction(
      async (transaction) => {
        const session = await transaction.learningSession.findFirst({
          where: {
            id: sessionId,
            userId: authenticatedUserId,
            sessionType: "LEARN",
            source: "TODAY",
          },
          select: {
            id: true,
            items: {
              orderBy: [{ itemOrder: "asc" }],
              select: {
                id: true,
                vocabularyId: true,
                completedAt: true,
              },
            },
          },
        });

        if (!session) {
          return { type: "not-found" } as const;
        }

        const item = session.items.find((candidate) => candidate.id === itemId);
        const now = new Date();
        const completionPlan = buildLearningItemCompletionPlan({
          items: session.items,
          itemId,
          now,
        });

        if (!item || completionPlan.status === "not-found") {
          return { type: "not-found" } as const;
        }

        if (completionPlan.status === "completed") {
          const userVocabulary =
            await transaction.userVocabulary.findUnique({
              where: {
                userId_vocabularyId: {
                  userId: authenticatedUserId,
                  vocabularyId: item.vocabularyId,
                },
              },
              select: {
                status: true,
                introducedAt: true,
              },
            });
          const transitionData = buildUserVocabularyLearningTransitionData({
            userVocabulary,
            now,
          });

          await transaction.learningSessionItem.update({
            where: { id: item.id },
            data: { completedAt: completionPlan.itemCompletedAt },
          });

          if (transitionData) {
            await transaction.userVocabulary.update({
              where: {
                userId_vocabularyId: {
                  userId: authenticatedUserId,
                  vocabularyId: item.vocabularyId,
                },
              },
              data: transitionData,
            });
          }
        }

        await transaction.learningSession.update({
          where: { id: session.id },
          data: buildLearningSessionProgressUpdateData({
            completedItemCount: completionPlan.completedItemCount,
            isSessionComplete: completionPlan.isSessionComplete,
            now,
          }),
        });

        return { type: "completed", sessionId: session.id } as const;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 5_000,
        timeout: 10_000,
      },
    ),
  );
}
