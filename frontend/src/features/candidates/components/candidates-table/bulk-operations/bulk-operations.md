# Bulk Actions System for Candidates

## Overview

The Bulk Actions System enables recruiters to perform batch operations on candidates. Users select candidates (manually or by filters) and execute a supported action on all of them.

## Supported Action Types

| Action                    | Description                                               |
| ------------------------- | --------------------------------------------------------- |
| `ADVANCE_STAGE`           | Advance candidates to the next stage in their hiring flow |
| `SEND_NOTIFICATION`       | Send email notifications to candidates                    |
| `SCHEDULE_SCREENING_CALL` | Bulk schedule screening calls with candidates             |
| `SCHEDULE_INTERVIEW`      | Bulk schedule interviews                                  |
| `ADD_TO_ASSESSMENT`       | Add candidates to assessment stage                        |
| `EXPORT_DATA`             | Export candidate data to CSV                              |
| `ARCHIVE_CANDIDATES`      | Soft-delete (archive) candidates                          |

> **Extensibility**: Add new action types by creating a handler function and registering it in the action handlers map.

## Architecture

```
┌──────────────┐     ┌──────────────┐     ┌──────────────────────┐
│   Frontend   │────▶│   API Layer  │────▶│  BullMQ Queue        │
│  (Selection) │     │  (Validate)  │     │  (bulk-actions)      │
└──────────────┘     └──────────────┘     └──────────────────────┘
                                                    │
                                                    ▼
                                          ┌──────────────────────┐
                                          │  Bulk Actions Worker │
                                          │  (Process + Report)  │
                                          └──────────────────────┘
```

## Database Schema

### BulkAction Table

```prisma
model BulkAction {
  id                 Int              @id @default(autoincrement())
  name               String
  actionType         BulkActionType
  status             BulkActionStatus @default(PENDING)

  // Selection: manual IDs or filter criteria
  candidateIds       Int[]
  filterCriteria     Json?

  // Action-specific configuration
  actionConfig       Json

  // Progress tracking
  totalCount         Int              @default(0)
  processedCount     Int              @default(0)
  successCount       Int              @default(0)
  failedCount        Int              @default(0)

  // Queue reference
  bullJobId          String?

  // Timestamps
  startedAt          DateTime?
  completedAt        DateTime?
  createdAt          DateTime         @default(now())
  updatedAt          DateTime         @updatedAt

  // Relationships
  jobId              Int
  job                Jobs             @relation(fields: [jobId], references: [id])
  organizationId     Int
  organization       Organizations    @relation(fields: [organizationId], references: [id])
  createdBy          Int
  creator            Users            @relation(fields: [createdBy], references: [id])

  // Error log: [{candidateId, error, timestamp}]
  errors             Json?

  @@index([organizationId])
  @@index([jobId])
  @@index([status])
}

enum BulkActionType {
  ADVANCE_STAGE
  SEND_NOTIFICATION
  SCHEDULE_SCREENING_CALL
  SCHEDULE_INTERVIEW
  ADD_TO_ASSESSMENT
  EXPORT_DATA
  ARCHIVE_CANDIDATES
}

enum BulkActionStatus {
  PENDING
  QUEUED
  IN_PROGRESS
  COMPLETED
  FAILED
  CANCELLED
}
```

## Action Configurations

Each action type requires an `actionConfig` object. These align with existing single-candidate API patterns.

### ADVANCE_STAGE

Uses existing `advanceCandidate()` service logic. Combine with `filterCriteria` to auto-advance based on scores.

**Example: Advance candidates with 80+ assessment score**

```json
{
  "actionType": "ADVANCE_STAGE",
  "filterCriteria": {
    "currentStage": "ASSESSMENT",
    "stageStatus": "COMPLETED",
    "stageScoreMin": 80
  },
  "actionConfig": {
    "feedbackNotes": "Auto-advanced: Assessment score 80+"
  }
}
```

**Example: Manual selection**

```json
{
  "actionType": "ADVANCE_STAGE",
  "candidateIds": [101, 102, 103],
  "actionConfig": {
    "feedbackNotes": "Bulk advanced from screening",
    "skip": false
  }
}
```

| Field           | Type    | Required | Description                         |
| --------------- | ------- | -------- | ----------------------------------- |
| `feedbackNotes` | string  | No       | Reason/notes for advancement        |
| `skip`          | boolean | No       | Skip current level (default: false) |

### SEND_NOTIFICATION

Uses existing `emailService.sendEmail()`.

