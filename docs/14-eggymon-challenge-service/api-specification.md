# 🔌 Eggymon Challenge Service - API Specification

## 📡 API Overview

**Base URL**: `http://localhost:7011/api`  
**API Version**: `v1`  
**Authentication**: JWT Bearer Token  
**Content-Type**: `application/json`  
**File Uploads**: `multipart/form-data`  

## 🛡️ Authentication & Authorization

### Authentication Headers
```http
Authorization: Bearer <jwt_token>
X-User-ID: <user_id>
X-User-Role: <user_role>
```

### Role-Based Access Control
- **Super Admin** (Level 100): Full system access
- **Contest Organizer** (Level 85): Create và manage own contests
- **Judge** (Level 70): Evaluate assigned submissions  
- **Participant** (Level 20): Join contests và submit entries
- **Guest** (Level 0): View public contests only

## 📋 API Endpoints Overview

| Module | Endpoints | Description |
|--------|-----------|-------------|
| Challenges | 15 | Contest creation & management |
| Participants | 10 | Registration & participant tracking |
| Submissions | 18 | File uploads & submission workflow |
| Judges | 8 | Judge assignment & management |
| Evaluations | 12 | Scoring & evaluation system |
| Results | 10 | Rankings & prize distribution |
| Notifications | 6 | Notification delivery system |
| Analytics | 8 | Contest analytics & reporting |
| Admin | 10 | Administrative operations |

**Total**: 97 API endpoints

---

## 🏆 Challenge Management APIs

### 1. Challenges CRUD Operations

#### GET /challenges
**Description**: Get list of challenges với filtering và pagination  
**Access**: Public (with visibility restrictions)

```http
GET /api/challenges?category={category}&status={status}&page={page}&limit={limit}&sort={sort}
```

**Query Parameters**:
```typescript
interface ChallengeQueryParams {
  category?: string;           // filter by category
  status?: 'published' | 'registration_open' | 'submission_open' | 'completed';
  featured?: boolean;          // show featured challenges only
  difficulty?: 1 | 2 | 3 | 4 | 5;
  prize_min?: number;          // minimum prize pool  
  prize_max?: number;          // maximum prize pool
  entry_fee_max?: number;      // maximum entry fee
  timeline?: 'upcoming' | 'active' | 'ending_soon';
  search?: string;             // search trong title/description
  tags?: string[];             // filter by tags
  organizer_id?: string;       // filter by organizer
  page?: number;               // default: 1
  limit?: number;              // default: 20, max: 100
  sort?: 'created_at' | 'prize_pool' | 'participant_count' | 'trending_score';
  order?: 'asc' | 'desc';      // default: desc
}
```

**Response**:
```typescript
interface ChallengeListResponse {
  success: boolean;
  data: {
    challenges: Challenge[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
    filters: {
      categories: CategoryCount[];
      statusCounts: StatusCount[];
      prizeRanges: PrizeRange[];
    };
  };
  message: string;
}

interface Challenge {
  id: string;
  title: string;
  description: string;
  short_description?: string;
  category: {
    id: string;
    name: string;
    color_hex: string;
  };
  difficulty_level: number;
  max_participants?: number;
  entry_fee: number;
  timeline: {
    registration_start: string;
    registration_end: string;
    submission_start: string;
    submission_end: string;
    announcement_date: string;
  };
  prize_pool: number;
  prize_distribution: PrizeDistribution;
  status: ChallengeStatus;
  visibility: 'public' | 'private' | 'invite_only';
  banner_image_url?: string;
  thumbnail_url?: string;
  organizer: {
    id: string;
    name: string;
    avatar_url?: string;
    verification_status: string;
  };
  stats: {
    view_count: number;
    participant_count: number;
    submission_count: number;
  };
  search_tags: string[];
  featured: boolean;
  trending_score: number;
  created_at: string;
  updated_at: string;
}
```

#### GET /challenges/{id}
**Description**: Get detailed challenge information  
**Access**: Public (respect visibility settings)

**Response**:
```typescript
interface ChallengeDetailResponse {
  success: boolean;
  data: {
    challenge: Challenge;
    rounds: Round[];
    judging_criteria: JudgingCriteria[];
    judges: PublicJudgeInfo[];
    recent_submissions: SubmissionPreview[];
    leaderboard: LeaderboardEntry[];
    user_participation?: ParticipantInfo; // if authenticated
  };
}

interface Round {
  id: string;
  name: string;
  description: string;
  round_number: number;
  is_elimination: boolean;
  start_date: string;
  end_date: string;
  max_participants?: number;
  min_score_required?: number;
  status: 'upcoming' | 'active' | 'evaluation' | 'completed';
}

interface JudgingCriteria {
  id: string;
  name: string;
  description: string;
  weight: number; // percentage
  max_score: number;
  scoring_rubric: ScoringRubric;
}
```

#### POST /challenges
**Description**: Create new challenge (Organizers only)  
**Access**: Contest Organizer+  
**Rate Limit**: 5 requests/hour

