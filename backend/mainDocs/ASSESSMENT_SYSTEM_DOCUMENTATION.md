# Assessment System — Complete Technical Documentation

> **Status:** Production  
> **Last Updated:** 18 March 2026  
> **Stack:** Node.js 22 (Alpine), Fastify, Prisma, BullMQ, Redis, Codex API (external assessment platform), Zod

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Architecture & Data Flow](#2-architecture--data-flow)
3. [File Inventory](#3-file-inventory)
4. [Detailed Pipeline Walkthrough](#4-detailed-pipeline-walkthrough)
   - 4.1 Assessment Configuration (Job Settings)
   - 4.2 Assessment Invitation (Codex API)
   - 4.3 Candidate Takes Assessment (External — Codex Platform)
   - 4.4 Codex Webhook → `CANDIDATE_SUBMITTED`
   - 4.5 BullMQ Queue Pickup
   - 4.6 Assessment Workflow (assessmentInterface.js)
   - 4.7 Score Extraction & Recommendation
   - 4.8 Attempt Completion & Feedback
   - 4.9 Stage Advancement & Auto-Progression
   - 4.10 Score Recalculation
5. [State Machine — Attempt Lifecycle](#5-state-machine--attempt-lifecycle)
6. [Key Decision Matrix](#6-key-decision-matrix)
7. [Data Models](#7-data-models)
8. [API Routes Reference](#8-api-routes-reference)
9. [Auto-Progression — How It Works](#9-auto-progression--how-it-works)
10. [Configuration & Environment](#10-configuration--environment)
11. [Key Differences from Screening System](#11-key-differences-from-screening-system)

---

## 1. System Overview

The Assessment System manages automated candidate skills assessments via the **Codex** platform (external assessment provider). Unlike the Screening system (which uses AI-powered phone calls + OpenAI analysis), the Assessment system delegates the entire test-taking and scoring to Codex — our backend simply orchestrates the invitation, receives results, and handles progression.

**End-to-end flow:**

1. **An assessment invitation is sent** to a candidate via the Codex API (triggered manually or by auto-progression).
2. **The candidate takes the assessment** on the Codex platform (external — outside our system).
3. **When the candidate submits**, Codex sends a `CANDIDATE_SUBMITTED` webhook to our backend.
4. **The webhook handler stores the submission data** and enqueues a BullMQ job.
5. **The BullMQ worker picks up the job** and runs the assessment workflow:
   - Fetches the full assessment details & score from Codex API
   - Determines recommendation based on score thresholds
   - Marks the attempt as `COMPLETED` with the score
   - Writes candidate-facing feedback
6. **The candidate is advanced** to the next stage (next stage → `IN_PROGRESS`).
7. **Auto-progression** may trigger the next stage's work (e.g., scheduling a screening call), depending on score threshold and job settings.

**Key distinction:** No AI analysis is performed locally. Scores come directly from Codex. The `assessmentPrompt.js` and `assessmentReportSchema.js` files exist for optional AI-enhanced analysis but are **not used** in the current main workflow.

---

## 2. Architecture & Data Flow

```
┌────────────────────────────────────────────────────────────────────┐
│                ASSESSMENT INVITATION                               │
│                                                                    │
│  Two entry points:                                                 │
│  ├─ Manual: POST /codex/assessments/add-candidate                  │
│  │   └─ routers/codex/assessments/routes.js                        │
│  └─ Auto-progression: services/autoProgression/assessment.js       │
│      └─ initializeAssessment()                                     │
│                                                                    │
│  Both paths:                                                       │
│  ├─ Create levelAttempt (status: IN_PROGRESS)                      │
│  ├─ Call Codex API: POST candidates/add-candidate                  │
│  │   └─ Body: { email, assessment_id, metadata: { attemptId, ... }}│
│  └─ Store codexCandidateId on JobUser record                       │
└──────────────────────────┬─────────────────────────────────────────┘
                           │ (candidate takes assessment on Codex)
                           ▼
┌────────────────────────────────────────────────────────────────────┐
│                CODEX WEBHOOK HANDLER                               │
│                                                                    │
│  routers/candidates/assesmentRouter.js                             │
│  POST /webhook/codex                                               │
│  ├─ Receives CANDIDATE_SUBMITTED event from Codex                  │
│  ├─ Parses metadata: { attemptId, candidateId, jobId, orgId }     │
│  ├─ Stores raw webhook data in levelAttempt.rawData                │
│  ├─ Creates analysisQueue entry (status: PENDING)                  │
│  └─ Enqueues BullMQ job: assessment-completion                     │
└──────────────────────────┬─────────────────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────────────────┐
│                BULLMQ WORKER                                       │
│                                                                    │
│  scripts/queue/workerManager.js  (assessment-completion worker)    │
│  └─ calls executeAssessmentWorkflow(job, prisma)                   │
└──────────────────────────┬─────────────────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────────────────┐
│           ASSESSMENT WORKFLOW (assessmentInterface.js)              │
│                                                                    │
│  Step 1: INIT                                                      │
│  ├─ Load job details from DB                                       │
│  └─ Handle credit management (deduct/verify credits)               │
│                                                                    │
│  Step 2: VALIDATION                                                │
│  ├─ Load attempt with levelProgress relation                       │
│  ├─ Verify attempt exists and has data (rawData or processedData)  │
│  └─ Mark attempt status → IN_PROGRESS                              │
│                                                                    │
│  Step 3: FETCHING_DETAILS                                          │
│  ├─ Extract codexAssessmentId + codexCandidateId from rawData      │
│  └─ Call Codex API: GET assessments/{id}/{candidateId}/details     │
│      └─ Returns: { score, report_url, ... }                       │
│                                                                    │
│  Step 4: PROCESSING                                                │
│  ├─ Extract final score (priority chain — see § 4.7)               │
│  └─ Determine recommendation: proceed / needs_review / reject      │
│                                                                    │
│  Step 5: UPDATING                                                  │
│  ├─ Update attempt → COMPLETED with score + processedData          │
│  ├─ Write candidate feedback (SUCCESS scenario)                    │
│  ├─ recalculateAllScores() ← FIRST (computes proper stageScore)   │
│  ├─ advanceCandidateProgress(status: 'COMPLETED')                  │
│  │   └─ autoAdvance from DB (jobSettings.autoStartProgress)        │
│  │   └─ if true → next stage → IN_PROGRESS                        │
│  └─ recalculateOverallCandidateScore() ← LAST (includes completed)│
│                                                                    │
│  Step 6: COMPLETE                                                  │
│  └─ Log final status                                               │
└────────────────────────────────────────────────────────────────────┘
```

---

## 3. File Inventory

| File | Purpose | Lines |
|------|---------|-------|
| `services/assessment/assessmentInterface.js` | Main workflow orchestrator — from job pickup to scoring to advancement | ~283 |
| `services/assessment/assessmentPrompt.js` | System prompt for optional AI analysis (NOT used in main flow) | ~115 |
| `services/assessment/assessmentReportSchema.js` | Zod schema for optional AI assessment report (NOT used in main flow) | ~150 |
| `services/autoProgression/assessment.js` | Auto-progression entry point — sends assessment invitation via Codex API | ~214 |
| `routers/candidates/assesmentRouter.js` | Webhook handler — receives `CANDIDATE_SUBMITTED` from Codex, enqueues job | ~194 |
| `routers/candidates/assesmentSchema.js` | Webhook payload schema (Fastify validation) | ~35 |
| `routers/codex/assessments/routes.js` | CRUD API routes for assessments — proxies to Codex API | ~1115 |
| `routers/codex/codex-request.js` | HTTP client for Codex API — handles auth, org mapping, request/response | ~100+ |
| `scripts/queue/queues.js` | BullMQ queue definition: `assessment-completion` | ~45 |
| `scripts/queue/queueJobs.js` | `addAssessmentCompletionJob()` — adds job to BullMQ queue | ~120 |
| `scripts/queue/workerManager.js` | BullMQ worker — picks up `assessment-completion` jobs | ~185 |
| `services/core/candidateProgressService.js` | Stage advancement + auto-progression logic | ~1173 |
| `services/core/scoreCalculationService.js` | Score recalculation (level → stage → overall) | ~200+ |
| `services/utils/attemptService.js` | Attempt lifecycle helpers: `createAssessmentAttempt`, `completeAttemptWithSuccess/Failure` | ~300+ |
| `services/utils/feedbackMessages.js` | Feedback message templates for all workflow types (incl. ASSESSMENT) | ~255 |
| `services/utils/common.js` | Shared utilities: `executeWithProgress`, `handleCreditManagement`, `JOB_TYPES` | ~1200+ |
| `prisma/models/assessment.prisma` | Prisma models: `Assessment`, `CandidateAssessmentResult` | ~70 |

---

## 4. Detailed Pipeline Walkthrough

### 4.1 Assessment Configuration (Job Settings)

Before assessments can work, a job must have:

1. **An assessment created on Codex** (external platform) — returns an `assessment_id`
2. **A `jobSettings` record** with `settingType: 'ASSESSMENT'` and `metadata.assessment_id` set to the Codex assessment ID

```js
// Example jobSettings record
{
  jobId: 42,
  settingType: 'ASSESSMENT',
  autoStartProgress: true,        // Enable auto-progression into this stage
  autoPassScore: 50,               // Threshold for auto-triggering next stage's work
  metadata: {
    assessment_id: 12345           // Codex assessment ID
  }
}
```

### 4.2 Assessment Invitation (Codex API)

Two entry points send the assessment invitation:

**Entry Point A: Manual — `POST /codex/assessments/add-candidate`**
(`routers/codex/assessments/routes.js`)

1. Receives `{ candidateId }` from the frontend
2. Looks up `candidate.email` and `candidate.jobId`
3. Finds `jobSettings` for `settingType: 'ASSESSMENT'` → gets `assessment_id`
4. Creates a `levelAttempt` via `createAssessmentAttempt()` (status: `IN_PROGRESS`)
5. Calls Codex API: `POST candidates/add-candidate`
   ```json
   {
     "email": "candidate@example.com",
     "assessment_id": 12345,
     "metadata": {
       "jobId": 42,
       "candidateId": 100,
       "organizationId": 1,
       "assessmentId": 12345,
       "attemptId": 500
     }
   }
   ```
6. On success: stores `codexCandidateId` on `JobUser` record, updates attempt feedback
7. On failure: marks attempt as `FAILED` with error feedback

**Entry Point B: Auto-progression — `initializeAssessment()`**
(`services/autoProgression/assessment.js`)

Same logic as above, but called automatically when a candidate advances from a previous stage (e.g., sourcing → assessment). Uses `prisma` directly instead of `fastify.prisma`.

### 4.3 Candidate Takes Assessment (External)

The candidate receives an email from Codex and completes the assessment on the Codex platform. Our backend has no involvement during this step.

### 4.4 Codex Webhook → `CANDIDATE_SUBMITTED`

When the candidate submits, Codex sends a `POST /webhook/codex` with:
```json
{
  "event_type": "CANDIDATE_SUBMITTED",
  "assessment_id": 12345,
  "candidate_id": 67890,
  "organization_id": 111,
  "submitted_at": "2026-03-18T10:30:00Z",
  "metadata": {
    "attemptId": 500,
    "candidateId": 100,
    "jobId": 42,
    "organizationId": 1
  }
}
```

The webhook handler (`routers/candidates/assesmentRouter.js`):

1. Parses `metadata` (handles both string and object formats)
2. Validates required fields: `attemptId`, `candidateId`, `jobId`
3. Loads the attempt with full relation chain to get `organizationId`
4. Updates `levelAttempt.rawData` with:
   ```json
   {
     "assessmentId": 12345,
     "candidateId": 67890,
     "submittedAt": "2026-03-18T10:30:00Z",
     "codexAssessmentId": 12345,
     "codexCandidateId": 67890,
     "rawWebhookData": "..."
   }
   ```
5. Creates `analysisQueue` entry (status: `PENDING`)
6. Enqueues BullMQ job: `assessment-completion`
   ```json
   {
     "attemptId": 500,
     "candidateId": 100,
     "jobId": 42,
     "organizationId": 1,
     "queueId": 999,
     "codexAssessmentId": 12345,
     "codexCandidateId": 67890
   }
   ```
7. Returns `202 Accepted` immediately

Also handles `ASSESSMENT_EXPIRED` event type (logs only, no processing).

### 4.5 BullMQ Queue Pickup

**Queue:** `assessment-completion`  
**Worker:** `scripts/queue/workerManager.js`

Job configuration:
| Setting | Value |
|---------|-------|
| Priority | 2 (default) |
| Max attempts | 3 |
| Backoff | Exponential, starting at 5s |
| Timeout | 300,000ms (5 minutes) |
| Remove on complete | After 1 hour or 100 jobs |
| Remove on fail | After 24 hours or 50 jobs |

The worker calls:
```js
executeAssessmentWorkflow(job, prisma)
```

### 4.6 Assessment Workflow (`assessmentInterface.js`)

The workflow uses `executeWithProgress()` to track progress through stages that are pushed via SSE to the frontend.

**Progress stages:** `INIT` → `VALIDATION` → `FETCHING_DETAILS` → `PROCESSING` → `UPDATING` → `COMPLETE`

**Step 1: INIT**
- Loads job from DB (ensures it exists and isn't deleted)
- Handles credit management via `handleCreditManagement()` — deducts assessment credits from org balance

**Step 2: VALIDATION**
- Loads the `levelAttempt` with `levelProgress` relation
- Verifies attempt exists and has data (`processedData` or `rawData`)
- Marks attempt status → `IN_PROGRESS`

**Step 3: FETCHING_DETAILS**
- Extracts `codexAssessmentId` and `codexCandidateId` from `rawData`
- Calls Codex API: `GET assessments/{assessmentId}/{candidateId}/details`
- Extracts `score` and `report_url` from response
- Combines into comprehensive data object

### 4.7 Score Extraction & Recommendation

**Step 4: PROCESSING**

Score is determined via a priority chain (first non-null/non-zero wins):

| Priority | Source | Field |
|----------|--------|-------|
| 1 | Codex API response | `codexAssessmentData.finalScore` |
| 2 | Already-processed data | `attempt.processedData.finalScore` |
| 3 | Already-processed data | `attempt.processedData.score` |
| 4 | Raw webhook data | `attempt.rawData.score` |
| 5 | Raw webhook data | `attempt.rawData.finalScore` |
| 6 | Existing attempt score | `attempt.attemptScore` |
| 7 | Default | `0` |

Recommendation based on score:

| Score Range | Recommendation |
|-------------|---------------|
| ≥ 70 | `proceed_to_next_stage` |
| 40–69 | `needs_review` |
| < 40 | `reject` |

**Important:** The recommendation is stored in `processedData` for informational purposes only. It does **NOT** affect stage advancement. The next stage **always** gets set to `IN_PROGRESS` regardless of score (see § 4.9).

### 4.8 Attempt Completion & Feedback

**Step 5: UPDATING**

1. **Prepare `processedData`:**
   ```json
   {
     "...codexData",
     "finalScore": 85,
     "recommendation": "proceed_to_next_stage",
     "reportUrl": "https://codex.example.com/report/...",
     "processedAt": "2026-03-18T10:35:00Z",
     "source": "codex_api"
   }
   ```

2. **Update attempt** (only if not already `COMPLETED`):
   - Status → `COMPLETED`
   - `processedData` → full data object
   - `completedAt` → now
   - `attemptScore` → rounded score

3. **Write candidate feedback** via `updateAttemptFeedback()`:
   - Scenario: `SUCCESS`
   - Message: *"The skills assessment has been completed successfully. The responses were reviewed and technical abilities evaluated."*
   - Includes score and report URL in additional context

### 4.9 Stage Advancement & Auto-Progression

After the attempt is completed, scores are recalculated first, then `advanceCandidateProgress()` is called:

```js
// 1. Recalculate stage scores FIRST (proper stageScore for threshold check)
await recalculateAllScores(prisma, attemptId, JOB_TYPES.ASSESSMENT);

// 2. Advance candidate — autoAdvance is NOT passed, resolved from DB
await advanceCandidateProgress(prisma, candidateId, 'COMPLETED', {
    levelId: attemptData.levelId,
    jobType: JOB_TYPES.ASSESSMENT
    // autoAdvance resolved from jobSettings.autoStartProgress for next stage
    // stageScore already set on stageProgress by recalculateAllScores
});

// 3. Recalculate overall AFTER stage completion (includes completed stage)
await recalculateOverallCandidateScore(prisma, candidateId);
```

**What happens inside `candidateProgressService.js`:**

1. **Level completion check:**
   - Finds the current level progress → marks it `COMPLETED`
   - Checks if all levels in the stage are completed

2. **Stage completion** (if all levels completed):
   - Marks stage progress → `COMPLETED` with `stageScore`

3. **Stage advancement** (`autoAdvance` resolved from DB):
   - Looks up `jobSettings.autoStartProgress` for the **next** stage
   - If `autoStartProgress` is `true` (or next stage is OFFER/HIRING) → calls `advanceToNextStageWithAutoProgression()`
   - If `autoStartProgress` is `false` or no settings found → stage stays COMPLETED, candidate does not advance (manual intervention required)
   - When advancing:
   - Sets next stage progress → `IN_PROGRESS`
   - Sets first level in next stage → `IN_PROGRESS`
   - Updates `candidateProgress.currentStageId` → next stage
   - Updates `jobUser.currentStage` → next stage type
   - Updates `jobUser.currentStageUpdatedAt` → now

4. **Auto-progression check** (`checkAndTriggerAutoProgression()`):
   - Looks up `jobSettings` for the **completed** stage → gets `autoPassScore` threshold
   - Looks up `jobSettings` for the **next** stage → gets `autoStartProgress` flag
   - If `autoStartProgress` is `false` → skip (next stage is `IN_PROGRESS` but no work is auto-triggered)
   - If score < `autoPassScore` → skip auto-progression (next stage is still `IN_PROGRESS`, but work is not auto-triggered)
   - If score ≥ threshold AND `autoStartProgress` is `true` → trigger next stage's work (e.g., send screening call invite, send assessment, etc.)

**Critical design principle:**  
Stage advancement (next stage → `IN_PROGRESS`) and auto-progression (auto-trigger next stage's work) are **two separate concerns**:

| Concern | Always happens? | Controlled by |
|---------|----------------|---------------|
| Next stage → `IN_PROGRESS` | ❌ Conditional | `autoAdvance`: resolved from `jobSettings.autoStartProgress` for the next stage (or explicit parameter) |
| Next stage's work auto-triggered | ❌ Conditional | `autoPassScore` threshold + `autoStartProgress` flag |

### 4.10 Score Recalculation

Score recalculation runs **before** stage advancement so that the properly-calculated `stageScore` is available for auto-progression threshold checks:

1. `recalculateAllScores(prisma, attemptId, JOB_TYPES.ASSESSMENT)`
   - Recalculates level score from attempt scores
   - Recalculates stage score from level scores
   - Updates `stageProgress.stageScore` in the database

2. `advanceCandidateProgress()` — uses the recalculated `stageScore` from the DB for threshold decisions

3. `recalculateOverallCandidateScore(prisma, candidateId)`
   - Runs after stage completion so the now-COMPLETED stage is included
   - Recalculates overall candidate score across all completed stages

---

## 5. State Machine — Attempt Lifecycle

The assessment system has **two types of attempts** with different lifecycles:

### Attempt Type 1: Invitation Attempt (created when assessment is sent)

```
                    ┌──────────────┐
                    │  IN_PROGRESS  │  (created by add-candidate / auto-progression)
                    └──────┬───────┘
                           │ (Codex API response)
                           │
                    ┌──────┴───────┐
              ┌─────┤              ├─────┐
              ▼     │              │     ▼
        ┌──────────┐│              │┌──────┐
        │ COMPLETED ││              ││FAILED │
        └──────────┘│              │└──────┘
     (invitation    │              │  (Codex API error
      sent OK)      │              │   or validation)
                    └──────────────┘
```

### Attempt Type 2: Completion Attempt (created/updated when webhook arrives)

```
     ┌──────────────┐
     │  IN_PROGRESS  │  (webhook received → BullMQ processing starts)
     └──────┬───────┘
            │ (assessment workflow runs)
            │
     ┌──────┴───────┐
     │              │
     ▼              ▼
┌──────────┐   ┌──────┐
│ COMPLETED │   │FAILED │
└──────────┘   └──────┘
  (score       (processing
   extracted)   error)
```

**Note:** The same `levelAttempt` record is used for both phases — the invitation attempt is updated with webhook data and then processed to completion.

---

## 6. Key Decision Matrix

| Score | Recommendation | Stage Advancement | Auto-Progression | Feedback |
|-------|---------------|-------------------|-------------------|----------|
| ≥ 70 | `proceed_to_next_stage` | ✅ If `autoStartProgress` enabled for next stage | ✅ If threshold met + autoStart enabled | SUCCESS |
| 40–69 | `needs_review` | ✅ If `autoStartProgress` enabled for next stage | Depends on threshold | SUCCESS |
| < 40 | `reject` | ✅ If `autoStartProgress` enabled for next stage | Depends on threshold | SUCCESS |
| 0 | `reject` | ✅ If `autoStartProgress` enabled for next stage | Depends on threshold | SUCCESS |
| Error | N/A | ❌ No advancement | ❌ No | PROCESSING_ERROR |

**Stage advancement is controlled by `jobSettings.autoStartProgress` for the next stage.** The recommendation is informational only. Whether auto-progression triggers the next stage's work depends on:
- `jobSettings.autoPassScore` for the ASSESSMENT stage (threshold)
- `jobSettings.autoStartProgress` for the next stage (toggle — also controls stage advancement itself)

---

## 7. Data Models

### `levelAttempt` (Prisma — shared across all stages)

| Field | Type | Assessment Usage |
|-------|------|-----------------|
| `id` | Int | Primary key |
| `levelProgressId` | Int | FK to levelProgress |
| `status` | Enum | IN_PROGRESS → COMPLETED / FAILED |
| `startedAt` | DateTime? | When processing started |
| `completedAt` | DateTime? | When processing completed |
| `attemptScore` | Float? | Score from Codex (0–100) |
| `rawData` | JSON? | Codex webhook payload: `{ codexAssessmentId, codexCandidateId, submittedAt, ... }` |
| `processedData` | JSON? | Processed result: `{ finalScore, recommendation, reportUrl, source, codexData, ... }` |
| `summaryFeedback` | String? | Candidate-facing feedback message |
| `feedbackVisibility` | String? | `'CANDIDATE'` |
| `metaData` | JSON? | Auto-progression metadata (if auto-init failed) |

### `Assessment` (Prisma)

| Field | Type | Description |
|-------|------|-------------|
| `id` | Int | Primary key (internal) |
| `assessmentId` | Int | External Codex assessment ID (unique) |
| `name` | String | Assessment name |
| `minPercentage` | Int | Minimum passing percentage |
| `duration` | String | Duration (e.g., "01:00:00") |
| `startTime` / `endTime` | DateTime? | Assessment availability window |
| `isActive` | Boolean | Whether assessment is active |
| `isProctored` | Boolean | Whether proctoring is enabled |
| `assessmentType` | Int | Type code (1=MCQ, 2=Coding, etc.) |
| `assessmentUrl` | String? | Direct URL to the assessment |
| `questionCount` | Int | Number of questions |
| `instructions` | String? | Candidate instructions |
| `organizationId` | Int | FK to organization |

### `CandidateAssessmentResult` (Prisma)

| Field | Type | Description |
|-------|------|-------------|
| `id` | Int | Primary key |
| `candidateId` | Int | FK to JobUser |
| `assessmentId` | Int | FK to Assessment |
| `jobId` | Int | FK to Jobs |
| `score` | Decimal? | Assessment score |
| `percentage` | Decimal? | Score as percentage |
| `status` | String | Result status |
| `startedAt` / `completedAt` | DateTime? | Assessment timing |
| `timeSpentSeconds` | Int? | Total time spent |
| `isPassed` | Boolean? | Whether candidate passed |
| `rawResult` | JSON? | Full result data from Codex |

### `JobSettings` (relevant fields for Assessment)

| Field | Type | Assessment Usage |
|-------|------|-----------------|
| `settingType` | String | `'ASSESSMENT'` |
| `autoStartProgress` | Boolean | Whether auto-progression into assessment stage is enabled |
| `autoPassScore` | Int? | Score threshold for auto-triggering next stage's work |
| `metadata` | JSON | `{ assessment_id: 12345 }` — links job to Codex assessment |

### `analysisQueue` (tracking entry)

| Field | Type | Description |
|-------|------|-------------|
| `id` | Int | Primary key |
| `status` | String | `PENDING` → processing tracked externally |
| `type` | String | `'ASSESSMENT_ANALYSIS'` |
| `organizationId` | Int | FK to organization |
| `candidateId` | Int | FK to JobUser |
| `jobId` | Int | FK to Jobs |
| `bullJobId` | String? | BullMQ job ID for tracking |

---

## 8. API Routes Reference

All routes are prefixed with `/codex` and require authentication + organization membership.

### Assessment Management (Codex Proxy)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/assessments` | List all assessments with filters (pagination, type, status, dates) |
| `GET` | `/assessments/active` | List active assessments (status 2 or 3) |
| `GET` | `/assessments/:id/details` | Get assessment details |
| `POST` | `/assessments` | Create a new assessment |
| `PUT` | `/assessments/:id` | Update an assessment |
| `POST` | `/assessments/clone-assessment/:id` | Clone an assessment |
| `DELETE` | `/assessments/:id` | Delete an assessment |

### Question Management (Codex Proxy)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/assessments/:id/questions` | Get questions for an assessment |
| `POST` | `/assessments/add-questions` | Add questions to an assessment |
| `POST` | `/assessments/:id/questions/random` | Add random questions |
| `DELETE` | `/assessments/remove-questions` | Remove questions |
| `POST` | `/questions/bulk-upload` | Bulk upload questions from Excel |

### Candidate Management

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/assessments/candidates/:assessmentId` | Get candidates for an assessment |
| `GET` | `/assessments/:assessmentId/candidates/:candidateId/details` | Get candidate details |
| `GET` | `/assessments/:assessmentId/:candidateId/details` | Get candidate details (alt) |
| `POST` | `/assessments/add-candidate` | **Send assessment invitation** |
| `DELETE` | `/assessments/remove-candidate` | Remove candidate from assessment |
| `POST` | `/assessments/:assessmentId/:candidateId/result` | Download candidate result PDF |

### Webhook

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/webhook/codex` | **Receive assessment events from Codex** |

---

## 9. Auto-Progression — How It Works

Auto-progression is how the assessment stage gets automatically initiated when a candidate finishes a previous stage.

### Trigger

When a previous stage (e.g., Sourcing/Screening) completes and the candidate advances, `checkAndTriggerAutoProgression()` is called for the ASSESSMENT stage.

### Conditions Required

1. `jobSettings` for ASSESSMENT must exist with `autoStartProgress: true`
2. The previous stage's score must meet the previous stage's `autoPassScore` threshold
3. The next stage must not be `OFFER` or `HIRING` (those are manual)

### What Happens

If conditions are met, `initializeAssessment()` from `services/autoProgression/assessment.js` is called:

1. Validates candidate and organization
2. Fetches `jobSettings` → gets `assessment_id`
3. Creates a new `levelAttempt` via `createAssessmentAttempt()`
4. Calls Codex API to send assessment invitation
5. On success: stores `codexCandidateId`, marks attempt with success feedback
6. On failure: marks attempt as `FAILED`, creates failure record for manual intervention

### Failure Handling

If auto-progression fails (e.g., Codex API is down, no assessment configured):
- The next stage is still `IN_PROGRESS` (stage advancement already happened)
- A `FAILED` attempt record is created with `metaData.autoProgressionFailed: true`
- The HR team can manually retry from the frontend

---

## 10. Configuration & Environment

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `CODEX_URL` | ✅ | Base URL for Codex API |
| `CODEX_API_KEY` | ✅ | API key for Codex authentication |
| `REDIS_URL` | ✅ | Redis connection URL for BullMQ |
| `DATABASE_URL` | ✅ | Prisma database connection |

### Codex API Authentication

Every request to Codex includes:
```
X-ORG-ID: <organization.codexOrgId>   (mapped from our org ID)
X-API-KEY: <CODEX_API_KEY>
X-USER-ID: <userId>                    (optional, for audit)
```

The `codexOrgId` is looked up from the `organizations` table for each request.

### BullMQ Queue Configuration

| Setting | Value |
|---------|-------|
| Queue name | `assessment-completion` |
| Default priority | 2 |
| Max retries | 3 |
| Backoff strategy | Exponential (5s base) |
| Timeout | 5 minutes |
| Job retention (success) | 1 hour or 100 jobs |
| Job retention (failure) | 24 hours or 50 jobs |

### Credit Management

Assessment processing deducts credits from the organization's balance before fetching results. If credits are insufficient, the workflow fails with an `INSUFFICIENT_CREDITS` feedback message.

---

## 11. Key Differences from Screening System

| Aspect | Screening | Assessment |
|--------|-----------|------------|
| **External Service** | ElevenLabs (phone calls) | Codex (online assessment platform) |
| **AI Analysis** | ✅ OpenAI structured output with Zod schema | ❌ No AI — scores from Codex |
| **Pre-AI Validation** | ✅ Call scenario validator (duration, content, technical) | ❌ None — webhook data is trusted |
| **Score Source** | AI-generated (overallScore from OpenAI response) | Codex API (fetched after webhook) |
| **Rescheduling** | ✅ Auto-reschedule for disconnected/insufficient calls | ❌ No rescheduling — single attempt |
| **Disinterest Detection** | ✅ AI detects candidate disinterest | ❌ Not applicable |
| **Stage Advancement** | Conditional (disinterest → no advance) | Conditional (`autoStartProgress` from DB) |
| **Workflow Complexity** | High — 5 decision branches, multiple scenarios | Low — linear: fetch score → complete → advance |
| **Feedback Scenarios** | 14+ scenarios (SUCCESS, DISCONNECTED, RESCHEDULED, etc.) | 7 scenarios (SUCCESS, INCOMPLETE, ERROR, etc.) |
| **Progress Stages** | INIT → VALIDATION → AI_ANALYSIS → FINALIZING → COMPLETE | INIT → VALIDATION → FETCHING_DETAILS → PROCESSING → UPDATING → COMPLETE |
| **External Webhook** | ElevenLabs call completion (transcript + metadata) | Codex `CANDIDATE_SUBMITTED` (assessment ID + candidate ID) |

---

## Appendix A: Feedback Message Templates

### Assessment Feedback Messages

| Key | Message |
|-----|---------|
| `SUCCESS` | "The skills assessment has been completed successfully. The responses were reviewed and technical abilities evaluated." |
| `INSUFFICIENT_CREDITS` | "Unable to process the assessment due to insufficient credits in your account. Please add credits to continue processing candidates." |
| `INCOMPLETE` | "The assessment appears to be incomplete. Please ensure all required questions have been answered." |
| `TIME_EXCEEDED` | "The assessment time limit was exceeded. Responses up to that point have been recorded and evaluated." |
| `PROCESSING_ERROR` | "There was an issue processing the assessment. The team has been notified and will follow up shortly." |
| `SUBMISSION_FAILED` | "The assessment submission could not be processed. Please try submitting again or contact support." |
| `QUESTION_LOAD_ERROR` | "Unable to load assessment questions. Please refresh the page or contact support if the issue persists." |

---

## Appendix B: Codex API Endpoints Used

| Method | Endpoint | When |
|--------|----------|------|
| `POST` | `candidates/add-candidate` | Sending assessment invitation |
| `DELETE` | `candidates/remove-candidate` | Removing candidate from assessment |
| `GET` | `assessments/{assessmentId}/{candidateId}/details` | Fetching score after completion |
| `GET` | `assessments?...` | Listing assessments |
| `GET` | `assessments/{id}/details` | Assessment details |
| `POST` | `assessments/create-assessment` | Creating assessment |
| `PUT` | `assessments/update-assessment` | Updating assessment |
| `POST` | `assessments/clone-assessment/{id}` | Cloning assessment |
| `DELETE` | `assessments/delete-assessment/{id}` | Deleting assessment |
| `GET` | `assessments/questions?...` | Getting questions |
| `POST` | `assessments/add-questions` | Adding questions |
| `POST` | `assessments/add-random-questions` | Adding random questions |
| `DELETE` | `assessments/remove-questions` | Removing questions |
| `POST` | `submission/candidate/result` | Downloading result PDF |
| `POST` | `questions/bulk-upload` | Bulk uploading questions |

---

## Appendix C: Unused AI Analysis Files

The following files exist but are **NOT used** in the current main assessment workflow. They were built for optional AI-enhanced analysis of assessment responses:

- **`assessmentPrompt.js`** — System prompt for OpenAI analysis of assessment responses. Covers: completion assessment, response quality evaluation, skill demonstration, scoring methodology (0–100), red flag detection, and recommendation framework.

- **`assessmentReportSchema.js`** — Zod schema (`AIEnhancedAssessmentReportOptimized`) with ~40 fields covering: scores (overall, skills, communication, problem-solving), quality indicators (duplicates, consistency, examples), behavior analysis (time distribution, completion pattern), job fit analysis, recommendations, risk assessment, and summary bullets.

These files may be used in a future enhancement where local AI analysis supplements the Codex score.
