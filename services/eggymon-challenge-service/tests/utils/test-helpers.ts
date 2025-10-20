/**
 * Test Helper Utilities for Eggymon Challenge Service
 * 
 * Provides utilities for:
 * - Mock data generation
 * - Response assertions
 * - Date/time helpers
 * - Test data cleanup
 */

import { prisma } from '../setup';
import { getAdminToken } from '../setup';

/**
 * Generate mock challenge category data
 */
export function generateMockCategory(overrides?: Partial<any>) {
  return {
    name: `Test Category ${Date.now()}`,
    description: 'Test category description',
    iconUrl: 'https://example.com/icon.png',
    color: '#FF5733',
    sortOrder: 0,
    isActive: true,
    ...overrides
  };
}

/**
 * Generate mock challenge data
 */
export function generateMockChallenge(categoryId?: string, overrides?: Partial<any>) {
  const now = new Date();
  const registrationStart = new Date(now.getTime() + 1000 * 60 * 60 * 24); // +1 day
  const registrationEnd = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 7); // +7 days
  const submissionStart = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 8); // +8 days
  const submissionEnd = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 14); // +14 days
  const evaluationEnd = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 21); // +21 days
  const announcement = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 22); // +22 days

  const data: Record<string, any> = {
    title: `Test Challenge ${Date.now()}`,
    description: 'Test challenge description with detailed information',
    shortDescription: 'Short test description',
    difficultyLevel: 2,
    maxParticipants: 100,
    minParticipants: 1,
    entryFee: 0.00,
    isFreeContest: true,
    registrationStartDate: registrationStart,
    registrationEndDate: registrationEnd,
    submissionStartDate: submissionStart,
    submissionEndDate: submissionEnd,
    evaluationEndDate: evaluationEnd,
    announcementDate: announcement,
    submissionRequirements: {
      fileTypes: ['image/jpeg', 'image/png'],
      maxFileSize: 10485760, // 10MB
      minFiles: 1,
      maxFiles: 5
    },
    judgingCriteria: {
      creativity: { weight: 30, maxScore: 10 },
      technical: { weight: 30, maxScore: 10 },
      originality: { weight: 40, maxScore: 10 }
    },
    rulesAndGuidelines: 'Test challenge rules and guidelines',
    totalPrizePool: 0.00,
    prizeDistribution: {
      first: 50,
      second: 30,
      third: 20
    },
    nftRewards: false,
    pointRewards: 100,
    status: 'DRAFT',
    visibility: 'PUBLIC',
    createdBy: 'test-user-id',
    searchTags: ['test', 'challenge'],
    featured: false,
    trendingScore: 0.00
  };

  // Add categoryId if provided
  if (categoryId) {
    data.categoryId = categoryId;
  }

  // Merge with overrides
  return {
    ...data,
    ...overrides
  };
}

/**
 * Generate mock round data
 */
export function generateMockRound(challengeId: string, roundNumber: number, overrides?: Partial<any>) {
  const now = new Date();
  const startDate = new Date(now.getTime() + 1000 * 60 * 60 * 24 * (roundNumber * 7)); // +7 days per round
  const endDate = new Date(startDate.getTime() + 1000 * 60 * 60 * 24 * 5); // 5 days duration
  const evaluationDeadline = new Date(endDate.getTime() + 1000 * 60 * 60 * 24 * 2); // 2 days for evaluation
  const breakStart = new Date(evaluationDeadline.getTime());
  const breakEnd = new Date(breakStart.getTime() + 1000 * 60 * 60 * 48); // 48h break

  return {
    challengeId,
    name: `Round ${roundNumber}`,
    description: `Test round ${roundNumber} description`,
    roundNumber,
    isElimination: roundNumber > 1,
    startDate,
    endDate,
    evaluationDeadline,
    breakStartDate: roundNumber < 4 ? breakStart : null,
    breakEndDate: roundNumber < 4 ? breakEnd : null,
    breakDurationHours: 48,
    maxParticipants: null,
    minScoreRequired: roundNumber > 1 ? 50.00 : null,
    advancementCriteria: roundNumber > 1 ? { topPercentage: 50 } : null,
    advancementPercentage: roundNumber > 1 ? 50.00 : null,
    breakActivities: roundNumber < 4 ? {
      activities: ['Review feedback', 'Improve submission']
    } : null,
    participantPreparationTime: true,
    judgeRestPeriod: true,
    status: 'UPCOMING',
    submissionRequirements: {
      fileTypes: ['image/jpeg', 'image/png'],
      maxFileSize: 10485760
    },
    ...overrides
  };
}

/**
 * Generate mock participant data
 */
export function generateMockParticipant(challengeId: string, userId: string, overrides?: Partial<any>) {
  return {
    challengeId,
    userId,
    registrationDate: new Date(),
    submissionStatus: 'REGISTERED',
    entryFeePaid: false,
    paymentRequired: false,
    paymentTransactionId: null,
    paymentDueDate: null,
    paymentMethod: null,
    totalScore: null,
    currentRound: 1,
    isEliminated: false,
    eliminationRound: null,
    notificationPrefs: {
      email: true,
      push: true
    },
    ...overrides
  };
}

/**
 * Generate mock submission data
 */
