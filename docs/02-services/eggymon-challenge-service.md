# Eggymon Challenge Service - NFT Contest Platform

## Tổng quan

**Eggymon Challenge Service** là dịch vụ quản lý cuộc thi NFT trong hệ thống microservice. Service cung cấp platform hoàn chỉnh cho multi-round challenges với optional entry fees, judge evaluation system, và NFT rewards.

### Thông tin cơ bản

- **Port**: 7011
- **Database**: `eggymondb` (NeonDB PostgreSQL)
- **Status**: ✅ Production Ready
- **Version**: 1.0.0
- **Dependencies**:
  - Auth Service (Authentication)
  - User Service (Participant profiles)
  - Storage Service (Submission files)
  - Payment Service (Entry fees)
  - NFT Service (NFT rewards)
  - P-Point Service (Point rewards)

## Tính năng chính

### 1. Challenge Management

- **Challenge Creation**: Tạo cuộc thi với full configuration
- **Multi-round Support**: Nhiều vòng thi với elimination
- **Free & Paid Contests**: Optional entry fees
- **Registration Management**: Open/close registration
- **Submission Deadlines**: Configurable submission windows
- **Judging Criteria**: Custom evaluation criteria
- **Prize Distribution**: Monetary, NFT, Points rewards

### 2. Round Management

- **Round Scheduling**: Start/end dates cho mỗi vòng
- **Elimination Rounds**: Auto-eliminate based on scores
- **Break Periods**: Rest time giữa các vòng
- **Advancement Criteria**: Percentage hoặc score threshold
- **Round Analytics**: Track performance per round

### 3. Participant Management

- **Registration**: User registration với optional payment
- **Payment Tracking**: Entry fee payment status
- **Status Tracking**: Registered, Qualified, Submitted, Eliminated, Winner
- **Notification Preferences**: Custom notification settings
- **Elimination Logic**: Auto-eliminate based on performance

### 4. Submission System

- **Multi-file Uploads**: Support nhiều files per submission
- **File Categories**: Image, Video, Audio, Document, Archive
- **Draft & Submit**: Save draft và submit later
- **Submission Editing**: Update before deadline
- **Public Gallery**: Optional public display
- **Content Moderation**: Flag inappropriate content

### 5. Judge & Evaluation

- **Judge Assignment**: Assign judges to challenges
- **Expertise Areas**: Match judges với challenge type
- **Score Breakdown**: Multi-criteria evaluation
- **Feedback System**: Detailed feedback cho participants
- **Dispute Resolution**: Handle evaluation disputes
- **Judge Compensation**: Track và pay judges

### 6. Results & Rewards

- **Automated Ranking**: Calculate ranks based on scores
- **Award Types**: Gold, Silver, Bronze, Special awards
- **NFT Minting**: Auto-mint NFTs cho winners
- **Prize Distribution**: Automatic payment processing
- **Public Announcement**: Results announcement
- **Featured Winners**: Highlight top submissions

### 7. Social & Engagement

- **Submission Reactions**: Like, Love, Wow, etc.
- **Comments**: Nested comments on submissions
- **Comment Moderation**: Approve/reject comments
- **View Tracking**: Track submission views

### 8. Analytics & Reporting

- **Contest Analytics**: Registration, submission, engagement stats
- **Admin Dashboard**: Real-time metrics
- **Performance Reports**: Challenge performance
- **Revenue Tracking**: Entry fees, costs, profit

## API Endpoints

### Challenge Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/challenges` | List challenges | ❌ Public |
| GET | `/api/challenges/:id` | Get challenge details | ❌ Public |
| POST | `/api/challenges` | Create challenge | ✅ Admin |
| PUT | `/api/challenges/:id` | Update challenge | ✅ Admin |
| DELETE | `/api/challenges/:id` | Delete challenge | ✅ Admin |
| POST | `/api/challenges/:id/publish` | Publish challenge | ✅ Admin |
| GET | `/api/challenges/featured` | Get featured challenges | ❌ Public |
| GET | `/api/challenges/trending` | Get trending challenges | ❌ Public |

### Registration & Participation

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/challenges/:id/register` | Register for challenge | ✅ |
| GET | `/api/challenges/:id/participants` | List participants | ❌ Public |
| GET | `/api/challenges/:id/my-registration` | Get registration status | ✅ |
| POST | `/api/challenges/:id/payment` | Submit payment | ✅ |
| PUT | `/api/challenges/:id/registration` | Update registration | ✅ |

### Round Management

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/challenges/:id/rounds` | List rounds | ❌ Public |
| GET | `/api/rounds/:id` | Get round details | ❌ Public |
| POST | `/api/challenges/:id/rounds` | Create round | ✅ Admin |
| PUT | `/api/rounds/:id` | Update round | ✅ Admin |
| DELETE | `/api/rounds/:id` | Delete round | ✅ Admin |
| POST | `/api/rounds/:id/start` | Start round | ✅ Admin |
| POST | `/api/rounds/:id/end` | End round | ✅ Admin |

