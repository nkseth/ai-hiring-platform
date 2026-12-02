# Screening System — Complete Technical Documentation

> **Status:** All known bugs resolved — production-hardened with structured logging and comprehensive test suite
> **Last Updated:** March 2026
> **Stack:** Node.js 22 (Alpine), Fastify, Prisma, BullMQ, Redis, ElevenLabs (Twilio), OpenAI, Zod

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Architecture & Data Flow](#2-architecture--data-flow)
3. [File Inventory](#3-file-inventory)
4. [Detailed Pipeline Walkthrough](#4-detailed-pipeline-walkthrough)
   - 4.1 Call Initiation
   - 4.2 ElevenLabs Webhook → Transcript Storage
   - 4.3 BullMQ Queue Pickup
   - 4.4 Call Scenario Validation (Pre-AI)
   - 4.5 AI Analysis (OpenAI Structured Output)
   - 4.6 Post-AI Decision Logic
   - 4.7 Rescheduling Service
   - 4.8 Feedback Messages & Candidate Communication
   - 4.9 Score Recalculation & Stage Advancement
5. [State Machine — Attempt Lifecycle](#5-state-machine--attempt-lifecycle)
6. [Key Decision Matrix](#6-key-decision-matrix)
7. [Data Models](#7-data-models)
8. [Configuration & Environment](#8-configuration--environment)
9. [Test Suite](#9-test-suite)

---

## 1. System Overview

The Screening System automates telephonic screening of job candidates using AI-powered phone calls. The end-to-end flow is:

1. **A screening call is initiated** to a candidate (via ElevenLabs + Twilio outbound).
2. **The AI agent conducts the call**, asking screening questions based on the job description.
3. **When the call ends**, ElevenLabs sends a webhook with the full transcript.
4. **The transcript is stored** in the `levelAttempt.rawData.transcript` field.
5. **A BullMQ job is enqueued** to process the screening analysis asynchronously.
6. **The BullMQ worker picks up the job** and runs the screening workflow:
   - Pre-AI call validation (duration, content quality, technical issues)
   - AI analysis (OpenAI structured output with Zod schema)
   - Post-AI decision logic (reschedule, advance, reject, manual review)
7. **Candidate-facing feedback** is written to the `levelAttempt.summaryFeedback` field.
8. **Scores are recalculated** and the candidate is advanced (or not) to the next stage.

---

## 2. Architecture & Data Flow

```
┌────────────────────────────────────────────────────────────────────┐
│                      CALL INITIATION                               │
│                                                                    │
│  callInitiationService.js                                          │
│  ├─ initializeCallForCandidate()  → creates attempt, enqueues job  │
│  │     └─ delayed BullMQ job (CALL_WAITING_TIME, default 30s)      │
│  │          ← cancellable: PUT /scheduled-calls/:id/cancel         │
│  └─ initializeCallForAttempt()    → ✅ checks status → calls 11Labs │
│      └─ ElevenLabs Twilio outbound call                            │
└──────────────────────────┬─────────────────────────────────────────┘
           ┌───────────────┤
           │  CANCEL PATH  │  During the 30s delay window:
           │  → status CANCELED, BullMQ job removed                  │
           │  → dual-layer guards in worker + service ensure          │
           │    ElevenLabs call is skipped even if already dequeued   │
           └───────────────┘
                           │ (call fires if not cancelled)
                           ▼
┌────────────────────────────────────────────────────────────────────┐
│                      WEBHOOK HANDLER                               │
│                                                                    │
│  routers/public/routes.js  (POST /api/v1/public/elevenlabs/webhook)│
│  ├─ Receives call completion webhook from ElevenLabs               │
│  ├─ Extracts transcript from webhook payload                       │
│  ├─ Stores transcript in levelAttempt.rawData.transcript           │
│  └─ Enqueues BullMQ job: { attemptId, candidateId, jobId }        │
└──────────────────────────┬─────────────────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────────────────┐
│                      BULLMQ WORKER                                 │
│                                                                    │
│  ScreeningJob.js  (thin wrapper)                                   │
│  └─ calls executeScreeningWorkflow(job, prisma)                    │
└──────────────────────────┬─────────────────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────────────────┐
│               SCREENING WORKFLOW (screeningInterface.js)           │
│                                                                    │
│  Step 1: INIT                                                      │
│  ├─ Load job details from DB                                       │
│  ├─ Handle credit management (deduct/verify credits)               │
│  └─ Verify job exists and is not deleted                           │
│                                                                    │
│  Step 2: VALIDATION                                                │
│  ├─ Load attempt + transcript from DB                              │
│  ├─ Mark attempt status → IN_PROGRESS                              │
│  └─ Run callScenarioValidator.validateCallScenario()               │
│      ├─ Duration check (MIN_DURATION = 0.5 min)                    │
│      ├─ Content quality check (MIN_WORDS = 20, MIN_SENTENCES = 2)  │
│      ├─ Technical issues check (audio/connection/recording)        │
│      └─ Returns: { scenario, canProceedWithAnalysis, details }     │
│                                                                    │
│  ┌─ If canProceedWithAnalysis = false ─────────────────────────┐   │
│  │  executeScenarioWorkflow()                                  │   │
│  │  ├─ Mark attempt COMPLETED with score=0                     │   │
│  │  ├─ Switch on scenario type:                                │   │
│  │  │  ├─ INSUFFICIENT_DURATION → auto-reschedule if enabled   │   │
│  │  │  ├─ POOR_CONTENT_QUALITY → manual review (no reschedule) │   │
│  │  │  ├─ CONNECTION_ISSUES / TECHNICAL_FAILURE → auto-reschedule│  │
│  │  │  └─ ✅ Wrapped in try/catch — downgrades feedback on failure│  │
│  │  └─ NO_RESPONSE → manual review                         │   │
│  │  ├─ Update feedback message on attempt                      │   │
│  │  ├─ Send email notification to candidate                    │   │
│  │  └─ Publish SSE event to frontend                           │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                    │
│  Step 3: AI ANALYSIS (only if canProceedWithAnalysis = true)       │
│  ├─ Build system prompt (screeningPrompt.js)                       │
│  │  ├─ Injects: job language, date context, job details            │
│  │  ├─ Injects: critical instructions (sanitized)                  │
│  │  └─ Defines: data sufficiency rules, reschedule rules           │
│  ├─ Call generateAiResponseObject({ system, content, schema })     │
│  │  └─ OpenAI structured output with Zod schema validation         │
│  └─ Returns: AIEnhancedScreeningReportOptimized object             │
│                                                                    │
│  Step 3.5: RESCHEDULING CHECK                                      │
│  ├─ If AI set scheduleRequested=true AND nextAvailableDate exists   │
│  │  └─ scheduleAutoRetryAttempt(prisma, attemptId, reschedulingInfo)│
│  └─ If rescheduled → early return (stage stays IN_PROGRESS)        │
│                                                                    │
│  Step 3.6: DISINTEREST CHECK                                       │
│  └─ If disinterestDetected=true → log it (still completes stage)   │
│                                                                    │
│  Step 4: POST-AI DECISION LOGIC (UPDATING)                         │
│  ├─ Extract key fields from AI result:                             │
│  │  ├─ assessmentDataSufficiency, substantiveExchangeOccurred      │
│  │  ├─ shouldReschedule, rescheduleReason, candidateShowedInterest │
│  │  ├─ callTerminationReason, recommendation, overallScore         │
│  │  └─ aiConfidenceScore, jobFitScore                              │
│  ├─ Compute shouldNotCompleteStage:                                │
│  │  ├─ isInterrupted (technical_issue / no_response)               │
│  │  ├─ isInsufficientData (dataSufficiency !== 'sufficient')       │
│  │  ├─ hasNoSubstantiveContent (!substantiveExchange)              │
│  │  ├─ hasLowConfidence (aiConfidence <= 30 + hold_for_review)     │
│  │  └─ isLegacyIncomplete (unknown + 0 score + hold_for_review)   │
│  ├─ Compute feedbackScenario:                                      │
│  │  ├─ validAutoRescheduleReasons whitelist check                  │
│  │  ├─ CALL_DISCONNECTED / CALL_DISCONNECTED_NO_RESCHEDULE         │
│  │  ├─ INCOMPLETE_WITH_RESCHEDULE / INSUFFICIENT_DATA              │
│  │  ├─ INSUFFICIENT_DATA_NO_INTEREST / DISINTERESTED               │
│  │  └─ SUCCESS (default for completed calls)                       │
│  │                                                                 │
│  ├─ IF shouldNotCompleteStage:                                     │
│  │  ├─ Schedule auto-retry if willReschedule=true                  │
│  │  ├─ Write feedback to attempt (with scheduled time if available)│
│  │  ├─ Publish SSE incomplete notification                         │
│  │  └─ Return early (stage stays IN_PROGRESS)                      │
│  │                                                                 │
│  ├─ ELSE IF isDisinterestResult:                                   │
│  │  ├─ Write disinterest feedback                                  │
│  │  ├─ advanceCandidateProgress(autoAdvance: false)                │
│  │  └─ Publish COMPLETED_NO_ADVANCE notification                   │
│  │                                                                 │
│  ├─ ELSE (successful completion):                                  │
│  │  ├─ Write success feedback                                      │
│  │  ├─ advanceCandidateProgress(autoAdvance: true)                 │
│  │  └─ Publish COMPLETED notification                              │
│  │                                                                 │
│  └─ recalculateAllScores() + recalculateOverallCandidateScore()    │
│                                                                    │
│  Step 5: COMPLETE                                                  │
│  └─ Log final status                                               │
└────────────────────────────────────────────────────────────────────┘
```

---

## 3. File Inventory

| File | Purpose | Lines |
|------|---------|-------|
| `services/screening/screeningInterface.js` | Main workflow orchestrator — from job pickup to scoring to advancement | ~1070 |
| `services/screening/screeningPrompt.js` | System prompt for OpenAI — controls how AI evaluates transcripts | ~366 |
| `services/screening/callScenarioValidator.js` | Pre-AI validation — checks duration, content, technical issues | ~418 |
| `services/screening/screeningReportSchema.js` | Zod schema defining all fields AI must return | ~144 |
| `services/screening/ScreeningJob.js` | BullMQ job handler — thin wrapper calling `executeScreeningWorkflow` | ~24 |
| `services/screening/progressTracking.js` | SSE progress tracking stages (INIT → VALIDATION → AI_ANALYSIS → FINALIZING) | ~276 |
| `services/screening/errorHandling.js` | Centralized error handling with credit refunds | ~209 |
| `services/screening/enhancedScreeningPrompt.js` | **Legacy** — not used in the current main flow | ~200 |
| `services/scheduling/reschedulingService.js` | Creates new `SCHEDULED` attempt, marks original as `RESCHEDULED`, enqueues delayed call | ~204 |
| `services/scheduling/callInitiationService.js` | Makes ElevenLabs API call via Twilio outbound; dual-layer status guard prevents call if attempt was CANCELED | ~511 |
| `scripts/queue/workerManager.js` | BullMQ worker initialization — `callInitiationWorker` re-checks attempt status before calling service (Layer 1 of cancel guard) | ~480 |
| `services/scheduling/organizationTimezoneService.js` | Resolves org timezone, business hours, next available time | ~510 |
| `services/utils/feedbackMessages.js` | Generates candidate-facing feedback messages for all workflow types | ~255 |
| `routers/public/routes.js` | Webhook handler — receives ElevenLabs call completion, stores transcript, enqueues job | ~1021 |
| `tests/screening/callScenarioValidator.test.js` | Unit tests for pre-AI call validation (24 tests) | ~350 |
| `tests/screening/feedbackMessages.test.js` | Unit tests for feedback message generation (45 tests) | ~620 |
| `tests/screening/screeningDecisionLogic.test.js` | Unit tests for post-AI decision branching (31 tests) | ~550 |
| `tests/screening/screeningReportSchema.test.js` | Unit tests for Zod schema validation (15 tests) | ~280 |

---

## 4. Detailed Pipeline Walkthrough

### 4.1 Call Initiation (`callInitiationService.js`)

Two entry points:

**`initializeCallForCandidate(prisma, candidateId, jobId, organizationId)`**
- Creates a new `levelAttempt` with status `SCHEDULED`
- Sets `scheduledAt` based on `CALL_WAITING_TIME` env var (default 30s delay)
- Enqueues a delayed BullMQ job to initiate the call after the delay

**`initializeCallForAttempt(attemptId, prisma)`**
- **Status guard (Layer 2):** Fetches attempt from DB and immediately returns `{ success: false, skipped: true }` if status is `CANCELED`/`CANCELLED` or not `SCHEDULED`/`IN_PROGRESS` — prevents ElevenLabs call if attempt was cancelled during the delay
- Loads the attempt, candidate, and job from DB
- Resolves the ElevenLabs agent ID and phone number from `agentPhoneMapping` (country-specific)
- Makes the ElevenLabs Twilio outbound call API request:
  ```
  POST https://api.elevenlabs.io/v1/convai/twilio/outbound_call
  {
    agent_id, agent_phone_number_id, to: candidate_phone,
    conversation_config_override: { agent: { prompt: { prompt: dynamicPrompt } } },
    custom_llm_extra_body: { metadata: { candidateId, attemptId, jobId, ... } }
  }
  ```
- Updates attempt status to `IN_PROGRESS`

#### Call Cancellation During the 30-Second Delay Window

Between scheduling and the actual outbound call, there is a configurable delay (`CALL_WAITING_TIME`, default 30 seconds). During this window the candidate or recruiter can cancel:

**Endpoint:** `PUT /api/v1/candidates/screenings/scheduled-calls/:attemptId/cancel`  
**File:** `routers/candidates/screening-management.js`

What the cancel endpoint does:
1. Updates attempt status → `CANCELED`
2. Calls `cancelCallInitiationJob(attemptId)` (`scripts/queue/queueJobs.js`) to remove the BullMQ delayed job

**Dual-Layer Status Guard** (added March 2026, fixes Bug #7):

If the BullMQ worker dequeues the job in the same millisecond as the cancel request (race window), the job removal may fail silently. Two independent guards ensure the ElevenLabs call is never fired:

**Layer 1 — Worker** (`scripts/queue/workerManager.js`, `callInitiationWorker`):
```js
const attempt = await prisma.levelAttempt.findUnique({
  where: { id: Number(attemptId) },
  select: { status: true }
});
if (attempt.status === 'CANCELED' || attempt.status === 'CANCELLED') {
  return { skipped: true, reason: 'Attempt was cancelled before call initiation' };
}
if (attempt.status !== 'SCHEDULED') {
  return { skipped: true, reason: `Unexpected status: ${attempt.status}` };
}
```

**Layer 2 — Service** (`services/scheduling/callInitiationService.js`, `initializeCallForAttempt()`):
```js
if (attempt.status === 'CANCELED' || attempt.status === 'CANCELLED') {
  return { success: false, skipped: true, reason: 'Attempt was cancelled before call initiation' };
}
if (attempt.status !== 'SCHEDULED' && attempt.status !== 'IN_PROGRESS') {
  return { success: false, skipped: true, reason: `Unexpected attempt status: ${attempt.status}` };
}
```

Both guards return `{ skipped: true }` without throwing, so BullMQ marks the job as **successfully completed** — no retry storms.

### 4.2 ElevenLabs Webhook → Transcript Storage

When the call ends, ElevenLabs sends a POST to `/api/v1/public/elevenlabs/webhook` with:
- `call_id`, `status`, `transcript` (array of messages with `role`, `message`, `timestamp`, `interrupted`)
- `metadata` (contains `candidateId`, `attemptId`, `jobId`, `organizationId`)

The webhook handler:
1. Validates the payload
2. Stores the transcript in `levelAttempt.rawData.transcript`
3. Stores call metadata (duration, call_id, status) in `levelAttempt.rawData`
4. Enqueues a BullMQ screening analysis job

### 4.3 BullMQ Queue Pickup (`ScreeningJob.js`)

The BullMQ worker picks up the job and calls:
```js
executeScreeningWorkflow(job, prisma)
```

Job data: `{ attemptId, candidateId, jobId }`

### 4.4 Call Scenario Validation (`callScenarioValidator.js`)

This is a **pre-AI** check that runs before sending the transcript to OpenAI. It determines if the call has enough content to warrant AI analysis.

**Three validation checks run in sequence:**

1. **Duration Check** (`validateCallDuration`)
   - MIN_DURATION = 0.5 minutes (very lenient — lets most calls through)
   - Tries 4 methods to determine duration: attempt timestamps, transcript timestamps, rawData.duration, content estimation
   
2. **Content Quality Check** (`validateContentQuality`)
   - MIN_WORDS = 20, MIN_SENTENCES = 2 (very lenient thresholds)
   - Combines all transcript text and counts words/sentences
   - Also checks if last message was interrupted (11Labs metadata)

3. **Technical Issues Check** (`validateTechnicalIssues`)
   - Searches transcript text for patterns: audio issues, connection issues, recording issues
   - Assigns severity: `critical` (recording failures), `major` (multiple issues), `minor` (single issue)

**Scenario Determination** (priority order):

| Priority | Scenario | Condition | Can Proceed? | Auto-Reschedule? |
|----------|----------|-----------|-------------|-------------------|
| 1 | `TECHNICAL_FAILURE` | Technical severity = critical | ❌ | ✅ |
| 2 | `CONNECTION_ISSUES` | Technical severity = major | ❌ | ✅ |
| 3 | `POOR_CONTENT_QUALITY` | Content not valid | ❌ | ❌ (manual review) |
| 4 | `INSUFFICIENT_DURATION` | Duration not valid | ❌ | ✅ |
| 5 | `MINOR_ISSUES_VALID` | Minor tech issues, content OK | ✅ | ❌ |
| 6 | `VALID_CALL` | Everything passes | ✅ | ❌ |

### 4.5 AI Analysis (OpenAI Structured Output)

If `canProceedWithAnalysis = true`, the transcript is sent to OpenAI with:

- **System prompt** (`screeningPrompt.js`): ~350 lines of instructions covering:
  - Language instructions (generate in job's language)
  - Date context (for parsing relative dates like "tomorrow", "next Monday")
  - Missing data handling (use defaults, never fabricate)
  - Data sufficiency assessment rules (CRITICAL — determines if stage completes)
  - Reschedule decision rules (STRICT — only for technical interruptions or explicit requests)
  - Call termination detection
  - Scheduling detection
  - Scoring methodology (0-100 scale)
  - Job context (title, description, skills, salary, etc.)
  - Critical instructions evaluation (custom hiring rules)

- **Schema** (`screeningReportSchema.js`): Zod schema with ~80+ fields covering:
  - Basic metadata (date, duration, termination reason)
  - Data sufficiency (`assessmentDataSufficiency`, `dataSufficiencyReason`, `substantiveExchangeOccurred`)
  - Reschedule recommendation (`shouldReschedule`, `rescheduleReason`, `candidateShowedInterest`)
  - Disinterest detection (`disinterestDetected`, `disinterestReason`, `disinterestIndicators`)
  - Communication scores (fluency, grammar, pronunciation, tone)
  - Role understanding (motivation, technologies, salary, job switch reason)
  - Experience validation (consistency, leadership, project complexity)
  - Final evaluation (recommendation, culture fit, strengths, concerns)
  - Scoring (communication, role understanding, experience, overall, job fit)
  - Technical assessment (critical skills met/missing, proficiency level)
  - Behavioral indicators (enthusiasm, preparedness, questions quality)
  - Red flags & risks
  - Critical instructions evaluation (compliance with custom hiring rules)

### 4.6 Post-AI Decision Logic (`screeningInterface.js` — Step 4)

The AI result is decomposed into boolean flags:

```
shouldNotCompleteStage = isInterrupted 
                       OR isInsufficientData 
                       OR hasNoSubstantiveContent 
                       OR hasLowConfidence 
                       OR isLegacyIncomplete
```

**Three branches:**

#### Branch A: `shouldNotCompleteStage = true` (Stage stays IN_PROGRESS)

A `validAutoRescheduleReasons` whitelist prevents bogus reschedules:
```js
const validAutoRescheduleReasons = [
  'technical_interruption', 
  'candidate_requested', 
  'call_quality_issues', 
  'candidate_unavailable'
];
```

`willReschedule = shouldReschedule && candidateShowedInterest && isLegitimateReschedule`

| Condition | feedbackScenario | What happens |
|-----------|-----------------|--------------|
| Interrupted + reschedule | `CALL_DISCONNECTED` | Auto-retry scheduled |
| Interrupted + no reschedule | `CALL_DISCONNECTED_NO_RESCHEDULE` | Manual review |
| Insufficient + reschedule | `INCOMPLETE_WITH_RESCHEDULE` | Auto-retry scheduled |
| Insufficient + no interest | `INSUFFICIENT_DATA_NO_INTEREST` | No follow-up |
| Insufficient + interest but no reschedule | `INSUFFICIENT_DATA` | Manual review |

If `willReschedule=true`:
1. Build `reschedulingInfo` object
2. Call `scheduleAutoRetryAttempt(prisma, attemptId, reschedulingInfo)`
3. Include scheduled time + timezone in feedback context
4. Write feedback to attempt
5. Return early (no score recalculation, no stage advancement)

#### Branch B: `isDisinterestResult = true` (Stage completes, no advancement)

- Candidate is marked as disinterested
- `advanceCandidateProgress(autoAdvance: false)` — completes stage but doesn't advance to next
- Stage score = 0

#### Branch C: Successful completion (Stage completes + advances)

- `advanceCandidateProgress(autoAdvance: true)` — completes stage and auto-advances
- Stage score = `jobFitScore` from AI analysis
- Score recalculation runs

### 4.7 Rescheduling Service (`reschedulingService.js`)

**Function:** `scheduleAutoRetryAttempt(prisma, attemptId, reschedulingInfo)`

Steps:
1. Load original attempt with full relation chain (attempt → levelProgress → stageProgress → candidateProgress → jobUser → job)
2. Parse `reschedulingInfo.suggestedDate` or default to 24h from now
3. Create new `levelAttempt` with status `SCHEDULED` and `scheduledAt`
4. Update original attempt: status → `RESCHEDULED`, store rescheduling info in `rawData`
5. Resolve organization timezone via `getOrganizationTimezone(prisma, orgId)`
6. Format scheduled date with org timezone and write feedback to the NEW attempt
7. Create `candidateRescheduling` record for tracking
8. Enqueue delayed BullMQ call initiation job (delay = scheduledAt - now)
9. Create `analysisQueue` entry for tracking

Returns: `{ scheduledAttempt, reschedulingRecord, scheduledAt, timezone }`

### 4.8 Feedback Messages (`feedbackMessages.js`)

**`generateFeedbackSummary(workflowType, scenario, additionalContext)`**

Uses `FeedbackMessages.SCREENING[scenario]` to get base message, then appends:
- Score (if provided): `"Overall score: 85%."`
- Next steps (if provided): `"Next steps: ..."`
- Scheduled date (only for `RESCHEDULED` scenario with `scheduledAt` in context)
- Custom message (if `additionalContext.message` is set, bypasses everything and uses it directly)

**`updateAttemptFeedback(prisma, attemptId, workflowType, scenario, additionalContext)`**

Writes `summaryFeedback` and `feedbackVisibility: 'CANDIDATE'` to the `levelAttempt`.

### 4.9 Score Recalculation & Stage Advancement

After the main logic:
- `recalculateAllScores(prisma, attemptId, JOB_TYPES.SCREENING)` — recalculates level and stage scores
- `recalculateOverallCandidateScore(prisma, candidateId)` — recalculates overall candidate score across all stages

Only runs for Branch B (disinterest) and Branch C (success). Does NOT run for Branch A (incomplete — no scores to recalculate).

---

## 5. State Machine — Attempt Lifecycle

```
                    ┌──────────┐
                    │ SCHEDULED │── (cancelled during 30s delay) ──► CANCELED
                    └────┬─────┘
                         │ (call fires after delay)
                         ▼
                    ┌──────────┐
                    │IN_PROGRESS│
                    └────┬─────┘
                         │ (call ends, webhook received, analysis runs)
                         │
              ┌──────────┼──────────┐
              ▼          ▼          ▼
        ┌──────────┐ ┌────────┐ ┌──────┐
        │RESCHEDULED│ │COMPLETED│ │FAILED│
        └──────────┘ └────────┘ └──────┘
              │
              ▼
        ┌──────────┐ (new attempt)
        │ SCHEDULED │
        └──────────┘
```

**CANCELED state:** Set by `PUT /scheduled-calls/:attemptId/cancel` during the pre-call delay window. A canceled attempt is terminal — no call is made, no rescheduling occurs.

**Note:** When rescheduling occurs, the original attempt goes through two status changes:
1. First set to `COMPLETED` (in the main workflow, line ~152/764)
2. Then overwritten to `RESCHEDULED` (in `reschedulingService.js`, line ~82)

---

## 6. Key Decision Matrix

| AI Output | Action | Stage Status | Feedback |
|-----------|--------|-------------|----------|
| `dataSufficiency='sufficient'` + `recommendation='proceed_to_next_stage'` | Complete + advance | COMPLETED | SUCCESS |
| `dataSufficiency='sufficient'` + `recommendation='hold_for_review'` | Complete + advance (manual review flag) | COMPLETED | SUCCESS |
| `dataSufficiency='sufficient'` + `recommendation='reject'` | Complete + advance (with low score) | COMPLETED | SUCCESS |
| `dataSufficiency='sufficient'` + `disinterestDetected=true` | Complete, no advance | COMPLETED | DISINTERESTED |
| `dataSufficiency='partial/insufficient'` + `shouldReschedule=true` + valid reason | Reschedule | IN_PROGRESS | INCOMPLETE_WITH_RESCHEDULE |
| `dataSufficiency='partial/insufficient'` + `shouldReschedule=false` | Manual review | IN_PROGRESS | INSUFFICIENT_DATA |
| `dataSufficiency='partial/insufficient'` + `candidateShowedInterest=false` | No follow-up | IN_PROGRESS | INSUFFICIENT_DATA_NO_INTEREST |
| `callTerminationReason='technical_issue'` + `shouldReschedule=true` | Reschedule | IN_PROGRESS | CALL_DISCONNECTED |
| `callTerminationReason='technical_issue'` + `shouldReschedule=false` | Manual review | IN_PROGRESS | CALL_DISCONNECTED_NO_RESCHEDULE |

---

## 7. Data Models

### `levelAttempt` (Prisma)

| Field | Type | Description |
|-------|------|-------------|
| `id` | Int | Primary key |
| `levelProgressId` | Int | FK to levelProgress |
| `status` | Enum | SCHEDULED, IN_PROGRESS, COMPLETED, RESCHEDULED, FAILED |
| `scheduledAt` | DateTime? | When the call is scheduled |
| `startedAt` | DateTime? | When processing started |
| `completedAt` | DateTime? | When processing completed |
| `attemptScore` | Float? | Score for this attempt (0-100) |
| `rawData` | JSON? | Raw call data: transcript, call metadata, rescheduling info |
| `processedData` | JSON? | AI analysis result or scenario handling result |
| `summaryFeedback` | String? | Candidate-facing feedback message |
| `feedbackVisibility` | String? | 'CANDIDATE' or 'INTERNAL' |

### `candidateRescheduling` (Prisma)

| Field | Type | Description |
|-------|------|-------------|
| `candidateId` | Int | FK to jobUser |
| `jobId` | Int | FK to jobs |
| `originalAttemptId` | Int | Original attempt that was rescheduled |
| `scheduledAttemptId` | Int | New attempt that was created |
| `requestedDate` | DateTime | When the rescheduled call is scheduled |
| `reason` | String | Reason for rescheduling |
| `status` | String | SCHEDULED, COMPLETED, etc. |

### `agentPhoneMapping` (Prisma)

Maps country codes to ElevenLabs agent IDs and phone numbers for country-specific call routing.

### `analysisQueue` (Prisma)

Tracks BullMQ job state for monitoring. Created for both initial and rescheduled calls.

---

## 8. Configuration & Environment

| Env Variable | Default | Description |
|-------------|---------|-------------|
| `CALL_WAITING_TIME` | 30 (seconds) | Delay before initiating the call after scheduling |
| `ELEVENLABS_API_KEY` | — | API key for ElevenLabs |
| `REDIS_URL` | — | Redis connection URL for BullMQ + pub/sub |
| `DATABASE_URL` | — | Prisma database connection |

### Docker

```dockerfile
FROM node:22-alpine
```

Node 22 ships with `full-icu` by default (`process.config.variables.icu_small = false`), so `Intl.DateTimeFormat` works correctly with all locales and timezones.

### Reschedule Delay

When no suggested date is provided, the rescheduling service defaults to **24 hours from now**:
```js
scheduledAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
```

### Call Validation Thresholds

| Threshold | Value | Notes |
|-----------|-------|-------|
| `MIN_DURATION_MINUTES` | 0.5 | Very lenient — most calls pass |
| `MIN_WORDS` | 20 | Very lenient — a few sentences |
| `MIN_SENTENCES` | 2 | Very lenient — almost any real call |

These low thresholds are intentional — the philosophy is to let most calls through to AI analysis and let the AI make the final judgment on data sufficiency.

---

## Appendix: Feedback Message Templates

### Screening Feedback Messages

| Key | Message |
|-----|---------|
| `SUCCESS` | "The telephonic screening has been completed successfully. The conversation was analyzed and evaluated for role compatibility." |
| `DISINTERESTED` | "Based on the conversation, there appears to be limited interest in continuing with this position at this time." |
| `RESCHEDULED` | "The screening call has been rescheduled as requested." |
| `INCOMPLETE_ASSESSMENT` | "The screening assessment could not be completed due to insufficient call duration. A new screening call has been scheduled to complete the assessment process." |
| `INCOMPLETE_WITH_RESCHEDULE` | "The screening assessment could not be completed due to insufficient discussion. Since the candidate expressed interest, a new screening call has been scheduled." |
| `INSUFFICIENT_DATA` | "The screening call did not contain enough substantive conversation for a proper assessment. Manual review is required to determine appropriate next steps." |
| `INSUFFICIENT_DATA_NO_INTEREST` | "The screening call did not contain enough substantive conversation for a proper assessment. The candidate did not demonstrate sufficient interest to warrant a follow-up call." |
| `CALL_DISCONNECTED` | "The screening assessment could not be completed due to the call being disconnected or cut off unexpectedly. A new screening call has been scheduled to complete the assessment process." |
| `CALL_DISCONNECTED_NO_RESCHEDULE` | "The screening assessment could not be completed due to the call being disconnected. Manual review is required to determine next steps." |
| `TECHNICAL_DIFFICULTIES` | "The screening assessment could not be completed due to technical difficulties during the call. A new screening call has been rescheduled to complete the assessment process." |
| `NO_CANDIDATE_RESPONSE` | "The screening assessment could not be completed as no response was received from the candidate during the call. Manual review may be required to determine next steps." |
| `QUALITY_ISSUES` | "The screening assessment could not be completed due to call quality issues. A new screening call has been rescheduled to complete the assessment process." |

---

## 9. Test Suite

The screening system has a comprehensive test suite covering 115 tests across 4 test files. Tests use **vitest v2** and can be run via:

```bash
pnpm test:screening    # run screening tests only
pnpm test              # run all tests
pnpm test:watch        # run in watch mode
```

### Test Files

| File | Tests | Coverage |
|------|-------|----------|
| `tests/screening/callScenarioValidator.test.js` | 24 | Duration validation (4 estimation methods), content quality (word/sentence counting), technical issue detection (severity levels), scenario priority ordering, edge cases (empty/null transcripts) |
| `tests/screening/feedbackMessages.test.js` | 45 | Message lookup for all 19 scenarios, custom message override, scheduled date formatting for all 6 reschedule-eligible scenarios, error detection, Prisma `updateAttemptFeedback` mock, message completeness |
| `tests/screening/screeningDecisionLogic.test.js` | 31 | Branch A/B/C decision logic, reschedule whitelist (4 valid + 2 blocked reasons), confidence boundary conditions (30/31 threshold), `shouldNotCompleteStage` computation, null/undefined field handling |
| `tests/screening/screeningReportSchema.test.js` | 15 | Schema defaults, valid/invalid enum values, score range boundaries (0-100), `.passthrough()` behavior, critical instructions sub-schema |

### Configuration

Tests are configured via `vitest.config.js` at the project root:
- Environment: `node`
- Reporter: `verbose`
- Pattern: `tests/**/*.test.js`