**Request Body**:
```typescript
interface CreateChallengeRequest {
  title: string;                    // max 255 chars, required
  description: string;              // required, rich text supported
  short_description?: string;       // max 500 chars
  category_id: string;              // required
  difficulty_level: 1 | 2 | 3 | 4 | 5;
  max_participants?: number;        // null = unlimited
  min_participants?: number;        // default: 1
  entry_fee?: number;               // default: 0.00
  
  // Timeline (all required)
  registration_start_date: string; // ISO 8601
  registration_end_date: string;
  submission_start_date: string;
  submission_end_date: string;
  evaluation_end_date: string;
  announcement_date: string;
  
  // Requirements & Rules
  submission_requirements: {
    allowed_file_types: string[];   // ['jpg', 'png', 'gif', 'mp4']
    max_file_size_mb: number;       // per file
    max_files_per_submission: number;
    required_fields: string[];      // ['title', 'description', 'concept_summary']
    min_description_length?: number;
  };
  
  judging_criteria: {
    name: string;
    description: string;
    weight: number;                 // percentage, must total 100%
    max_score: number;
    scoring_rubric?: any;
  }[];
  
  rules_and_guidelines: string;     // required
  
  // Rewards
  total_prize_pool?: number;        // default: 0.00
  prize_distribution?: {            // percentages must total 100%
    first: number;
    second?: number;
    third?: number;
    participation?: number;
  };
  nft_rewards?: boolean;
  point_rewards?: number;
  
  // Settings
  visibility?: 'public' | 'private' | 'invite_only';
  banner_image_url?: string;
  thumbnail_url?: string;
  search_tags?: string[];
  
  // Advanced Options
  rounds?: {
    name: string;
    description?: string;
    is_elimination: boolean;
    max_participants?: number;
    min_score_required?: number;
    duration_days: number;
  }[];
  
  auto_publish?: boolean;           // default: false (save as draft)
}
```

**Response**:
```typescript
interface CreateChallengeResponse {
  success: boolean;
  data: {
    challenge: Challenge;
    rounds: Round[];
    judging_criteria: JudgingCriteria[];
  };
  message: string;
}
```

**Validation Rules**:
- Timeline must be logical (start < end dates)
- Prize distribution percentages must total 100%
- Judging criteria weights must total 100%
- Entry fee must be >= 0
- At least 1 judging criteria required

#### PUT /challenges/{id}
**Description**: Update challenge (Owner/Admin only)  
**Access**: Challenge Owner or Admin  
**Note**: Some fields cannot be updated after registration starts

**Request Body**: Same as POST but all fields optional

**Business Rules**:
- Cannot update timeline if submissions already started
- Cannot change entry fee if participants already paid
- Cannot remove judging criteria if evaluations started
- Can only extend deadlines, not shorten them

#### DELETE /challenges/{id}
**Description**: Delete challenge (soft delete)  
**Access**: Challenge Owner or Super Admin  
**Note**: Cannot delete if participants exist

### 2. Challenge Status Management

#### POST /challenges/{id}/publish
**Description**: Publish draft challenge  
**Access**: Challenge Owner+

#### POST /challenges/{id}/unpublish  
**Description**: Unpublish challenge (if no participants)  
**Access**: Challenge Owner+

#### POST /challenges/{id}/cancel
**Description**: Cancel active challenge  
**Access**: Challenge Owner or Admin  
**Note**: Must provide cancellation reason

**Request Body**:
```typescript
interface CancelChallengeRequest {
  reason: string;                   // required
  refund_entry_fees: boolean;       // default: true
  notify_participants: boolean;     // default: true
  cancellation_message?: string;    // custom message to participants
}
```

### 3. Challenge Templates

#### GET /challenges/templates
**Description**: Get challenge templates  
**Access**: Contest Organizer+

#### POST /challenges/templates
**Description**: Save challenge as template  
**Access**: Challenge Owner

#### POST /challenges/from-template/{template_id}
**Description**: Create challenge from template  
**Access**: Contest Organizer+

---

## 👥 Participant Management APIs

### 1. Registration Workflow

#### POST /challenges/{challenge_id}/register
**Description**: Register for challenge  
**Access**: Authenticated User  
**Rate Limit**: 10 registrations/hour

**Request Body**:
```typescript
interface RegisterChallengeRequest {
  registration_data?: {             // custom registration fields
    portfolio_url?: string;
    experience_level?: string;
    motivation?: string;
    team_info?: {
      is_team_submission: boolean;
      team_members?: {
        user_id: string;
        role: string;
        confirmed: boolean;
      }[];
    };
  };
  accept_terms: boolean;            // required: true
  marketing_consent?: boolean;
  skip_payment?: boolean;           // for FREE contests (entry_fee = 0)
  payment_info?: {                  // ONLY if entry fee > 0
    payment_method: string;
    billing_address?: any;
  };
}
```

**Response**:
```typescript
interface RegisterResponse {
  success: boolean;
  data: {
    participant: {
      id: string;
      challenge_id: string;
      user_id: string;
      registered_at: string;
      status: 'registered' | 'payment_pending';
      entry_fee_paid: boolean;
      payment_required: boolean;     // FALSE for free contests
      payment_due_date?: string;     // NULL for free contests
      registration_number: string;   // unique identifier
    };
    challenge_info: {
      is_free_contest: boolean;
      entry_fee: number;
      workflow_info: string;          // "Users → Submit → Pay (Optional) → Round 1,2,3,4 → Result → NFT"
    };
    next_steps: string[];           // what user should do next
    payment_url?: string;           // ONLY if payment required
  };
  message: string;
}
```

**Business Rules**:
- Cannot register after registration deadline
- Cannot register if max participants reached
- **FREE contests**: entry_fee = 0, payment_required = false, entry_fee_paid = true
- **PAID contests**: Must pay entry fee within 24 hours
- Cannot register for same challenge twice

#### GET /challenges/{challenge_id}/participants
**Description**: Get challenge participants  
**Access**: Public (limited info) / Organizer (full info)

**Query Parameters**:
```typescript
interface ParticipantQueryParams {
  status?: 'registered' | 'active' | 'disqualified' | 'withdrawn';
  search?: string;                  // search by username
  sort?: 'registered_at' | 'username' | 'current_rank';
  page?: number;
  limit?: number;
}
```

#### GET /participants/me
**Description**: Get current user's participations  
**Access**: Authenticated User

**Response**:
```typescript
interface MyParticipationsResponse {
  success: boolean;
  data: {
    active_participations: ParticipationSummary[];
    past_participations: ParticipationSummary[];
    stats: {
      total_contests: number;
      wins: number;
      podium_finishes: number;
      average_rank: number;
      total_prize_money: number;
    };
  };
}
```