```json
{
  "actionType": "SEND_NOTIFICATION",
  "actionConfig": {
    "subject": "Update on your application",
    "body": "Thank you for applying to {{jobTitle}}..."
  }
}
```

| Field     | Type   | Required | Description                        |
| --------- | ------ | -------- | ---------------------------------- |
| `subject` | string | Yes      | Email subject                      |
| `body`    | string | Yes      | Email body (supports placeholders) |

### SCHEDULE_SCREENING_CALL

Uses existing `initializeScreeningCall()` from `services/autoProgression/screening.js`. Calls are scheduled with CALLWAITINGTIME delay via ElevenLabs telephonic system.

```json
{
  "actionType": "SCHEDULE_SCREENING_CALL",
  "actionConfig": {
    "priority": 2,
    "forceImmediate": false,
    "batchDelay": 60
  }
}
```

| Field            | Type    | Required | Description                                      |
| ---------------- | ------- | -------- | ------------------------------------------------ |
| `priority`       | number  | No       | Queue priority (1=highest, default: 2)           |
| `forceImmediate` | boolean | No       | Bypass business hours check (default: false)     |
| `batchDelay`     | number  | No       | Delay in seconds between each call (default: 60) |

**Prerequisites:**

- Candidate must have a valid phone number
- Candidate must be in SCREENING stage with IN_PROGRESS level
- Organization must have ElevenLabs agent configured (via AgentPhoneMapping)

**What happens:**

1. Creates a LevelAttempt for the screening call
2. Queues the call via BullMQ with CALLWAITINGTIME delay
3. ElevenLabs initiates the telephonic screening call
4. Candidate progress is tracked automatically

### SCHEDULE_INTERVIEW

Uses existing interview creation logic from interview routes.

```json
{
  "actionType": "SCHEDULE_INTERVIEW",
  "actionConfig": {
    "interviewType": "technical",
    "duration": 60,
    "slots": [
      { "startTime": "2026-02-10T09:00:00Z", "endTime": "2026-02-10T10:00:00Z" }
    ],
    "participantEmails": ["interviewer@company.com"]
  }
}
```

| Field               | Type   | Required | Description                       |
| ------------------- | ------ | -------- | --------------------------------- |
| `interviewType`     | string | Yes      | Type: "technical", "hr", etc.     |
| `duration`          | number | No       | Duration in minutes (default: 60) |
| `slots`             | array  | Yes      | Available time slots              |
| `participantEmails` | array  | No       | Additional interviewers           |

### ADD_TO_ASSESSMENT

Uses existing `initializeAssessment()` from `services/autoProgression/assessment.js`. Sends assessment invitation via Codex API and tracks progress.

```json
{
  "actionType": "ADD_TO_ASSESSMENT",
  "actionConfig": {
    "useJobAssessment": true,
    "sendInvitation": true
  }
}
```

**Or with custom assessment override:**

```json
{
  "actionType": "ADD_TO_ASSESSMENT",
  "actionConfig": {
    "useJobAssessment": false,
    "assessmentId": 42,
    "sendInvitation": true
  }
}
```

| Field              | Type    | Required | Description                                             |
| ------------------ | ------- | -------- | ------------------------------------------------------- |
| `useJobAssessment` | boolean | No       | Use assessment from JobSettings (default: true)         |
| `assessmentId`     | number  | No       | Override assessment ID (only if useJobAssessment=false) |
| `sendInvitation`   | boolean | No       | Send email invitation (default: true)                   |

**Prerequisites:**

- Candidate must have a valid email address
- Job must have assessment configured in JobSettings (settingType: 'ASSESSMENT', metadata.assessment_id)
- Candidate must be in ASSESSMENT stage with IN_PROGRESS level

**What happens:**

1. Creates a LevelAttempt for the assessment
2. Calls Codex API `candidates/add-candidate` endpoint
3. Updates candidate with `assessmentCandidateId` from Codex response
4. Sends assessment invitation email to candidate
5. Webhook receives completion notification when candidate finishes

### EXPORT_DATA

Generates CSV export of selected candidates.

```json
{
  "actionType": "EXPORT_DATA",
  "actionConfig": {
    "fields": [
      "name",
      "email",
      "phone",
      "currentStage",
      "stageScore",
      "appliedAt"
    ]
  }
}
```

| Field    | Type  | Required | Description                      |
| -------- | ----- | -------- | -------------------------------- |
| `fields` | array | No       | Fields to include (default: all) |

### ARCHIVE_CANDIDATES