### Submission Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/submissions` | Create submission | ✅ Participant |
| GET | `/api/submissions/:id` | Get submission | ✅ |
| PUT | `/api/submissions/:id` | Update submission | ✅ Owner |
| DELETE | `/api/submissions/:id` | Delete submission | ✅ Owner |
| POST | `/api/submissions/:id/submit` | Submit (finalize) | ✅ Owner |
| GET | `/api/challenges/:id/submissions` | List submissions | ❌ Public |
| POST | `/api/submissions/:id/files` | Upload files | ✅ Owner |
| DELETE | `/api/submissions/:id/files/:fileId` | Delete file | ✅ Owner |

### Evaluation Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/evaluations/pending` | Get pending evaluations | ✅ Judge |
| POST | `/api/evaluations` | Create evaluation | ✅ Judge |
| PUT | `/api/evaluations/:id` | Update evaluation | ✅ Judge |
| POST | `/api/evaluations/:id/submit` | Submit evaluation | ✅ Judge |
| GET | `/api/submissions/:id/evaluations` | Get submission evaluations | ✅ |

### Judge Management

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/challenges/:id/judges` | List judges | ✅ Admin |
| POST | `/api/challenges/:id/judges` | Assign judge | ✅ Admin |
| PUT | `/api/judges/:id` | Update judge | ✅ Admin |
| DELETE | `/api/judges/:id` | Remove judge | ✅ Admin |
| POST | `/api/judges/:id/accept` | Accept invitation | ✅ Judge |
| POST | `/api/judges/:id/decline` | Decline invitation | ✅ Judge |

### Results & Awards

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/challenges/:id/results` | Get results | ❌ Public |
| POST | `/api/challenges/:id/announce` | Announce results | ✅ Admin |
| POST | `/api/results/:id/distribute-prize` | Distribute prize | ✅ Admin |
| GET | `/api/results/my-results` | Get my results | ✅ |

### Social Features

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/submissions/:id/react` | React to submission | ✅ |
| DELETE | `/api/submissions/:id/react` | Remove reaction | ✅ |
| POST | `/api/submissions/:id/comments` | Comment on submission | ✅ |
| PUT | `/api/comments/:id` | Update comment | ✅ Owner |
| DELETE | `/api/comments/:id` | Delete comment | ✅ Owner |
| POST | `/api/comments/:id/like` | Like comment | ✅ |

### Analytics

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/challenges/:id/analytics` | Challenge analytics | ✅ Admin |
| GET | `/api/admin/dashboard` | Admin dashboard metrics | ✅ Admin |

### Categories & Templates

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/categories` | List categories | ❌ Public |
| GET | `/api/templates` | List challenge templates | ✅ |
| POST | `/api/templates` | Create template | ✅ Admin |

## Database Schema

Eggymon Challenge Service sử dụng **16 tables** với **15 enums**:

### Core Entities

**1. Challenge** - Main challenge entity
**2. Round** - Multi-round support
**3. Participant** - User registrations
**4. Submission** - Participant submissions
**5. SubmissionFile** - File uploads
**6. Judge** - Judge assignments
**7. Evaluation** - Judge evaluations
**8. Result** - Final results & awards

### Supporting Entities

**9. SubmissionReaction** - Likes, loves, wows
**10. SubmissionComment** - Comments with threading
**11. CommentLike** - Comment likes
**12. JudgingCriterion** - Evaluation criteria
**13. Notification** - User notifications
**14. ContestAnalytic** - Analytics data
**15. ChallengeCategory** - Categorization
**16. ChallengeTemplate** - Reusable templates
**17. AdminAction** - Admin audit trail
**18. SystemSetting** - System configuration
**19. AdminDashboardMetric** - Dashboard metrics

### Key Schema Details

```prisma
model Challenge {
  id                     String              @id
  title                  String
  description            String
  categoryId             String?
  difficultyLevel        Int?
  maxParticipants        Int?
  minParticipants        Int                 @default(1)
  entryFee               Decimal             @default(0)
  isFreeContest          Boolean             @default(true)
  registrationStartDate  DateTime
  registrationEndDate    DateTime
  submissionStartDate    DateTime
  submissionEndDate      DateTime
  evaluationEndDate      DateTime
  announcementDate       DateTime
  submissionRequirements Json
  judgingCriteria        Json
  rulesAndGuidelines     String
  totalPrizePool         Decimal             @default(0)
  prizeDistribution      Json?
  nftRewards             Boolean             @default(false)
  pointRewards           Int                 @default(0)
  status                 ChallengeStatus     @default(DRAFT)
  visibility             ChallengeVisibility @default(PUBLIC)
  // ... và nhiều fields khác
}
```

## Challenge Lifecycle

### 1. Creation Phase
```
1. Admin creates challenge
2. Configure rounds, criteria, prizes
3. Set registration & submission dates
4. Assign judges
5. Publish challenge
```

### 2. Registration Phase
```
1. Users register
2. Pay entry fee (if required)
3. Admin approves participants
4. Registration closes
```

### 3. Submission Phase
```
1. Participants upload submissions
2. Multiple rounds if configured
3. Break periods between rounds
4. Auto-eliminate based on scores
```

### 4. Evaluation Phase
```
1. Judges evaluate submissions
2. Score breakdown per criteria
3. Provide feedback
4. Calculate rankings
```

### 5. Results Phase
```
1. Calculate final ranks
2. Distribute prizes
3. Mint NFTs for winners
4. Award points
5. Announce results publicly
```

## Multi-round System

### Round Configuration

```json
{
  "rounds": [
    {
      "name": "Qualifying Round",
      "roundNumber": 1,
      "isElimination": true,
      "startDate": "2024-01-01",
      "endDate": "2024-01-07",
      "evaluationDeadline": "2024-01-10",
      "breakStartDate": "2024-01-10",
      "breakEndDate": "2024-01-12",
      "breakDurationHours": 48,
      "advancementPercentage": 50,
      "minScoreRequired": 70
    }
  ]
}
```

### Elimination Logic

```typescript
// After round evaluation
const participants = await getRoundParticipants(roundId);
const sortedByScore = participants.sort((a, b) => b.totalScore - a.totalScore);