### 2. Participant Actions

#### POST /participants/{participant_id}/withdraw
**Description**: Withdraw from challenge  
**Access**: Participant Owner  
**Note**: Refund rules apply

**Request Body**:
```typescript
interface WithdrawRequest {
  reason?: string;
  request_refund: boolean;
}
```

#### PUT /participants/{participant_id}/status
**Description**: Update participant status (Admin only)  
**Access**: Challenge Owner or Admin  
**Possible statuses**: 'active', 'disqualified', 'withdrawn'

---

## 📝 Submission Management APIs

### 1. Submission CRUD

#### GET /challenges/{challenge_id}/submissions
**Description**: Get challenge submissions  
**Access**: Public (approved only) / Organizer (all) / Judge (assigned)

**Query Parameters**:
```typescript
interface SubmissionQueryParams {
  status?: 'submitted' | 'approved' | 'rejected' | 'under_review';
  round_id?: string;
  participant_id?: string;
  search?: string;                  // search in title/description
  sort?: 'submitted_at' | 'total_score' | 'round_rank';
  include_files?: boolean;          // include file details
  page?: number;
  limit?: number;
}
```

**Response**:
```typescript
interface SubmissionListResponse {
  success: boolean;
  data: {
    submissions: SubmissionSummary[];
    pagination: PaginationInfo;
    stats: {
      total_submissions: number;
      approved_count: number;
      pending_review: number;
      average_score: number;
    };
  };
}

interface SubmissionSummary {
  id: string;
  title: string;
  description: string;           // truncated for list view
  participant: {
    id: string;
    username: string;
    avatar_url?: string;
  };
  status: SubmissionStatus;
  submitted_at: string;
  total_score?: number;
  round_rank?: number;
  overall_rank?: number;
  file_count: number;
  primary_file: {
    id: string;
    thumbnail_url?: string;
    file_type: string;
  } | null;
  view_count: number;
  like_count: number;
  is_winner: boolean;
}
```

#### GET /submissions/{id}
**Description**: Get detailed submission  
**Access**: Public (if approved) / Participant Owner / Organizer / Judge

**Response**:
```typescript
interface SubmissionDetailResponse {
  success: boolean;
  data: {
    submission: {
      id: string;
      challenge_id: string;
      round_id?: string;
      participant: ParticipantInfo;
      title: string;
      description: string;
      concept_summary?: string;
      inspiration_story?: string;
      technical_notes?: string;
      submission_type: 'individual' | 'team' | 'collaboration';
      team_members?: TeamMember[];
      external_links?: ExternalLink[];
      status: SubmissionStatus;
      submitted_at: string;
      reviewed_at?: string;
      review_notes?: string;
      files: SubmissionFile[];
      evaluations: EvaluationSummary[];  // if accessible
      total_score?: number;
      average_score?: number;
      rankings: {
        round_rank?: number;
        overall_rank?: number;
      };
      engagement: {
        view_count: number;
        like_count: number;
        comment_count: number;
        share_count: number;
      };
      created_at: string;
      updated_at: string;
    };
    user_actions?: {                // if authenticated
      can_edit: boolean;
      can_delete: boolean;
      can_like: boolean;
      can_comment: boolean;
      has_liked: boolean;
    };
  };
}
```

#### POST /submissions
**Description**: Create new submission  
**Access**: Challenge Participant  
**Rate Limit**: 5 submissions/hour per participant

**Request Body** (multipart/form-data):
```typescript
interface CreateSubmissionRequest {
  challenge_id: string;             // required
  round_id?: string;                // if specific round
  title: string;                    // required, max 255 chars
  description: string;              // required, min 100 chars
  concept_summary?: string;         // max 1000 chars
  inspiration_story?: string;       // max 2000 chars
  technical_notes?: string;         // max 1500 chars
  submission_type: 'individual' | 'team' | 'collaboration';
  team_members?: {
    user_id: string;
    role: string;
    contribution_percentage: number;
  }[];
  external_links?: {
    type: 'portfolio' | 'social' | 'reference' | 'other';
    url: string;
    title?: string;
  }[];
  files: File[];                    // uploaded files
  file_metadata?: {
    [filename: string]: {
      description?: string;
      is_primary: boolean;
      display_order: number;
    };
  };
  save_as_draft?: boolean;          // default: false
}
```

**Response**:
```typescript
interface CreateSubmissionResponse {
  success: boolean;
  data: {
    submission: SubmissionDetail;
    upload_results: {
      successful_uploads: FileUploadResult[];
      failed_uploads: FileUploadError[];
      processing_jobs: ProcessingJob[];
    };
    next_steps: string[];
  };
  message: string;
}
```

**Validation Rules**:
- Must be registered participant
- Within submission timeline
- Files must meet requirements (type, size, count)
- Team members must be registered users
- Cannot submit after deadline

#### PUT /submissions/{id}
**Description**: Update submission  
**Access**: Submission Owner (before review deadline)  
**Note**: Cannot update after evaluation starts

#### DELETE /submissions/{id}
**Description**: Delete submission  
**Access**: Submission Owner or Admin  
**Note**: Cannot delete after evaluation starts

### 2. File Management

#### POST /submissions/{id}/files
**Description**: Add files to submission  
**Access**: Submission Owner  
**File Size Limit**: Per challenge requirements

**Request** (multipart/form-data):
```typescript
interface AddFilesRequest {
  files: File[];
  file_metadata?: {
    [filename: string]: {
      description?: string;
      is_primary?: boolean;
      display_order?: number;
    };
  };
}
```

#### DELETE /submissions/{id}/files/{file_id}
**Description**: Remove file from submission  
**Access**: Submission Owner