Uses existing soft-delete pattern (sets `deletedAt`).

```json
{
  "actionType": "ARCHIVE_CANDIDATES",
  "actionConfig": {
    "reason": "Position filled"
  }
}
```

| Field    | Type   | Required | Description                  |
| -------- | ------ | -------- | ---------------------------- |
| `reason` | string | No       | Archive reason for audit log |

## API Endpoints

### Create Bulk Action

```
POST /api/bulk-actions
```

**Request:**

```json
{
  "name": "Advance screening completions",
  "jobId": 123,
  "actionType": "ADVANCE_STAGE",
  "candidateIds": [101, 102, 103],
  "actionConfig": {
    "feedbackNotes": "Passed screening"
  }
}
```

**Response:**

```json
{
  "id": 1,
  "status": "QUEUED",
  "totalCount": 3,
  "bullJobId": "bulk-1-abc123"
}
```

### Get Bulk Action Status

```
GET /api/bulk-actions/:id
```

**Response:**

```json
{
  "id": 1,
  "name": "Advance screening completions",
  "status": "IN_PROGRESS",
  "totalCount": 3,
  "processedCount": 2,
  "successCount": 2,
  "failedCount": 0,
  "progress": 66.67
}
```

### List Bulk Actions

```
GET /api/bulk-actions?jobId=123&status=COMPLETED&page=1&limit=10
```

### Cancel Bulk Action

```
POST /api/bulk-actions/:id/cancel
```

### Preview Candidates

```
POST /api/bulk-actions/preview
```

Returns candidates matching filter criteria and/or IDs for review before executing the bulk action. Allows selection/deselection of candidates.

**Request:**

```json
{
  "jobId": 123,
  "actionType": "ADD_TO_ASSESSMENT",
  "candidateIds": [101, 102, 103],
  "filterCriteria": {
    "currentStage": "SCREENING",
    "stageStatus": "COMPLETED",
    "stageScoreMin": 75
  },
  "actionConfig": {
    "assessmentType": "technical",
    "templateId": 42
  }
}
```

**Response:**

```json
{
  "totalCount": 5,
  "eligibleCount": 2,
  "ineligibleCount": 1,
  "candidates": [
    {
      "id": 101,
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "+1234567890",
      "currentStage": "SCREENING",
      "stageStatus": "IN_PROGRESS",
      "stageScore": null,
      "appliedAt": "2026-01-15T10:00:00Z",
      "hasInProgressLevel": true,
      "assessmentCandidateId": null,
      "selected": true,
      "eligibilityStatus": "ELIGIBLE",
      "eligibilityReasons": []
    },
    {
      "id": 102,
      "name": "Jane Smith",
      "email": "jane@example.com",
      "phone": "+1234567891",
      "currentStage": "SCREENING",
      "stageStatus": "IN_PROGRESS",
      "stageScore": null,
      "appliedAt": "2026-01-16T11:00:00Z",
      "hasInProgressLevel": true,
      "assessmentCandidateId": null,
      "selected": true,
      "eligibilityStatus": "ELIGIBLE",
      "eligibilityReasons": []
    },
    {
      "id": 103,
      "name": "Bob Wilson",
      "email": "bob@example.com",
      "phone": null,
      "currentStage": "SCREENING",
      "stageStatus": "IN_PROGRESS",
      "stageScore": null,
      "appliedAt": "2026-01-14T09:00:00Z",
      "hasInProgressLevel": true,
      "assessmentCandidateId": null,
      "selected": false,
      "eligibilityStatus": "INELIGIBLE",
      "eligibilityReasons": ["Missing phone number required for screening call"]
    }
  ],
  "warnings": [
    {
      "candidateId": 103,
      "message": "Missing phone number required for screening call"
    }
  ],
  "actionRequirements": {
    "actionType": "SCHEDULE_SCREENING_CALL",
    "requiredFields": ["phone"],
    "requiredStage": "SCREENING",
    "requiredStageStatus": "IN_PROGRESS"
  }
}
```

**Eligibility Status:**

- `ELIGIBLE`: Candidate can be included in the bulk action
- `INELIGIBLE`: Candidate cannot be processed (wrong stage, duplicate, etc.)
- `WARNING`: Candidate can be processed but may have issues

**Frontend Workflow:**

1. User selects candidates and/or filter criteria
2. Call preview endpoint to get candidate list
3. Display candidates with checkboxes (pre-selected based on `selected` field)
4. User can deselect ineligible or unwanted candidates
5. Submit final `candidateIds` array to create bulk action endpoint

