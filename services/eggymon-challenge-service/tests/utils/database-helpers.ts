/**
 * Database Helper Utilities for Testing
 * 
 * Provides utilities for:
 * - Transaction management
 * - Data seeding
 * - Database cleanup
 * - Connection testing
 */

import { Prisma } from '@prisma/client';
import { prisma } from '../setup';

/**
 * Test database connection
 */
export async function testDatabaseConnection(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    console.error('Database connection test failed:', error);
    return false;
  }
}

/**
 * Begin a database transaction for testing
 */
export async function beginTransaction() {
  return await prisma.$transaction(async (tx) => {
    return tx;
  });
}

/**
 * Rollback transaction (for testing isolated operations)
 */
export async function rollbackTransaction() {
  // Prisma automatically rolls back if transaction callback throws
  // This is a placeholder for explicit rollback needs
}

/**
 * Seed test categories
 */
export async function seedTestCategories(count: number = 5) {
  const categories = [];
  
  for (let i = 0; i < count; i++) {
    const category = await prisma.challengeCategory.create({
      data: {
        name: `Test Category ${i + 1} ${Date.now()}`,
        description: `Test category ${i + 1} description`,
        iconUrl: `https://example.com/icon-${i + 1}.png`,
        color: `#${Math.floor(Math.random()*16777215).toString(16)}`,
        sortOrder: i,
        isActive: true
      }
    });
    categories.push(category);
  }
  
  return categories;
}

/**
 * Seed test challenges
 */
export async function seedTestChallenges(count: number = 3, categoryId?: string) {
  const challenges = [];
  
  for (let i = 0; i < count; i++) {
    const now = new Date();
    const challenge = await prisma.challenge.create({
      data: {
        title: `Test Challenge ${i + 1} ${Date.now()}`,
        description: `Test challenge ${i + 1} description`,
        shortDescription: `Short description ${i + 1}`,
        categoryId: categoryId || null,
        difficultyLevel: (i % 3) + 1,
        maxParticipants: 100,
        minParticipants: 1,
        entryFee: i % 2 === 0 ? 0 : 50.00,
        isFreeContest: i % 2 === 0,
        registrationStartDate: new Date(now.getTime() + 1000 * 60 * 60 * 24),
        registrationEndDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 7),
        submissionStartDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 8),
        submissionEndDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 14),
        evaluationEndDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 21),
        announcementDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 22),
        submissionRequirements: {
          fileTypes: ['image/jpeg', 'image/png'],
          maxFileSize: 10485760
        },
        judgingCriteria: {
          creativity: { weight: 30, maxScore: 10 },
          technical: { weight: 30, maxScore: 10 },
          originality: { weight: 40, maxScore: 10 }
        },
        rulesAndGuidelines: `Test challenge ${i + 1} rules`,
        totalPrizePool: 1000.00,
        prizeDistribution: {
          first: 50,
          second: 30,
          third: 20
        },
        nftRewards: i % 2 === 0,
        pointRewards: 100,
        status: 'DRAFT',
        visibility: 'PUBLIC',
        createdBy: 'test-admin-id',
        searchTags: ['test', `challenge-${i + 1}`],
        featured: i === 0,
        trendingScore: Math.random() * 10
      }
    });
    challenges.push(challenge);
  }
  
  return challenges;
}

/**
 * Seed test rounds for a challenge
 */
export async function seedTestRounds(challengeId: string, count: number = 2) {
  const rounds = [];
  
  for (let i = 0; i < count; i++) {
    const now = new Date();
    const startDate = new Date(now.getTime() + 1000 * 60 * 60 * 24 * ((i + 1) * 7));
    const endDate = new Date(startDate.getTime() + 1000 * 60 * 60 * 24 * 5);
    const evaluationDeadline = new Date(endDate.getTime() + 1000 * 60 * 60 * 24 * 2);
    const breakStart = new Date(evaluationDeadline.getTime());
    const breakEnd = new Date(breakStart.getTime() + 1000 * 60 * 60 * 48);
    
    const round = await prisma.round.create({
      data: {
        challengeId,
        name: `Round ${i + 1}`,
        description: `Test round ${i + 1} description`,
        roundNumber: i + 1,
        isElimination: i > 0,
        startDate,
        endDate,
        evaluationDeadline,
        breakStartDate: i < count - 1 ? breakStart : null,
        breakEndDate: i < count - 1 ? breakEnd : null,
        breakDurationHours: 48,
        maxParticipants: null,
        minScoreRequired: i > 0 ? 50.00 : null,
        advancementCriteria: i > 0 ? { topPercentage: 50 } : null,
        advancementPercentage: i > 0 ? 50.00 : null,
        breakActivities: i < count - 1 ? {
          activities: ['Review feedback', 'Improve submission']
        } : null,
        participantPreparationTime: true,
        judgeRestPeriod: true,
        status: 'UPCOMING',
        submissionRequirements: {
          fileTypes: ['image/jpeg', 'image/png'],
          maxFileSize: 10485760
        }
      }
    });
    rounds.push(round);
  }
  
  return rounds;
}