#### PUT /submissions/{id}/files/{file_id}/primary
**Description**: Set file as primary display file  
**Access**: Submission Owner

### 3. Submission Review Workflow

#### GET /admin/submissions/pending-review
**Description**: Get submissions pending review  
**Access**: Challenge Organizer or Admin

#### POST /admin/submissions/{id}/approve
**Description**: Approve submission  
**Access**: Challenge Organizer or Admin

**Request Body**:
```typescript
interface ApproveSubmissionRequest {
  review_notes?: string;
  approve_for_rounds?: string[];    // specific rounds if applicable
  featured?: boolean;               // mark as featured submission
}
```

#### POST /admin/submissions/{id}/reject
**Description**: Reject submission  
**Access**: Challenge Organizer or Admin

**Request Body**:
```typescript
interface RejectSubmissionRequest {
  review_notes: string;             // required explanation
  rejection_reason: 'policy_violation' | 'technical_requirements' | 'content_inappropriate' | 'other';
  allow_resubmission: boolean;
  feedback_for_improvement?: string;
}
```

#### POST /admin/submissions/{id}/request-revision
**Description**: Request submission revision  
**Access**: Challenge Organizer or Admin

**Request Body**:
```typescript
interface RequestRevisionRequest {
  revision_notes: string;           // required feedback
  required_changes: string[];       // specific changes needed
  revision_deadline: string;        // ISO 8601 datetime
  allow_file_changes: boolean;
}
```

---

## ⚖️ Judge Management APIs

### 1. Judge Assignment

#### GET /challenges/{challenge_id}/judges
**Description**: Get challenge judges  
**Access**: Public (basic info) / Organizer (detailed)

#### POST /challenges/{challenge_id}/judges
**Description**: Assign judge to challenge  
**Access**: Challenge Organizer or Admin

**Request Body**:
```typescript
interface AssignJudgeRequest {
  user_id: string;                  // judge user ID
  judge_type: 'head_judge' | 'expert_judge' | 'community_judge';
  rounds_assigned: string[];        // round IDs
  expertise_areas: string[];
  max_submissions_per_day?: number; // workload management
  notification_preferences: {
    email_reminders: boolean;
    deadline_alerts: boolean;
    new_submission_alerts: boolean;
  };
}
```

#### DELETE /challenges/{challenge_id}/judges/{judge_id}
**Description**: Remove judge from challenge  
**Access**: Challenge Organizer or Admin  
**Note**: Cannot remove if evaluations in progress

### 2. Judge Dashboard

#### GET /judges/dashboard
**Description**: Get judge dashboard data  
**Access**: Assigned Judge

**Response**:
```typescript
interface JudgeDashboardResponse {
  success: boolean;
  data: {
    active_assignments: JudgeAssignment[];
    pending_evaluations: SubmissionToEvaluate[];
    completed_evaluations_today: number;
    deadlines: {
      challenge_id: string;
      challenge_title: string;
      evaluation_deadline: string;
      submissions_remaining: number;
    }[];
    performance_stats: {
      total_evaluations: number;
      average_evaluation_time: number; // minutes
      consistency_score: number;        // vs other judges
      timeliness_score: number;
    };
  };
}
```

#### GET /judges/assignments/{assignment_id}/submissions
**Description**: Get submissions to evaluate  
**Access**: Assigned Judge

---

## 📊 Evaluation System APIs

### 1. Evaluation CRUD

#### GET /evaluations
**Description**: Get evaluations (filtered by access)  
**Access**: Judge (own evaluations) / Organizer (all for challenge)

#### POST /evaluations
**Description**: Create evaluation  
**Access**: Assigned Judge only  
**Rate Limit**: No limit (judges need flexibility)

**Request Body**:
```typescript
interface CreateEvaluationRequest {
  submission_id: string;            // required
  criteria_scores: {                // required, all criteria must be scored
    [criteria_id: string]: number;  // score within max_score range
  };
  overall_feedback?: string;        // optional but recommended
  strengths?: string;
  areas_for_improvement?: string;
  criteria_comments?: {             // detailed per-criteria feedback
    [criteria_id: string]: string;
  };
  confidence_level: 1 | 2 | 3 | 4 | 5; // required
  time_spent_minutes?: number;      // for analytics
  is_final: boolean;                // default: false (can be edited)
}
```

**Response**:
```typescript
interface CreateEvaluationResponse {
  success: boolean;
  data: {
    evaluation: {
      id: string;
      submission_id: string;
      judge_id: string;
      criteria_scores: Record<string, number>;
      total_score: number;
      max_possible_score: number;
      normalized_score: number;     // out of 100
      overall_feedback?: string;
      status: 'draft' | 'submitted' | 'finalized';
      confidence_level: number;
      created_at: string;
      updated_at: string;
    };
    submission_stats: {              // updated submission stats
      total_evaluations: number;
      average_score: number;
      evaluation_progress: number;   // percentage complete
    };
  };
  message: string;
}
```

**Validation Rules**:
- Judge must be assigned to challenge
- Submission must be approved và in evaluation phase
- All judging criteria must be scored
- Scores must be within valid range
- Cannot evaluate own submission

#### PUT /evaluations/{id}
**Description**: Update evaluation  
**Access**: Evaluation Author (before finalization)

#### POST /evaluations/{id}/finalize
**Description**: Finalize evaluation (cannot edit after)  
**Access**: Evaluation Author

#### DELETE /evaluations/{id}
**Description**: Delete evaluation  
**Access**: Evaluation Author (if not finalized) / Admin

### 2. Evaluation Analytics

#### GET /challenges/{challenge_id}/evaluation-progress
**Description**: Get evaluation progress for challenge  
**Access**: Challenge Organizer or Admin

