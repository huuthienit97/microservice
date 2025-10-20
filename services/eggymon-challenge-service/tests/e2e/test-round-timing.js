/**
 * Test Round Timing Validation
 * Tests the round timing validation logic for submissions
 */

const { PrismaClient } = require('@prisma/client');
const { submissionService } = require('./dist/services/challenge/submissions/submission.service');

const prisma = new PrismaClient();

async function testRoundTimingValidation() {
  console.log('🧪 Testing Round Timing Validation...\n');

  try {
    // Test 1: Create test data
    console.log('📋 Creating test data...');

    // Create test challenge
    const challenge = await prisma.challenge.create({
      data: {
        title: 'Test Challenge for Round Timing',
        description: 'Test challenge description',
        registrationStartDate: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        registrationEndDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // 1 day from now
        submissionStartDate: new Date(Date.now() - 60 * 60 * 1000), // 1 hour ago
        submissionEndDate: new Date(Date.now() + 60 * 60 * 1000), // 1 hour from now
        evaluationEndDate: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
        announcementDate: new Date(Date.now() + 3 * 60 * 60 * 1000), // 3 hours from now
        submissionRequirements: {},
        judgingCriteria: {},
        rulesAndGuidelines: 'Test rules',
        status: 'SUBMISSION_OPEN',
        visibility: 'PUBLIC',
        createdBy: 'test-user-123'
      }
    });

    console.log(`✅ Created challenge: ${challenge.id}`);

    // Create test participant
    const participant = await prisma.participant.create({
      data: {
        challengeId: challenge.id,
        userId: 'test-user-123',
        registrationDate: new Date(),
        submissionStatus: 'QUALIFIED',
        entryFeePaid: true
      }
    });

    console.log(`✅ Created participant: ${participant.id}`);

    // Test 2: Create round with current time window
    const now = new Date();
    const roundStart = new Date(now.getTime() - 30 * 60 * 1000); // 30 minutes ago
    const roundEnd = new Date(now.getTime() + 30 * 60 * 1000); // 30 minutes from now

    const round = await prisma.round.create({
      data: {
        challengeId: challenge.id,
        name: 'Test Round - Active',
        description: 'Test round for timing validation',
        roundNumber: 1,
        isElimination: false,
        startDate: roundStart,
        endDate: roundEnd,
        evaluationDeadline: new Date(roundEnd.getTime() + 60 * 60 * 1000), // 1 hour after end
        status: 'ACTIVE'
      }
    });

    console.log(`✅ Created active round: ${round.id} (${roundStart.toISOString()} to ${roundEnd.toISOString()})`);

    // Test 3: Submit during active round (should succeed)
    console.log('\n🎯 Test 3: Submit during active round time...');
    const submitData = {
      challengeId: challenge.id,
      participantId: participant.id,
      roundId: round.id,
      title: 'Test Submission - Within Time',
      description: 'Submission within round time window',
      submissionData: { test: 'data' }
    };

    const result1 = await submissionService.createSubmission(submitData);
    if (result1.success) {
      console.log('✅ SUCCESS: Submission created during active round time');
      console.log(`   Submission ID: ${result1.data.id}`);
    } else {
      console.log('❌ FAILED: Submission rejected during active round time');
      console.log(`   Error: ${result1.error.message}`);
    }

    // Test 4: Create round that has ended
    const pastRoundEnd = new Date(now.getTime() - 60 * 60 * 1000); // 1 hour ago
    const pastRoundStart = new Date(pastRoundEnd.getTime() - 60 * 60 * 1000); // 2 hours ago

    const pastRound = await prisma.round.create({
      data: {
        challengeId: challenge.id,
        name: 'Test Round - Ended',
        description: 'Test round that has ended',
        roundNumber: 2,
        isElimination: false,
        startDate: pastRoundStart,
        endDate: pastRoundEnd,
        evaluationDeadline: new Date(pastRoundEnd.getTime() + 60 * 60 * 1000),
        status: 'ACTIVE'
      }
    });

    console.log(`✅ Created past round: ${pastRound.id} (${pastRoundStart.toISOString()} to ${pastRoundEnd.toISOString()})`);

    // Test 5: Submit to ended round (should fail)
    console.log('\n🎯 Test 5: Submit to ended round...');
    const submitData2 = {
      challengeId: challenge.id,
      participantId: participant.id,
      roundId: pastRound.id,
      title: 'Test Submission - Round Ended',
      description: 'Submission to ended round',
      submissionData: { test: 'data' }
    };

    const result2 = await submissionService.createSubmission(submitData2);
    if (!result2.success && result2.error.code === 'ROUND_TIMING_VIOLATION') {
      console.log('✅ SUCCESS: Submission correctly rejected for ended round');
      console.log(`   Error code: ${result2.error.code}`);
      console.log(`   Error: ${result2.error.message}`);
    } else {
      console.log('❌ FAILED: Submission should have been rejected for ended round');
      console.log(`   Expected error code: ROUND_TIMING_VIOLATION`);
      console.log(`   Actual result: ${JSON.stringify(result2, null, 2)}`);
    }

    // Test 6: Create round that hasn't started yet
    const futureRoundStart = new Date(now.getTime() + 2 * 60 * 60 * 1000); // 2 hours from now
    const futureRoundEnd = new Date(futureRoundStart.getTime() + 60 * 60 * 1000); // 3 hours from now

    const futureRound = await prisma.round.create({
      data: {
        challengeId: challenge.id,
        name: 'Test Round - Future',
        description: 'Test round that hasn\'t started yet',
        roundNumber: 3,
        isElimination: false,
        startDate: futureRoundStart,
        endDate: futureRoundEnd,
        evaluationDeadline: new Date(futureRoundEnd.getTime() + 60 * 60 * 1000),
        status: 'ACTIVE'
      }
    });

    console.log(`✅ Created future round: ${futureRound.id} (${futureRoundStart.toISOString()} to ${futureRoundEnd.toISOString()})`);

    // Test 7: Submit to future round (should fail)
    console.log('\n🎯 Test 7: Submit to future round...');
    const submitData3 = {
      challengeId: challenge.id,
      participantId: participant.id,
      roundId: futureRound.id,
      title: 'Test Submission - Round Future',
      description: 'Submission to future round',
      submissionData: { test: 'data' }
    };

    const result3 = await submissionService.createSubmission(submitData3);
    if (!result3.success && result3.error.code === 'ROUND_TIMING_VIOLATION') {
      console.log('✅ SUCCESS: Submission correctly rejected for future round');
      console.log(`   Error: ${result3.error.message}`);
    } else {
      console.log('❌ FAILED: Submission should have been rejected for future round');
      console.log(`   Result: ${JSON.stringify(result3, null, 2)}`);
    }

    // Test 8: Create inactive round
    const inactiveRound = await prisma.round.create({
      data: {
        challengeId: challenge.id,
        name: 'Test Round - Inactive',
        description: 'Test round that is not active',
        roundNumber: 4,
        isElimination: false,
        startDate: roundStart,
        endDate: roundEnd,
        evaluationDeadline: new Date(roundEnd.getTime() + 60 * 60 * 1000),
        status: 'UPCOMING' // Not ACTIVE
      }
    });

    console.log(`✅ Created inactive round: ${inactiveRound.id} (status: ${inactiveRound.status})`);

    // Test 9: Submit to inactive round (should fail)
    console.log('\n🎯 Test 9: Submit to inactive round...');
    const submitData4 = {
      challengeId: challenge.id,
      participantId: participant.id,
      roundId: inactiveRound.id,
      title: 'Test Submission - Round Inactive',
      description: 'Submission to inactive round',
      submissionData: { test: 'data' }
    };

    const result4 = await submissionService.createSubmission(submitData4);
    if (!result4.success && result4.error.code === 'INVALID_ROUND') {
      console.log('✅ SUCCESS: Submission correctly rejected for inactive round');
      console.log(`   Error: ${result4.error.message}`);
    } else {
      console.log('❌ FAILED: Submission should have been rejected for inactive round');
      console.log(`   Result: ${JSON.stringify(result4, null, 2)}`);
    }

    console.log('\n🧪 Round Timing Validation Tests Completed!');

    // Cleanup test data
    console.log('\n🧹 Cleaning up test data...');
    await prisma.submission.deleteMany({
      where: { challengeId: challenge.id }
    });
    await prisma.round.deleteMany({
      where: { challengeId: challenge.id }
    });
    await prisma.participant.deleteMany({
      where: { challengeId: challenge.id }
    });
    await prisma.challenge.delete({
      where: { id: challenge.id }
    });
    console.log('✅ Test data cleaned up');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run tests
testRoundTimingValidation();
