# Calendar Integration System Documentation

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Architecture Diagram](#2-architecture-diagram)
3. [OAuth Authentication System](#3-oauth-authentication-system)
4. [Google Calendar Integration](#4-google-calendar-integration)
5. [Microsoft/Azure Calendar Integration](#5-microsoftazure-calendar-integration)
6. [Manual Interview Integration](#6-manual-interview-integration)
7. [Calendar Event Lifecycle](#7-calendar-event-lifecycle)
8. [Bot (Recall.ai) Lifecycle](#8-bot-recallai-lifecycle)
9. [Token Refresh Mechanisms](#9-token-refresh-mechanisms)
10. [Email Notification System](#10-email-notification-system)
11. [Webhook Processing](#11-webhook-processing)
12. [Metadata Architecture](#12-metadata-architecture)
13. [Provider Feature Comparison](#13-provider-feature-comparison)

---

## 1. System Overview

The Calendar Integration System manages interview scheduling across three providers:

| Provider | Calendar API | Meeting Platform | Token Management |
|----------|-------------|------------------|-----------------|
| **Google** | Google Calendar API v3 | Google Meet | OAuth2 via `googleapis` with auto-refresh |
| **Microsoft** | Microsoft Graph API v1.0 | Microsoft Teams | Manual OAuth2 with pre-expiry refresh |
| **Manual** | None | User-provided link | N/A |

### Key Files

```
routers/interview/
├── routes.js                          # Main routes: list, reschedule, cancel, webhook
├── google-interview.js                # POST /create/google, GET /available-dates/google
├── azure-interview.js                 # POST /create/microsoft, GET /available-dates/azure
├── manual-interview.js                # POST /create/manual, GET /available-dates/manual
└── management/
    ├── google-management.js           # PUT /google-interviews/:id/reschedule|cancel
    ├── microsoft-management.js        # PUT /microsoft-interviews/:id/reschedule|cancel
    └── manual-management.js           # PUT /manual-interviews/:id/reschedule|cancel

services/interview/
├── recallBotService.js                # Recall.ai bot CRUD
├── googleInterview/
│   ├── calendarService.js             # Google Calendar client + event CRUD
│   ├── validation.js                  # Time/email validation
│   ├── database.js                    # DB record creation
│   └── metadataBuilder.js             # Metadata construction
└── azureInterview/
    ├── tokenService.js                # Azure token refresh
    ├── calendarService.js             # MS Graph API calls
    ├── validation.js                  # Time/email validation
    ├── database.js                    # DB record creation
    └── metadataBuilder.js             # Metadata construction

routers/integrations/
├── azure-integration.js               # Azure OAuth initiate + callback (472 lines)
├── google-integration.js              # Google OAuth initiate + callback + disconnect (378 lines)
├── microsoft-integration.js           # Empty file (vestigial)

plugins/
└── checkOauth.js                      # OAuth provider check + token refresh decorator (Google + Azure)

services/communication/emails/
└── interview-emails.js                # Reschedule email templates
```

---

## 2. Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CLIENT (Frontend)                           │
│  1. User initiates OAuth → popup opens /oauth/{provider}/initiate  │
│  2. User schedules interview → POST /interview/create/{provider}   │
│  3. User reschedules/cancels → PUT /interview/management/...       │
└────────────────────┬────────────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────────────┐
│                     FASTIFY SERVER                                  │
│                                                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐  │
│  │ checkOauth   │  │ authenticate │  │ checkOrganizationMember  │  │
│  │ (plugin)     │  │ (plugin)     │  │ (plugin)                 │  │
│  └──────┬───────┘  └──────────────┘  └──────────────────────────┘  │
│         │                                                           │
│  ┌──────▼───────────────────────────────────────────────────────┐   │
│  │                    ROUTER LAYER                               │   │
│  │  routes.js → google-interview.js / azure-interview.js         │   │
│  │              management/google|microsoft|manual-management.js │   │
│  └──────┬───────────────────────────────────────────────────────┘   │
│         │                                                           │
│  ┌──────▼───────────────────────────────────────────────────────┐   │
│  │                   SERVICE LAYER                               │   │
│  │                                                               │   │
│  │  ┌─────────────┐  ┌──────────────┐  ┌──────────────────┐    │   │
│  │  │ calendarSvc  │  │ tokenService │  │ recallBotService │    │   │
│  │  │ (Google/     │  │ (Azure only) │  │ (Recall.ai API)  │    │   │
│  │  │  Azure)      │  │              │  │                  │    │   │
│  │  └──────┬───────┘  └──────┬───────┘  └──────┬───────────┘    │   │
│  │         │                 │                  │                │   │
│  └─────────┼─────────────────┼──────────────────┼────────────────┘   │
│            │                 │                  │                    │
└────────────┼─────────────────┼──────────────────┼────────────────────┘
             │                 │                  │
    ┌────────▼──────┐  ┌──────▼────────┐  ┌──────▼───────────┐
    │ Google Cal    │  │ MS Graph API  │  │ Recall.ai API    │
    │ API v3        │  │ v1.0          │  │ (Bot management) │
    │               │  │               │  │                  │
    │ Events CRUD   │  │ Events CRUD   │  │ Create/Delete    │
    │ Meet links    │  │ Teams meetings│  │ bot per meeting  │
    └───────────────┘  └───────────────┘  └──────────────────┘
```

---

## 3. OAuth Authentication System

### 3.1 Google OAuth Flow

**Files:** `routers/integrations/google-integration.js`, `plugins/checkOauth.js`

```
User clicks "Connect Google"
    │
    ▼
GET /oauth/google/initiate?token={JWT}
    │ → Verify JWT
    │ → Check no existing account (mutual exclusivity)
    │ → Generate opaque state token: crypto.randomBytes(32).toString('hex')
    │ → Store state in Redis: oauth:state:{token} → {userId} (10-min TTL)
    │ → Build Google OAuth2 URL with scopes + state token
    │ → Redirect to accounts.google.com
    │
    ▼
User grants permissions on Google
    │
    ▼
GET /oauth/google/callback?code={code}&state={opaqueToken}
    │ → Look up state from Redis (getdel — one-time use)
    │ → Validate state exists and hasn't expired
    │ → Exchange code for tokens (access_token, refresh_token)
    │ → Fetch Google profile via userinfo endpoint
    │ → Upsert OauthAccount record in DB
    │ → Return XSS-safe HTML page (escapeHtml/escapeJs on all user data)
    │ → postMessage to opener with FRONTEND_ORIGIN (not wildcard)
    │
    ▼
Frontend receives postMessage (origin-validated) → closes popup
```

**Scopes Requested:**
- `https://www.googleapis.com/auth/calendar`
- `https://www.googleapis.com/auth/calendar.events`
- `https://www.googleapis.com/auth/userinfo.profile`
- `https://www.googleapis.com/auth/userinfo.email`

**Token Storage (OauthAccount table):**
```
{
  provider: "google",
  accessToken: "ya29...",
  refreshToken: "1//...",
  expiryDate: 1234567890,
  providerEmail: "user@gmail.com",
  providerAccountId: "google-user-id",
  metadata: { ... }
}
```

### 3.2 Azure/Microsoft OAuth Flow

**File:** `routers/integrations/azure-integration.js`

```
User clicks "Connect Microsoft"
    │
    ▼
GET /oauth/azure/initiate?token={JWT}
    │ → Verify JWT
    │ → Check no existing account (mutual exclusivity)
    │ → Generate opaque state token: crypto.randomBytes(32).toString('hex')
    │ → Store state in Redis: oauth:state:{token} → {userId} (10-min TTL)
    │ → Build Azure authorize URL with ${tenantId} (env var or "common")
    │ → Redirect to login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize
    │
    ▼
User grants permissions on Microsoft
    │
    ▼
GET /oauth/azure/callback?code={code}&state={opaqueToken}
    │ → Look up state from Redis (getdel — one-time use)
    │ → Validate state exists and hasn't expired
    │ → Exchange code for tokens via /${tenantId}/oauth2/v2.0/token
    │ → Fetch profile via MS Graph /me endpoint
    │ → Complex email detection (mail, userPrincipalName, proxyAddresses)
    │ → Determine account type (personal vs work/school)
    │ → Upsert OauthAccount record
    │ → Return XSS-safe HTML page (escapeHtml/escapeJs on all user data)
    │ → postMessage to opener with FRONTEND_ORIGIN (not wildcard)
    │
    ▼
Frontend receives postMessage (origin-validated) → closes popup
```

**Scopes Requested:**
```
Calendars.ReadWrite
OnlineMeetings.ReadWrite
User.Read
offline_access
https://graph.microsoft.com/Calendars.ReadWrite   ← DUPLICATE (see Bug #20)
https://graph.microsoft.com/OnlineMeetings.ReadWrite  ← DUPLICATE
```

### 3.3 checkOauth Plugin

**File:** `plugins/checkOauth.js` (~140 lines)

Decorates Fastify with `checkOAuthProvider(provider)` which:
1. Looks up `OauthAccount` for the current user + provider
2. Checks if access token is expired (`tokenExpiresAt <= now`)
3. If expired and provider is `google` → refreshes using `googleapis` OAuth2 client
4. If expired and provider is `azure` or `microsoft` → refreshes using `refreshAzureAccessToken()` from `tokenService.js`
5. **Re-fetches account from DB** after any refresh to ensure `request.oauthAccount` has fresh tokens
6. Attaches `request.oauthProvider`, `request.oauthToken`, `request.oauthRefreshToken`, and `request.oauthAccount` to the request

> ✅ **Previously Critical (Fixed):** The plugin now supports both Google and Azure token refresh. After refresh, `account` is re-read from DB so downstream handlers always receive current tokens.

---

## 4. Google Calendar Integration

### 4.1 Calendar Client Creation

**File:** `services/interview/googleInterview/calendarService.js` (236 lines)

```javascript
// Creates OAuth2 client with auto-refresh
function createGoogleCalendarClient(oauthAccount) {
  const oauth2Client = new google.auth.OAuth2(
    GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI
  );
  oauth2Client.setCredentials({
    access_token: oauthAccount.accessToken,
    refresh_token: oauthAccount.refreshToken,
    expiry_date: oauthAccount.expiryDate
  });

  // AUTO-REFRESH HANDLER — persists new tokens to DB
  oauth2Client.on("tokens", async (tokens) => {
    await prisma.oauthAccount.update({
      where: { id: oauthAccount.id },
      data: {
        accessToken: tokens.access_token,
        ...(tokens.refresh_token && { refreshToken: tokens.refresh_token }),
        expiryDate: tokens.expiry_date,
      }
    });
  });

  return google.calendar({ version: "v3", auth: oauth2Client });
}
```

All calendar operations are wrapped in `executeCalendarOperation()` with a **30-second timeout** via `Promise.race()`.

### 4.2 Event CRUD

| Operation | Method | Notes |
|-----------|--------|-------|
| `createCalendarEvent()` | `calendar.events.insert` | Includes attendees, Meet conferencing, reminders |
| `updateCalendarEvent()` | `calendar.events.patch` | Updates time, attendees, reminders |
| `getCalendarEvent()` | `calendar.events.get` | Fetches single event by ID |
| `extractMeetLink()` | Parses response | Extracts from `hangoutLink` or `entryPoints` |

### 4.3 Interview Creation Flow

**File:** `routers/interview/google-interview.js` (503 lines)

```
POST /interview/create/google
    │
    ├─ Validate timing (startTime, endTime, duration 15-480 min)
    ├─ Validate emails (max 10, basic '@' check)
    ├─ Fetch job, candidate, organization data
    ├─ Create OAuth2 client with auto-refresh
    │
    ├─ Create or update Google Calendar event
    │   ├─ If existingCalendarEventId → patch existing event
    │   └─ Else → insert new event with Meet conferencing
    │
    ├─ Extract Meet link from response
    ├─ Build metadata (metadataBuilder.js)
    ├─ Create DB records (database.js):
    │   ├─ levelAttempt (status: SCHEDULED)
    │   └─ CandidateInterview (with metadata, meetLink, etc.)
    │
    ├─ Send response to client
    │
    └─ Async (setImmediate):
        ├─ Create Recall.ai bot
        ├─ Update DB with bot details
        └─ Send invitation emails
```

### 4.4 Available Dates

**Endpoint:** `GET /interview/available-dates/google`

Fetches Google Calendar events within a date range and returns busy/available blocks. Used by the frontend calendar picker.

---

## 5. Microsoft/Azure Calendar Integration

### 5.1 Token Management

**File:** `services/interview/azureInterview/tokenService.js` (156 lines)

```javascript
// In-memory lock map to prevent concurrent token refresh race conditions.
// Key: `azure_refresh_${userId}`, Value: Promise of the in-flight refresh.
const refreshLocks = new Map();

// Pre-expiry refresh (5 minutes before expiry) with race condition protection
async function getFreshAzureAccessToken(prisma, userId) {
  const azureAccount = await prisma.oauthAccount.findFirst({
    where: { userId, provider: 'azure' },
  });

  const now = new Date();
  const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60 * 1000);

  if (!azureAccount.tokenExpiresAt || azureAccount.tokenExpiresAt <= fiveMinutesFromNow) {
    const lockKey = `azure_refresh_${userId}`;

    // If another request is already refreshing, wait for it
    if (refreshLocks.has(lockKey)) {
      await refreshLocks.get(lockKey);
      // Re-read from DB — the other request already updated the token
      const updated = await prisma.oauthAccount.findFirst({
        where: { userId, provider: 'azure' },
      });
      return updated.accessToken;
    }

    // Set lock — concurrent callers will await this same Promise
    const refreshPromise = refreshAzureAccessToken(prisma, azureAccount)
      .finally(() => refreshLocks.delete(lockKey));

    refreshLocks.set(lockKey, refreshPromise);
    return await refreshPromise;
  }

  return azureAccount.accessToken;
}

// Token refresh via POST to Microsoft identity platform
async function refreshAzureAccessToken(prisma, oauthAccount) {
  const tenantId = process.env.AZURE_TENANT_ID || "common";
  const response = await fetch(
    `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,
    { method: "POST", body: new URLSearchParams({
        client_id: process.env.AZURE_CLIENT_ID,
        client_secret: process.env.AZURE_CLIENT_SECRET,
        refresh_token: oauthAccount.refreshToken,
        grant_type: "refresh_token",
        scope: "openid profile email offline_access User.Read Calendars.ReadWrite OnlineMeetings.ReadWrite"
      })
    }
  );
  // Persist new tokens to DB...
}
```

> ✅ **Race condition fix:** The `refreshLocks` Map ensures that concurrent requests for the same user share a single refresh Promise. The first caller creates the Promise and stores it; subsequent callers `await` the existing Promise. The lock auto-clears via `.finally()`.

### 5.2 Calendar Service

**File:** `services/interview/azureInterview/calendarService.js` (374 lines)

| Operation | MS Graph Endpoint | Notes |
|-----------|-------------------|-------|
| `createOutlookCalendarEvent()` | `POST /me/events` | Creates Outlook event with Teams link |
| `createTeamsMeeting()` | `POST /me/onlineMeetings` | Creates standalone Teams meeting |
| `updateAzureCalendarEvent()` | `PATCH /me/events/{id}` | Updates existing event |
| `updateAzureCalendarEventName()` | `PATCH /me/events/{id}` | Updates subject only |
| `getAzureCalendarEvents()` | `GET /me/events?$filter=...` | Lists events with OData filter |

**Key Pattern — `createMeetingWithRetry()`:**
```
1. Try createOutlookCalendarEvent (Teams-enabled)
   ├─ Success → return event
   └─ Auth error (401/403)?
       ├─ Refresh token
       └─ Retry once
           ├─ Success → return event
           └─ Still failing?
               └─ Fallback: createTeamsMeeting + createOutlookCalendarEvent(no Teams)
```

### 5.3 Interview Creation Flow

**File:** `routers/interview/azure-interview.js` (532 lines)

```
POST /interview/create/microsoft
    │
    ├─ Get fresh Azure access token (with pre-expiry refresh)
    ├─ Extract and validate params
    ├─ Validate timing and emails
    ├─ Fetch job, candidate, organization data
    │
    ├─ Create meeting with retry (createMeetingWithRetry)
    │   ├─ Create Outlook event with Teams conferencing
    │   └─ Fallback: standalone Teams meeting + plain Outlook event
    │
    ├─ Build metadata
    ├─ Create DB records
    ├─ Send response to client
    │
    └─ Async (setImmediate):
        ├─ Create Recall.ai bot
        ├─ Update DB with bot details
        └─ Send invitation emails
```

---

## 6. Manual Interview Integration

**File:** `routers/interview/manual-interview.js`

- No calendar API calls — user provides a `meetLink` directly
- Supports any meeting platform (Zoom, Google Meet, Teams, WebEx, etc.)
- Bot creation depends on URL pattern matching (supported: meet.google.com, zoom.us, teams.microsoft.com, teams.live.com)
- `GET /available-dates/manual` — fetches available interview blocks from the database (no external API)

---

## 7. Calendar Event Lifecycle

### 7.1 Create

| Provider | Action | Calendar Event Created? | Meet/Teams Link? |
|----------|--------|------------------------|-------------------|
| Google | `POST /create/google` | ✅ Yes | ✅ Auto-generated |
| Microsoft | `POST /create/microsoft` | ✅ Yes | ✅ Auto-generated |
| Manual | `POST /create/manual` | ❌ No | User-provided |

### 7.2 Reschedule

There are **two reschedule paths** — provider-specific management routes and a generic route:

#### Provider-Specific Routes (management/)

| Provider | Route | Calendar Updated? | Bot Recreated? | Emails Sent? |
|----------|-------|-------------------|----------------|-------------|
| Google | `PUT /management/google-interviews/:id/reschedule` | ✅ Yes (patches event) | ✅ Yes | ✅ Yes |
| Microsoft | `PUT /management/microsoft-interviews/:id/reschedule` | ❌ **NO** (Bug #2) | ✅ Yes | ✅ Yes |
| Manual | `PUT /management/manual-interviews/:id/reschedule` | N/A | ✅ Yes | ✅ Yes |

#### Generic Route

| Route | Calendar Updated? | Bot Recreated? | Emails Sent? |
|-------|-------------------|----------------|-------------|
| `PUT /attempt/:attemptId/reschedule` | ❌ **NO** (Bug #3) | ✅ Yes | ✅ Yes |

### 7.3 Cancel

| Provider | Route | Calendar Deleted? | Bot Deleted? | Emails Sent? |
|----------|-------|-------------------|-------------|-------------|
| Google (mgmt) | `PUT /management/google-interviews/:id/cancel` | ✅ Yes (deletes event) | ✅ Yes | ✅ Yes |
| Microsoft (mgmt) | `PUT /management/microsoft-interviews/:id/cancel` | ❌ **NO** (Bug #4) | ✅ Yes | ✅ Yes |
| Manual (mgmt) | `PUT /management/manual-interviews/:id/cancel` | N/A | ✅ Yes | ✅ Yes |
| Generic | `PUT /attempt/:attemptId/cancel` | ❌ **NO** (Bug #5) | ✅ Yes | ❌ **NO** |

---

## 8. Bot (Recall.ai) Lifecycle

**File:** `services/interview/recallBotService.js` (235 lines)

### Bot Configuration

| Setting | Value |
|---------|-------|
| Join timing | 2 minutes before `scheduledDateTime` |
| Waiting room timeout | 10 minutes |
| No-one-joined timeout | 5 minutes |
| Everyone-left timeout | 30 seconds |
| Silence detection | 15 minutes |
| Recording | Video + audio + transcription enabled |
| Chat message | Sends "This interview is being recorded..." on join |

### Bot Lifecycle

```
Interview Created
    │
    ├─ setImmediate: createInterviewBot(meetLink, config)
    │   ├─ POST to Recall.ai API
    │   ├─ Receive botId
    │   └─ Update DB: recallBotId, recallBotStatus = 'active'
    │
    ├─ Interview occurs → bot records + transcribes
    │
    ├─ Bot sends webhook → POST /interview/webhook/recall
    │   ├─ Store rawData in levelAttempt
    │   └─ Queue transcript processing job (BullMQ)
    │
    ├─ On Reschedule:
    │   ├─ deleteBot(oldBotId)
    │   └─ createInterviewBot(newMeetLink, newConfig)
    │
    └─ On Cancel:
        └─ deleteBot(botId)
```

### Supported Platforms (Bot)

Bot creation checks the `meetLink` against:
- `meet.google.com`
- `zoom.us`
- `teams.microsoft.com`
- `teams.live.com`

---

## 9. Token Refresh Mechanisms

### Google — Event-Based Auto-Refresh

```
Request comes in
    │
    ├─ checkOauth plugin: lookup OauthAccount, check expiry
    │   └─ If expired → refresh via googleapis OAuth2 client → persist to DB
    │
    ├─ calendarService: createGoogleCalendarClient()
    │   └─ oauth2Client.on("tokens") → persist refreshed tokens to DB
    │
    └─ Any API call that triggers SDK-level refresh → tokens event fires → DB updated
```

**Two-layer protection:** Plugin handles pre-request refresh; SDK handles mid-request refresh.

### Azure — Manual Pre-Expiry Refresh + Plugin Refresh

```
Request comes in
    │
    ├─ checkOauth plugin: lookup OauthAccount
    │   └─ If expired → refreshAzureAccessToken() → persist to DB
    │       └─ Re-fetch account from DB → attach fresh request.oauthAccount
    │
    ├─ azure-interview.js: getFreshAzureAccessToken(prisma, userId)
    │   ├─ Check if (expiryDate - now) > 5 minutes → return existing token
    │   ├─ Check refreshLocks Map → if in-flight, await existing Promise
    │   └─ Else → refreshAzureAccessToken() → POST to Microsoft → persist to DB
    │
    └─ calendarService: createMeetingWithRetry()
        └─ If 401/403 → refreshAzureAccessToken() → retry once
```

**Two-layer protection (matching Google):** Plugin handles pre-request refresh; route-level `getFreshAzureAccessToken()` handles pre-expiry refresh with race condition protection via in-memory `refreshLocks` Map.

---

## 10. Email Notification System

**File:** `services/communication/emails/interview-emails.js` (248 lines)

### Implemented Email Types

| Email Type | Recipient | Implemented? |
|-----------|-----------|-------------|
| Reschedule notification | Candidate | ✅ |
| Reschedule notification | Participants | ✅ |
| Initial invitation | Candidate | ❌ |
| Initial invitation | Participants | ❌ |
| Cancellation notice | Candidate | ❌ |
| Cancellation notice | Participants | ❌ |
| Reminder | Both | ❌ |
| Post-interview summary | Both | ❌ |

**Email Provider:** Azure Communication Services Email

---

## 11. Webhook Processing

**File:** `routers/interview/routes.js` (lines 570-753)

**Endpoint:** `POST /interview/webhook/recall`

```
Recall.ai sends webhook
    │
    ├─ Validate webhook secret (if RECALL_WEBHOOK_SECRET env var set)
    │
    ├─ Extract attemptId from bot metadata
    │   └─ Missing? → Return 200 (skip processing, don't trigger retries)
    │
    ├─ Extract transcriptId
    │   └─ Missing? → Store raw data as status update → Return 200
    │
    ├─ Update levelAttempt.rawData with webhook body
    │
    ├─ Fetch candidateId, jobId, organizationId from DB relations
    │
    └─ Queue interview transcript processing job (BullMQ)
        └─ addInterviewTranscriptProcessingJob({ webhookData, levelAttemptId, ... })
```

---

## 12. Metadata Architecture

Both Google and Azure metadata builders produce identical structures:

```javascript
{
  // Interview identity
  interviewType: "google" | "azure",
  platform: "Google Meet" | "Microsoft Teams",

  // Scheduling
  scheduledDateTime: "2024-01-15T10:00:00Z",
  endDateTime: "2024-01-15T11:00:00Z",
  duration: 60,
  timezone: "America/New_York",

  // Meeting
  meetLink: "https://meet.google.com/abc-defg-hij",
  calendarEventId: "google-event-id" | undefined,
  azureEventId: "outlook-event-id" | undefined,

  // Participants
  candidateName: "Jane Doe",
  candidateEmail: "jane@example.com",
  participantEmails: ["interviewer@company.com"],
  interviewerEmails: ["interviewer@company.com"],

  // Job context
  jobId: 123,
  jobTitle: "Software Engineer",

  // Recording
  recordingDetails: {
    enabled: true,
    provider: "recall.ai",
    botId: null, // Set after bot creation
    joinUrl: null,
    videoUrl: null,
  },

  // Lifecycle
  rescheduleHistory: [...],
  createdAt: "2024-01-14T08:00:00Z",

  // Availability block
  fromExistingBlock: true | false,
  existingBlockId: "block-123",
}
```

---

## 13. Provider Feature Comparison

| Feature | Google | Microsoft | Manual |
|---------|--------|-----------|--------|
| **OAuth Required** | ✅ | ✅ | ❌ |
| **Calendar Event Creation** | ✅ Auto | ✅ Auto | ❌ None |
| **Meeting Link Generation** | ✅ Auto (Meet) | ✅ Auto (Teams) | User-provided |
| **Token Auto-Refresh** | ✅ SDK + Plugin | ✅ Plugin + Route-level (with race condition lock) | N/A |
| **Calendar Update on Reschedule** | ✅ (mgmt route) | ❌ Missing | N/A |
| **Calendar Delete on Cancel** | ✅ (mgmt route) | ❌ Missing | N/A |
| **Available Dates (API)** | ✅ Google Calendar | ✅ MS Graph | ✅ DB blocks |
| **Bot Support** | ✅ | ✅ | ✅ (if supported URL) |
| **OAuth Disconnect** | ✅ | ❌ Missing | N/A |
| **Participant Email Invites** | ✅ via Calendar | ✅ via Calendar | ❌ Manual only |

---