const advanceCount = Math.ceil(participants.length * advancementPercentage / 100);
const advancing = sortedByScore.slice(0, advanceCount);
const eliminated = sortedByScore.slice(advanceCount);

// Mark eliminated
await eliminateParticipants(eliminated);
```

## Payment Integration

### Entry Fee Flow

```
1. User registers: POST /api/challenges/:id/register
2. If entry fee > 0:
   - Create payment intent (Payment Service)
   - User pays via crypto
   - Webhook confirms payment
   - Update participant status to QUALIFIED
3. If free contest:
   - Auto-qualify participant
```

## NFT Rewards

### Minting Flow

```
1. Challenge completes
2. Calculate rankings
3. For top winners (e.g., top 3):
   - Generate NFT metadata
   - Call NFT Service to mint
   - Assign NFT to winner
   - Update result status
```

### NFT Metadata

```json
{
  "name": "Challenge Winner #1",
  "description": "Winner of Amazing Contest 2024",
  "image": "ipfs://...",
  "attributes": [
    { "trait_type": "Contest", "value": "Amazing Contest" },
    { "trait_type": "Rank", "value": "1st Place" },
    { "trait_type": "Score", "value": "98.5" },
    { "trait_type": "Date", "value": "2024-01-15" }
  ]
}
```

## Evaluation System

### Judging Criteria

```json
{
  "criteria": [
    {
      "name": "Creativity",
      "description": "Độ sáng tạo",
      "weight": 0.3,
      "maxScore": 100
    },
    {
      "name": "Technical Skill",
      "description": "Kỹ năng kỹ thuật",
      "weight": 0.4,
      "maxScore": 100
    },
    {
      "name": "Originality",
      "description": "Tính độc đáo",
      "weight": 0.3,
      "maxScore": 100
    }
  ]
}
```

### Score Calculation

```typescript
// Per judge evaluation
const totalScore = criteria.reduce((sum, criterion) => {
  const criterionScore = scores[criterion.name];
  const weightedScore = criterionScore * criterion.weight;
  return sum + weightedScore;
}, 0);

// Average across all judges
const averageScore = evaluations.reduce((sum, eval) => 
  sum + eval.totalScore, 0
) / evaluations.length;
```

## Notification System

### Notification Types

- **CHALLENGE_CREATED**: New challenge published
- **REGISTRATION_CONFIRMED**: Registration successful
- **PAYMENT_REMINDER**: Entry fee payment due
- **SUBMISSION_REMINDER**: Submission deadline approaching
- **ROUND_STARTED**: New round started
- **ROUND_BREAK**: Break period started
- **EVALUATION_COMPLETE**: Scores available
- **RESULTS_ANNOUNCED**: Winners announced
- **NFT_MINTED**: NFT reward minted
- **PRIZE_DISTRIBUTED**: Prize sent

### Notification Channels

- **Email**: Email notifications
- **SMS**: SMS alerts
- **In-app**: In-app notifications
- **Push**: Mobile push notifications

## Database Schema

Challenge Service sử dụng **16 tables** và **15 enums**:

### Enums

```prisma
enum ChallengeStatus {
  DRAFT, PUBLISHED, REGISTRATION_OPEN, REGISTRATION_CLOSED,
  SUBMISSION_OPEN, SUBMISSION_CLOSED, EVALUATION, COMPLETED, CANCELLED
}