**Response**:
```typescript
interface EvaluationProgressResponse {
  success: boolean;
  data: {
    overall_progress: {
      total_submissions: number;
      submissions_evaluated: number;
      percentage_complete: number;
      estimated_completion_date: string;
    };
    judge_progress: {
      judge_id: string;
      judge_name: string;
      assigned_submissions: number;
      completed_evaluations: number;
      progress_percentage: number;
      average_evaluation_time: number;
      behind_schedule: boolean;
    }[];
    evaluation_timeline: {
      date: string;
      evaluations_completed: number;
      cumulative_total: number;
    }[];
  };
}
```

### 3. Quality Assurance

#### GET /admin/evaluations/quality-check
**Description**: Get evaluations needing quality review  
**Access**: Admin or Head Judge

#### POST /admin/evaluations/{id}/dispute
**Description**: Dispute an evaluation  
**Access**: Challenge Organizer or Admin

**Request Body**:
```typescript
interface DisputeEvaluationRequest {
  dispute_reason: string;           // required
  disputed_criteria?: string[];     // specific criteria disputed
  supporting_evidence?: string;
  request_re_evaluation: boolean;
}
```

---

## 🏅 Results & Rewards APIs

### 1. Results Calculation

#### POST /challenges/{challenge_id}/calculate-results
**Description**: Calculate và finalize challenge results  
**Access**: Challenge Organizer or Admin  
**Note**: Can only be done after evaluation deadline

**Request Body**:
```typescript
interface CalculateResultsRequest {
  round_id?: string;                // calculate for specific round
  tie_breaking_method: 'average_score' | 'judge_preference' | 'manual';
  manual_adjustments?: {
    submission_id: string;
    new_rank: number;
    reason: string;
  }[];
  announcement_delay_hours?: number; // delay before public announcement
}
```

**Response**:
```typescript
interface CalculateResultsResponse {
  success: boolean;
  data: {
    results: {
      submission_id: string;
      participant_id: string;
      final_rank: number;
      total_score: number;
      score_breakdown: Record<string, number>;
      award_type?: string;
      award_title?: string;
      monetary_prize: number;
      point_reward: number;
    }[];
    summary: {
      total_participants: number;
      total_submissions: number;
      average_score: number;
      score_distribution: number[];
      prize_pool_distributed: number;
    };
    winners: {
      first_place?: ResultEntry;
      second_place?: ResultEntry;
      third_place?: ResultEntry;
      special_awards?: ResultEntry[];
    };
    next_steps: string[];
  };
  message: string;
}
```

#### GET /challenges/{challenge_id}/results
**Description**: Get challenge results  
**Access**: Public (after announcement) / Organizer (anytime)

#### GET /challenges/{challenge_id}/leaderboard
**Description**: Get real-time leaderboard  
**Access**: Public (if challenge allows) / Participants

**Query Parameters**:
```typescript
interface LeaderboardParams {
  round_id?: string;
  limit?: number;                   // default: 50
  include_scores?: boolean;         // detailed scores vs just rankings
  include_submissions?: boolean;    // include submission previews
  real_time?: boolean;              // live updates during evaluation
}
```

### 2. Prize Distribution & NFT Minting

#### POST /challenges/{challenge_id}/announce-results
**Description**: Announce final results (REQUIRED before NFT minting)  
**Access**: Challenge Organizer or Admin  
**Note**: This must be called BEFORE any NFT minting can occur

**Request Body**:
```typescript
interface AnnounceResultsRequest {
  final_rankings: {
    submission_id: string;
    final_rank: number;
    award_type: string;
    award_title: string;
  }[];
  announcement_message: string;
  public_announcement: boolean;     // make results public
  schedule_nft_minting: boolean;    // auto-start NFT minting for winners
}
```

#### POST /results/{result_id}/prepare-nft-mint
**Description**: Prepare NFT minting for winner (ONLY after results announced)  
**Access**: Challenge Organizer or Admin

**Request Body**:
```typescript
interface PrepareNFTMintRequest {
  nft_metadata: {                   // required for NFT rewards
    name: string;
    description: string;
    image_url: string;
    attributes: {
      trait_type: string;
      value: string | number;
    }[];
    challenge_info: {
      challenge_title: string;
      award_type: string;
      completion_date: string;
    };
  };
  recipient_wallet: string;         // winner's wallet address
  collection_id?: string;           // challenge-specific collection
}
```

#### POST /results/{result_id}/mint-nft
**Description**: Execute NFT minting (ONLY after results announced)  
**Access**: System or Admin  
**Note**: Cannot be called until challenge status = 'completed'

**Request Body**:
```typescript
interface MintNFTRequest {
  force_mint?: boolean;             // override safety checks (admin only)
  gas_limit?: number;               // custom gas limit
  priority_fee?: number;            // for faster minting
}
```

#### POST /results/{result_id}/distribute-prize
**Description**: Distribute other prizes (money, points)  
**Access**: Challenge Organizer or Admin

**Request Body**:
```typescript
interface DistributePrizeRequest {
  distribution_method: 'wallet_transfer' | 'point_award' | 'manual';
  wallet_address?: string;          // for crypto prizes
  manual_instructions?: string;     // for manual distribution
  notification_message?: string;    // custom winner message
  // NFT distribution removed - handled by separate NFT endpoints
}
```

#### GET /results/my-winnings
**Description**: Get current user's winnings  
**Access**: Authenticated User

**Response**:
```typescript
interface MyWinningsResponse {
  success: boolean;
  data: {
    total_earnings: {
      monetary_prizes: number;
      point_rewards: number;
      nft_rewards: number;
    };
    recent_winnings: WinningEntry[];
    pending_distributions: PendingPrize[];
    distribution_history: DistributionHistory[];
    tax_documents?: TaxDocument[];  // for significant winnings
  };
}
```

---

## 🔔 Notification System APIs