## Filter Criteria

Use `filterCriteria` instead of `candidateIds` for rule-based selection:

```json
{
  "filterCriteria": {
    "currentStage": "SCREENING",
    "stageStatus": "COMPLETED",
    "stageScoreMin": 70
  }
}
```

**Supported Filters:**

| Field           | Type    | Description                                        |
| --------------- | ------- | -------------------------------------------------- |
| `currentStage`  | string  | Stage name (SCREENING, ASSESSMENT, INTERVIEW)      |
| `stageStatus`   | string  | PENDING, IN_PROGRESS, COMPLETED, FAILED            |
| `stageScoreMin` | number  | Minimum stage score (0-100)                        |
| `stageScoreMax` | number  | Maximum stage score                                |
| `appliedAfter`  | date    | Applied after this date                            |
| `appliedBefore` | date    | Applied before this date                           |
| `hasPhone`      | boolean | Filter candidates with/without phone number        |
| `hasEmail`      | boolean | Filter candidates with/without email               |
| `hasAssessment` | boolean | Filter candidates already registered in assessment |

## Eligibility Rules by Action Type

The preview endpoint validates candidates based on action type:

| Action Type               | Requirements                                                                    |
| ------------------------- | ------------------------------------------------------------------------------- |
| `SCHEDULE_SCREENING_CALL` | Has phone, in SCREENING stage, has IN_PROGRESS level, no pending calls          |
| `ADD_TO_ASSESSMENT`       | Has email, in ASSESSMENT stage, has IN_PROGRESS level, no assessmentCandidateId |
| `ADVANCE_STAGE`           | Current stage status is COMPLETED                                               |
| `SEND_NOTIFICATION`       | Has email                                                                       |
| `SCHEDULE_INTERVIEW`      | In INTERVIEW stage                                                              |
| `EXPORT_DATA`             | No requirements                                                                 |
| `ARCHIVE_CANDIDATES`      | Not already archived (deletedAt is null)                                        |

## Worker Implementation

```javascript
// services/workers/bulkActionsWorker.js

const actionHandlers = {
  ADVANCE_STAGE: handleAdvanceStage,
  SEND_NOTIFICATION: handleSendNotification,
  SCHEDULE_SCREENING_CALL: handleScheduleScreeningCall,
  SCHEDULE_INTERVIEW: handleScheduleInterview,
  ADD_TO_ASSESSMENT: handleAddToAssessment,
  EXPORT_DATA: handleExportData,
  ARCHIVE_CANDIDATES: handleArchiveCandidates
};

async function processBulkAction(job) {
  const { bulkActionId } = job.data;
  const bulkAction = await prisma.bulkAction.findUnique({
    where: { id: bulkActionId }
  });

  // Get candidates from IDs or filter
  const candidates = await getCandidates(bulkAction);

  await prisma.bulkAction.update({
    where: { id: bulkActionId },
    data: {
      status: 'IN_PROGRESS',
      totalCount: candidates.length,
      startedAt: new Date()
    }
  });

  const handler = actionHandlers[bulkAction.actionType];
  const errors = [];
  let successCount = 0;

  for (const candidate of candidates) {
    try {
      await handler(candidate, bulkAction.actionConfig, bulkAction);
      successCount++;
    } catch (error) {
      errors.push({
        candidateId: candidate.id,
        error: error.message,
        timestamp: new Date()
      });
    }

    await prisma.bulkAction.update({
      where: { id: bulkActionId },
      data: { processedCount: { increment: 1 } }
    });

    await job.updateProgress(
      ((successCount + errors.length) / candidates.length) * 100
    );
  }

  await prisma.bulkAction.update({
    where: { id: bulkActionId },
    data: {
      status: errors.length === candidates.length ? 'FAILED' : 'COMPLETED',
      successCount,
      failedCount: errors.length,
      errors: errors.length > 0 ? errors : undefined,
      completedAt: new Date()
    }
  });
}
```

## Adding New Action Types

1. Add enum value to `BulkActionType` in Prisma schema
2. Create handler function
3. Register in `actionHandlers` map

**Example Handler Implementations:**