export function generateMockSubmission(challengeId: string, participantId: string, overrides?: Partial<any>) {
  return {
    challengeId,
    participantId,
    title: `Test Submission ${Date.now()}`,
    description: 'Test submission description',
    submissionData: {
      content: 'Test submission content',
      metadata: { version: 1 }
    },
    hasFiles: false,
    fileCount: 0,
    totalFileSize: 0,
    status: 'DRAFT',
    isPublic: false,
    submittedAt: null,
    averageScore: null,
    evaluationCount: 0,
    evaluationStatus: 'PENDING',
    viewCount: 0,
    likeCount: 0,
    commentCount: 0,
    flaggedContent: false,
    totalScore: 0.00,
    ...overrides
  };
}

/**
 * Create test challenge in database
 */
export async function createTestChallenge(data?: Partial<any>) {
  const challengeData = generateMockChallenge(undefined, data);
  return await prisma.challenge.create({
    data: challengeData
  });
}

/**
 * Create test category in database
 */
export async function createTestCategory(data?: Partial<any>) {
  const categoryData = generateMockCategory(data);
  return await prisma.challengeCategory.create({
    data: categoryData
  });
}

/**
 * Create test participant in database
 */
export async function createTestParticipant(challengeId: string, userId: string, data?: Partial<any>) {
  const participantData = generateMockParticipant(challengeId, userId, data);
  return await prisma.participant.create({
    data: participantData
  });
}

/**
 * Create test submission in database
 */
export async function createTestSubmission(challengeId: string, participantId: string, data?: Partial<any>) {
  const submissionData = generateMockSubmission(challengeId, participantId, data);
  return await prisma.submission.create({
    data: submissionData
  });
}

/**
 * Create test round in database
 */
export async function createTestRound(challengeId: string, roundNumber: number, data?: Partial<any>) {
  const roundData = generateMockRound(challengeId, roundNumber, data);
  return await prisma.round.create({
    data: roundData
  });
}

/**
 * Cleanup test data by prefix
 */
export async function cleanupTestData(prefix: string = 'Test') {
  try {
    // Delete in reverse order of dependencies
    await prisma.evaluation.deleteMany({
      where: {
        submission: {
          title: {
            startsWith: prefix
          }
        }
      }
    });

    await prisma.result.deleteMany({
      where: {
        submission: {
          title: {
            startsWith: prefix
          }
        }
      }
    });

    await prisma.submissionComment.deleteMany({
      where: {
        submission: {
          title: {
            startsWith: prefix
          }
        }
      }
    });

    await prisma.submissionReaction.deleteMany({
      where: {
        submission: {
          title: {
            startsWith: prefix
          }
        }
      }
    });

    await prisma.submissionFile.deleteMany({
      where: {
        submission: {
          title: {
            startsWith: prefix
          }
        }
      }
    });

    await prisma.submission.deleteMany({
      where: {
        title: {
          startsWith: prefix
        }
      }
    });

    await prisma.participant.deleteMany({
      where: {
        challenge: {
          title: {
            startsWith: prefix
          }
        }
      }
    });

    await prisma.round.deleteMany({
      where: {
        challenge: {
          title: {
            startsWith: prefix
          }
        }
      }
    });

    await prisma.judge.deleteMany({
      where: {
        challenge: {
          title: {
            startsWith: prefix
          }
        }
      }
    });

    await prisma.notification.deleteMany({
      where: {
        challenge: {
          title: {
            startsWith: prefix
          }
        }
      }
    });

    await prisma.contestAnalytic.deleteMany({
      where: {
        challenge: {
          title: {
            startsWith: prefix
          }
        }
      }
    });

    await prisma.challenge.deleteMany({
      where: {
        title: {
          startsWith: prefix
        }
      }
    });

    await prisma.challengeCategory.deleteMany({
      where: {
        name: {
          startsWith: prefix
        }
      }
    });

    console.log(`✅ Cleaned up test data with prefix: ${prefix}`);
  } catch (error) {
    console.error('❌ Error cleaning up test data:', error);
    throw error;
  }
}

/**
 * Assert API response structure
 */
export function assertSuccessResponse(response: any) {
  expect(response).toHaveProperty('success', true);
  expect(response).toHaveProperty('data');
}

/**
 * Assert error response structure
 */
export function assertErrorResponse(response: any, expectedStatus?: number) {
  expect(response).toHaveProperty('success', false);
  expect(response).toHaveProperty('error');
  if (expectedStatus) {
    expect(response.error).toHaveProperty('status', expectedStatus);
  }
}

/**
 * Generate date range for testing
 */
export function generateDateRange(daysFromNow: number, durationDays: number) {
  const start = new Date();
  start.setDate(start.getDate() + daysFromNow);
  
  const end = new Date(start);
  end.setDate(end.getDate() + durationDays);
  
  return { start, end };
}

/**
 * Wait for specified milliseconds (for async operations)
 */
export function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Generate authorization headers with admin token
 */
export async function getAuthHeaders() {
  const token = await getAdminToken();
  return {
    Authorization: `Bearer ${token}`
  };
}

/**
 * Generate test user ID
 */
export function generateTestUserId(): string {
  return `test-user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