### 1. Notification Management

#### GET /notifications
**Description**: Get user notifications  
**Access**: Authenticated User

**Query Parameters**:
```typescript
interface NotificationParams {
  type?: 'contest' | 'evaluation' | 'reward' | 'system';
  status?: 'pending' | 'sent' | 'delivered' | 'read';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  challenge_id?: string;
  unread_only?: boolean;
  page?: number;
  limit?: number;
}
```

#### POST /notifications/{id}/mark-read
**Description**: Mark notification as read  
**Access**: Notification Owner

#### POST /notifications/mark-all-read
**Description**: Mark all notifications as read  
**Access**: Authenticated User

### 2. Notification Preferences

#### GET /notifications/preferences
**Description**: Get notification preferences  
**Access**: Authenticated User

#### PUT /notifications/preferences
**Description**: Update notification preferences  
**Access**: Authenticated User

**Request Body**:
```typescript
interface NotificationPreferences {
  channels: {
    email: boolean;
    push: boolean;
    app: boolean;
  };
  types: {
    challenge_updates: boolean;
    submission_status: boolean;
    evaluation_results: boolean;
    prize_notifications: boolean;
    marketing: boolean;
  };
  frequency: {
    immediate: string[];            // notification types for immediate delivery
    daily_digest: string[];         // types for daily summary
    weekly_digest: string[];        // types for weekly summary
  };
  quiet_hours: {
    enabled: boolean;
    start_time: string;             // HH:mm format
    end_time: string;
    timezone: string;
  };
}
```

---

## 📈 Analytics & Reporting APIs

### 1. Contest Analytics

#### GET /analytics/challenges/{challenge_id}
**Description**: Get detailed challenge analytics  
**Access**: Challenge Organizer or Admin

**Response**:
```typescript
interface ChallengeAnalyticsResponse {
  success: boolean;
  data: {
    overview: {
      total_views: number;
      unique_visitors: number;
      registration_rate: number;     // registrations / views
      submission_rate: number;       // submissions / registrations
      completion_rate: number;       // completed submissions / started
    };
    timeline_metrics: {
      date: string;
      views: number;
      registrations: number;
      submissions: number;
    }[];
    participant_demographics: {
      age_distribution: AgeGroup[];
      location_distribution: LocationStats[];
      experience_levels: ExperienceStats[];
    };
    submission_analytics: {
      submission_types: TypeStats[];
      file_type_distribution: FileTypeStats[];
      average_file_size: number;
      quality_metrics: QualityMetrics;
    };
    engagement_metrics: {
      average_session_duration: number;
      pages_per_session: number;
      bounce_rate: number;
      social_shares: SocialShareStats[];
    };
    judge_performance: {
      evaluation_efficiency: number;
      consistency_scores: number[];
      feedback_quality_score: number;
    };
    financial_metrics: {
      entry_fees_collected: number;
      prizes_distributed: number;
      operational_costs: number;
      roi: number;
    };
  };
}
```

#### GET /analytics/dashboard
**Description**: Get platform-wide analytics dashboard  
**Access**: Admin

### 2. Reporting

#### GET /reports/challenges
**Description**: Generate challenge performance report  
**Access**: Admin or Challenge Organizer

**Query Parameters**:
```typescript
interface ReportParams {
  start_date: string;
  end_date: string;
  challenge_ids?: string[];
  format: 'json' | 'csv' | 'pdf';
  include_sections: ('overview' | 'participants' | 'submissions' | 'financials')[];
}
```

#### GET /reports/financial-summary
**Description**: Generate financial summary report  
**Access**: Admin

---

## 🛠️ Administrative APIs

### 1. System Management & Dashboard

#### GET /admin/dashboard
**Description**: Get comprehensive admin dashboard data  
**Access**: Admin+

**Response**:
```typescript
interface AdminDashboardResponse {
  success: boolean;
  data: {
    platform_health: {
      system_uptime: number;           // percentage
      active_challenges: number;
      active_participants: number;
      pending_evaluations: number;
      error_rate: number;              // percentage
    };
    real_time_metrics: {
      users_online: number;
      contests_in_progress: number;
      files_uploading: number;
      nfts_minting: number;
    };
    financial_overview: {
      today_revenue: number;
      month_revenue: number;
      pending_payouts: number;
      commission_earned: number;
    };
    content_moderation: {
      submissions_pending_review: number;
      flagged_content: number;
      appeals_pending: number;
      banned_users_today: number;
    };
    recent_activities: AdminActivity[];
    system_alerts: SystemAlert[];
  };
}
```

#### GET /admin/health
**Description**: Get detailed system health  
**Access**: Admin

#### GET /admin/metrics
**Description**: Get system performance metrics  
**Access**: Admin

#### POST /admin/maintenance-mode
**Description**: Enable/disable maintenance mode  
**Access**: Super Admin

**Request Body**:
```typescript
interface MaintenanceModeRequest {
  enabled: boolean;
  message?: string;
  estimated_duration_minutes?: number;
  affected_services?: string[];       // specific services to maintain
  notify_users: boolean;              // send maintenance notifications
  allow_admin_access: boolean;        // allow admin access during maintenance
}
```

#### GET /admin/system-settings
**Description**: Get all system settings  
**Access**: Admin+

#### PUT /admin/system-settings/{setting_key}
**Description**: Update system setting  
**Access**: Super Admin

**Request Body**:
```typescript
interface UpdateSettingRequest {
  setting_value: any;                 // new value
  change_reason: string;              // why changing
  notify_affected_users?: boolean;    // if users should be notified
  schedule_restart?: boolean;         // if system restart needed
}
```

### 2. User Management & Moderation

#### GET /admin/users
**Description**: Get users with filtering và admin tools  
**Access**: Admin

