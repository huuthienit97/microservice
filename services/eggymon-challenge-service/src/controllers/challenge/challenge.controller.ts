/**
 * Challenge Controller (Main Orchestrator)
 * Aggregates all challenge-related controllers for easy import
 */

import { challengeCrudController } from './challenge-crud.controller';
import { challengeAdminController } from './challenge-admin.controller';
import { challengePublicController } from './challenge-public.controller';
import { challengeParticipantController } from './challenge-participant.controller';
import { challengeRoundController } from './challenge-round.controller';
import { challengeSubmissionController } from './challenge-submission.controller';

// ===============================
// MAIN CHALLENGE CONTROLLER CLASS
// Delegates to specialized controllers
// ===============================

export class ChallengeController {
  // Basic CRUD Operations
  create = challengeCrudController.create;
  getById = challengeCrudController.getById;
  list = challengeCrudController.list;
  update = challengeCrudController.update;
  delete = challengeCrudController.delete;
  getStats = challengeCrudController.getStats;
  updateStatus = challengeCrudController.updateStatus;

  // Admin Operations
  quickCreate = challengeAdminController.quickCreate;
  getAdminChallenges = challengeAdminController.getAdminChallenges;
  updateChallenge = challengeAdminController.updateChallenge;
  deleteChallenge = challengeAdminController.deleteChallenge;
  bulkDelete = challengeAdminController.bulkDelete;
  bulkUpdateStatus = challengeAdminController.bulkUpdateStatus;

  // Public Operations
  getPublic = challengePublicController.getPublic;
  search = challengePublicController.search;
  getFeatured = challengePublicController.getFeatured;
  getTrending = challengePublicController.getTrending;
  getByCategory = challengePublicController.getByCategory;

  // Participant Operations (Available methods)
  getParticipants = challengeParticipantController.getParticipants;
  getParticipantStats = challengeParticipantController.getParticipantStats;
  getParticipantById = challengeParticipantController.getParticipantById;
  updateParticipant = challengeParticipantController.updateParticipant;
  removeParticipant = challengeParticipantController.removeParticipant;
  bulkUpdateParticipants = challengeParticipantController.bulkUpdateParticipants;
  exportParticipants = challengeParticipantController.exportParticipants;
  
  // TODO: Implement these methods later
  // registerForChallenge = challengeParticipantController.registerForChallenge;
  // unregisterFromChallenge = challengeParticipantController.unregisterFromChallenge;
  // getMyParticipation = challengeParticipantController.getMyParticipation;
  // getMyScores = challengeParticipantController.getMyScores;
  // getLeaderboard = challengeParticipantController.getLeaderboard;
  // getChallengeProgress = challengeParticipantController.getChallengeProgress;

  // Round Operations
  getRounds = challengeRoundController.getRounds;
  getRoundById = challengeRoundController.getRoundById;
  createRound = challengeRoundController.createRound;
  updateRound = challengeRoundController.updateRound;
  deleteRound = challengeRoundController.deleteRound;
  getRoundStats = challengeRoundController.getRoundStats;
  updateRoundStatus = challengeRoundController.updateRoundStatus;

  // Submission Operations
  submitEntry = challengeSubmissionController.submitEntry;
  getMySubmissions = challengeSubmissionController.getMySubmissions;
  getSubmissionDetails = challengeSubmissionController.getSubmissionDetails;
  updateSubmission = challengeSubmissionController.updateSubmission;
  deleteSubmission = challengeSubmissionController.deleteSubmission;
  getAllSubmissions = challengeSubmissionController.getAllSubmissions;
}

// ===============================
// EXPORT CONTROLLER INSTANCE
// ===============================

export const challengeController = new ChallengeController();
export default challengeController;

// Export individual controllers for direct access if needed
export {
  challengeCrudController,
  challengeAdminController,
  challengePublicController,
  challengeParticipantController,
  challengeRoundController,
  challengeSubmissionController,
};
