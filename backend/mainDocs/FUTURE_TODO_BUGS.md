# Future Bug Backlog & Technical Debt

> **Created:** 23 March 2026  
> **Purpose:** Consolidated backlog of all open bugs, known limitations, and tech-debt items that are NOT blocking production but should be addressed in future sprints. Items from all system docs have been extracted here so the feature docs remain clean references.
>
> **Severity Key:** 🔴 High — 🟡 Medium — 🟢 Low

---

## Table of Contents

1. [Calendar Integration](#1-calendar-integration)
2. [Sourcing System](#2-sourcing-system)
3. [Auto-Progression System](#3-auto-progression-system)
4. [Recommended Sprint Order](#4-recommended-sprint-order)

---

## 1. Calendar Integration

> **Source files:** `routers/interview/`, `routers/integrations/`, `services/interview/googleInterview/`, `services/interview/azureInterview/`, `plugins/checkOauth.js`

---

### 🔴 HIGH

---

#### CAL-H01 — `createTeamsMeeting()` ignores `participantEmails` parameter
**File:** `services/interview/azureInterview/calendarService.js`

`createTeamsMeeting()` accepts `participantEmails` in its signature but never includes them in the MS Graph API payload. Azure/Teams meetings are created with no attendees.

**Fix:** Add `attendees` array to the MS Graph `POST /me/onlineMeetings` payload:
```js
attendees: participantEmails.map(email => ({
  upn: email,
  role: 'attendee'
}))
```

---

#### CAL-H02 — No Azure disconnect route
**File:** `routers/integrations/azure-integration.js`

Google OAuth has `DELETE /disconnect`. Azure integration has no equivalent provider-specific route. There is a generic `DELETE /disconnect/:provider` in `routes.js` which handles it functionally, but the pattern is asymmetric and the Azure-specific file should mirror Google's for consistency and discoverability.

**Fix:** Add `fastify.delete("/disconnect", ...)` to `azure-integration.js`.

---

#### CAL-H03 — Azure interview routes missing `checkOAuthProvider` middleware
**Files:** `routers/interview/azure-interview.js`, `routers/interview/google-interview.js` (`/available-dates/google`)

The Azure `/create/microsoft` route and Google `/available-dates/google` route manually fetch OAuth tokens inline instead of using the shared `fastify.checkOAuthProvider(provider)` preValidation plugin. This duplicates token management logic and means future improvements to `checkOAuth` won't benefit these routes.

**Fix:** Add `fastify.checkOAuthProvider("azure")` / `fastify.checkOAuthProvider("google")` to preValidation and remove the inline token-fetching code (lines 56–164 in `azure-interview.js`).

---

#### CAL-H04 — No Fastify JSON Schema validation on management routes
**Files:** `routers/interview/management/google-management.js`, `microsoft-management.js`

None of the management routes (reschedule, cancel) define a Fastify `schema` for request body validation. Invalid inputs (`scheduledDateTime: null`, `participantEmails: "not-an-array"`) reach the calendar API handlers and throw deep inside with confusing stack traces.

**Fix:** Add Fastify body schemas to all management route handlers:
```js
schema: {
  body: {
    type: 'object',
    properties: {
      scheduledDateTime: { type: 'string', format: 'date-time' },
      participantEmails: { type: 'array', items: { type: 'string', format: 'email' } },
      reason: { type: 'string', maxLength: 500 }
    }
  }
}
```

---

#### CAL-H05 — Emails sent via `setImmediate` — no retry on process restart
**Files:** `routers/interview/routes.js`, management route handlers

Interview reschedule and cancel emails use `setImmediate(async () => { ... })` which is fire-and-forget with no persistence. If the Node.js process restarts during the `setImmediate` window (deployment, crash), the emails are silently dropped with no retry mechanism.

**Fix:** Route all transactional emails through the existing BullMQ email queue with `attempts: 3` and exponential backoff:
```js
await emailQueue.add('reschedule-candidate', { candidateEmail, emailData }, {
  attempts: 3,
  backoff: { type: 'exponential', delay: 5000 }
});
```

---

### 🟡 MEDIUM

---

#### CAL-M01 — Azure calendar events not paginated (`$top: 50` hardcoded)
**File:** `services/interview/azureInterview/calendarService.js → getAzureCalendarEvents()`

`$top: 50` is hardcoded. For busy interviewers with >50 events in the queried window, available interview block events are silently dropped. MS Graph paginates via `@odata.nextLink`.

**Fix:**
```js
let url = `...&$top=50`;
let allEvents = [];
while (url) {
  const res = await fetch(url, { headers });
  const data = await res.json();
  allEvents.push(...(data.value || []));
  url = data['@odata.nextLink'] || null;
}
```
*(Note: The auto-progression Azure calendar service was already fixed with pagination — this item is for the interview creation service's `getAzureCalendarEvents`.)*

---

#### CAL-M02 — Cancel route has inconsistent status naming (`CANCELED` vs `CANCELLED`)
**File:** `routers/interview/routes.js`

```js
// levelAttempt gets:      status: 'CANCELED'   (American)
// candidateInterview gets: status: 'CANCELLED'  (British)
```

Any code filtering by status must know which spelling each table uses. This is a silent bug waiting to happen.

**Fix:** Standardize to one spelling (`CANCELLED`) across all models and any enum definitions.

---

#### CAL-M03 — `console.log(request.body)` PII leak in production routes
**File:** `routers/interview/management/google-management.js` (~line 22)

`console.log(request.body)` dumps the entire request body (including participant emails, candidate names, and schedule data) to stdout on every reschedule call. This is a PII leak in production logs.

**Fix:** Remove entirely or replace with `fastify.log.debug({ bodyKeys: Object.keys(request.body) }, 'Reschedule request received')`.

---

#### CAL-M04 — Missing `organization` field in reschedule emails renders "undefined Team"
**File:** `routers/interview/routes.js` (~line 275)

The generic reschedule route calls `sendRescheduleCandidateEmail()` without passing `organization`. The email template uses `${organization} Team` in the footer, which renders as `"undefined Team"` for every reschedule email.

**Fix:** Fetch `organizationName` from the job record and include `organization: organizationName` in the email data object.

---

#### CAL-M05 — `validProviders` includes unimplemented providers (github, slack)
**File:** `routers/integrations/routes.js`

```js
const validProviders = ['google', 'azure', 'github', 'slack'];
```

Querying `/status/github` returns a misleading 404 ("No github integration found") instead of "Provider not supported." This leaks implementation plans to clients.

**Fix:** `const validProviders = ['google', 'azure'];` — add providers only when they're implemented.

---

#### CAL-M06 — `availableIntegrations` endpoint reports incorrect scopes
**File:** `routers/integrations/routes.js`

```js
{ provider: 'google', scopes: ['calendar', 'drive', 'email', 'profile'] }  // 'drive' not requested
{ provider: 'azure',  scopes: ['calendar', 'files', 'email', 'teams'] }    // 'files' not requested
```

Frontend may show Drive/Files integration as available when it was never authorized.

**Fix:** Update the `scopes` arrays to reflect what each OAuth flow actually requests.

---

#### CAL-M07 — Interview webhook `/webhook/recall` missing rate limiting
**File:** `routers/interview/routes.js`

The Recall.ai webhook has signature verification but no rate limiting. A compromised webhook secret could be used to flood the endpoint, saturating the DB and BullMQ queue.

**Fix:** Add IP-based rate limiting (e.g., `@fastify/rate-limit`) scoped to the webhook endpoint.

---

#### CAL-M08 — Google `events.list` uses fragile title text search for interview blocks
**File:** `routers/interview/google-interview.js`

```js
response = await calendar.events.list({ q: "interview block", ... })
```

This full-text search is fragile — variations like "Available Interview Block" or "Team Interview" return false positives. Events intentionally named differently won't be found.

**Fix:** Use Google Calendar extended properties to tag official interview blocks, then filter by `privateProperties.type = 'interview_block'` instead of text search.

---

#### CAL-M09 — OAuth mutual exclusivity enforcement is frontend-only
**File:** `routers/integrations/google-integration.js`, `azure-integration.js`

The `existingConnections` check in the OAuth initiate routes prevents connecting a second provider. But the callback routes have no equivalent guard — a crafted POST to the callback with a valid state token will succeed regardless of other connected providers.

**Fix:** Add the mutual exclusivity check inside the callback handler (before upsert), or add a DB unique constraint on `(userId)` in the `oauthAccount` table if only one provider per user is intended.

---

#### CAL-M10 — Metadata JSON column stores full raw API response — unbounded growth
**Files:** `services/interview/googleInterview/metadataBuilder.js`, `services/interview/azureInterview/metadataBuilder.js`

Both metadata builders include `rawInterviewData` — the complete API response — in the JSON column. This grows over time with reschedule history, bot details, and API payloads, leading to column bloat on `candidateInterview` and `levelAttempt`.

**Fix:** Store only essential fields in `metadata`. Move raw API responses to a separate `auditLog` table keyed by `(entityType, entityId, eventType)`.

---

### 🟢 LOW

---

#### CAL-L01 — ~90% code duplication between Google and Azure service layers
**Files:** `googleInterview/validation.js`, `googleInterview/database.js`, `googleInterview/metadataBuilder.js` and their Azure counterparts

These paired files are nearly identical — only string constants differ (`'google'` vs `'microsoft'`, `googleEventId` vs `azureEventId`).

**Fix:** Extract shared logic to `services/interview/shared/` and pass provider-specific strings as parameters. Reduces maintenance surface from 6 files to 3.

---

#### CAL-L02 — Unused `existingData` parameter in `buildRecordMetadata()`
**Files:** `googleInterview/metadataBuilder.js`, `azureInterview/metadataBuilder.js`

The third parameter `existingData = null` is declared but never referenced inside the function body.

**Fix:** Remove the parameter from both files.

---

#### CAL-L03 — `console.error` vs `fastify.log.error` inconsistency
**File:** `routers/integrations/google-integration.js`

Google integration routes use `console.*` while Azure routes use `fastify.log.*`. In production, `console.*` bypasses Pino's structured JSON logging, making these logs invisible to log aggregation tools.

**Fix:** Standardize all routes and services to `fastify.log.*` (in routes) or a shared logger instance (in services).

---

#### CAL-L04 — `google-management.js` no null guard on missing `googleEventId`
**File:** `routers/interview/management/google-management.js`

```js
const existingEvent = await calendar.events.get({
  calendarId: "primary",
  eventId: existingInterview.metadata?.googleEventId,  // could be undefined
});
```

If `googleEventId` is absent from metadata (older interviews), this makes an API call with `eventId: undefined`. Google will return a 400 with a confusing error.

**Fix:**
```js
const googleEventId = existingInterview.metadata?.googleEventId;
if (!googleEventId) {
  return reply.status(400).send({ error: 'This interview has no linked Google Calendar event.' });
}
```

---

#### CAL-L05 — `debug console.log` statements expose date query params in logs
**File:** `routers/interview/routes.js` (~lines 32–33)

```js
console.log("scheduledDateTimeFrom:", scheduledDateTimeFrom);
console.log("scheduledDateTimeTo:", scheduledDateTimeTo);
```

Log noise in production. Remove or replace with `fastify.log.debug`.

---

#### CAL-L06 — Dynamic imports used in routes instead of static imports
**File:** `routers/interview/routes.js`

Multiple `await import(...)` calls inside route handlers. Minor performance hit on each request (module resolution overhead each call) and prevents static analysis / tree-shaking.

**Fix:** Move all imports to the top of the file as static `import` statements.

---

#### CAL-L07 — Management routes are fat controllers (650+ lines each)
**Files:** `routers/interview/management/google-management.js`, `microsoft-management.js`

Each file is 490–550 lines and performs: DB reads, calendar API calls, bot management, status updates, DB writes, and email sending — all inline in route handlers. Hard to unit test.

**Fix (Long-term refactor):** Extract business logic into service functions:
```
services/interview/googleInterview/management.js
  → rescheduleGoogleInterview(prisma, interviewId, userId, updates)
  → cancelGoogleInterview(prisma, interviewId, userId, reason)
```

---

## 2. Sourcing System

> **Source files:** `services/sourcing/sourcingInterface.js`, `services/sourcing/fileExtraction.js`, `routers/candidates/routes.js`, `routers/public/routes.js`, `plugins/checkSourcingCredit.js`

---

### 🔴 HIGH

---

#### SRC-H01 — Orphaned `JobUser` + `Attachment` records on BullMQ enqueue failure
**Files:** `routers/candidates/routes.js`, `routers/public/routes.js`

When `addResumeProcessingJob()` throws after the DB transaction commits, `AnalysisQueue` is marked `FAILED` but the `JobUser` (name: `"Processing"`, temp email) and `Attachment` records persist forever. These ghost candidates pollute analytics and candidate lists indefinitely.

**Fix (Option A):** Delete `JobUser` + `Attachment` in the enqueue catch block.  
**Fix (Option B — preferred):** Add a scheduled cleanup job:
```js
// Run every hour — clean unprocessed placeholders older than 1 hour
await prisma.jobUser.deleteMany({
  where: { firstName: 'Processing', createdAt: { lt: new Date(Date.now() - 3600000) } }
});
```

---

#### SRC-H02 — MIME type validation trusts client-declared `Content-Type` (no magic-byte check)
**Files:** `routers/candidates/routes.js` (direct multipart upload)

The direct upload route relies on the multipart `Content-Type` header, which the client controls. An attacker can upload a `.html` or `.exe` as `Content-Type: application/pdf`. The Unstructured API may crash, produce garbage, or the file is permanently stored in Azure.

**Fix:** Add magic-byte validation on the first 8 bytes of the buffer:
```js
const MAGIC_BYTES = {
  pdf:  [0x25, 0x50, 0x44, 0x46],           // %PDF
  docx: [0x50, 0x4B, 0x03, 0x04],           // PK (ZIP)
  jpg:  [0xFF, 0xD8, 0xFF],                  // JFIF/Exif
  png:  [0x89, 0x50, 0x4E, 0x47],           // .PNG
};
```

---

### 🟡 MEDIUM

---

#### SRC-M01 — Presign/confirm checksum is metadata-based, not content-based — dedup broken for presign flow
**File:** `routers/candidates/routes.js` (~confirm handler)

```js
const checksum = crypto.createHash('md5').update(`${blobName}:${fileSize}`).digest('hex');
```

This checksum is derived from the random blob name + size, **not the actual file bytes**. Uploading the same resume twice via the presign flow produces different checksums (different blob names), so duplicate detection never fires for the 2-step flow.

**Fix:** Either compute a content hash by downloading the blob after upload (`getFileAccessUrl` + hash), or use Azure Blob Storage's stored `Content-MD5` metadata header.

---

#### SRC-M02 — Credit check → deduct is not atomic (TOCTOU race condition)
**Files:** `plugins/checkSourcingCredit.js`, `services/sourcing/sourcingInterface.js`

Credits are checked (read) in the HTTP handler, but not deducted (written) until the async BullMQ job runs seconds later. Under concurrency, 10 simultaneous uploads can all pass a `remainingCredits: 1` check and each deduct 1 credit, resulting in a −9 balance.

**Fix:** Use atomic credit reservation (Prisma `SELECT...FOR UPDATE` / Redis `INCR` lock) in the HTTP handler before returning 202. Confirm consumption inside the worker. Revert on failure.

---

#### SRC-M03 — No rate limiting on public resume upload endpoints
**File:** `routers/public/routes.js`

The public upload, presign, and confirm endpoints have no IP-based rate limiting. An attacker can create thousands of processing candidates, consuming Azure storage and org credits.

**Fix:** Apply `@fastify/rate-limit` to public routes — e.g., 5 upload requests per IP per minute.

---

### 🟢 LOW

---

#### SRC-L01 — `SUPPORTED_FILE_TYPES` config in `SourcingConfig` is never enforced
**File:** `services/sourcing/sourcingInterface.js`

```js
SUPPORTED_FILE_TYPES: ['.pdf', '.doc', '.docx', '.txt']
```

This config is never checked anywhere — neither in upload routes nor in the workflow. It's dead code that implies validation that doesn't exist.

**Fix:** Either enforce it in `extractFileContent()` and upload routes, or remove it to avoid confusion.

---

## 3. Auto-Progression System

> **Source files:** `services/autoProgression/`, `services/core/candidateProgressService.js`, `services/autoProgression/interview/creator.js`

---

### 🟡 MEDIUM

---

#### AUTO-M01 — Calendar API update runs outside Prisma transaction (design trade-off)
**File:** `services/autoProgression/interview/creator.js`

`createGoogleInterview` and `createAzureInterview` run inside a Prisma `$transaction`, but the Google/Azure calendar API calls (`updateGoogleCalendarEvent`, `updateAzureCalendarEvent`) are **external HTTP requests** that cannot be rolled back. If the calendar event is updated but a subsequent `candidateInterview.create()` fails, the calendar event shows "Scheduled" with no matching DB record.

**Fix options:**
1. Move the calendar event update to **after** the transaction commits — restructure the flow so DB records are created first, then the calendar event is updated as a final step.
2. Add a reconciliation/cleanup job that scans for calendar events in "Scheduled" state with no matching `CandidateInterview` record and resets them.

---

### 🟢 LOW

---

#### AUTO-L01 — Brittle string-matching error classification in stage handlers
**Files:** `services/autoProgression/screening.js`, `services/autoProgression/assessment.js`, `services/autoProgression/interview.js`

Error classification in the catch blocks uses `error.message.includes('...')`, which breaks if third-party libraries change their error message format.

**Fix (Long-term):** Define typed error classes:
```js
export class CalendarConnectionError extends Error { constructor(msg) { super(msg); this.name = 'CalendarConnectionError'; } }
export class SlotBookedError extends Error { ... }
```
Classify in `catch` with `instanceof` checks instead of string matching.

---

#### AUTO-L02 — `checkAndTriggerAutoProgression` fallback `jobId`/`orgId` lookup uses stale snapshot
**File:** `services/core/candidateProgressService.js`

The function navigates `candidateProgress → jobUser → job` to resolve `jobId` and `organizationId` as a fallback. In practice this fallback path is never hit because `advanceToNextStageWithAutoProgression` always passes both values directly. Low real-world risk, but the dead code path is misleading.

**Fix:** Either pass `jobId`/`orgId` as required params (remove the fallback lookup) or add an explicit error throw on the fallback path with a comment explaining when it would fire.

---

#### AUTO-L03 — `autoPassScore` threshold boundary semantics undocumented
**File:** `services/core/candidateProgressService.js`

The check is `stageScore < thresholdScore` — a score **equal to** the threshold passes (effectively `≥ threshold`). The behavior is correct and intentional but is nowhere explicitly documented in the code, making future devs question it.

**Fix:** Add a JSDoc comment on the threshold check:
```js
// Threshold is inclusive — stageScore must be >= autoPassScore to proceed
if (stageScore < nextStageSettings.autoPassScore) { ... }
```

---

## 4. Recommended Sprint Order

### Sprint 1 — Security & Data Integrity (ship ASAP)
| # | Item | System |
|---|------|--------|
| 1 | CAL-M03 — `console.log(request.body)` PII leak | Calendar |
| 2 | SRC-H02 — Magic-byte MIME validation | Sourcing |
| 3 | CAL-H03 — Azure routes missing `checkOAuthProvider` | Calendar |
| 4 | CAL-M04 — "undefined Team" in reschedule emails | Calendar |
| 5 | CAL-M02 — Standardize CANCELED/CANCELLED spelling | Calendar |

### Sprint 2 — Reliability & Feature Gaps
| # | Item | System |
|---|------|--------|
| 1 | CAL-H01 — Teams meeting has no attendees | Calendar |
| 2 | CAL-H02 — Add Azure disconnect route | Calendar |
| 3 | CAL-M01 — Azure calendar pagination | Calendar |
| 4 | SRC-H01 — Orphaned JobUser cleanup job | Sourcing |
| 5 | SRC-M02 — Atomic credit reservation | Sourcing |
| 6 | AUTO-M01 — Calendar update outside transaction | Auto-Progression |
| 7 | CAL-H05 — Emails via Bull queue (not setImmediate) | Calendar |

### Sprint 3 — Quality & Scale
| # | Item | System |
|---|------|--------|
| 1 | CAL-H04 — Fastify schema validation on management routes | Calendar |
| 2 | CAL-M05, M06 — Fix validProviders + availableIntegrations scopes | Calendar |
| 3 | CAL-M07 — Rate limit webhook endpoint | Calendar |
| 4 | SRC-M03 — Rate limit public resume endpoints | Sourcing |
| 5 | SRC-M01 — Content-based checksums for presign flow | Sourcing |
| 6 | CAL-M08 — Replace text search with extended properties for interview blocks | Calendar |

### Backlog (Low / Tech Debt)
| Item | System |
|------|--------|
| CAL-L01 — Deduplicate Google/Azure service layers | Calendar |
| CAL-L07 — Refactor fat management route controllers | Calendar |
| CAL-M09 — DB unique constraint for OAuth mutual exclusivity | Calendar |
| CAL-M10 — Metadata column bloat (move raw data to audit log) | Calendar |
| CAL-L02 to L06 — Minor code quality items | Calendar |
| SRC-L01 — Enforce or remove SUPPORTED_FILE_TYPES config | Sourcing |
| AUTO-L01 — Typed error classes (replace string matching) | Auto-Progression |
| AUTO-L02 — Remove or clarify fallback jobId lookup | Auto-Progression |
| AUTO-L03 — Document autoPassScore threshold semantics | Auto-Progression |

---

*Compiled from: `AUTO_PROGRESSION_DOCUMENTATION.md`, `SOURCING_SYSTEM_DOCUMENTATION.md`, `CALENDAR_INTEGRATION_DOCUMENTATION.md`, `CALENDAR_INTEGRATION_CODE_REVIEW.md`, `CALENDAR_INTEGRATION_PRODUCTION_READINESS.md`*  
*Last updated: 23 March 2026*
