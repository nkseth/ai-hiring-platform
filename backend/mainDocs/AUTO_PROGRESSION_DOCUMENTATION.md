# Auto-Progression System — Complete Technical Documentation

> **Generated:** 23 March 2026  
> **Scope:** `services/autoProgression/`, `services/core/candidateProgressService.js`, `services/scheduling/callInitiationService.js`

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Architecture Diagram](#2-architecture-diagram)
3. [Entry Point — `candidateProgressService.js`](#3-entry-point)
4. [Orchestrator — `autoProgression/index.js`](#4-orchestrator)
5. [Stage Handlers](#5-stage-handlers)
   - 5.1 [SOURCING](#51-sourcing)
   - 5.2 [ASSESSMENT](#52-assessment)
   - 5.3 [SCREENING](#53-screening)
   - 5.4 [INTERVIEW](#54-interview)
6. [Calendar Integration](#6-calendar-integration)
7. [Credit Management Integration](#7-credit-management-integration)
8. [Notification System](#8-notification-system)
9. [End-to-End Data Flow](#9-end-to-end-data-flow)
10. [Configuration Reference](#10-configuration-reference)

---

## 1. System Overview

The auto-progression system automatically advances a candidate from one hiring stage to the next without recruiter intervention. When a candidate's current stage is marked **COMPLETED** and the next stage has `autoStartProgress = true` in `JobSettings`, the system:

1. Advances the stage pointers in the database
2. Checks a configurable pass-score threshold
3. Dispatches the appropriate work for the next stage (send an assessment invite, schedule a screening call, book an interview slot)

The system is **non-blocking by design** — auto-progression failures do not roll back the stage advancement itself. Failed auto-progressions create `FAILED` `LevelAttempt` records with `requiresManualIntervention: true` metadata for ops visibility.

---

## 2. Architecture Diagram

```
Webhook / API / Queue Worker
         │
         ▼
advanceCandidateProgress(prisma, candidateId, 'COMPLETED', options, fastify)
         │
         ├── [levelId provided?]
         │       └── update LevelProgress → if all levels COMPLETED → complete stage
         │
         └── [direct stage update]
                  │
                  ▼
         advanceToNextStageWithAutoProgression()
                  │
                  ├── Update StageProgress → IN_PROGRESS
                  ├── findOrCreateLevelProgressItems()
                  ├── Set first LevelProgress → IN_PROGRESS
                  ├── Update CandidateProgress.currentStageId
                  ├── Update JobUser.currentStage
                  │
                  └── [shouldAutoProgress === true]
                           │
                           ▼
                  checkAndTriggerAutoProgression()
                           │
                           ├── Skip if OFFER or HIRING stage
                           ├── Fetch JobSettings for completed + next stage
                           ├── Return if nextStageSettings.autoStartProgress === false
                           ├── Check stageScore ≥ autoPassScore threshold
                           │
                           └── autoProgression({ stageType, candidateId, ... })
                                    │
                             ┌──────┴──────────────────┐
                             │          │               │
                        ASSESSMENT  SCREENING      INTERVIEW
                             │          │               │
                    initializeAssessment  initializeScreeningCall  initializeInterview
                             │          │               │
                    Codex API    BullMQ Queue    Calendar API
                                  (delayed)     (Google/Azure)
```

---

## 3. Entry Point

### `advanceCandidateProgress(prisma, candidateId, status, options, fastify)`
**File:** `services/core/candidateProgressService.js`

This is the universal gateway for all stage/level transitions. Every module (screening webhook, assessment webhook, interview completion) calls this function.

#### `shouldAutoAdvance` Resolution Logic (Priority Order)
1. `options.autoAdvance` — explicit caller override (highest priority)
2. `prisma.jobSettings.findFirst({ where: { jobId, settingType: nextStage.stageType } }).autoStartProgress` — DB lookup
3. `false` — fallback default

**Special rule:** If the next stage is `OFFER` or `HIRING`, `shouldAutoAdvance` is always forced to `true` (advancement only — no work is actually triggered because `checkAndTriggerAutoProgression` skips those types).

#### Flow when `levelId` is provided:
1. Credit availability check → reserve credits
2. Update `LevelProgress` status
3. Confirm credit consumption (or revert on failure)
4. If all levels in current stage are COMPLETED → update `StageProgress` → call `advanceToNextStageWithAutoProgression`

#### Flow when no `levelId` (direct stage update):
1. Update `StageProgress.status` directly
2. If `COMPLETED` → call `advanceToNextStageWithAutoProgression`
3. If `REJECTED` → calculate final score → mark `CandidateProgress.status = REJECTED`

---

## 4. Orchestrator

### `autoProgression({ stageType, candidateId, prisma, fastify, options })`
**File:** `services/autoProgression/index.js`

A simple `switch` that delegates to the appropriate stage handler. It wraps each handler in a `try/catch` and always returns a structured `{ success, message, stageType, candidateId, result? }` object — **it never throws**. This means the caller (`checkAndTriggerAutoProgression`) can always read `.success` and act accordingly.

| `stageType`   | Handler Called               |
|---------------|------------------------------|
| `SOURCING`    | *(stub — returns `success: false` with "not yet implemented" message)* |
| `ASSESSMENT`  | `initializeAssessment()`     |
| `SCREENING`   | `initializeScreeningCall()`  |
| `INTERVIEW`   | `initializeInterview()`      |
| *(anything else)* | Returns `success: false` |

---

## 5. Stage Handlers

### 5.1 SOURCING
**Status:** Stub — returns `success: false` with message `"SOURCING auto-progression is not yet implemented"`.  
No implementation exists yet. The orchestrator will create a `FAILED` `LevelAttempt` record flagged for manual intervention.

---

### 5.2 ASSESSMENT
**File:** `services/autoProgression/assessment.js`

#### Steps
1. Validate `candidateId` and `organizationId`
2. `prisma.jobUser.findUnique` — fetch candidate email and jobId
3. `prisma.jobSettings.findFirst({ settingType: 'ASSESSMENT' })` — fetch `metadata.assessment_id`
4. `createAssessmentAttempt()` — create a `LevelAttempt` with status `IN_PROGRESS`
5. `makeCodexRequest(fastify, 'candidates/add-candidate', ...)` — POST to Codex API
6. On success: `prisma.jobUser.update({ assessmentCandidateId })` + `updateAttemptCreation()`
7. On Codex API failure: `completeAttemptWithFailure()`

#### Key Data
- `assessmentId` — sourced from `JobSettings.metadata.assessment_id`
- `attemptId` — returned for tracking
- `assessmentCandidateId` — the Codex platform's internal candidate ID, stored on `JobUser`

---

### 5.3 SCREENING
**File:** `services/autoProgression/screening.js`  
**Delegates to:** `services/scheduling/callInitiationService.js`

#### Steps
1. Validate `candidateId`
2. `initializeCallForCandidate(candidateId, prisma, options)`:
   a. Fetch candidate + IN_PROGRESS SCREENING level
   b. Validate phone number format
   c. `prisma.levelAttempt.create({ status: 'SCHEDULED', scheduledAt: now + CALL_WAITING_TIME })`
   d. `addDelayedCallInitiationJob(...)` — enqueue BullMQ job with delay
   e. `prisma.analysisQueue.create(...)` — tracking record

#### Delayed Queue Worker (`initializeCallForAttempt`)
Runs after `CALL_WAITING_TIME` seconds (env var, default 30s):
1. Re-fetch attempt — guard: if `CANCELED/CANCELLED` → skip
2. Guard: if status not `SCHEDULED/IN_PROGRESS` → skip
3. Validate phone number again
4. Lookup `AgentPhoneMapping` for country-specific ElevenLabs agent + phone number
5. Build ElevenLabs payload with dynamic job variables
6. POST to ElevenLabs `/v1/convai/twilio/outbound-call`
7. Update `LevelAttempt` with `conversation_id`

---

### 5.4 INTERVIEW
**File:** `services/autoProgression/interview.js`

#### Steps
1. Validate `candidateId`, `organizationId`, `jobId`
2. `fetchInterviewContext()` — parallel fetch of `JobUser` + `Jobs` (with organization)
3. `getCalendarConnection()` — fetch `OAuthAccount` for interviewer (Google or Azure, whichever is connected)
4. `getInterviewSettings()` — fetch `JobSettings.settingType = 'INTERVIEW'` for `duration` and `interviewType`
5. `findAvailableSlot()` — search calendar for events titled `"interview block"` (case-insensitive) in next 30 days, excluding already-scheduled ones
6. If **no slot found** → `handleNoSlotsAvailable()` → send email to interviewer → return `success: false`
7. If **slot found** → `createInterviewWithTransaction()`:
   - Prisma `$transaction` with `isolationLevel: 'Serializable'` + 30s timeout
   - Double-booking guard: check `CandidateInterview.eventId` where `status IN ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED')`
   - Update calendar event (rename to `Interview - <Name> for <Job> (Scheduled)`, add candidate as attendee)
   - `createInterviewLevelAttempt()` — creates `LevelAttempt` with comprehensive metadata
   - `candidateInterview.create()`
8. **Send confirmation email** to candidate (fire-and-forget via `sendInterviewScheduledEmail`) — failures are logged, never thrown

#### Calendar Sub-Services

**Google (`googleCalendar.js`):**
- Uses `googleapis` OAuth2 client
- Sets up `oauth2Client.on('tokens', ...)` auto-refresh handler that writes new tokens back to DB — **enabled in both `findGoogleAvailableSlot` and `updateGoogleCalendarEvent`**
- Event search: `calendar.events.list({ q: 'interview block', singleEvents: true, orderBy: 'startTime' })`
- Event update: `calendar.events.update({ ...existingEvent, summary: '... (Scheduled)', attendees: [...existing, candidate] })` — accepts `prisma` param for token persistence

**Azure (`azureCalendar.js`):**
- Proactive token refresh: checks `tokenExpiresAt` + 5-minute buffer before every operation
- Event fetch: Microsoft Graph `GET /me/events` with OData `$filter`, `$select`, `$orderby`, `$top=100` — **paginates** via `@odata.nextLink` until all events are collected
- Filters in-memory for `subject.includes('interview block')` (Graph API doesn't support `contains` on subject in basic filters)
- Event update: `PATCH /me/events/:id` — **refreshes token** via `shouldRefreshToken()` + `refreshAzureToken()` before updating
- Token refresh persists both `access_token` and `refresh_token` (when rotated by Azure AD)

---

## 6. Calendar Integration

| Feature                    | Google                              | Azure                                     |
|----------------------------|-------------------------------------|-------------------------------------------|
| Slot search window         | 30 days                             | 30 days                                   |
| Slot detection             | Calendar event title contains `"interview block"` (via `q=` parameter) | In-memory filter on `subject.includes('interview block')` |
| Already-scheduled filter   | Title does NOT contain `"scheduled"` | Title does NOT contain `"scheduled"`     |
| Token refresh              | Automatic via `oauth2Client.on('tokens')` | Proactive via `shouldRefreshToken()` check |
| Meet link source           | `hangoutLink` or `conferenceData`   | `onlineMeeting.joinUrl` from event        |
| Double-booking guard       | Prisma serializable transaction     | Same                                       |

---

## 7. Credit Management Integration

Credit checking happens inside `advanceCandidateProgress` when a **specific `levelId` is completed**:

1. **Check** `creditService.checkCreditAvailability(organizationId, stageType)`
2. **Reserve** `creditService.reserveCreditsForLevel(...)` → returns `transactionId`
3. Update `LevelProgress` status
4. **Confirm** `creditService.confirmLevelCreditConsumption(..., transactionId)`
5. On level update failure → **Revert** `creditService.revertLevelCreditConsumption(..., transactionId)`

Credit management is **skipped** when the stage is updated directly (no `levelId`).

---

## 8. Notification System

**File:** `services/autoProgression/interview/notifications.js`

Two email templates via Azure Communication Services (`@azure/communication-email`):

| Trigger                       | Recipient    | Template                                |
|-------------------------------|--------------|-----------------------------------------|
| No interview slots found      | Interviewer  | "No Interview Slots Available" — action required message |
| Interview scheduled successfully | Candidate | "Your Interview Has Been Scheduled" — fire-and-forget after `createInterviewWithTransaction` succeeds |

Both use `process.env.AZURE_COMMUNICATION_EMAIL_CONNECTION_STRING` and `AZURE_COMMUNICATION_EMAIL_SENDER`. Failures are caught and suppressed (logged only) so they never break the progression flow.

---

## 9. End-to-End Data Flow

```
1. Any webhook/API marks a stage/level as COMPLETED
   └─ advanceCandidateProgress(candidateId, 'COMPLETED', { levelId, stageScore, jobType }, fastify)

2. Credit is reserved and confirmed (if levelId is present)

3. StageProgress updated to COMPLETED

4. advanceToNextStageWithAutoProgression()
   ├─ nextStageProgress.status → IN_PROGRESS
   ├─ First LevelProgress → IN_PROGRESS
   ├─ CandidateProgress.currentStageId → nextStage.id
   └─ JobUser.currentStage → nextStage.stageType

5. checkAndTriggerAutoProgression()
   ├─ Skip if OFFER/HIRING
   ├─ Fetch JobSettings for both stages
   ├─ Abort if autoStartProgress === false
   ├─ Abort if stageScore < autoPassScore (threshold)
   └─ autoProgression({ stageType: nextStage.stageType, ... })

6a. ASSESSMENT path:
    createAssessmentAttempt() → makeCodexRequest() → updateAttemptCreation()

6b. SCREENING path:
    createLevelAttempt(SCHEDULED) → addDelayedCallInitiationJob() → [after delay] → ElevenLabs call

6c. INTERVIEW path:
    getCalendarConnection() → findAvailableSlot() → $transaction {
        Double-booking check → updateCalendarEvent() → createLevelAttempt() → candidateInterview.create()
    }

7. On any failure:
   findLevelProgressForStage() → levelAttempt.create({ status: 'FAILED', requiresManualIntervention: true })
```

---

## 10. Configuration Reference

| Environment Variable                               | Used In                  | Default  | Description                                    |
|----------------------------------------------------|--------------------------|----------|------------------------------------------------|
| `CALLWAITINGTIME`                                  | `callInitiationService`  | `30`     | Seconds to delay screening call after scheduling |
| `ELEVENLABS_API_KEY`                               | `callInitiationService`  | —        | ElevenLabs API key for outbound calls          |
| `ELEVENLABS_AGENT_ID`                              | `callInitiationService`  | hardcoded fallback | Default agent ID if no AgentPhoneMapping |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REDIRECT_URL` | `googleCalendar` | — | Google OAuth credentials |
| `AZURE_CLIENT_ID` / `AZURE_CLIENT_SECRET`          | `azureCalendar`          | —        | Azure AD app credentials for token refresh     |
| `AZURE_COMMUNICATION_EMAIL_CONNECTION_STRING`       | `notifications.js`       | —        | Azure Communication Services connection string |
| `AZURE_COMMUNICATION_EMAIL_SENDER`                 | `notifications.js`       | —        | Sender email address for notifications         |

| Database Field                                     | Model            | Role                                              |
|----------------------------------------------------|------------------|---------------------------------------------------|
| `JobSettings.autoStartProgress`                    | `JobSettings`    | Master switch for auto-progression per stage      |
| `JobSettings.autoPassScore`                        | `JobSettings`    | Score threshold for triggering next stage         |
| `JobSettings.metadata.assessment_id`              | `JobSettings`    | Codex assessment ID linked to the job             |
| `JobSettings.metadata.duration`                   | `JobSettings`    | Interview duration in minutes (default 30)        |
| `JobSettings.metadata.interviewType`              | `JobSettings`    | Interview type (default `'technical'`)            |
| `OAuthAccount.provider`                           | `OAuthAccount`   | `'google'` or `'azure'` — determines calendar path |

---