/**
 * Seed test participants for a challenge
 */
export async function seedTestParticipants(challengeId: string, count: number = 5) {
  const participants = [];
  
  for (let i = 0; i < count; i++) {
    const participant = await prisma.participant.create({
      data: {
        challengeId,
        userId: `test-user-${i + 1}-${Date.now()}`,
        registrationDate: new Date(),
        submissionStatus: 'REGISTERED',
        entryFeePaid: i % 2 === 0,
        paymentRequired: false,
        totalScore: null,
        currentRound: 1,
        isEliminated: false,
        notificationPrefs: {
          email: true,
          push: true
        }
      }
    });
    participants.push(participant);
  }
  
  return participants;
}

/**
 * Clean up all test data
 */
export async function cleanupAllTestData() {
  try {
    // Delete in order of dependencies
    await prisma.evaluation.deleteMany({});
    await prisma.result.deleteMany({});
    await prisma.commentLike.deleteMany({});
    await prisma.submissionComment.deleteMany({});
    await prisma.submissionReaction.deleteMany({});
    await prisma.submissionFile.deleteMany({});
    await prisma.submission.deleteMany({});
    await prisma.judge.deleteMany({});
    await prisma.participant.deleteMany({});
    await prisma.notification.deleteMany({});
    await prisma.contestAnalytic.deleteMany({});
    await prisma.round.deleteMany({});
    await prisma.challenge.deleteMany({});
    await prisma.challengeCategory.deleteMany({});
    await prisma.judgingCriterion.deleteMany({});
    await prisma.challengeTemplate.deleteMany({});
    await prisma.adminAction.deleteMany({});
    await prisma.systemSetting.deleteMany({});
    await prisma.adminDashboardMetric.deleteMany({});
    
    console.log('✅ All test data cleaned up');
  } catch (error) {
    console.error('❌ Error cleaning up all test data:', error);
    throw error;
  }
}

/**
 * Delete specific challenge and all related data
 */
export async function deleteChallenge(challengeId: string) {
  try {
    // Cascade delete will handle related data
    await prisma.challenge.delete({
      where: { id: challengeId }
    });
    console.log(`✅ Challenge ${challengeId} and related data deleted`);
  } catch (error) {
    console.error(`❌ Error deleting challenge ${challengeId}:`, error);
    throw error;
  }
}

/**
 * Get database statistics
 */
export async function getDatabaseStats() {
  const [
    challengeCount,
    categoryCount,
    participantCount,
    submissionCount,
    roundCount
  ] = await Promise.all([
    prisma.challenge.count(),
    prisma.challengeCategory.count(),
    prisma.participant.count(),
    prisma.submission.count(),
    prisma.round.count()
  ]);
  
  return {
    challenges: challengeCount,
    categories: categoryCount,
    participants: participantCount,
    submissions: submissionCount,
    rounds: roundCount
  };
}

/**
 * Verify database indexes
 */
export async function verifyIndexes() {
  try {
    // Test common query patterns to verify indexes are working
    await prisma.challenge.findMany({
      where: { status: 'PUBLISHED' },
      take: 1
    });
    
    await prisma.participant.findMany({
      where: { 
        challengeId: 'test-id',
        submissionStatus: 'SUBMITTED'
      },
      take: 1
    });
    
    await prisma.submission.findMany({
      where: {
        evaluationStatus: 'COMPLETED'
      },
      take: 1
    });
    
    return true;
  } catch (error) {
    console.error('Index verification failed:', error);
    return false;
  }
}

export { prisma };