```javascript
import { initializeScreeningCall } from '../autoProgression/screening.js';
import { initializeAssessment } from '../autoProgression/assessment.js';

// SCHEDULE_SCREENING_CALL handler
// Uses existing initializeScreeningCall which calls initializeCallForCandidate
async function handleScheduleScreeningCall(
  candidate,
  config,
  bulkAction,
  context
) {
  const { prisma } = context;
  const { priority = 2, batchDelay = 60 } = config;

  // Validate candidate has phone number
  if (!candidate.phone) {
    throw new Error(`Candidate ${candidate.id} does not have a phone number`);
  }

  // Validate candidate is in SCREENING stage with IN_PROGRESS level
  const screeningLevel = await prisma.levelProgress.findFirst({
    where: {
      stageProgress: {
        candidateProgress: { jobUserId: candidate.id },
        stageType: 'SCREENING'
      },
      status: 'IN_PROGRESS'
    }
  });

  if (!screeningLevel) {
    throw new Error(
      `Candidate ${candidate.id} is not in SCREENING stage or has no IN_PROGRESS level`
    );
  }

  // Initialize screening call (creates attempt, queues with delay)
  const result = await initializeScreeningCall({
    candidateId: candidate.id,
    prisma,
    options: { priority }
  });

  // Add batch delay between calls to prevent overwhelming the system
  if (batchDelay > 0) {
    await new Promise((resolve) => setTimeout(resolve, batchDelay * 1000));
  }

  return result;
}

// ADD_TO_ASSESSMENT handler
// Uses existing initializeAssessment which calls Codex API
async function handleAddToAssessment(candidate, config, bulkAction, context) {
  const { prisma, fastify } = context;
  const {
    useJobAssessment = true,
    assessmentId: overrideAssessmentId,
    sendInvitation = true
  } = config;

  // Validate candidate has email
  if (!candidate.email) {
    throw new Error(`Candidate ${candidate.id} does not have an email address`);
  }

  // Check if candidate already has an active assessment
  if (candidate.assessmentCandidateId) {
    throw new Error(
      `Candidate ${candidate.id} is already registered in an assessment`
    );
  }

  // Validate candidate is in ASSESSMENT stage with IN_PROGRESS level
  const assessmentLevel = await prisma.levelProgress.findFirst({
    where: {
      stageProgress: {
        candidateProgress: { jobUserId: candidate.id },
        stageType: 'ASSESSMENT'
      },
      status: 'IN_PROGRESS'
    }
  });

  if (!assessmentLevel) {
    throw new Error(
      `Candidate ${candidate.id} is not in ASSESSMENT stage or has no IN_PROGRESS level`
    );
  }

  // If using custom assessment, update JobSettings temporarily or pass via options
  const result = await initializeAssessment({
    candidateId: candidate.id,
    prisma,
    fastify,
    organizationId: bulkAction.organizationId,
    options: {
      sendInvitation,
      ...(!useJobAssessment &&
        overrideAssessmentId && { assessmentIdOverride: overrideAssessmentId })
    }
  });

  if (!result.success) {
    throw new Error(result.message || 'Failed to add candidate to assessment');
  }

  return result;
}

// Example: Adding ASSIGN_REVIEWER
actionHandlers.ASSIGN_REVIEWER = async (candidate, config, bulkAction) => {
  await prisma.jobUser.update({
    where: { id: candidate.id },
    data: { reviewerId: config.reviewerId }
  });
};
```

## Queue Configuration

```javascript
const queueOptions = {
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: { age: 86400 }, // 24 hours
    removeOnFail: { age: 604800 } // 7 days
  }
};

const workerOptions = {
  concurrency: 3
};
```

## Error Handling

- Each candidate processed independently
- Individual failures don't stop the batch
- Errors logged with candidateId and timestamp
- Status = `FAILED` only if ALL candidates fail

## Security

- Organization-scoped: users can only bulk-act on their org's candidates
- Permission check before execution
- Audit log entry for each bulk action

## Implementation Checklist

### Backend

- [ ] Add Prisma schema + run migration
- [ ] Create `POST /api/bulk-actions` endpoint
- [ ] Create `GET /api/bulk-actions/:id` endpoint
- [ ] Create `GET /api/bulk-actions` (list) endpoint
- [ ] Create `POST /api/bulk-actions/:id/cancel` endpoint
- [ ] Create `POST /api/bulk-actions/preview` endpoint (with candidate selection/deselection)
- [ ] Implement eligibility checking logic for preview
- [ ] Set up BullMQ queue and worker
- [ ] Implement 7 action handlers (including SCHEDULE_SCREENING_CALL, ADD_TO_ASSESSMENT)
- [ ] Add progress reporting

### Frontend

- [ ] Candidate selection UI (checkboxes)
- [ ] Bulk action dropdown/modal
- [ ] Action config forms per type
- [ ] Progress indicator
- [ ] Bulk action history view
