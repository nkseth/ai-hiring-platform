# Sourcing System — Complete Technical Documentation

> **Status:** Production — ✅ Reviewed & production-ready  
> **Last Updated:** 23 March 2026 (post-production review)  
> **Stack:** Node.js 22 (Alpine), Fastify, Prisma, BullMQ, Redis, OpenAI (Structured Output), Zod, Azure Blob Storage, Unstructured API  

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Architecture & Data Flow](#2-architecture--data-flow)
3. [File Inventory](#3-file-inventory)
4. [Detailed Pipeline Walkthrough](#4-detailed-pipeline-walkthrough)
   - 4.1 Resume Upload Entry Points
   - 4.2 Pre-upload Guards (Credit & Queue Health)
   - 4.3 Atomic DB Transaction
   - 4.4 BullMQ Queue Pickup
   - 4.5 Sourcing Workflow (`sourcingInterface.js`)
   - 4.6 Step 1 — INIT (Job Load + Credit Deduction)
   - 4.7 Step 2 — PROCESSING (File Extraction via Unstructured API)
   - 4.8 Step 3 — AI_ANALYSIS (OpenAI Structured Output)
   - 4.9 Step 4 — UPDATING (DB Write + Validation + Dedup)
   - 4.10 Step 5 — COMPLETE (Queue Finalization + SSE Notification)
   - 4.11 Auto-Progression After Sourcing
5. [State Machine — Sourcing Lifecycle](#5-state-machine--sourcing-lifecycle)
6. [Error Handling & UnrecoverableErrors](#6-error-handling--unrecoverableerrors)
7. [AI Scoring System](#7-ai-scoring-system)
8. [Data Models](#8-data-models)
9. [API Routes Reference](#9-api-routes-reference)
10. [AI Prompt System (`sourcingPrompt.js`)](#10-ai-prompt-system-sourcingpromptjs)
11. [Zod Schema — `candidateSchema`](#11-zod-schema--candidateschema)
12. [Credit Management](#12-credit-management)
13. [Configuration & Environment Variables](#13-configuration--environment-variables)
14. [Key Differences from Other Systems](#14-key-differences-from-other-systems)

---

## 1. System Overview

The Sourcing System is responsible for **automated resume ingestion, text extraction, and AI-powered candidate evaluation**. It is the very first pipeline stage a candidate enters — either through a public job application portal or via internal recruiter upload.

Unlike the Screening system (which initiates an AI phone call) or the Interview system (which records a human meeting), the Sourcing system:

- **Receives a resume file** (PDF, DOCX, JPEG, PNG)
- **Extracts its text** using the self-hosted **Unstructured API** (`RESUME_PARSER_URL`)
- **Sends the text + job requirements to OpenAI** for structured analysis (Zod schema)
- **Writes the structured profile** back to `JobUser`, including scores, skills, experience, education, risk status
- **Always auto-advances** the candidate to the next pipeline stage on success

**End-to-end flow:**

1. **A resume is uploaded** — either by a recruiter (authenticated) or by a candidate on the public job board.
2. **A temporary `JobUser` record** is created (name: `Processing Resume`) to hold the candidate slot.
3. **The file is uploaded to Azure Blob Storage** inside the org's container (`{orgId}-bucket`).
4. **A BullMQ job is enqueued** with `attachmentId`, `candidateId`, `jobId`, `organizationId`.
5. **The BullMQ worker** picks up the job and runs `executeSourcingWorkflow()`.
6. **Unstructured API extracts plain text** from the file.
7. **OpenAI parses the text** against the Zod schema and job requirements, returning a fully structured profile.
8. **Validation is performed:**
   - Is this actually a resume document? (presence of name, experience, skills, or education)
   - Does the resume contain an email address?
   - Is this email already associated with another candidate for the same job?
9. **The `JobUser` record is updated** with the full parsed profile, scores, and structured data.
10. **The `levelAttempt` is marked `COMPLETED`** with the `jobFitScore`.
11. **Scores are recalculated** (stage → overall) and the candidate is **always advanced** to the next stage.

**Key distinction:** Sourcing is the only stage that sets `autoAdvance: true` unconditionally. Every successfully processed candidate moves forward regardless of `jobFitScore`. The score is used for ranking and filtering, not for gatekeeping at this stage.

---

## 2. Architecture & Data Flow

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                     RESUME UPLOAD — 3 ENTRY POINTS                          │
│                                                                              │
│  1. POST /jobs/:jobId/candidates/resume  (direct multipart upload)           │
│     └─ routers/candidates/routes.js                                          │
│     └─ Auth: fastify.authenticate + checkOrganizationMembership              │
│     └─ Guard: checkSourcingCredit (plugin), checkRedisHealth()               │
│                                                                              │
│  2. POST /jobs/:jobId/candidates/resume/presign  +  /confirm  (SAS flow)    │
│     └─ routers/candidates/routes.js                                          │
│     └─ Step 1: presign → Azure SAS write URL returned to browser             │
│     └─ Step 2: browser PUTs file directly to Azure (server not in data path) │
│     └─ Step 3: confirm → server verifies blob + runs same DB/queue pipeline  │
│     └─ Auth: fastify.authenticate + checkOrganizationMembership              │
│     └─ Guard: checkSourcingCredit (plugin), checkRedisHealth()               │
│                                                                              │
│  3. POST /jobs/:jobId/candidates/resume  (PUBLIC — no auth)                  │
│     └─ routers/public/routes.js                                              │
│     └─ No auth required — candidate self-applies                             │
│     └─ Guard: CreditManagementService.checkCreditAvailability()              │
│     └─ Supports optional questionnaire responses in same multipart body      │
└──────────────────────────────┬───────────────────────────────────────────────┘
                               │ file + metadata
                               ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                 AZURE BLOB STORAGE + ATOMIC DB TRANSACTION                  │
│                                                                              │
│  1. Upload file to Azure → { filename, checksum, size }                      │
│  2. Check duplicate: attachment.checksum already exists for this job?        │
│     └─ If yes → 409 Conflict                                                 │
│  3. $transaction (max 20s):                                                  │
│     ├─ Create JobUser (temp: firstName="Processing", email="temp-{uuid}@hireflow.example.com")  │
│     ├─ Create Attachment (attachmentType: RESUME, checksum stored)           │
│     └─ Create AnalysisQueue (status: PENDING, type: RESUME_ANALYSIS)        │
│  4. initializeCandidateProgress() — async, non-blocking                      │
│  5. addResumeProcessingJob() → BullMQ enqueue                                │
│  6. Update AnalysisQueue.bullJobId with returned job ID                      │
│  7. Return 202 Accepted { processingId, candidateId, status: PROCESSING }   │
└──────────────────────────────┬───────────────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                     BULLMQ — resume-processing queue                         │
│                                                                              │
│  scripts/queue/queueJobs.js → addResumeProcessingJob()                       │
│  scripts/queue/workerManager.js → ResumeAnalysisQueue(job, prisma)           │
│  services/sourcing/SourcingJob.js → executeSourcingWorkflow(job, prisma)    │
│                                                                              │
│  Job config: priority 2, 3 attempts, exponential backoff (5s), 5min timeout │
└──────────────────────────────┬───────────────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│            SOURCING WORKFLOW (sourcingInterface.js)                          │
│                                                                              │
│  INIT → PROCESSING → AI_ANALYSIS → UPDATING → COMPLETE                      │
│                                                                              │
│  INIT:                                                                       │
│  ├─ Load job details from DB (title, description, skills, industry, etc.)   │
│  ├─ Resolve levelProgressId (from candidateProgress or fallback to queueId) │
│  ├─ Create levelAttempt (status: IN_PROGRESS)                                │
│  └─ handleCreditManagement() — deduct sourcing credit                        │
│                                                                              │
│  PROCESSING:                                                                 │
│  ├─ getFileAccessUrl() → Azure SAS read URL                                  │
│  └─ extractFileContent() → Unstructured API → plain text string              │
│                                                                              │
│  AI_ANALYSIS:                                                                │
│  ├─ generateAiResponseObject(schema, prompt, content)                        │
│  │   └─ Sends to OpenAI with candidateSchema (Zod) + getSourcingPrompt()    │
│  └─ Validate: has name / experience / skills / education?                    │
│     └─ If not → UnrecoverableError (INVALID_DOCUMENT)                       │
│                                                                              │
│  UPDATING:                                                                   │
│  ├─ Validate email present → else UnrecoverableError (MISSING_EMAIL)        │
│  ├─ Check duplicate email for same job → refund credit + UnrecoverableError │
│  ├─ Update JobUser with full parsed profile (name, skills, scores, etc.)    │
│  ├─ Update levelAttempt → COMPLETED (attemptScore = jobFitScore)             │
│  ├─ updateAttemptFeedback('SUCCESS')                                         │
│  ├─ recalculateAllScores()                                                   │
│  └─ advanceCandidateProgress('COMPLETED', { autoAdvance: true })            │
│                                                                              │
│  COMPLETE:                                                                   │
│  ├─ Update analysisQueue → COMPLETED                                         │
│  └─ publishJobUpdateToRedis() → SSE to frontend                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. File Inventory

| File | Purpose | Approx. Lines |
|------|---------|---------------|
| `services/sourcing/sourcingInterface.js` | Main workflow orchestrator — INIT → PROCESSING → AI_ANALYSIS → UPDATING → COMPLETE | ~634 |
| `services/sourcing/SourcingJob.js` | BullMQ wrapper — receives job, calls `executeSourcingWorkflow`, handles UnrecoverableError wrapping | ~45 |
| `services/sourcing/sourcingPrompt.js` | System prompt builder — strict recruiter persona, RIASEC analysis, scoring methodology, language support | ~564 |
| `services/sourcing/sourcingReportSchemaOptimized.js` | Zod schema — full structured resume profile (personal_info, experiences, skills, scores, personality, etc.) | ~186 |
| `services/sourcing/candidateSchemaSimplified.js` | Simplified Zod schema (legacy/alternative, not used in main flow) | ~varies |
| `services/sourcing/fileExtraction.js` | `extractFileContent()` — downloads file, sends to Unstructured API, returns plain text | ~75 |
| `routers/candidates/routes.js` | Three resume upload endpoints (direct multipart, presign, confirm); status check | ~2739 |
| `routers/public/routes.js` | Public resume submission endpoint (no auth, with questionnaire support) | ~1021 |
| `scripts/queue/queueJobs.js` | `addResumeProcessingJob()` — adds job to `resume-processing` BullMQ queue | ~50 |
| `scripts/queue/queues.js` | BullMQ queue definition: `resumeQueue` | ~45 |
| `scripts/queue/workerManager.js` | BullMQ worker — picks up `resume-processing` jobs | ~185 |
| `plugins/checkSourcingCredit.js` | Fastify pre-validation plugin — checks org has available sourcing credits | ~100 |
| `services/core/candidateProgressService.js` | Stage advancement + auto-progression logic | ~1173 |
| `services/core/scoreCalculationService.js` | Score recalculation (attempt → stage → overall) | ~200+ |
| `services/utils/feedbackMessages.js` | Feedback message templates for all workflow types incl. SOURCING | ~255 |
| `services/utils/common.js` | Shared utilities: `executeWithProgress`, `handleCreditManagement`, `refundCredits`, `JOB_TYPES` | ~1200+ |
| `services/integration/uploadService.js` | Azure Blob Storage: `uploadSingleFile`, `getFileAccessUrl`, `generatePresignedUploadUrl`, `verifyUploadedBlob` | ~varies |

---

## 4. Detailed Pipeline Walkthrough

### 4.1 Resume Upload Entry Points

There are **three ways** a resume reaches the system:

#### Entry Point A: Recruiter Direct Upload — `POST /jobs/:jobId/candidates/resume`
(`routers/candidates/routes.js`)

- Authenticated endpoint (requires JWT + org membership)
- Consumes `multipart/form-data`; file size limit 10MB
- Pre-validation: `fastify.authenticate` → `checkOrganizationMembership` → `checkSourcingCredit`
- Performs Redis health check before any DB writes
- Uploads file directly through the server → Azure

#### Entry Point B: Recruiter Presigned Upload (2-step SAS flow)
(`routers/candidates/routes.js` — `/presign` + `/confirm` endpoints)

This flow keeps the file data off the server (browser uploads directly to Azure):

1. **`POST /jobs/:jobId/candidates/resume/presign`**
   - Validates MIME type (allowed: `application/pdf`, `image/jpeg`, `image/png`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`)
   - Checks queue health (`checkRedisHealth()`) — returns 503 before generating SAS URL if unhealthy
   - Calls `generatePresignedUploadUrl()` → returns a short-lived Azure SAS write URL
   - Generates HMAC `uploadToken` binding `blobName + jobId + orgId + mimeType + expiry`
   - Returns `{ uploadUrl, blobName, expiresAt, uploadToken, tokenExpiry }` to the browser

2. **Browser PUTs file directly to Azure** (server not involved in data transfer)

3. **`POST /jobs/:jobId/candidates/resume/confirm`**
   - Receives `{ blobName, originalName, mimeType, size, uploadToken, tokenExpiry }` from browser
   - Validates `uploadToken` via `crypto.timingSafeEqual()` HMAC verification (prevents IDOR)
   - Re-validates `mimeType` against the same allowlist (prevents MIME bypass)
   - Calls `verifyUploadedBlob()` — confirms blob exists in Azure
   - Runs the same DB transaction + BullMQ enqueue as Entry Point A

#### Entry Point C: Public Candidate Self-Apply — `POST /jobs/:jobId/candidates/resume`
(`routers/public/routes.js`)

- **No authentication** — open to any candidate
- Job must be `stage: PUBLISHED` and not expired
- Supports optional `questionnaireResponses` in the multipart body
- Credit check via `CreditManagementService.checkCreditAvailability()` (not the plugin)
- Queue health checked before any DB operations
- `orgCreatorId` is used as `createdBy` for all created records

### 4.2 Pre-upload Guards (Credit & Queue Health)

Before any DB write, two guards run:

**1. Queue Health Check:**
```js
const isQueueHealthy = await checkRedisHealth();
if (!isQueueHealthy) return reply.status(503).send({ error: 'SERVICE_TEMPORARILY_UNAVAILABLE' });
```
If Redis/BullMQ is unhealthy, a 503 is returned immediately. No DB records are created — this prevents orphaned `JobUser` and `AnalysisQueue` records that would never get processed.

**2. Sourcing Credit Check (authenticated routes only):**
```js
// Plugin: plugins/checkSourcingCredit.js
const creditCheck = await creditService.checkCreditAvailability(organizationId, 'SOURCING', 1.0);
if (!creditCheck.hasCredits) return reply.status(429).send({ code: 'SOURCING_CREDITS_INSUFFICIENT' });
```
The credit is not yet *deducted* at this point — only *checked*. Actual deduction happens inside `handleCreditManagement()` in the INIT step of `executeSourcingWorkflow()`.

### 4.3 Atomic DB Transaction

All three entry points run the same core transaction:

```js
const result = await prisma.$transaction(async (tx) => {
  // 1. Temporary candidate placeholder
  const tempCandidate = await tx.jobUser.create({
    data: {
      firstName: "Processing",
      lastName: "Resume",
      email: `temp-${crypto.randomUUID()}@hireflow.example.com`,
      stageStatus: "PROCESSING",
      riskStatus: "UNKNOWN",
      jobId, organizationId, createdBy: ...
    }
  });

  // 2. Attachment record
  const attachment = await tx.attachment.create({
    data: {
      attachmentPath: uploaded.filename,
      attachmentType: "RESUME",
      checksum: uploaded.checksum,
      jobUserId: tempCandidate.id,
      ...
    }
  });

  // 3. Analysis queue entry
  const queueEntry = await tx.analysisQueue.create({
    data: {
      status: "PENDING",
      type: "RESUME_ANALYSIS",
      attachmentId: attachment.id,
      candidateId: tempCandidate.id,
      jobId, organizationId, ...
    }
  });

  return { queueEntryId: queueEntry.id, candidateId: tempCandidate.id, attachmentId: attachment.id };
}, { maxWait: 10000, timeout: 20000 });
```

**Transaction timeout is 20 seconds.** If any step fails, all three records are rolled back atomically — preventing orphaned attachments or queue entries without a candidate.

**After the transaction:**
- `initializeCandidateProgress()` runs non-blocking (sets up `candidateProgress`, `stageProgress`, `levelProgress`)
- `addResumeProcessingJob()` enqueues the BullMQ job
- `analysisQueue.bullJobId` is updated with the returned BullMQ job ID

**Duplicate resume detection:** Before the transaction, a checksum lookup is performed:
```js
const existingAttachment = await prisma.attachment.findFirst({
  where: { checksum: uploaded.checksum, JobUser: { jobId, stageStatus: { not: "PROCESSING" } } }
});
if (existingAttachment) return reply.status(409).send({ error: "Resume already processed" });
```

### 4.4 BullMQ Queue Pickup

**Queue name:** `resume-processing`  
**Job name:** `process-resume`  
**Entry function:** `addResumeProcessingJob()` (`scripts/queue/queueJobs.js`)

| Setting | Value |
|---------|-------|
| Priority | 2 (default) |
| Max attempts | 3 |
| Backoff | Exponential, 5 seconds base |
| Timeout | 300,000ms (5 minutes) |
| Remove on complete | After 1 hour or 100 jobs |
| Remove on fail | After 24 hours or 50 jobs |

The **job payload** contains:
```json
{
  "queueId": 123,
  "attachmentId": 456,
  "candidateId": 789,
  "jobId": 42,
  "organizationId": 1,
  "userId": 10,
  "hiringFlowId": 5
}
```

The worker calls `ResumeAnalysisQueue(job, prisma)` (`SourcingJob.js`), which:
1. Publishes a Redis SSE event: `{ status: "STARTED", progressPercent: 0 }`
2. Calls `executeSourcingWorkflow(job, prisma)`
3. Catches any `UnrecoverableError` (direct or wrapped) and re-throws it to stop BullMQ retries

### 4.5 Sourcing Workflow (`sourcingInterface.js`)

The workflow uses the shared `executeWithProgress()` utility, which wraps each step with:
- Redis SSE progress update (sent to the frontend in real time)
- Consistent error categorization via `handleErrorQuick()`

**Progress stages published to Redis/SSE:**

```
SOURCING:STARTED → INIT → PROCESSING → AI_ANALYSIS → UPDATING → COMPLETE
```

The workflow tracks:
- `levelAttempt` — created in INIT, updated in UPDATING/error handlers
- `creditTransactionId` — stored for potential refund on duplicate/invalid resume

### 4.6 Step 1 — INIT (Job Load + Credit Deduction)

```
executeWithProgress(jobId, candidateId, 'INIT', async () => { ... })
```

1. **Load job from DB:**
   ```js
   prisma.jobs.findUnique({ where: { id: jobId, deletedAt: null },
     select: { id, title, description, location, skills, type, jobType,
               jobCategory, jobIndustry, jobLanguage, salaryMin, salaryMax,
               maxEducation, criticalInstructions, organizationId }
   })
   ```
   Debug logging checks for empty `description` or missing `skills` — these directly impair AI accuracy.

2. **Resolve `levelProgressId`:**
   - Tries to find the candidate's current `IN_PROGRESS` `levelProgressItem` via `candidateProgress → stageProgress → levelProgressItems`
   - Falls back to `queueId` if not found (safe fallback)

3. **Create `levelAttempt`:**
   ```js
   prisma.levelAttempt.create({
     data: { levelProgressId, status: 'IN_PROGRESS', startedAt: new Date(),
             rawData: { attachmentId, jobId, candidateId }, queueId }
   })
   ```
   If creation fails, the workflow continues without attempt tracking (soft failure — logged as warning).

4. **Credit deduction:**
   ```js
   const creditResult = await handleCreditManagement(organizationId, JOB_TYPES.SOURCING, jobId, candidateId, prisma);
   creditTransactionId = creditResult?.transaction?.id;
   ```
   The `creditTransactionId` is stored at module scope so it can be refunded if a duplicate is detected later.

### 4.7 Step 2 — PROCESSING (File Extraction via Unstructured API)

```
executeWithProgress(jobId, candidateId, 'PROCESSING', async () => { ... })
```

1. **Get file URL:**
   ```js
   const containerName = organizationId + "-bucket";
   const attachment = await prisma.attachment.findUnique({ where: { id: attachmentId } });
   const fileUrl = await getFileAccessUrl(containerName, attachment.attachmentPath);
   ```

2. **Extract text content** via `extractFileContent(fileUrl)` (`fileExtraction.js`):
   - Downloads the file from Azure using `node-fetch`
   - Detects MIME type from response headers → sets extension (`.pdf`, `.docx`, `.txt`)
   - Creates `FormData` with the file using `formdata-node`
   - POSTs to `RESUME_PARSER_URL` (Unstructured API) with `strategy: "hi_res"`
   - Parses the array response, filters non-empty text elements, joins with `\n`
   - Throws an error if Unstructured API returns a non-200 response (triggers BullMQ retry)
   - File size guard: rejects files >20MB before downloading (checks `Content-Length` header + post-download buffer size)

**Unstructured API request:**
```
POST {RESUME_PARSER_URL}
Content-Type: multipart/form-data
unstructured-api-key: {UNSTRUCTURED_API_KEY}

files: <file binary>
strategy: hi_res
```

**Unstructured API response** (array of elements):
```json
[
  { "type": "Title", "text": "John Doe" },
  { "type": "NarrativeText", "text": "5 years of experience in React..." },
  ...
]
```

### 4.8 Step 3 — AI_ANALYSIS (OpenAI Structured Output)

```
executeWithProgress(jobId, candidateId, 'AI_ANALYSIS', async () => { ... })
```

1. **Build the prompt:**
   ```js
   const systemPrompt = getSourcingPrompt(jobDetails, jobDetails.jobLanguage);
   ```
   The prompt is language-aware — all descriptive output is generated in `jobDetails.jobLanguage` (default: English). Technical terms stay in English.

2. **Call OpenAI with structured output:**
   ```js
   const result = await generateAiResponseObject({
     schema: candidateSchema,           // Zod schema (186 lines)
     system: systemPrompt,              // Strict recruiter persona + job requirements
     content: `Resume content: ${fileData}`
   });
   ```
   The `candidateSchema` has fewer than 100 top-level parameters (OpenAI API limit) and uses `.passthrough()` to allow additional properties.

3. **Validate document type:**
   ```js
   const isValidResume = result.personal_info?.name ||
                         result.experiences?.length > 0 ||
                         result.skills?.length > 0 ||
                         result.education?.length > 0;
   if (!isValidResume) throw new UnrecoverableError('INVALID_DOCUMENT');
   ```
   If none of these signals are present, the file is not a resume (e.g., invoice, contract). A `UnrecoverableError` is thrown so BullMQ does not retry.

### 4.9 Step 4 — UPDATING (DB Write + Validation + Dedup)

```
executeWithProgress(jobId, candidateId, 'UPDATING', async () => { ... })
```

**Email validation (UnrecoverableError if missing):**
```js
if (!resumeData.personal_info?.email || resumeData.personal_info.email.trim() === '') {
  throw new UnrecoverableError('Email is required...');
}
```

**Duplicate email detection (UnrecoverableError + credit refund):**
```js
const existingCandidate = await prisma.jobUser.findFirst({
  where: { jobId, email: resumeEmail, id: { not: candidateId }, deletedAt: null }
});
if (existingCandidate) {
  // Refund credit — user should not pay for duplicates
  await refundCredits(organizationId, JOB_TYPES.SOURCING, creditTransactionId, ...);
  throw new UnrecoverableError('DUPLICATE_CANDIDATE');
}
```

**JobUser update (overwrites the temp `Processing Resume` placeholder):**
```js
await prisma.jobUser.update({
  where: { id: candidateId },
  data: {
    name, firstName, lastName, phone, email,
    skills: JSON.stringify(resumeData.skills || []),
    education: JSON.stringify(resumeData.education || []),
    experience: resumeData.career_summary?.total_work_experience_years,
    currentCompany: resumeData.experiences?.[0]?.company,
    currentPosition: resumeData.experiences?.[0]?.position,
    jobFitScore: Math.round(resumeData.jobFitScore || resumeData.job_fit_scores?.overall_score || 0),
    jobFitReason: resumeData.jobFitReason,
    riskStatus: resumeData.riskStatus || 'UNKNOWN',
    resume: JSON.stringify(resumeData),  // Full parsed profile stored as JSONB
    updatedAt: new Date()
  }
});
```

**Attempt completion + score recalculation + advancement:**
```js
// 1. Mark attempt COMPLETED
await prisma.levelAttempt.update({
  where: { id: levelAttempt.id },
  data: {
    status: 'COMPLETED',
    completedAt: new Date(),
    processedData: resumeData,
    attemptScore: resumeData.jobFitScore || resumeData.job_fit_scores?.overall_score || 0
  }
});

// 2. Write success feedback
await updateAttemptFeedback(prisma, levelAttempt.id, JOB_TYPES.SOURCING, 'SUCCESS', {
  nextSteps: 'Resume has been processed and candidate profile updated.'
});

// 3. Recalculate stage scores FIRST (computes proper stageScore)
await recalculateAllScores(prisma, levelAttempt.id, JOB_TYPES.SOURCING);

// 4. Advance candidate — ALWAYS auto-advances (sourcing is never a gate)
await advanceCandidateProgress(prisma, candidateId, 'COMPLETED', {
  levelId,
  jobType: JOB_TYPES.SOURCING,
  autoAdvance: true,  // Sourcing explicitly always advances
  feedbackNotes: 'Resume processing completed successfully',
  stageScore: resumeData.jobFitScore || 0
});

// 5. Recalculate overall AFTER stage completion (includes completed stage)
await recalculateOverallCandidateScore(prisma, candidateId);
```

### 4.10 Step 5 — COMPLETE (Queue Finalization + SSE Notification)

```
executeWithProgress(jobId, candidateId, 'COMPLETE', async () => { ... })
```

1. **Update `analysisQueue` status → `COMPLETED`:**
   ```js
   await prisma.analysisQueue.update({
     where: { id: Number(queueId) },
     data: { status: 'COMPLETED', completedAt: new Date() }
   });
   ```

2. **Publish final SSE event:**
   ```js
   await publishJobUpdateToRedis(jobId, {
     progressPercent: 100,
     eventType: "SOURCING",
     status: "COMPLETED",
     message: "Resume processing completed successfully",
     candidateId
   });
   ```

### 4.11 Auto-Progression After Sourcing

Unlike Assessment, Interview, and Screening — where auto-progression depends on `jobSettings.autoStartProgress` and score thresholds — **Sourcing always advances the candidate** unconditionally.

Inside `advanceCandidateProgress()` the `autoAdvance: true` flag forces the next stage to `IN_PROGRESS` regardless of `jobFitScore`. The AI score is stored and used for ranking/filtering in the recruiter dashboard, but it never blocks advancement at this stage.

**Example pipeline after sourcing:**
```
SOURCING (COMPLETED, score: 72) → SCREENING (IN_PROGRESS) → ...
```

If the job has no next stage, the candidate simply reaches `COMPLETED` status in the sourcing stage.

---

## 5. State Machine — Sourcing Lifecycle

```
                         ┌──────────────────────────────────┐
                         │   Resume Uploaded (HTTP 202)     │
                         └─────────────┬────────────────────┘
                                       │
                                       ▼
                              ┌────────────────┐
                              │ JobUser created│
                              │ status:PROCESSING│
                              └───────┬────────┘
                                      │
                                      ▼
                              ┌────────────────┐
                              │AnalysisQueue   │
                              │status: PENDING │
                              └───────┬────────┘
                                      │ BullMQ pickup
                                      ▼
                              ┌────────────────┐
                              │AnalysisQueue   │
                              │status:PROCESSING│
                              └───────┬────────┘
                                      │
                                      ▼
                              ┌────────────────┐
                              │ levelAttempt   │
                              │status:IN_PROGRESS│
                              └───────┬────────┘
                                      │
                  ┌───────────────────┼───────────────────┐
                  │                   │                   │
                  ▼ (invalid doc)     ▼ (missing email)   ▼ (duplicate)
        ┌─────────────────┐  ┌───────────────────┐ ┌──────────────────────┐
        │ levelAttempt    │  │ levelAttempt      │ │ levelAttempt         │
        │ status: FAILED  │  │ status: FAILED    │ │ status: FAILED       │
        │ INVALID_DOCUMENT│  │ MISSING_EMAIL     │ │ DUPLICATE_EMAIL      │
        │ UnrecoverableErr│  │ UnrecoverableErr  │ │ + Credit Refund      │
        └─────────────────┘  └───────────────────┘ └──────────────────────┘
                                      │ (success path)
                                      ▼
                              ┌────────────────┐
                              │ JobUser updated│
                              │ (real profile) │
                              └───────┬────────┘
                                      │
                                      ▼
                              ┌────────────────┐
                              │ levelAttempt   │
                              │status:COMPLETED│
                              │attemptScore set│
                              └───────┬────────┘
                                      │
                                      ▼
                              ┌────────────────────┐
                              │ Scores recalculated│
                              │ (stage + overall)  │
                              └───────┬────────────┘
                                      │
                                      ▼
                              ┌────────────────────┐
                              │ Candidate advanced │
                              │ autoAdvance: true  │
                              │ Next stage:        │
                              │ IN_PROGRESS        │
                              └───────┬────────────┘
                                      │
                                      ▼
                              ┌────────────────────┐
                              │ AnalysisQueue      │
                              │ status: COMPLETED  │
                              │ SSE: COMPLETED     │
                              └────────────────────┘
```

### JobUser `stageStatus` Transitions:

| Status | When |
|--------|------|
| `PROCESSING` | Set at upload time (temp placeholder) |
| Active (no explicit field) | After `JobUser.update()` in UPDATING step replaces the placeholder |

> **Note:** `stageStatus` is a separate field from `levelAttempt.status`. The `JobUser` is a permanent record that persists the candidate identity; `levelAttempt` tracks the result of this specific processing run.

---

## 6. Error Handling & UnrecoverableErrors

The sourcing workflow distinguishes between **retryable** errors (BullMQ will retry up to 3 times) and **unrecoverable** errors (BullMQ stops immediately — no retries).

### Unrecoverable Error Scenarios

| Error Type | Code | When Thrown | Credit Refunded? |
|------------|------|-------------|-----------------|
| Invalid document | `INVALID_DOCUMENT` | AI result has no name, experience, skills, or education; OR `isValidResumeDocument === false` | **Yes** |
| Missing email | `MISSING_EMAIL_UNRECOVERABLE` | AI extracted no email from resume | **Yes** |
| Duplicate candidate | `DUPLICATE_CANDIDATE_UNRECOVERABLE` | Same email already exists for this job | **Yes** |

All three update `levelAttempt.status → 'FAILED'`, call `updateAttemptFeedback()` with a user-facing error message, and publish a failure SSE event before throwing `UnrecoverableError`.

### Retryable Error Scenarios

| Error | Example | Behavior |
|-------|---------|----------|
| File download failed | Azure storage unreachable | Retry (up to 3 times, exponential backoff) |
| Unstructured API failed | `RESUME_PARSER_URL` down | Throws error → retry (up to 3 times) |
| OpenAI API error | Rate limit, timeout | Retry |
| DB connection error | Prisma connection pool exhausted | Retry |

### Error Feedback Preservation

On failure, the error handler checks if `levelAttempt` already has a specific `errorType` in `rawData`:
```js
if (currentAttempt?.status === 'FAILED' && currentAttempt?.rawData?.errorType) {
  // Preserve existing specific feedback — do NOT overwrite with generic error
  console.log(`[SOURCING] Preserving existing feedback: "${currentAttempt.summaryFeedback}"`);
}
```
This ensures that when a `UnrecoverableError` bubbles up to the top-level catch, the specific feedback written earlier (e.g., "Duplicate candidate") is not overwritten with a generic error message.

---

## 7. AI Scoring System

The AI produces multiple scoring dimensions. The primary score used for ranking is `jobFitScore` (0–100 overall fit).

### Score Components (from `job_fit_scores`)

| Field | Weight (Technical) | Weight (Non-Technical) | Description |
|-------|--------------------|------------------------|-------------|
| `skills_relevance` | 40% | 30% | Technical skills match against job requirements |
| `experience_relevance` | 35% | 40% | Work history alignment |
| `education_relevance` | 15% | 15% | Degree and certification match |
| `achievements_impact` | 10% | 15% | Quantifiable results and impact |
| `career_progression` | — | — | Upward trajectory and growth |
| `work_stability` | — | — | Job tenure patterns |
| `cultural_fit` | — | — | Values and team alignment |
| `overall_score` | composite | composite | Weighted composite |

### Automatic Score Caps

| Situation | Maximum Score |
|-----------|---------------|
| Fundamental role mismatch (e.g., QA → React Developer) | **35 / 100** |
| Missing 80%+ of critical skills | **45 / 100** |
| No direct role experience | **55 / 100** |
| Wrong industry + wrong role | **40 / 100** |

### Top-Level Score Fields Stored on `JobUser`

| `JobUser` Field | Source | Description |
|-----------------|--------|-------------|
| `jobFitScore` | `resumeData.jobFitScore` OR `job_fit_scores.overall_score` | Primary fit score (0–100), stored as INTEGER |
| `jobFitReason` | `resumeData.jobFitReason` | Text explanation of score |
| `riskStatus` | `resumeData.riskStatus` | `UNKNOWN` / `LOW` / `MEDIUM` / `HIGH` |

The full `resumeData` JSON is stored in `JobUser.resume` (JSONB field) for front-end rendering.

### `riskStatus` Values

| Value | Meaning |
|-------|---------|
| `UNKNOWN` | Not enough data to assess risk |
| `LOW` | Stable career, consistent experience, no red flags |
| `MEDIUM` | Some gaps or minor inconsistencies, warrants review |
| `HIGH` | Unexplained gaps, frequent job changes, role mismatch, or red flags |

---

## 8. Data Models

### `JobUser` (Candidate) — Key Sourcing Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | Int | Primary key |
| `firstName` | String? | Parsed from resume (`personal_info.name.split(' ')[0]`) |
| `lastName` | String? | Parsed from resume (remaining parts of name) |
| `name` | String? | Full name from `personal_info.name` |
| `email` | String | Extracted from resume by AI (validated unique per job) |
| `phone` | String? | `personal_info.phone` (with AI-normalized country code) |
| `skills` | Json | `JSON.stringify(resumeData.skills)` — array of `{ name, proficiency_level, years_of_experience, is_direct_match, is_transferable }` |
| `education` | Json | `JSON.stringify(resumeData.education)` — array of education objects |
| `experience` | Float? | `career_summary.total_work_experience_years` |
| `currentCompany` | String? | `experiences[0].company` |
| `currentPosition` | String? | `experiences[0].position` |
| `jobFitScore` | Int? | Overall AI fit score 0–100 |
| `jobFitReason` | String? | AI explanation of score |
| `riskStatus` | String | `UNKNOWN` / `LOW` / `MEDIUM` / `HIGH` |
| `resume` | Json | Full `resumeData` object (all 186 Zod schema fields) |
| `stageStatus` | String | `PROCESSING` (during upload) → updated implicitly after workflow |

### `Attachment`

| Field | Type | Description |
|-------|------|-------------|
| `id` | Int | Primary key |
| `attachmentPath` | String | Azure blob path (filename in container) |
| `attachmentName` | String | Original filename from upload |
| `attachmentSize` | Int | File size in bytes |
| `attachmentType` | String | `RESUME` |
| `checksum` | String | MD5/SHA checksum — used for duplicate detection |
| `jobUserId` | Int | FK → `JobUser.id` |
| `organizationId` | Int | FK → `Organizations.id` |

### `AnalysisQueue`

| Field | Type | Description |
|-------|------|-------------|
| `id` | Int | Primary key |
| `status` | String | `PENDING` → `PROCESSING` → `COMPLETED` / `FAILED` |
| `type` | String | `RESUME_ANALYSIS` |
| `attachmentId` | Int | FK → `Attachment.id` |
| `candidateId` | Int | FK → `JobUser.id` |
| `jobId` | Int | FK → `Jobs.id` |
| `organizationId` | Int | FK → `Organizations.id` |
| `bullJobId` | String? | BullMQ job ID (set after enqueue) |
| `completedAt` | DateTime? | Set when status → `COMPLETED` |
| `error` | String? | Set when status → `FAILED` |

### `LevelAttempt` — Sourcing Specific Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | Int | Primary key |
| `levelProgressId` | Int | FK → `LevelProgress.id` |
| `status` | String | `IN_PROGRESS` → `COMPLETED` / `FAILED` |
| `startedAt` | DateTime | Set on creation (INIT step) |
| `completedAt` | DateTime? | Set on completion or failure |
| `rawData` | Json | `{ attachmentId, jobId, candidateId, queueId }` |
| `processedData` | Json? | Full `resumeData` object after AI analysis |
| `attemptScore` | Float? | `jobFitScore` from AI (0–100) |
| `queueId` | Int? | AnalysisQueue ID for cross-reference |
| `summaryFeedback` | String? | Human-readable status for candidate/recruiter |

---

## 9. API Routes Reference

### Authenticated Routes (`routers/candidates/routes.js`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/jobs/:jobId/candidates/resume` | ✅ JWT + Org | Direct multipart resume upload |
| `POST` | `/jobs/:jobId/candidates/resume/presign` | ✅ JWT + Org + Credit | Step 1 of SAS flow — get Azure write URL |
| `POST` | `/jobs/:jobId/candidates/resume/confirm` | ✅ JWT + Org | Step 3 of SAS flow — confirm upload + enqueue |
| `GET` | `/jobs/:jobId/candidates/resume/status/:processingId` | ✅ JWT + Org | Poll `AnalysisQueue` status |

### Public Routes (`routers/public/routes.js`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/jobs/:jobId/candidates/resume` | ❌ None | Candidate self-apply with optional questionnaire |
| `GET` | `/jobs/:jobId/candidates/resume/presign` | ❌ None | Public presign for large file upload |
| `POST` | `/jobs/:jobId/candidates/resume/confirm` | ❌ None | Public confirm after browser-direct upload |

### Response Examples

**202 Accepted (upload initiated):**
```json
{
  "message": "Resume uploaded and processing started with progress tracking",
  "processingId": 123,
  "status": "PROCESSING",
  "candidateId": 456
}
```

**409 Conflict (duplicate resume):**
```json
{
  "error": "Resume already processed",
  "message": "This resume has already been processed for this job.",
  "candidateId": 456
}
```

**503 Service Unavailable (queue unhealthy):**
```json
{
  "error": "SERVICE_TEMPORARILY_UNAVAILABLE",
  "message": "Resume processing service is currently unavailable. Please try again in a few moments.",
  "retryAfter": 30
}
```

**429 Too Many Requests (no credits):**
```json
{
  "error": "Insufficient credits",
  "code": "SOURCING_CREDITS_INSUFFICIENT",
  "details": {
    "serviceType": "SOURCING",
    "availableCredits": 0,
    "requiredCredits": 1,
    "shortfall": 1
  }
}
```

---

## 10. AI Prompt System (`sourcingPrompt.js`)

The prompt is generated by `getSourcingPrompt(jobDetails, language)` and has several major sections:

### Persona
> *"Act as a RUTHLESSLY ACCURATE and STRICT recruiter who meticulously evaluates every aspect of a candidate's resume against job requirements."*

### Critical First Check — Role Mismatch Detection
Before any detailed analysis, the AI checks for fundamental role mismatches (e.g., QA Engineer for a React Developer position). If detected, the max score is capped at **35/100**.

### 9-Step Systematic Analysis

| Step | Focus |
|------|-------|
| 1 | Critical skills assessment — MUST-HAVE vs NICE-TO-HAVE |
| 2 | Work history analysis — role mismatch red flags, experience relevance scoring |
| 3 | Education qualifications assessment |
| 4 | Achievements and quantifiable metrics |
| 5 | Career progression and depth-breadth analysis |
| 6 | Project work and portfolio evaluation |
| 7 | Cultural fitment and involvement |
| 8 | Keywords and professional presentation |
| 9 | Overall fitment scoring (composite) |

### Scoring Methodology

Two formulas, applied based on role type:

**Technical Roles:**
```
Overall = (Technical Skills × 0.40) + (Relevant Experience × 0.35) + (Technical Education × 0.15) + (Technical Achievements × 0.10)
```

**Non-Technical Roles:**
```
Overall = (Core Skills × 0.30) + (Relevant Experience × 0.40) + (Education × 0.15) + (Achievements × 0.15)
```

### Phone Number Normalization
The AI is instructed to apply intelligent country code normalization based on the candidate's address/location. If country cannot be determined, it defaults to `+1`.

### Critical Instructions Section
If `jobDetails.criticalInstructions` is set, the prompt includes a dedicated `critical_instructions_evaluation` section. The AI evaluates each requirement as `is_met`, flags mandatory failures as `disqualifying_factors`, and returns an `overall_compliance_score`.

### Language Support
All descriptive output (summaries, assessments, reasons) is generated in `jobDetails.jobLanguage`. Technical terms (React.js, API, etc.) and JSON keys always remain in English.

---

## 11. Zod Schema — `candidateSchema`

The `candidateSchema` (`sourcingReportSchemaOptimized.js`) is the structured output specification passed to OpenAI. All fields have defaults to prevent validation errors.

### Top-Level Sections

| Section | Fields | Description |
|---------|--------|-------------|
| `personal_info` | 9 fields | name, email, phone, address, country, linkedin_url, github_url, portfolio_url, summary |
| `experiences` | Array (7 fields each) | company, position, start_date, end_date, summary, highlights, relevance_to_job |
| `career_summary` | 6 fields | total_work_experience_years, employment_gap_months, has_unexplained_gaps, job_changes_last_5_years, industry_changes, industries_worked_in |
| `education` | Array (6 fields each) | institution, area, study_type, start_date, end_date, relevance_to_role |
| `skills` | Array (5 fields each) | name, proficiency_level (Beginner/Intermediate/Advanced/Expert), years_of_experience, is_direct_match, is_transferable |
| `certificates` | Array (4 fields each) | name, authority, start_date, relevance_to_job |
| `achievements` | Array (3 fields each) | title, description, is_quantifiable |
| `projects` | Array (4 fields each) | title, description, relevance_to_job, is_personal_project |
| `languages` | Array (2 fields each) | name, level |
| `interests` | Array (2 fields each) | name, cultural_alignment |
| `resume_quality` | 5 fields | layout_quality, grammar_errors, is_tailored_to_job, quantified_impact_present, length_appropriateness |
| `job_fit_scores` | 10 fields | skills_relevance, experience_relevance, education_relevance, achievements_impact, career_progression, work_stability, cultural_fit, overall_score, strengths, weaknesses |
| `critical_instructions_evaluation` | 6 fields | has_critical_instructions, overall_compliance_score, requirements_evaluated[], mandatory_requirements_met, disqualifying_factors[], compliance_notes |
| `jobFitScore` | Number | Primary score 0–100 |
| `jobFitReason` | String | Text explanation of score |
| `riskStatus` | Enum | `UNKNOWN` / `LOW` / `MEDIUM` / `HIGH` |
| `isValidResumeDocument` | Boolean | Whether document is a valid resume |
| `personality_traits` | 13 fields | RIASEC (6 booleans) + intelligence indicators (4 booleans) + personality_type, work_style, cultural_fit_notes |

---

## 12. Credit Management

### Credit Check Flow

```
1. HTTP request arrives
   └─ plugins/checkSourcingCredit.js OR CreditManagementService.checkCreditAvailability()
   └─ Returns 429 if credits < 1.0

2. Inside workflow (INIT step)
   └─ handleCreditManagement(organizationId, 'SOURCING', jobId, candidateId, prisma)
   └─ Deducts 1 sourcing credit and returns creditTransactionId

3. On DUPLICATE_CANDIDATE error
   └─ refundCredits(organizationId, 'SOURCING', creditTransactionId, reason, jobId, prisma)
   └─ Credit is refunded (user should not pay for duplicates)

4. On INVALID_DOCUMENT or MISSING_EMAIL
   └─ refundCredits(organizationId, 'SOURCING', creditTransactionId, reason, jobId, prisma)
   └─ Credit is refunded (no value was delivered — the file was not a valid resume)
```

### Why Failures Get Refunded

Credits are refunded when no value is delivered to the organization:
- **DUPLICATE_CANDIDATE:** The candidate already exists — no new profile was created
- **INVALID_DOCUMENT:** The uploaded file was not a resume (e.g., invoice, contract, blank PDF)
- **MISSING_EMAIL:** The resume contained no email address — candidate cannot be contacted

Only fully processed resumes (regardless of `jobFitScore`) consume credits permanently.

---

## 13. Configuration & Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `RESUME_PARSER_URL` | ✅ | Unstructured API endpoint (e.g., `http://unstructured:8000/general/v0/general`) |
| `UNSTRUCTURED_API_KEY` | Optional | API key for Unstructured cloud — not needed for self-hosted |
| `AZURE_STORAGE_CONNECTION_STRING` | ✅ | Azure Blob Storage connection (org containers created per orgId) |
| `REDIS_URL` / `REDIS_HOST` + `REDIS_PORT` | ✅ | Redis connection for BullMQ queues + SSE pubsub |
| `OPENAI_API_KEY` | ✅ | OpenAI API key for `generateAiResponseObject()` |
| `DATABASE_URL` | ✅ | Prisma PostgreSQL connection string |
| `HMAC_SECRET` | ⚠️ Production | HMAC secret for presign/confirm upload token binding. Must be ≥32 characters. Falls back to a hardcoded default if unset — **set this in production**. Generate with: `openssl rand -hex 32` |

---

## 14. Key Differences from Other Systems

| Aspect | Sourcing | Screening | Assessment | Interview |
|--------|----------|-----------|------------|-----------|
| **Trigger** | Resume file upload | Auto-progression or manual API call | Manual or auto-progression | Human schedules via calendar |
| **Processing type** | File → Text → AI analysis | AI phone call (ElevenLabs) + transcription + OpenAI | External platform (Codex) + webhook | Recording (Recall.ai) + transcription + OpenAI |
| **Auto-advance** | **Always** (unconditional) | Based on `autoPassScore` threshold | Based on `autoPassScore` threshold | Based on `autoPassScore` threshold |
| **Credit refund** | Yes, for duplicates + invalid docs + missing email | No | No | No |
| **Unrecoverable errors** | INVALID_DOCUMENT, MISSING_EMAIL, DUPLICATE | INVALID_TRANSCRIPT | N/A (external scoring) | INSUFFICIENT_TRANSCRIPT |
| **External dependency** | Unstructured API (file parsing) | ElevenLabs (call), OpenAI (analysis) | Codex (assessment platform + webhook) | Recall.ai (bot + transcript), OpenAI |
| **Async webhook** | ❌ No webhook | ❌ No webhook | ✅ Codex CANDIDATE_SUBMITTED | ✅ Recall.ai transcript_ready |
| **Stage gating** | None — all candidates pass | Score threshold | Score threshold | Score threshold |
| **Data stored on JobUser** | Full profile (name, email, skills, scores, resume JSON) | Screening notes, call recording URL | Assessment score from Codex | Interview feedback, transcript |

---