enum ChallengeVisibility {
  PUBLIC, PRIVATE, INVITE_ONLY
}

enum RoundStatus {
  UPCOMING, ACTIVE, EVALUATION, BREAK, COMPLETED
}

enum ParticipantStatus {
  REGISTERED, PAYMENT_PENDING, PENDING_ADMIN_APPROVAL,
  QUALIFIED, SUBMITTED, ELIMINATED, WINNER, DISQUALIFIED
}

enum SubmissionStatus {
  DRAFT, SUBMITTED, UNDER_REVIEW, APPROVED, REJECTED, DISQUALIFIED
}

enum FileCategory {
  IMAGE, VIDEO, AUDIO, DOCUMENT, ARCHIVE, OTHER
}

enum ReactionType {
  LIKE, LOVE, WOW, LAUGH, ANGRY
}
```

## Configuration

### Environment Variables

```env
# Server
PORT=7011
NODE_ENV=development

# Database
DATABASE_URL=postgresql://user:pass@host/eggymondb?sslmode=require

# Services
AUTH_SERVICE_URL=http://localhost:7001
STORAGE_SERVICE_URL=http://localhost:7003
NFT_SERVICE_URL=http://localhost:7010
PPOINT_SERVICE_URL=http://localhost:7009
PAYMENT_SERVICE_URL=http://localhost:7013

# File Upload
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=104857600 # 100MB
ALLOWED_FILE_TYPES=jpg,jpeg,png,gif,mp4,pdf,zip

# Challenge Settings
MAX_PARTICIPANTS=1000
MIN_PARTICIPANTS=1
MAX_ROUNDS=10
EVALUATION_BUFFER_HOURS=24

# Notifications
ENABLE_EMAIL_NOTIFICATIONS=true
ENABLE_SMS_NOTIFICATIONS=false
ENABLE_PUSH_NOTIFICATIONS=true

# NFT Rewards
AUTO_MINT_NFTS=true
NFT_MINT_DELAY_SECONDS=60
```

## Development

```bash
# Start service
npm run dev

# Database
npm run db:migrate
npm run db:generate
npm run db:studio

# Tests
npm test
npm run test:coverage
```

## Admin Dashboard Metrics

### Real-time Metrics

```json
{
  "totalActiveChallenges": 25,
  "totalActiveParticipants": 1250,
  "totalPendingSubmissions": 320,
  "totalPendingEvaluations": 180,
  "systemUptimePercentage": 99.9,
  "newUserRegistrations": 45,
  "dailyActiveUsers": 850,
  "userEngagementScore": 4.2,
  "revenueGenerated": 12500.00,
  "entryFeesCollected": 10000.00,
  "nftMintingRevenue": 2500.00,
  "nftsMinted": 150,
  "avgApiResponseTime": 85
}
```

## Error Handling

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `CHALLENGE_NOT_FOUND` | 404 | Challenge không tồn tại |
| `REGISTRATION_CLOSED` | 400 | Đã hết hạn đăng ký |
| `MAX_PARTICIPANTS_REACHED` | 400 | Đã đủ số người |
| `PAYMENT_REQUIRED` | 402 | Cần thanh toán entry fee |
| `SUBMISSION_DEADLINE_PASSED` | 400 | Quá hạn nộp bài |
| `NOT_PARTICIPANT` | 403 | Chưa đăng ký tham gia |
| `ALREADY_SUBMITTED` | 409 | Đã nộp bài rồi |
| `EVALUATION_NOT_COMPLETE` | 400 | Chưa đánh giá xong |
| `ALREADY_EVALUATED` | 409 | Đã đánh giá rồi |

## Best Practices

### 1. Challenge Design
- **Clear rules**: Detailed guidelines
- **Realistic timeline**: Achievable deadlines
- **Fair judging**: Multiple judges
- **Appropriate rewards**: Match difficulty

### 2. Participant Experience
- **Clear instructions**: Submission requirements
- **Timely notifications**: Keep participants informed
- **Fair evaluation**: Transparent criteria
- **Quick results**: Announce promptly

### 3. Judge Management
- **Expert judges**: Match expertise
- **Fair workload**: Distribute submissions evenly
- **Clear criteria**: Detailed rubrics
- **Timely compensation**: Pay promptly

## Related Documentation

- [Challenge Service Details](../14-eggymon-challenge-service/README.md)
- [API Specification](../14-eggymon-challenge-service/api-specification.md)
- [Database Design](../14-eggymon-challenge-service/database-design.md)
- [Frontend Integration](../14-eggymon-challenge-service/frontend-integration.md)

