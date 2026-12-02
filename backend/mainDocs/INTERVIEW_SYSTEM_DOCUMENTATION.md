# Interview System — Complete Technical Documentation

> **Status:** Production — edge cases identified and fixed (7/12 resolved)
> **Last Updated:** 2026-03-19
> **Stack:** Node.js 22 (Alpine), Fastify, Prisma, BullMQ, Redis, Recall.ai, OpenAI, Zod, Google Calendar API, Microsoft Graph API

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Architecture & Data Flow](#2-architecture--data-flow)
3. [File Inventory](#3-file-inventory)
4. [Interview Types & Creation Flows](#4-interview-types--creation-flows)
   - 4.1 Google Calendar Interview
   - 4.2 Microsoft Teams / Azure Interview
   - 4.3 Manual Interview
5. [Recall.ai Bot Lifecycle](#5-recallai-bot-lifecycle)
6. [Webhook & Transcript Pipeline](#6-webhook--transcript-pipeline)
7. [AI Analysis Workflow (interviewInterface.js)](#7-ai-analysis-workflow-interviewinterfacejs)
   - 7.1 Step 1: Init & Credit Management
   - 7.2 Step 2: Validation & Data Loading
   - 7.3 Step 3: Transcript Fetch & Processing
   - 7.4 Step 3.5: Pre-AI Transcript Validation *(NEW)*
   - 7.5 Step 4: AI Analysis (OpenAI Structured Output)
   - 7.6 Step 5: Post-AI Decision Logic & Scoring
8. [State Machine — Attempt & Interview Lifecycle](#8-state-machine--attempt--interview-lifecycle)
9. [Key Decision Matrix](#9-key-decision-matrix)
10. [Data Models](#10-data-models)
11. [Rescheduling & Cancellation (REST Endpoints)](#11-rescheduling--cancellation-rest-endpoints)
12. [Email Notifications](#12-email-notifications)
13. [AI Prompt & Report Schema](#13-ai-prompt--report-schema)
14. [Feedback Messages](#14-feedback-messages)
15. [Configuration & Environment](#15-configuration--environment)
16. [Known Edge Cases & Gaps](#16-known-edge-cases--gaps)
17. [Comparison: Interview vs Screening System](#17-comparison-interview-vs-screening-system)
18. [Test Suite](#18-test-suite)

---

## 1. System Overview

The Interview System manages the full lifecycle of candidate interviews — scheduling, recording, transcript processing, and AI-powered analysis. Unlike the Screening system (which uses ElevenLabs AI phone calls), interviews are **real human-to-human conversations** recorded via a Recall.ai bot that joins the meeting.

**End-to-end flow:**

1. **An interviewer schedules an interview** via Google Calendar, Microsoft Teams, or manually (with any meeting link).
2. **A Recall.ai bot is created** and scheduled to join the meeting 2 minutes early.
3. **The bot records the meeting** — capturing audio, video, and generating a transcript.
4. **When the recording is done**, Recall.ai sends a webhook with the transcript ID.
5. **The webhook handler stores the raw data** and enqueues a BullMQ job.
6. **The BullMQ worker processes the transcript:**
   - Fetches transcript metadata from Recall.ai API
   - Downloads the full transcript data
   - Sends to OpenAI for structured analysis (Zod schema)
   - Applies post-AI decision logic (advance, hold, or flag as insufficient)
7. **Scores are recalculated** and the candidate progresses (or not) to the next stage.

**Key differences from Screening:**
- Interviews are **scheduled by humans**, not auto-initiated
- Recording is done by **Recall.ai bot** (not ElevenLabs)
- **Pre-AI transcript validation** is performed using `validateTranscriptContent()` (checks min chars, words, entries) before sending to AI
- **No auto-rescheduling** from AI analysis — rescheduling is manual via REST endpoints
- **Three interview types** supported: Google Calendar, Microsoft Teams, Manual

---

## 2. Architecture & Data Flow

```
┌──────────────────────────────────────────────────────────────────────────┐
│                     INTERVIEW SCHEDULING                                 │
│                                                                          │
│  3 Entry Points:                                                         │
│  ├─ POST /create/google     → Google Calendar + Meet link                │
│  ├─ POST /create/microsoft  → Microsoft Teams/Outlook                    │
│  └─ POST /create/manual     → Any meeting link (Zoom, custom, etc.)      │
│                                                                          │
│  Common Steps (all 3 types):                                             │
│  ├─ Validate candidate, job, organization                                │
│  ├─ Create calendar event (Google/Azure) or skip (manual)                │
│  ├─ Create levelAttempt (status: SCHEDULED)                              │
│  ├─ Create CandidateInterview record                                     │
│  ├─ Update attempt metadata with CandidateInterview ID                   │
│  ├─ Send response to client immediately                                  │
│  ├─ Create Recall.ai bot asynchronously (non-blocking)                   │
│  └─ Send email notifications asynchronously (non-blocking)               │
└──────────────────────────────┬───────────────────────────────────────────┘
                               │ (interview happens on scheduled date)
                               ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                     RECALL.AI BOT IN MEETING                             │
│                                                                          │
│  recallBotService.js                                                     │
│  ├─ Bot joins 2 minutes before scheduled time                            │
│  ├─ Sends chat message: "🎥 Recording has started..."                    │
│  ├─ Records audio (MP3) + video (MP4) + transcript                       │
│  ├─ Auto-leave rules:                                                    │
│  │  ├─ Waiting room timeout: 10 min                                      │
│  │  ├─ No one joined: 5 min                                              │
│  │  ├─ Everyone left: 30s (after 1 min active)                           │
│  │  └─ Silence detection: 15 min (after 5 min active)                    │
│  └─ When done → sends webhook to /api/candidates/interview/webhook/recall│
└──────────────────────────────┬───────────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                     WEBHOOK HANDLER                                      │
│                                                                          │
│  routers/interview/routes.js  (POST /webhook/recall)                     │
│  ├─ Extract levelAttemptId from bot metadata                             │
│  ├─ Store full webhook body in levelAttempt.rawData                      │
│  ├─ Resolve candidateId, jobId, organizationId from DB relations         │
│  └─ Enqueue BullMQ job: addInterviewTranscriptProcessingJob()            │
└──────────────────────────────┬───────────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                     BULLMQ WORKER                                        │
│                                                                          │
│  InterviewProcessingJob.js (thin wrapper)                                │
│  ├─ Publishes SSE: STARTED                                               │
│  └─ Calls executeInterviewWorkflow(job, prisma)                          │
└──────────────────────────────┬───────────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────────┐
│              INTERVIEW WORKFLOW (interviewInterface.js)                   │
│                                                                          │
│  Step 1: INIT                                                            │
│  ├─ Load job details from DB                                             │
│  ├─ Verify job exists and is not deleted                                 │
│  └─ Handle credit management (deduct/verify credits)                     │
│                                                                          │
│  Step 2: VALIDATION                                                      │
│  ├─ Load levelAttempt with full relation chain                           │
│  ├─ Extract transcript ID from rawData                                   │
│  ├─ Mark attempt status → IN_PROGRESS                                    │
│  └─ Maintain CandidateInterview status as SCHEDULED during processing    │
│                                                                          │
│  Step 3: PROCESSING (Transcript Fetch)                                   │
│  ├─ fetchTranscriptMetadata() → Recall.ai API                           │
│  ├─ downloadTranscriptData() → download from Recall.ai URL              │
│  └─ Parse transcript into readable format                                │
│                                                                          │
│  Step 4: AI_ANALYSIS                                                     │
│  ├─ performInterviewAIAnalysis()                                         │
│  │  ├─ Convert transcript to readable text (3 format handlers)           │
│  │  ├─ Build system prompt (interviewPrompt.js) with job context         │
│  │  ├─ Call generateAiResponseObject({ system, content, schema })        │
│  │  └─ Returns: AIEnhancedInterviewReport object                         │
│  └─ Validate AI result is not null                                       │
│                                                                          │
│  Step 5: UPDATING (Post-AI Decision Logic)                               │
│  ├─ Extract: overallScore, recommendation, dataSufficiency               │
│  ├─ Determine isInsufficientData:                                        │
│  │  ├─ dataSufficiency === 'insufficient'                                │
│  │  └─ OR recommendation === 'insufficient_data'                         │
│  │                                                                       │
│  ├─ IF isInsufficientData:                                               │
│  │  ├─ Mark attempt COMPLETED with score=0                               │
│  │  ├─ Set CandidateInterview status → CANCELLED                         │
│  │  ├─ Write INSUFFICIENT_DATA feedback                                  │
│  │  ├─ Do NOT advance candidate (level stays IN_PROGRESS)                │
│  │  └─ Do NOT recalculate scores                                         │
│  │                                                                       │
│  ├─ ELSE IF dataSufficiency === 'partial':                               │
│  │  ├─ Mark attempt COMPLETED with score from AI                         │
│  │  ├─ Set CandidateInterview status → COMPLETED                         │
│  │  ├─ Write SUCCESS feedback with "manual review recommended" note      │
│  │  ├─ advanceCandidateProgress(autoAdvance: true)                       │
│  │  └─ Recalculate scores                                                │
│  │                                                                       │
│  ├─ ELSE (sufficient data):                                              │
│  │  ├─ Mark attempt COMPLETED with score from AI                         │
│  │  ├─ Set CandidateInterview status → COMPLETED                         │
│  │  ├─ Write SUCCESS feedback                                            │
│  │  ├─ advanceCandidateProgress(autoAdvance: true)                       │
│  │  └─ Recalculate scores                                                │
│  │                                                                       │
│  └─ Error handling:                                                      │
│     ├─ Set CandidateInterview status → CANCELLED                         │
│     ├─ Write PROCESSING_ERROR feedback                                   │
│     └─ Re-throw for BullMQ retry (3 attempts, exponential backoff)       │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 3. File Inventory

### Core Processing

| File | Purpose | Lines (approx) |
|------|---------|-------|
| `services/interview/interviewInterface.js` | Main workflow orchestrator — from job pickup to scoring to advancement | ~260 |
| `services/interview/interviewPrompt.js` | System prompt for OpenAI — controls how AI evaluates transcripts | ~120 |
| `services/interview/interviewReportSchema.js` | Zod schema defining all fields AI must return | ~200 |
| `services/interview/interviewHelpers.js` | Transcript fetching (Recall.ai API), downloading, and AI analysis execution | ~160 |
| `services/interview/InterviewProcessingJob.js` | BullMQ job handler — thin wrapper calling `executeInterviewWorkflow` | ~70 |
| `services/interview/recallBotService.js` | Recall.ai bot creation, status check, deletion, and interview bot config | ~235 |

### Interview Creation Routes

| File | Purpose | Lines (approx) |
|------|---------|-------|
| `routers/interview/routes.js` | Main router: GET /interviews, PUT reschedule/cancel, POST webhook/recall | ~691 |
| `routers/interview/google-interview.js` | POST /create/google — Google Calendar + Meet integration | ~487 |
| `routers/interview/azure-interview.js` | POST /create/microsoft — Microsoft Teams/Outlook integration | ~516 |
| `routers/interview/manual-interview.js` | POST /create/manual — Manual interview with any meeting link | ~230 |

### Interview Management Routes

| File | Purpose |
|------|---------|
| `routers/interview/management/google-management.js` | PUT reschedule/cancel for Google interviews (Calendar API) |
| `routers/interview/management/microsoft-management.js` | PUT reschedule/cancel for Microsoft interviews (Graph API) |
| `routers/interview/management/manual-management.js` | PUT reschedule/cancel for manual interviews |

### Platform-Specific Services

| File | Purpose |
|------|---------|
| `services/interview/googleInterview/validation.js` | Input validation, data building for Google interviews |
| `services/interview/googleInterview/database.js` | DB operations: create levelAttempt, CandidateInterview, update with bot |
| `services/interview/googleInterview/calendarService.js` | Google Calendar API: create/update events, extract Meet link |
| `services/interview/googleInterview/metadataBuilder.js` | Build metadata objects for Google interview records |
| `services/interview/azureInterview/validation.js` | Input validation, data building for Azure interviews |
| `services/interview/azureInterview/database.js` | DB operations for Azure interviews |
| `services/interview/azureInterview/calendarService.js` | Microsoft Graph API: create Teams meetings, calendar events |
| `services/interview/azureInterview/tokenService.js` | Azure OAuth token refresh and management |
| `services/interview/azureInterview/metadataBuilder.js` | Build metadata objects for Azure interview records |
| `services/interview/manualInterview/validation.js` | Input validation for manual interviews |
| `services/interview/manualInterview/database.js` | DB operations for manual interviews |
| `services/interview/manualInterview/metadataBuilder.js` | Build metadata objects for manual interview records |

### Common Services (shared across all interview types)

| File | Purpose |
|------|---------|
| `services/interview/common/botService.js` | Recall.ai bot creation logic — platform check, async creation |
| `services/interview/common/emailService.js` | Interview email sending — candidate + participant notifications |

### Supporting Services

| File | Purpose |
|------|---------|
| `services/utils/feedbackMessages.js` | Candidate-facing feedback message templates (INTERVIEW section) |
| `services/utils/common.js` | Barrel re-export: `JOB_TYPES`, `executeWithProgress`, `handleCreditManagement`, `handleErrorQuick` |
| `services/billing/creditManagementService.js` | Credit deduction and verification |
| `services/core/candidateProgressService.js` | `advanceCandidateProgress()` — level/stage advancement |
| `services/core/scoreCalculationService.js` | `recalculateAllScores()`, `recalculateOverallCandidateScore()` |
| `plugins/checkInterviewCredit.js` | Fastify preValidation hook — checks interview credits before route |

---

## 4. Interview Types & Creation Flows

All three interview types follow the same high-level flow but differ in calendar integration:

### 4.1 Google Calendar Interview (`POST /create/google`)

**Prerequisites:**
- User authenticated + organization membership
- Google OAuth connected (`checkOAuthProvider("google")`)

**Flow:**
1. Validate timing (startTime, endTime → compute duration)
2. Validate participant emails
3. Fetch candidate, job, organization timezone from DB
4. Build participant list (candidate email + provided emails)
5. Create Google Calendar client from OAuth credentials
6. Create or update calendar event:
   - **New event:** `createCalendarEvent()` with attendees, title, description
   - **Existing block:** `updateCalendarEvent()` on predefined `eventId`
7. Extract Google Meet link from event
8. Build `interviewData` object
9. Create `levelAttempt` (status: `SCHEDULED`)
10. Create `CandidateInterview` record
11. Update attempt metadata with interview record ID
12. **Send response immediately** (non-blocking from here)
13. Create Recall.ai bot async (if `shouldCreateBot(meetLink)`)
14. Update DB records with bot details in background
15. Send email notifications async (candidate + participants)

### 4.2 Microsoft Teams / Azure Interview (`POST /create/microsoft`)

**Prerequisites:**
- User authenticated + organization membership
- Azure OAuth account configured

**Flow:**
1. Get Azure account and fresh access token (auto-refresh if expired)
2. Same validation steps as Google
3. Create or update calendar event:
   - **New:** `createMeetingWithRetry()` — tries Teams meeting first, falls back to Outlook calendar
   - **Existing block:** `updateAzureCalendarEvent()` on predefined `eventId`
4. Token retry logic: if 401, refresh token and retry once
5. Extract Teams/Outlook meeting link
6. Same DB + bot + email steps as Google

**Unique feature:** Token refresh with automatic retry on auth errors (`isAuthError()` check).

### 4.3 Manual Interview (`POST /create/manual`)

**Prerequisites:**
- User authenticated + organization membership
- No OAuth required

**Flow:**
1. Accepts: `candidateId`, `jobId`, `title`, `description`, `scheduledDateTime`, `duration`, `meetLink`, `participantEmails`
2. No calendar integration — uses provided `meetLink` directly
3. Same DB + bot + email steps as Google/Azure
4. Bot only created if `meetLink` is a supported platform (Google Meet, Zoom, Teams)

**Use cases:** Zoom links, in-person interviews (no bot), custom meeting platforms.

### Common Post-Creation Pattern (all 3 types)

```
Response sent to client → [non-blocking from here]
  ├─ Bot creation (async, fire-and-forget)
  │   └─ If bot created → update levelAttempt.metaData + CandidateInterview with bot details
  └─ Email sending (async, fire-and-forget via setImmediate)
      ├─ Candidate email (interview details, meet link)
      └─ Participant emails (interviewer notifications)
```

**Critical design:** Bot creation and email sending happen **after** the HTTP response is sent. Failures in either don't affect the response to the client.

---

## 5. Recall.ai Bot Lifecycle

### Bot Creation (`recallBotService.js` + `common/botService.js`)

**Decision tree for bot creation:**

```
shouldCreateBot(meetLink)
├─ isBotServiceConfigured() → RECALL_AI_KEY env var set?
│  └─ No → return false (no bot)
└─ isSupportedPlatform(meetLink) → link matches supported platforms?
   ├─ meet.google.com    → ✅
   ├─ zoom.us            → ✅
   ├─ teams.microsoft.com → ✅
   ├─ teams.live.com     → ✅
   └─ anything else      → ❌ (no bot)
```

**Bot configuration:**

| Setting | Value | Notes |
|---------|-------|-------|
| `bot_name` | "Interview Assistant" | Displayed in meeting |
| `join_at` | 2 minutes before scheduled time | Only if scheduled time is in the future |
| `start_recording_on` | `call_join` | Begins recording immediately on join |
| `waiting_room_timeout` | 600s (10 min) | Max time in waiting room |
| `noone_joined_timeout` | 300s (5 min) | Leave if nobody joins |
| `everyone_left_timeout` | 30s (after 60s active) | Leave after everyone exits |
| `silence_detection` | 900s (after 300s active) | Leave on 15 min silence |
| `transcript.provider` | `meeting_captions` | Uses platform's built-in captions |
| `recordings` | `video_mixed_mp4`, `audio_mixed_mp3` | Both video and audio captured |
| `chat.on_bot_join` | "🎥 Recording has started..." | Sent to all participants |

**Bot metadata (for webhook routing):**

```json
{
  "level_attempt_id": 123,
  "attemptId": 123,
  "candidate_name": "John Doe",
  "job_id": 456,
  "job_title": "Software Engineer",
  "organization_id": 789,
  "interview_type": "google",
  "timezone": "America/New_York",
  "scheduled_datetime": "2026-03-20T10:00:00Z",
  "duration_minutes": 60,
  "type": "interview_recording"
}
```

### Bot Management API

| Function | Endpoint | Purpose |
|----------|----------|---------|
| `createAndInviteBot(url, config)` | `POST /api/v1/bot/` | Create bot and schedule join |
| `getBotStatus(botId)` | `GET /api/v1/bot/:id/` | Check bot status |
| `deleteBot(botId)` | `DELETE /api/v1/bot/:id/` | Remove bot (leave meeting) |

**API base:** `https://{RECALL_AI_REGION}/api/{RECALL_VERSION}/`

---

## 6. Webhook & Transcript Pipeline

### Webhook Endpoint: `POST /webhook/recall`

**Location:** `routers/interview/routes.js`

**Authentication:** Validates `x-webhook-secret` or `x-recall-secret` header against `RECALL_WEBHOOK_SECRET` environment variable. Returns 401 if mismatch (when env var is configured).

**Webhook payload from Recall.ai:**
```json
{
  "data": {
    "bot": {
      "id": "bot_abc123",
      "metadata": {
        "attemptId": 123
      }
    },
    "transcript": {
      "id": "transcript_xyz789"
    }
  }
}
```

**Handler logic:**

1. **Authenticate** — verify webhook secret header (if `RECALL_WEBHOOK_SECRET` is set)
2. **Validate metadata** — extract `levelAttemptId` from `body.data.bot.metadata.attemptId`; return 200 with error details if missing
3. **Validate transcript** — check `body.data.transcript.id` exists; store webhook as status update if missing (skip processing)
4. Store full webhook body in `levelAttempt.rawData`
5. Traverse DB relations to resolve `candidateId`, `jobId`, `organizationId`:
   ```
   levelAttempt → levelProgress → stageProgress → candidateProgress → jobUser → job
   ```
6. **Guard check** — only enqueue if `levelAttemptId`, `candidateId`, and `jobId` are all present
7. Enqueue BullMQ job via `addInterviewTranscriptProcessingJob()`

**Queue job configuration:**

| Setting | Value |
|---------|-------|
| Priority | 2 (normal) |
| Attempts | 3 |
| Backoff | Exponential, 5000ms base |
| Timeout | 300,000ms (5 min) |
| Remove on complete | After 1 hour, keep 100 |
| Remove on fail | After 24 hours, keep 50 |

**Key behavior:** The webhook now validates `attemptId` and `transcriptId` before enqueuing. If either is missing, the webhook returns 200 OK (to prevent Recall.ai retries) but logs the issue and does not create a processing job.

---

## 7. AI Analysis Workflow (`interviewInterface.js`)

### 7.1 Step 1: INIT

```js
executeWithProgress(jobId, candidateId, 'INIT', async () => { ... })
```

- Load job from DB (`prisma.jobs.findUnique`)
- Verify job exists and `deletedAt` is null
- Deduct interview credits via `handleCreditManagement(orgId, JOB_TYPES.INTERVIEW, jobId, candidateId, prisma)`

**Failure:** Throws `'Job not found'` → caught by outer try/catch → credit refund not guaranteed (see edge cases).

### 7.2 Step 2: VALIDATION

```js
executeWithProgress(jobId, candidateId, 'VALIDATION', async () => { ... })
```

- Load `levelAttempt` with full relation chain (5 levels deep: attempt → levelProgress → stageProgress → candidateProgress → jobUser → job)
- Extract transcript ID from `rawData.body.data.transcript.id` or `rawData.data.transcript.id`
- Update attempt status to `IN_PROGRESS`
- Maintain `CandidateInterview` status as `SCHEDULED` during processing (found via `attemptId`)

**Note:** Pre-AI transcript validation now occurs in **Step 3.5** (see below). The validation step checks minimum character count, word count, and entry count before sending to AI.

### 7.3 Step 3: PROCESSING (Transcript Fetch)

```js
executeWithProgress(jobId, candidateId, 'PROCESSING', async () => { ... })
```

**Two-step transcript retrieval from Recall.ai:**

1. **Fetch metadata:** `GET https://{RECALL_AI_REGION}/api/v1/transcript/{transcriptId}/`
   - Returns: `{ data: { download_url: "https://..." } }`
   - Requires: `Authorization: Token {RECALL_AI_KEY}`
   - Throws `UnrecoverableError` if no transcript ID or no download URL

2. **Download transcript:** `GET {download_url}`
   - Returns: JSON array of transcript entries
   - Throws `UnrecoverableError` if empty/invalid

### 7.4 Step 3.5: Pre-AI Transcript Validation *(NEW)*

After fetching the transcript but **before** calling OpenAI, the system now runs a lightweight validation via `validateTranscriptContent()` in `interviewHelpers.js`:

**Validation criteria:**

| Check | Minimum | Description |
|-------|---------|-------------|
| Character count | 100 | Total characters in combined transcript text |
| Word count | 15 | Total words across all transcript entries |
| Entry count | 2 | Number of transcript segments/exchanges |

**On validation failure:**

| Action | Detail |
|--------|--------|
| Attempt status | `COMPLETED` (score = 0) |
| CandidateInterview status | `COMPLETED` (with `dataSufficiency: 'insufficient'` in metadata) |
| Feedback | `INSUFFICIENT_DATA` |
| Credit | ✅ **Refunded** via `refundCredits()` |
| AI call | ❌ **Skipped** — saves OpenAI API cost |
| Level advancement | ❌ None |
| Logging | Validation reason logged (e.g., "Transcript too short: 45 chars, minimum 100") |

**Why this matters:** Previously, all transcripts (even empty ones) were sent to OpenAI at full cost. This pre-check saves API spend and provides faster feedback for clearly insufficient transcripts.

### 7.5 Step 4: AI Analysis (OpenAI Structured Output)

```js
executeWithProgress(jobId, candidateId, 'AI_ANALYSIS', async () => { ... })
```

**Transcript format handling** (`performInterviewAIAnalysis` in `interviewHelpers.js`):

Three transcript formats are supported:

| Format | Detection | Parsing |
|--------|-----------|---------|
| **New (participant-based)** | `[0].participant && [0].words` | `"ParticipantName (Host/Candidate): combined words"` |
| **Old (speaker-based)** | `[0].speaker && [0].text` | `"SpeakerName: text"` |
| **Generic** | Everything else | Stringify each entry, join with newlines |

**AI Analysis call:**
```js
generateAiResponseObject({
    system: getInterviewPrompt(jobLanguage, jobDetails),
    content: readableTranscript,
    schema: AIEnhancedInterviewReport
});
```

**System prompt features** (`interviewPrompt.js`):
- Language instruction: generate all analysis in `jobLanguage`
- **Data sufficiency assessment** (CRITICAL — must be done FIRST):
  - `insufficient`: < 3 meaningful exchanges → all scores = 0, recommendation = `insufficient_data`
  - `partial`: 3-4 exchanges → conservative scoring, `hold_for_review`
  - `sufficient`: 5+ exchanges → full scoring
- Analysis areas: Bias detection, Communication, Technical competence, Cultural fit, Engagement, Q&A quality, Professional demeanor, Job fit
- Scoring guidelines: evidence-based, conservative when limited
- Critical instructions evaluation (if `jobDetails.criticalInstructions` exists)
- Full job context injection: title, description, skills, location, type, category, industry, salary, education

### 7.6 Step 5: Post-AI Decision Logic & Scoring

```js
executeWithProgress(jobId, candidateId, 'UPDATING', async () => { ... })
```

**Key extracted values:**
- `overallScore` = `analysisResult['Overall Interview Score']` (0-100, default 0)
- `recommendation` = `analysisResult['Recommendation']` (enum: `proceed_to_next_stage`, `hold_for_review`, `reject`, `insufficient_data`)
- `dataSufficiency` = `analysisResult['Interview Data Sufficiency']` (enum: `sufficient`, `partial`, `insufficient`)

**Three decision branches:**

#### Branch A: Insufficient Data (level stays IN_PROGRESS)

**Condition:** `dataSufficiency === 'insufficient' OR recommendation === 'insufficient_data'`

| Action | Detail |
|--------|--------|
| Attempt status | `COMPLETED` (score = 0) |
| CandidateInterview status | `COMPLETED` (with `dataSufficiency: 'insufficient'`, `needsReview: true` in metadata) |
| Feedback | `INSUFFICIENT_DATA` |
| Level advancement | ❌ None — level stays `IN_PROGRESS` for retry |
| Score recalculation | ❌ Skipped |

#### Branch B: Partial Data (completes + advances with flag)

**Condition:** `dataSufficiency === 'partial'`

| Action | Detail |
|--------|--------|
| Attempt status | `COMPLETED` (score from AI) |
| CandidateInterview status | `COMPLETED` |
| Feedback | `SUCCESS` with note: "manual review recommended" |
| Level advancement | ✅ `advanceCandidateProgress(autoAdvance: true)` |
| Score recalculation | ✅ Runs |

#### Branch C: Sufficient Data (full completion)

**Condition:** `dataSufficiency === 'sufficient'` (default)

| Action | Detail |
|--------|--------|
| Attempt status | `COMPLETED` (score from AI) |
| CandidateInterview status | `COMPLETED` |
| Feedback | `SUCCESS` |
| Level advancement | ✅ `advanceCandidateProgress(autoAdvance: true)` |
| Score recalculation | ✅ Runs |

**Error handling (catch block):**

| Action | Detail |
|--------|--------|
| CandidateInterview status | `CANCELLED` (with `creditRefunded: true` in metadata) |
| Feedback | `PROCESSING_ERROR` |
| Credit refund | ✅ `refundCredits()` called with tracked `creditTransactionId` |
| Error categorization | `handleErrorQuick(error, JOB_TYPES.INTERVIEW, 'interview AI analysis')` |
| Re-throw | Yes — BullMQ retries up to 3 times |

---

## 8. State Machine — Attempt & Interview Lifecycle

### LevelAttempt Statuses

```
                    ┌──────────┐
                    │ SCHEDULED │ ← Created during interview scheduling
                    └────┬─────┘
                         │ (webhook received, processing starts)
                         ▼
                    ┌───────────┐
                    │IN_PROGRESS │ ← Set during AI processing (Step 2)
                    └────┬──────┘
                         │ (processing completes or fails)
                         │
         ┌───────────────┼──────────────┬─────────────┐
         ▼               ▼              ▼             ▼
   ┌──────────┐   ┌──────────┐   ┌────────┐   ┌───────────┐
   │RESCHEDULED│   │ COMPLETED│   │CANCELED│   │  FAILED   │
   └──────────┘   └──────────┘   └────────┘   └───────────┘
   (manual via      (AI done)    (manual via   (BullMQ max
    REST API)                     REST API)     retries)
```

### CandidateInterview Statuses

```
   ┌──────────┐
   │ SCHEDULED │ ← Created during interview scheduling
   └────┬─────┘
        │
        ├─── (processing completes successfully) ──→ ┌──────────┐
        │                                            │ COMPLETED │
        ├─── (insufficient data — AI or pre-AI) ───→ │ (+ metadata: needsReview) │
        │                                            └──────────┘
        ├─── (processing error / system failure) ──→ ┌──────────┐
        │                                            │ CANCELLED │ (credit refunded)
        │                                            └──────────┘
        └─── (manual reschedule via REST) ─────────→ ┌────────────┐
                                                     │ RESCHEDULED │
                                                     └────────────┘
```

**Status semantics (updated):**
- `COMPLETED` — Interview processed (may be sufficient, partial, or insufficient data — check `metadata.dataSufficiency`)
- `CANCELLED` — System failure during processing (credits auto-refunded) OR manual cancellation
- `RESCHEDULED` — Manually rescheduled via REST API

---

## 9. Key Decision Matrix

| AI Output | Action | Attempt Status | CI Status | Level Advances? | Feedback |
|-----------|--------|---------------|-----------|-----------------|----------|
| `dataSufficiency='sufficient'` + `recommendation='proceed_to_next_stage'` | Complete + advance | COMPLETED | COMPLETED | ✅ Yes | SUCCESS |
| `dataSufficiency='sufficient'` + `recommendation='hold_for_review'` | Complete + advance | COMPLETED | COMPLETED | ✅ Yes | SUCCESS |
| `dataSufficiency='sufficient'` + `recommendation='reject'` | Complete + advance (low score) | COMPLETED | COMPLETED | ✅ Yes | SUCCESS |
| `dataSufficiency='partial'` + any recommendation | Complete + advance + flag review | COMPLETED | COMPLETED | ✅ Yes | SUCCESS (manual review note) |
| `dataSufficiency='insufficient'` | Mark incomplete | COMPLETED (score=0) | COMPLETED (metadata: needsReview) | ❌ No | INSUFFICIENT_DATA |
| `recommendation='insufficient_data'` | Mark incomplete | COMPLETED (score=0) | COMPLETED (metadata: needsReview) | ❌ No | INSUFFICIENT_DATA |
| Pre-AI validation failure | Skip AI, refund | COMPLETED (score=0) | COMPLETED (metadata: insufficient) | ❌ No | INSUFFICIENT_DATA |
| Processing error (any step) | Error + retry + refund | IN_PROGRESS | CANCELLED (metadata: creditRefunded) | ❌ No | PROCESSING_ERROR |
| Manual reschedule (REST) | Reschedule | RESCHEDULED | RESCHEDULED | ❌ No | RESCHEDULED |
| Manual cancel (REST) | Cancel | CANCELED | CANCELLED | ❌ No | N/A |

---

## 10. Data Models

### `CandidateInterview` (Prisma)

| Field | Type | Description |
|-------|------|-------------|
| `id` | Int (PK) | Auto-increment primary key |
| `candidateId` | Int | FK to jobUser |
| `organizationId` | Int | FK to organizations |
| `eventId` | String? | Calendar event ID (Google event ID or Azure event ID) |
| `createdBy` | Int | User who scheduled the interview |
| `interviewType` | String | `google`, `microsoft`, `manual` |
| `jobId` | Int | FK to jobs |
| `jobTitle` | String | Denormalized job title |
| `status` | Enum | `SCHEDULED`, `COMPLETED`, `CANCELLED`, `RESCHEDULED` |
| `metadata` | JSON? | Full interview metadata (scheduledDateTime, meetLink, duration, rescheduleHistory, etc.) |
| `createdAt` | DateTime | Record creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |
| `attemptId` | Int? | FK to levelAttempt (links interview to attempt) |
| `recallBotId` | String? | Recall.ai bot ID |
| `recallBotStatus` | String? | Bot status (`active`, etc.) |
| `recallBotScheduledAt` | DateTime? | When bot was scheduled |
| `participantEmails` | String[] | All participant email addresses |
| `candidateEmail` | String | Candidate's email |
| `candidateName` | String | Candidate's full name |
| `timezone` | String | Organization timezone |
| `scheduledDateTime` | DateTime | Interview scheduled date/time |

### `levelAttempt` (Prisma) — Interview-Specific Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | Int | Primary key |
| `status` | Enum | SCHEDULED → IN_PROGRESS → COMPLETED / RESCHEDULED / CANCELED / FAILED |
| `metaData` | JSON? | Interview metadata including `candidateInterviewRecord.candidateInterviewId`, `interviewType`, bot details, reschedule/cancel details |
| `rawData` | JSON? | Full Recall.ai webhook payload (contains bot info, transcript ID) |
| `processedData` | JSON? | AI analysis result (AIEnhancedInterviewReport) |
| `attemptScore` | Float? | Overall Interview Score from AI (0-100) |
| `summaryFeedback` | String? | Candidate-facing feedback message |
| `startedAt` | DateTime? | When AI processing started |
| `completedAt` | DateTime? | When processing completed |

### Related Enums

| Enum | Values |
|------|--------|
| `CandidateInterviewStatusEnum` | `SCHEDULED`, `COMPLETED`, `CANCELLED`, `RESCHEDULED` |
| `InterviewPlatformEnum` | `ZOOM`, `TEAMS`, `GOOGLE_MEET`, `SKYPE`, `OTHER` |
| `InterviewTypeEnum` | `ONLINE`, `PHONE`, `IN_PERSON` |

---

## 11. Rescheduling & Cancellation (REST Endpoints)

Unlike screening (which has auto-rescheduling from AI analysis), interview rescheduling is **entirely manual** via REST endpoints.

### Reschedule: `PUT /attempt/:attemptId/reschedule`

**Auth:** `authenticate` + `checkOrganizationMembership`

**Request body:**
```json
{
  "scheduledDateTime": "2026-03-25T10:00:00Z",
  "endDateTime": "2026-03-25T11:00:00Z",
  "meetLink": "https://meet.google.com/abc-defg-hij",
  "participantEmails": ["interviewer@company.com"],
  "reason": "Candidate requested reschedule"
}
```

**Flow:**
1. Find `levelAttempt` by ID (verify org ownership via relation chain)
2. Extract `candidateInterviewId` from attempt metadata
3. Verify `CandidateInterview` exists and belongs to org
4. Merge participant emails (add new, keep existing)
5. Build reschedule history metadata
6. **Bot management:**
   - Delete old Recall.ai bot (if exists)
   - Create new bot with updated meeting details (if supported platform)
7. Update `levelAttempt` status → `RESCHEDULED`
8. Update `CandidateInterview` status → `RESCHEDULED`, update metadata
9. Send reschedule emails async (candidate + all participants)

**Platform-specific routes** (in `management/` folder):
- `PUT /google-interviews/:id/reschedule` — also updates Google Calendar event
- `PUT /microsoft-interviews/:id/reschedule` — also updates Outlook/Teams event
- `PUT /manual-interviews/:id/reschedule` — DB + bot only, no calendar

### Cancel: `PUT /attempt/:attemptId/cancel`

**Request body:**
```json
{
  "reason": "Position filled"
}
```

**Flow:**
1. Find `levelAttempt` by ID
2. Delete Recall.ai bot (if exists)
3. Update `levelAttempt` status → `CANCELED`, store cancel metadata
4. Update `CandidateInterview` status → `CANCELLED`

**Platform-specific routes:**
- `PUT /google-interviews/:id/cancel` — also deletes Google Calendar event
- `PUT /microsoft-interviews/:id/cancel` — also cancels Outlook/Teams event
- `PUT /manual-interviews/:id/cancel` — DB + bot only

---

## 12. Email Notifications

### Interview Creation Emails (all 3 types)

Sent asynchronously via `sendEmailsAsync()` (uses `setImmediate`):

| Recipient | Email Type | Content |
|-----------|-----------|---------|
| Candidate | `sendInterviewCandidateEmail` | Interview title, description, date/time, duration, meet link, interviewer emails |
| Each participant | `sendInterviewParticipantEmail` | Interview title, description, date/time, duration, meet link, candidate email |

### Reschedule Emails

Sent asynchronously via `setImmediate` in the reschedule route:

| Recipient | Email Type | Content |
|-----------|-----------|---------|
| Candidate | `sendRescheduleCandidateEmail` | Previous time, new time, reason, meet link, platform |
| Each participant | `sendRescheduleParticipantEmail` | Same as candidate email |

**Critical design:** Email failures are caught and logged but **never throw** — they don't break the interview flow or return errors to the client.

---

## 13. AI Prompt & Report Schema

### System Prompt (`interviewPrompt.js`)

**Structure:**

1. **Language instruction:** Generate all analysis in `jobLanguage`
2. **Data sufficiency assessment** (CRITICAL — must be done before scoring):
   - Counts meaningful question-answer exchanges
   - Checks for substantive discussion beyond greetings
   - Verifies minimum content threshold
3. **Scoring guidelines** (only when data is sufficient):
   - Evidence-based scoring
   - Conservative when evidence is limited
   - Specific examples required to justify assessments
4. **Analysis areas:** Bias detection, Communication, Technical competence, Cultural fit, Engagement, Q&A quality, Professional demeanor, Job fit
5. **Critical instructions evaluation** (if `jobDetails.criticalInstructions` provided)
6. **Job context injection:** Full job details (title, description, skills, location, type, salary, etc.)

### Report Schema (`interviewReportSchema.js` — Zod)

**Top-level sections:**

| Section | Key Fields |
|---------|-----------|
| **Biases** | Array of 19 bias types (Gender, Confirmation, Halo, Similarity, etc.) |
| **Key Points & Arguments** | Frequency of words/phrases, argument structures, persuasion techniques |
| **Sentiment Analysis** | Overall tone, emotional states, sentiment changes, speaking patterns, communication style, confidence, adaptability, soft skills |
| **Language Use** | Vocabulary complexity, grammar/syntax patterns, idioms/jargon |
| **Conversation Flow** | Turn-taking patterns, interruptions/overlaps, pauses/hesitations |
| **Question-Answer Dynamics** | Types of questions, quality of answers, follow-up patterns |
| **Time Analysis** | Duration, time spent on topics |
| **Contextual Understanding** | Sarcasm/humor detection, implied meanings |
| **Summarization** | Concise summary of the transcript |
| **Fact-Checking** | Factual claims identification |
| **Action Items/Decisions** | Conclusions, next steps |
| **Data Sufficiency** | `Interview Data Sufficiency` (enum), `Data Sufficiency Reason`, `Substantive Discussion Occurred`, `Minimum Questions Threshold Met` |
| **Scoring** | Overall (0-100), Communication (0-100), Technical Competence (0-100), Cultural Fit (0-100), Engagement (0-100) |
| **Recommendation** | Enum: `proceed_to_next_stage`, `hold_for_review`, `reject`, `insufficient_data` |
| **Recommendation Reasoning** | Detailed explanation string |
| **Key Strengths** | Array of strings (top 3-5) |
| **Areas of Concern** | Array of strings |
| **Red Flags** | Array of strings |
| **AI Confidence Score** | 0-100 based on transcript completeness |

**Schema design:** All fields have `.default()` values to prevent validation errors. Uses `.passthrough()` to allow additional properties.

---

## 14. Feedback Messages

### Interview Feedback Templates

| Key | Message |
|-----|---------|
| `SUCCESS` | "The interview has been completed successfully. The conversation was analyzed and responses evaluated." |
| `RESCHEDULED` | "The interview has been rescheduled as requested." |
| `CANCELLED` | "The scheduled interview has been cancelled." |
| `NO_SHOW` | "The scheduled interview was missed. Please contact the team if rescheduling is needed." |
| `TECHNICAL_ISSUES` | "Technical difficulties occurred during the interview. The team will arrange a reschedule." |
| `PROCESSING_ERROR` | "There was an issue processing the interview. The team has been notified and will follow up shortly." |
| `INSUFFICIENT_CREDITS` | "Unable to process the interview due to insufficient credits in your account. Please add credits to continue processing candidates." |
| `INSUFFICIENT_DATA` | "The interview did not contain enough substantive conversation for a proper assessment. Please schedule a complete interview with the candidate to cover their experience, skills, and qualifications in detail." |
| `RECORDING_FAILED` | "The interview recording could not be captured. Please contact the team to arrange a new session." |
| `TRANSCRIPT_UNAVAILABLE` | "The interview transcript could not be generated. The team will review the recording manually." |
| `CONNECTION_FAILED` | "Unable to establish the interview connection. Please check your internet connection and try again." |

---

## 15. Configuration & Environment

### Environment Variables

| Env Variable | Default | Required? | Description |
|-------------|---------|-----------|-------------|
| `RECALL_AI_KEY` | — | ✅ Yes | API key for Recall.ai (required for bot creation) |
| `RECALL_AI_REGION` | `us-east-1.recall.ai` | ❌ No (defaulted) | Recall.ai API region |
| `RECALL_VERSION` | `v1` | ❌ No (defaulted) | Recall.ai API version |
| `RECALL_WEBHOOK_SECRET` | — | ✅ Yes | Shared secret for webhook authentication (see Edge Case #10) |
| `REDIS_URL` | — | ✅ Yes | Redis connection URL for BullMQ + pub/sub |
| `DATABASE_URL` | — | ✅ Yes | Prisma database connection |

### Queue Configuration

| Setting | Value |
|---------|-------|
| Queue name | `interview-transcript-processing` |
| Job name | `process-interview-transcript` |
| Priority | 2 (normal) |
| Max attempts | 3 |
| Backoff | Exponential, 5000ms base |
| Timeout | 300,000ms (5 min) |
| Remove on complete | After 1 hour, keep 100 |
| Remove on fail | After 24 hours, keep 50 |

### Bot Auto-Leave Configuration

| Setting | Value | Notes |
|---------|-------|-------|
| Waiting room timeout | 600s (10 min) | Max for Google Meet |
| No one joined | 300s (5 min) | Bot leaves if meeting is empty |
| Everyone left | 30s (after 60s active) | Short grace period |
| Silence detection | 900s (after 300s active) | 15 min of silence |

### Interview Credit Check

| Setting | Default | Notes |
|---------|---------|-------|
| Credit type | `INTERVIEW` | From `JOB_TYPES` |
| Deduction amount | 1 | Per interview processed |
| Pre-route check | `checkInterviewCredit` plugin | Returns 402 if insufficient |
| In-workflow check | `handleCreditManagement()` | Double-check during processing |

---

## 16. Known Edge Cases & Gaps

### ✅ RESOLVED — Edge Case #1: Pre-AI Transcript Validation

**Issue (was):** Unlike the screening system, the interview system sent transcripts directly to AI without pre-validation — even empty transcripts triggered costly OpenAI calls.

**Fix applied:** Added `validateTranscriptContent()` in `interviewHelpers.js` and **Step 3.5** in `interviewInterface.js`. Validates minimum character count (100), word count (15), and entry count (2) before calling AI. On failure: marks attempt COMPLETED with score=0, sets CandidateInterview to COMPLETED (with `dataSufficiency: 'insufficient'` in metadata), writes INSUFFICIENT_DATA feedback, **refunds credit**, and returns early without calling OpenAI.

**Files changed:** `services/interview/interviewInterface.js`, `services/interview/interviewHelpers.js`

---

### ⚠️ Edge Case #2: No Auto-Rescheduling After AI Analysis

**Issue:** The screening system can auto-reschedule when AI detects insufficient data. The interview system has **no equivalent** — if data is insufficient, the level stays `IN_PROGRESS` with no follow-up action.

**Impact:** Requires manual intervention to reschedule via REST API.

**Status:** Not fixed — by design. Interviews are human-scheduled events; auto-rescheduling would require calendar coordination with multiple participants and is not appropriate for this workflow.

---

### ✅ RESOLVED — Edge Case #3: CandidateInterview Status Semantics

**Issue (was):** `CandidateInterview.status` was set to `CANCELLED` for insufficient data, which is semantically misleading — the interview did happen, it just lacked content.

**Fix applied:** Changed to `COMPLETED` for all AI analysis outcomes (sufficient, partial, insufficient). The `metadata.dataSufficiency` and `metadata.needsReview` fields now distinguish between data quality levels. `CANCELLED` is now reserved exclusively for actual system failures (catch block) and manual cancellations.

**Files changed:** `services/interview/interviewInterface.js`

---

### ✅ RESOLVED — Edge Case #4: Bot Creation Failure DB Flag

**Issue (was):** Bot creation was fire-and-forget. If `createBotAsync()` failed, the error was only logged — no DB record, no user notification.

**Fix applied:** All three interview routes (`google-interview.js`, `azure-interview.js`, `manual-interview.js`) now update `CandidateInterview.metadata` with `botCreationFailed: true`, `botCreationError`, and `botCreationFailedAt` timestamp in the `.catch()` block. This allows the frontend to display a warning to users.

**Files changed:** `routers/interview/google-interview.js`, `routers/interview/azure-interview.js`, `routers/interview/manual-interview.js`

---

### ⚠️ Edge Case #5: Bot Join Failure (Meeting Not Started, Wrong Link)

**Issue:** The bot is scheduled to join 2 minutes before the scheduled time. If the meeting hasn't started, the platform may not allow the bot to join. The `waiting_room_timeout` (10 min) handles this, but if the meeting never starts or the link is wrong, the bot silently leaves.

**Impact:** No webhook is sent → no transcript → the attempt stays in `SCHEDULED` status indefinitely.

**Status:** Not fixed — requires a separate cleanup/monitoring job (see Edge Case #11). Consider implementing a "no-show" detection cron job.

---

### ⚠️ Edge Case #6: Double Credit Check

**Issue:** Interview credits are checked twice: pre-route via `checkInterviewCredit` plugin (returns 402) and in-workflow via `handleCreditManagement()` in Step 1.

**Status:** Not fixed — intentional belt-and-suspenders approach. The pre-route check prevents scheduling without credits, while the in-workflow check handles the race condition at processing time (credits could be exhausted by other jobs between scheduling and processing).

---

### ✅ RESOLVED — Edge Case #7: Missing Bot Metadata → Orphaned Webhook

**Issue (was):** If `levelAttemptId` was missing from webhook metadata, the job was still enqueued with `null` — guaranteed to fail after 3 retries, wasting compute.

**Fix applied:** Webhook handler now validates `attemptId` before enqueuing. If missing, returns 200 OK (prevents Recall.ai retries) with structured error details in the response. Also validates `transcriptId` — webhooks without transcripts are stored as status updates but don't trigger AI processing. Additionally, a guard check before `addInterviewTranscriptProcessingJob()` ensures `levelAttemptId`, `candidateId`, and `jobId` are all present.

**Files changed:** `routers/interview/routes.js`

---

### ✅ RESOLVED — Edge Case #8: Credit Refund on Processing Failure

**Issue (was):** In the catch block, `handleErrorQuick()` only categorized errors — it did not refund credits. Organizations lost credits for failed analyses.

**Fix applied:** Added `creditTransactionId` tracking from Step 1 (`handleCreditManagement()` return value). The catch block now explicitly calls `refundCredits(creditTransactionId, organizationId, prisma)`. The `CandidateInterview.metadata` includes `creditRefunded: true` flag. Pre-AI validation failure (Step 3.5) also refunds credits.

**Files changed:** `services/interview/interviewInterface.js`

---

### ⚠️ Edge Case #9: No Disinterest Detection

**Issue:** The screening system detects candidate disinterest via AI. The interview schema has no equivalent.

**Status:** Not fixed — by design. Candidates who show up for a scheduled interview have already demonstrated interest. Disinterest detection is relevant for automated screening calls, not human-scheduled interviews.

---

### ✅ RESOLVED — Edge Case #10: Webhook Endpoint Authentication

**Issue (was):** `POST /webhook/recall` had no authentication. Anyone who discovered the URL could send fake webhook payloads.

**Fix applied:** Added `RECALL_WEBHOOK_SECRET` environment variable check. The webhook handler validates the `x-webhook-secret` or `x-recall-secret` header against the configured secret. Returns 401 Unauthorized if mismatch. When `RECALL_WEBHOOK_SECRET` is not configured, the check is skipped (backwards-compatible).

**Files changed:** `routers/interview/routes.js`

**Setup required:** Add `RECALL_WEBHOOK_SECRET` to `.env` and configure the same secret in Recall.ai's webhook settings.

---

### ⚠️ Edge Case #11: Stale SCHEDULED Attempts

**Issue:** If the bot never joins (wrong link, platform issue, Recall.ai outage), the `levelAttempt` stays in `SCHEDULED` status forever.

**Impact:** Candidates appear to be "in interview" permanently. Level/stage progress is blocked.

**Status:** Not fixed — requires a periodic cleanup cron job. Recommended: scan for `SCHEDULED` attempts past `scheduledDateTime + duration + 1 hour` buffer and transition to `FAILED` or `NO_SHOW`.

---

### ✅ RESOLVED — Edge Case #12: Transcript Format Safety

**Issue (was):** `performInterviewAIAnalysis` handled 3 transcript formats with brittle fallback logic. New Recall.ai formats could produce garbled text.

**Fix applied:** Added 5-format detection with `detectedFormat` tracking (`recall-participant-words`, `recall-speaker-text`, `generic-array`, `raw-string`, `object-with-text`). Added null-safety for `participantData.words` array, filters empty entries, warns on unknown formats, includes word count and format in log output.

**Files changed:** `services/interview/interviewHelpers.js`

---

## 17. Comparison: Interview vs Screening System

| Feature | Screening | Interview |
|---------|-----------|-----------|
| **Call type** | Automated AI phone call (ElevenLabs) | Human-to-human video/audio meeting |
| **Initiation** | Auto-initiated by system | Manually scheduled by interviewer |
| **Recording** | ElevenLabs records transcript directly | Recall.ai bot joins meeting and records |
| **Platforms** | Phone only (Twilio) | Google Meet, Zoom, Teams, or any link |
| **Pre-AI validation** | ✅ `callScenarioValidator.js` (duration, content, technical) | ✅ `validateTranscriptContent()` (chars, words, entries) |
| **Auto-rescheduling** | ✅ AI can trigger auto-reschedule with new attempt | ❌ Manual only via REST endpoints |
| **Disinterest detection** | ✅ `disinterestDetected`, `disinterestIndicators` | ❌ Not implemented (by design) |
| **Rescheduling logic** | Whitelist-based (`validAutoRescheduleReasons`) | Manual decision by interviewer |
| **Calendar integration** | ❌ None (phone calls) | ✅ Google Calendar + Microsoft Outlook/Teams |
| **Email notifications** | Minimal (webhook-triggered) | Full: creation, reschedule, cancellation |
| **Webhook source** | ElevenLabs | Recall.ai |
| **Webhook auth** | — | ✅ `RECALL_WEBHOOK_SECRET` header check |
| **Credit check** | Single (in-workflow) | Double (pre-route plugin + in-workflow) |
| **Error recovery** | Credit refund in error handler | ✅ Credit refund in catch block + pre-AI validation |
| **Bot failure tracking** | N/A | ✅ `botCreationFailed` flag in CandidateInterview metadata |
| **Test coverage** | 115 tests across 4 files | ✅ 303 tests across 6 files |
| **AI schema fields** | ~80+ fields (communication, role, experience, scoring, critical instructions) | ~30+ fields (biases, sentiment, language, Q&A, scoring, recommendation) |
| **Scoring categories** | Communication, Role Understanding, Experience, Overall, Job Fit | Overall, Communication, Technical Competence, Cultural Fit, Engagement |
| **Post-AI branches** | 3 branches (incomplete → reschedule/hold, disinterest → no advance, success → advance) | 3 branches (insufficient → no advance, partial → advance with flag, sufficient → advance) |

---

## 18. Test Suite

> **✅ Test suite implemented — covering workflow orchestration, validation, email templates, calendar integration, and edge cases.**

### Prioritized Test Plan

Tests are organized by priority — **P0** (core workflow) first, **P3** (external integrations) last.

| Priority | Test File | Coverage Area | Status |
|----------|-----------|---------------|--------|
| **P0** | `tests/interview/interviewWorkflow.test.js` | 6-step workflow orchestration, 3 post-AI decision branches, credit management, error handling, CandidateInterview status transitions | ✅ Implemented |
| **P0** | `tests/interview/validation.test.js` | Google & Azure `validateInterviewTiming`, `validateParticipantEmails`, `buildParticipantList`, `buildInterviewTitle` | ✅ Implemented |
| **P1** | `tests/interview/emailTemplates.test.js` | `formatDate`/`formatTime` with timezones, email payload construction, DST edge cases, EmailClient singleton | ✅ Implemented |
| **P1** | `tests/interview/calendarIntegration.test.js` | Interview type normalization, event ID extraction, slot release logic, double-cancel guard, cancel/reschedule metadata, OAuth provider detection, token expiry, participant merge | ✅ Implemented |
| **P2** | `tests/interview/interviewHelpers.test.js` | `validateTranscriptContent`, transcript format parsing (5 formats), Recall.ai API calls (mocked), empty/null handling | ✅ Implemented |
| **P2** | `tests/interview/interviewReportSchema.test.js` | Zod schema validation, defaults, enum values, score ranges, `.passthrough()` behavior | ✅ Implemented |
| **P3** | `tests/interview/interviewPrompt.test.js` | Prompt generation with/without job details, language injection, critical instructions | 📋 Planned |
| **P3** | `tests/interview/botService.test.js` | Platform detection (`shouldCreateBot`), bot config generation, async creation, error handling | 📋 Planned |
| **P3** | `tests/interview/feedbackMessages.test.js` | Interview feedback message lookup for all 11 scenarios | 📋 Planned |

### Key Test Scenarios Covered

**P0 — Core Workflow (6-step flow from Section 7):**
- Step 1 INIT → credit deduction via `handleCreditManagement`
- Step 2 VALIDATION → attempt status `IN_PROGRESS`, CandidateInterview `SCHEDULED`
- Step 3 PROCESSING → transcript fetch + download (mocked)
- Step 3.5 PRE-AI VALIDATION → `validateTranscriptContent()` short-circuit (credit refund, no AI call)
- Step 4 AI_ANALYSIS → `performInterviewAIAnalysis` (mocked)
- Step 5 UPDATING → 3 decision branches applied

**P0 — 3 Post-AI Decision Branches:**
- **Sufficient** → advance with score, `dataSufficiency: 'sufficient'`, `needsReview: false`
- **Partial** → advance with review flag, `dataSufficiency: 'partial'`, `needsReview: true`
- **Insufficient** → no advance, score = 0, `dataSufficiency: 'insufficient'`, `needsReview: true`

**P0 — Credit / Refund Logic:**
- Credits deducted in Step 1 → `creditTransactionId` tracked
- Credits refunded on pre-AI validation failure
- Credits refunded on catch block error (refund failure doesn't mask original error)

**P1 — 5 Unfixed Edge Cases (from Section 16):**
- #2: No auto-rescheduling (manual only — test confirms no auto-reschedule path)
- #5: Bot join failure (test confirms `botCreationFailed` flag written correctly)
- #6: Double credit check (intentional — test confirms both checks exist)
- #9: No disinterest detection (test confirms field absent from schema)
- #11: Stale SCHEDULED attempts (test confirms status not cleaned up — needs cron)

**P2 — External API Mocking:**
- Recall.ai `fetchTranscriptMetadata` / `downloadTranscriptData` → mocked fetch
- OpenAI `generateAiResponseObject` → mocked with controlled return values
- Google Calendar / Microsoft Graph → mocked at service layer

---

## 19. Changelog

### 2026-03-19 — Code Hardening, Email Fixes & Test Suite Implementation

**Code fixes across 6 files:**

| Fix | Area | Files Modified | Summary |
|-----|------|----------------|----------|
| Google OAuth try-catch | Token refresh | `checkOauth.js` | Wrapped Google refresh in try-catch like Azure flow; failures now return 401 with "reconnect" message instead of bubbling to 500 |
| Bot error separation | Error handling | `google-interview.js`, `azure-interview.js`, `manual-interview.js` | Separated `createBotAsync` errors from `updateRecordsWithBotDetails` errors; each handled independently with distinct metadata flags (`botCreationFailed` vs `dbUpdateFailed`). Stale metadata fixed by fetching latest record before update. |
| URL-encode azureEventId | API safety | `routes.js` | Both Azure event delete fetch calls now use `encodeURIComponent(azureEventId)` to prevent malformed URLs |
| Timing-safe webhook auth | Security | `routes.js` | Replaced plain `!==` string comparison with `crypto.timingSafeEqual` for webhook secret validation |
| Organization in emails | Email branding | `interview-emails.js` | Cancel candidate + cancel participant emails now extract `organization` from interviewDetails and use `${organization || 'The Hiring Team'} Team` instead of hardcoded "The Hiring Team" |

**Test suite created — 303 tests across 6 files:**

| File | Tests | Coverage |
|------|-------|----------|
| `tests/interview/interviewWorkflow.test.js` | 38 | 6-step workflow, 3 decision branches, credit management, status transitions, error handling |
| `tests/interview/validation.test.js` | 78 | Google & Azure validation (timing, emails, participant list, title) |
| `tests/interview/emailTemplates.test.js` | 29 | formatDate/formatTime, email payloads, timezone edge cases, DST |
| `tests/interview/calendarIntegration.test.js` | 79 | Type normalization, event IDs, slot release, double-cancel, OAuth, token expiry |
| `tests/interview/interviewHelpers.test.js` | 33 | validateTranscriptContent, format detection, text extraction |
| `tests/interview/interviewReportSchema.test.js` | 46 | Zod schema defaults, enums, score ranges, passthrough, types |

**Documentation updates:**
- Updated timestamp to 2026-03-19
- Fixed outdated "No pre-AI call validation" claim to reference `validateTranscriptContent()`
- Updated env vars table: added Required? column, added `RECALL_WEBHOOK_SECRET`, marked optional vars
- Replaced Section 18 with prioritized test plan reflecting implemented test files
- Updated comparison table test coverage from ❌ to ✅ 303 tests

### 2025-07-17 — Edge Case Fixes (7/12 Resolved)

**Code changes across 6 files:**

| Fix | Edge Case | Files Modified | Summary |
|-----|-----------|----------------|---------|
| #1 | Pre-AI validation | `interviewInterface.js`, `interviewHelpers.js` | Added `validateTranscriptContent()` — checks min chars (100), words (15), entries (2). Skips AI + refunds credit on failure |
| #3 | Status semantics | `interviewInterface.js` | Changed insufficient data → `COMPLETED` (not `CANCELLED`). Uses `metadata.dataSufficiency` and `metadata.needsReview` |
| #4 | Bot failure DB flag | `google-interview.js`, `azure-interview.js`, `manual-interview.js` | `.catch()` block now writes `botCreationFailed` to CandidateInterview metadata |
| #7 | Webhook validation | `routes.js` | Validates `attemptId`, `transcriptId`, and required identifiers before enqueuing job |
| #8 | Credit refund | `interviewInterface.js` | Tracks `creditTransactionId`. Catch block + pre-AI validation both call `refundCredits()` |
| #10 | Webhook auth | `routes.js` | Added `RECALL_WEBHOOK_SECRET` env var check on webhook endpoint |
| #12 | Transcript parsing | `interviewHelpers.js` | 5-format detection with logging, null-safety for word arrays, empty entry filtering |

**Not fixed (by design):**
- #2: No auto-rescheduling (interviews require calendar coordination)
- #5: Bot join failure (needs separate monitoring job)
- #6: Double credit check (intentional belt-and-suspenders)
- #9: No disinterest detection (not relevant for scheduled interviews)
- #11: Stale SCHEDULED attempts (needs separate cleanup cron job)

---

*End of Interview System Documentation*