**Query Parameters**:
```typescript
interface AdminUserQueryParams {
  status?: 'active' | 'suspended' | 'banned' | 'pending_verification';
  risk_level?: 'low' | 'medium' | 'high' | 'critical';
  registration_date_from?: string;
  registration_date_to?: string;
  has_violations?: boolean;
  search?: string;                    // email, username, name
  sort?: 'created_at' | 'last_active' | 'violation_count' | 'total_spent';
  page?: number;
  limit?: number;
}
```

#### GET /admin/users/{user_id}/profile
**Description**: Get detailed user profile for admin review  
**Access**: Admin

**Response**:
```typescript
interface AdminUserProfileResponse {
  success: boolean;
  data: {
    user_info: {
      id: string;
      username: string;
      email: string;
      profile_data: any;
      registration_date: string;
      last_active: string;
      verification_status: string;
    };
    activity_summary: {
      contests_participated: number;
      submissions_created: number;
      total_spent: number;
      violations_count: number;
      reputation_score: number;
    };
    recent_activities: UserActivity[];
    violations_history: Violation[];
    financial_summary: {
      total_payments: number;
      refunds_received: number;
      prizes_won: number;
    };
    risk_assessment: {
      risk_level: 'low' | 'medium' | 'high' | 'critical';
      risk_factors: string[];
      recommendation: string;
    };
  };
}
```

#### POST /admin/users/{user_id}/ban
**Description**: Ban user from platform  
**Access**: Admin

**Request Body**:
```typescript
interface BanUserRequest {
  ban_reason: string;                 // required
  ban_duration_days?: number;         // null = permanent
  ban_scope: 'platform' | 'contests' | 'submissions' | 'judging';
  notify_user: boolean;
  refund_active_entries: boolean;
  public_reason?: string;             // public-facing reason
}
```

#### POST /admin/users/{user_id}/unban
**Description**: Unban user  
**Access**: Admin

#### GET /admin/users/suspicious-activity
**Description**: Get users with suspicious activity  
**Access**: Admin

### 3. Challenge Management

#### GET /admin/challenges
**Description**: Get all challenges with admin details  
**Access**: Admin

**Query Parameters**:
```typescript
interface AdminChallengeQueryParams {
  status?: 'draft' | 'published' | 'active' | 'completed' | 'cancelled';
  requires_attention?: boolean;       // challenges needing admin review
  has_issues?: boolean;               // challenges with reported issues
  organizer_id?: string;
  created_date_from?: string;
  created_date_to?: string;
  min_participants?: number;
  max_participants?: number;
  search?: string;
  sort?: 'created_at' | 'participant_count' | 'prize_pool' | 'issue_count';
}
```

#### POST /admin/challenges/{challenge_id}/force-status
**Description**: Force change challenge status (admin override)  
**Access**: Admin

**Request Body**:
```typescript
interface ForceStatusChangeRequest {
  new_status: string;
  admin_reason: string;               // required explanation
  notify_participants: boolean;
  refund_entry_fees: boolean;
  send_public_announcement: boolean;
}
```

#### POST /admin/challenges/{challenge_id}/extend-deadline
**Description**: Extend challenge deadlines  
**Access**: Admin

#### POST /admin/challenges/{challenge_id}/disqualify-participant
**Description**: Disqualify participant  
**Access**: Challenge Organizer or Admin

### 4. Submission Review & Content Moderation

#### GET /admin/submissions/flagged
**Description**: Get flagged submissions needing review  
**Access**: Admin

#### GET /admin/submissions/pending-review
**Description**: Get submissions pending admin review  
**Access**: Admin

#### POST /admin/submissions/{submission_id}/moderate
**Description**: Take moderation action on submission  
**Access**: Admin

**Request Body**:
```typescript
interface ModerateSubmissionRequest {
  action: 'approve' | 'reject' | 'flag' | 'request_revision';
  moderation_reason: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  violation_categories?: string[];    // content policy violations
  notify_user: boolean;
  notify_organizer: boolean;
  public_reason?: string;
}
```

### 5. Judge Management

#### GET /admin/judges
**Description**: Get all judges with performance metrics  
**Access**: Admin

#### POST /admin/judges/{judge_id}/review-performance
**Description**: Conduct judge performance review  
**Access**: Admin

**Request Body**:
```typescript
interface JudgePerformanceReview {
  review_period_start: string;
  review_period_end: string;
  performance_rating: 1 | 2 | 3 | 4 | 5;
  consistency_score: number;
  timeliness_score: number;
  feedback_quality_score: number;
  review_comments: string;
  recommendations: string[];
  action_required?: 'none' | 'additional_training' | 'probation' | 'removal';
}
```

### 6. Financial Management

#### GET /admin/financials/overview
**Description**: Get financial overview và analytics  
**Access**: Admin

#### GET /admin/financials/transactions
**Description**: Get all financial transactions  
**Access**: Admin

#### POST /admin/financials/process-refund
**Description**: Process manual refund  
**Access**: Admin

**Request Body**:
```typescript
interface ProcessRefundRequest {
  user_id: string;
  amount: number;
  reason: string;
  refund_method: 'original_payment' | 'platform_credit' | 'manual';
  transaction_reference?: string;
  notify_user: boolean;
}
```

### 7. Reports & Analytics

#### GET /admin/reports/platform-health
**Description**: Generate platform health report  
**Access**: Admin

#### GET /admin/reports/user-behavior
**Description**: Generate user behavior analytics report  
**Access**: Admin

#### POST /admin/reports/custom
**Description**: Generate custom report  
**Access**: Admin

**Request Body**:
```typescript
interface CustomReportRequest {
  report_type: 'financial' | 'user_activity' | 'contest_performance' | 'content_moderation';
  date_range: {
    start_date: string;
    end_date: string;
  };
  filters: Record<string, any>;
  grouping?: string[];                // group by specific fields
  metrics: string[];                  // which metrics to include
  format: 'json' | 'csv' | 'pdf';
  email_results: boolean;
}
```

### 8. Admin Action Logging

#### GET /admin/actions
**Description**: Get admin action history  
**Access**: Super Admin

#### POST /admin/actions/{action_id}/reverse
**Description**: Reverse an admin action (if reversible)  
**Access**: Super Admin

**Request Body**:
```typescript
interface ReverseActionRequest {
  reversal_reason: string;
  notify_affected_users: boolean;
  compensation_required?: boolean;
}
```

### 9. Round Management với Break Periods

#### GET /admin/challenges/{challenge_id}/rounds
**Description**: Get round status với break period information  
**Access**: Admin

**Response**:
```typescript
interface AdminRoundsResponse {
  success: boolean;
  data: {
    rounds: {
      id: string;
      round_number: number;
      name: string;
      status: 'upcoming' | 'active' | 'evaluation' | 'break' | 'completed';
      timeline: {
        start_date: string;
        end_date: string;
        evaluation_deadline: string;
        break_start_date?: string;
        break_end_date?: string;
        break_duration_hours: number;
      };
      participants: {
        total: number;
        advancing: number;
        eliminated: number;
      };
      evaluation_progress: {
        submissions_evaluated: number;
        total_submissions: number;
        judges_completed: number;
        total_judges: number;
      };
      break_activities?: {
        participant_preparation: boolean;
        judge_calibration: boolean;
        admin_review: boolean;
      };
    }[];
    overall_progress: number;         // percentage complete
    next_milestone: string;
    admin_actions_required: string[];
  };
}
```

#### POST /admin/rounds/{round_id}/manage-break
**Description**: Manage round break periods  
**Access**: Admin

**Request Body**:
```typescript
interface ManageBreakRequest {
  action: 'extend' | 'shorten' | 'skip' | 'pause';
  new_duration_hours?: number;
  reason: string;
  notify_participants: boolean;
  notify_judges: boolean;
}
```

#### POST /admin/rounds/{round_id}/force-advance
**Description**: Force advance round (admin override)  
**Access**: Admin

**Request Body**:
```typescript
interface ForceAdvanceRequest {
  skip_break_period: boolean;
  advance_criteria_override?: any;
  admin_justification: string;
  notify_all_stakeholders: boolean;
}
```

---

## 🚨 Error Handling

### Standard Error Response Format
```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: string;                   // machine-readable error code
    message: string;                // human-readable message
    details?: any;                  // additional error context
    field_errors?: {                // validation errors
      [field: string]: string[];
    };
    suggestion?: string;            // how to fix the error
  };
  timestamp: string;
  request_id: string;               // for tracking/debugging
}
```

### Common Error Codes

| HTTP Status | Error Code | Description |
|-------------|------------|-------------|
| 400 | `INVALID_REQUEST` | Malformed request data |
| 400 | `VALIDATION_ERROR` | Field validation failed |
| 401 | `UNAUTHORIZED` | Invalid or missing authentication |
| 403 | `FORBIDDEN` | Insufficient permissions |
| 404 | `NOT_FOUND` | Resource not found |
| 409 | `CONFLICT` | Resource state conflict |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Server error |

### Business Logic Error Codes

| Error Code | Description |
|------------|-------------|
| `CHALLENGE_CLOSED` | Registration/submission period ended |
| `MAX_PARTICIPANTS_REACHED` | Challenge is full |
| `ALREADY_REGISTERED` | User already registered for challenge |
| `PAYMENT_REQUIRED` | Entry fee payment needed (non-free contest) |
| `PAYMENT_NOT_REQUIRED` | Attempting to pay for free contest |
| `PAYMENT_OVERDUE` | Payment deadline exceeded (24 hours) |
| `FILE_TOO_LARGE` | File exceeds size limits |
| `INVALID_FILE_TYPE` | File type not allowed |
| `SUBMISSION_DEADLINE_PASSED` | Cannot submit after deadline |
| `EVALUATION_IN_PROGRESS` | Cannot modify during evaluation |
| `INSUFFICIENT_BALANCE` | Not enough funds for entry fee |
| `JUDGE_NOT_ASSIGNED` | Judge not assigned to this challenge |
| `RESULTS_NOT_ANNOUNCED` | Results must be announced before NFT minting |
| `NFT_MINTING_NOT_ELIGIBLE` | User not eligible for NFT reward |
| `NFT_ALREADY_MINTED` | NFT already minted for this result |
| `CHALLENGE_NOT_COMPLETED` | Challenge must be completed before NFT minting |
| `ROUNDS_NOT_FINISHED` | All rounds must be completed first |

## 🔄 Real-time Updates

### WebSocket Events
```typescript
// Connection: ws://localhost:7011/ws?token={jwt_token}

interface WebSocketMessage {
  event: string;
  data: any;
  timestamp: string;
}

// Challenge Events
'challenge:status_changed' | 'challenge:deadline_approaching' | 'challenge:new_submission'

// Participant Events  
'participant:registered' | 'participant:status_updated' | 'participant:notification'

// Submission Events
'submission:status_changed' | 'submission:evaluation_completed' | 'submission:comment_added'

// Evaluation Events
'evaluation:assigned' | 'evaluation:completed' | 'evaluation:disputed'

// Results Events
'results:calculated' | 'results:announced' | 'prize:distributed'
```

---

**API Summary:**
- **97 total endpoints** covering complete challenge workflow
- **RESTful design** với consistent patterns
- **Comprehensive error handling** với business-specific codes
- **Real-time capabilities** via WebSocket
- **Role-based access control** integrated
- **File upload support** với validation
- **Analytics và reporting** built-in
- **Scalable pagination** và filtering
- **Rate limiting** for security