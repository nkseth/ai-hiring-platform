# DEV → STABLE-PRODUCTION Migration Reference

> **Updated:** 2026-04-01 | Branch: `stable-production` (HEAD: `ccf221d`)
> **Source:** `dev` branch cherry-picked features

---

## 1. BRANCH STATUS

| Branch | Notes |
|--------|-------|
| `stable-production` | ✅ Active production branch (replaces `stable-prod`) |
| `stable-prod` | Old baseline (`ea0e70d`) |
| `dev` | Source of remaining features to port |

---

## 2. MIGRATION STATUS

### ✅ Applied Migrations (2026 additions)

| Migration | Description |
|-----------|-------------|
| `20260208034535` | `add_bulk_actions` |

> **Note:** `EmailTemplate` (`isGlobal`, `isDefault`), `CandidateConsent`, `ConsentAuditLog`, `BulkAction`, and `AssessmentFairnessAudit` models are already in schema on `stable-production`, applied via `prisma db push` during cherry-pick commits.

---

### ❌ Pending Migrations (from `dev`)

These migrations have NOT been applied. Required for RBAC and Kanban features.

| Migration | Description | Needed For |
|-----------|-------------|------------|
| `20260212102328` | `add_refresh_tokens` | Refresh Token System |
| `20260215183806` | `billing` | BillingPlan model enhancements |
| `20260216072140` | `add_billing_plans` | BillingPlan model |
| `20260216094020` | `add_email_queue` | Email Queue DB model |
| `20260219060004` | `kanban_and_email_templates` | Kanban Board |
| `20260220110004` | `rbac_system` | RBAC — Role, UserRole models |
| `20260223082346` | `add_global_roles_support` | RBAC global roles |
| `20260223085014` | `remove_is_system_from_roles` | RBAC cleanup |
| `20260223090530` | `add_is_global_to_email_templates` | *(already in schema)* |
| `20260224071538` | `add_role_id_to_join_request` | RBAC — OrgJoinRequest.roleId |
| `20260228023003` | `add_is_default_to_email_templates` | *(already in schema)* |
| `20260228051424` | `make_kanban_section_position_nullable` | Kanban |
| `20260228052217` | `revert_position_to_not_nullable` | Kanban |
| `20260228054002` | `kanban_section_task_reorder_fix` | Kanban |

---

## 3. FEATURE STATUS

### ✅ Completed (on stable-production)

| Feature | Notes |
|---------|-------|
| **Bulk Actions** | Routes, services, BullMQ worker, all 9 action handlers |
| **Email Templates** | Model with `isGlobal`, `isDefault`, `category`; routes + admin routes |
| **Email Queue** | BullMQ-backed; `scripts/emailWorker.js`, `scripts/queue/` |
| **GDPR/Compliance** | `CandidateConsent`, `ConsentAuditLog` models; consent + fairness routes |
| **AI Fairness Audit** | `AssessmentFairnessAudit` model; `/compliance/fairness/*` routes |
| **Billing Credit Alerts** | `creditAlertService.js`; `/billing/credit-alerts` routes |
| **Billing Enhancements** | Razorpay integration, unified checkout, Stripe webhook modularization |
| **SMS Service (Twilio)** | `services/communication/twilioSmsService.js` |
| **Analytics N+1 Fix** | `services/core/candidateProgressService.js` |
| **QueryCacheService** | Redis-backed; initialized on server startup |
| **Redis Connection Manager** | `lib/redis/connectionManager.js` — single shared connection |
| **Audit Logging** | `services/core/auditService.js`, `AuditLog` model |
| **Worker Manager** | `scripts/queue/workerManager.js` — centralized BullMQ queues |
| **Admin: Queue Health** | `plugins/checkQueueHealth.js`, `/admin/queue-health` routes |
| **Admin: Email Queue** | `/admin/email-queue/*` routes |
| **Admin: Candidate Progress Repair** | `/admin/candidate-progress/repair` routes |
| **Admin: Rescheduling** | `routers/admin/reschedulingRoutes.js` |
| **Admin: Timezone** | `routers/admin/timezoneRouter.js` |
| **Email Notification Refactor** | Trigger files under `services/communication/emails/triggers/` |

---

### ❌ Remaining (not yet on stable-production)

#### 3.1 RBAC — Role-Based Access Control

**Required files from dev:**
- `plugins/checkRbac.js` — registers `fastify.requirePermission(service, action)` decorator
- `routers/rbac/routes.js`, `routers/rbac/schema.js`
- `routers/admin/rbacRoutes.js`
- `services/rbac/index.js`, `services/rbac/constants.js`

**DB models needed:**
- `Role` — id, tenantId (nullable=global), name, permissions (JsonB), isGlobal, isActive
- `UserRole` — userId, roleId, tenantId, assignedBy, unique(userId, roleId, tenantId)

**Routes to add:**
```
GET/POST             /rbac/roles
GET/PUT/DELETE       /rbac/roles/:roleId
POST                 /rbac/roles/:roleId/assign
DELETE               /rbac/roles/:roleId/users/:userId
GET                  /rbac/users/:userId/permissions
GET/POST/PUT/DELETE  /admin/rbac/*
```

**server.js additions needed:**
```js
import checkRbac from "./plugins/checkRbac.js"   // MUST register BEFORE rbac routes
import rbacRoutes from "./routers/rbac/routes.js"
import adminRbacRoutes from "./routers/admin/rbacRoutes.js"
```

**Permission services covered:** `JOBS`, `CANDIDATES`, `INTERVIEW`, `ASSESSMENT`, `SCREENING`, `SOURCING`, `HIRING`, `KANBAN`, `BILLING`, `MEMBERS`, `ANALYTICS`, `SETTINGS`, `TEMPLATES`, `EMAIL_TEMPLATES`

---

#### 3.2 Kanban Board

**Required files from dev:**
- `routers/kanban/routes.js`
- `prisma/models/kanban.prisma`

**DB models needed:**
- `KanbanSection` — orgId, title, position, deletedAt (soft-delete)
- `KanbanTask` — sectionId, title, HTML content, position, createdBy, deletedAt
- `KanbanTaskAssignee` — taskId, userId
- `KanbanTaskCompletion` — taskId, userId, isCompleted, completedAt

**Routes to add:**
```
GET/POST         /kanban/sections
PUT/DELETE       /kanban/sections/:sectionId
POST             /kanban/sections/reorder
POST             /kanban/sections/:sectionId/tasks
PUT/DELETE       /kanban/sections/:sectionId/tasks/:taskId
POST             /kanban/sections/:sectionId/tasks/reorder
POST             /kanban/sections/:sectionId/tasks/:taskId/assign
POST             /kanban/sections/:sectionId/tasks/:taskId/complete
```

> ⚠️ All routes require `requirePermission('kanban', 'read'|'write')` — RBAC must be done first.

---

#### 3.3 Refresh Token System

**Required files from dev:**
- Modify `routers/auth/routes.js` — add `POST /auth/refresh` endpoint

**DB model needed:**
- `RefreshToken` — userId, token, expiresAt, createdAt

**Migration:** `20260212102328 - add_refresh_tokens`

---

#### 3.4 BillingPlan Model

**Status:** `billingPlanId` column already exists in `Payment`, `BillingSubscription`, `BillingTransaction` — but the `BillingPlan` model itself was never created.

**Required:** Create `BillingPlan` model (versioned, with country, currency, gateway, displayOrder, status: ACTIVE|ARCHIVED). Apply migrations `20260215183806` and `20260216072140`.

---

#### 3.5 Tenant Isolation Middleware

**Required files from dev:**
- `services/core/prismaMiddleware.js`
- Modify `lib/prisma.js` — apply `prisma.$extend(createTenantExtension(getTenantId))`

**Tenant-isolated models:** `Jobs`, `JobUser`, `Interview`, `JobOffer`, `JobOfferTemplate`, `JobTask`, `JobSettings`, `Questionnaire`, `JobQuestionnaireLink`, `CandidateQuestionnaireResponse`, `OrganizationCredit`, `CreditTransaction`, `BillingSubscription`, `BillingTransaction`, `OrganizationEvent`, `OrganizationJoinRequest`, `EmailTemplate`, `Attachment`, `BulkAction`, `KanbanSection`, `AuditLog`, `NotificationLog`

> ⚠️ Risk: HIGH — auto-injects `organizationId` into all tenant-aware model queries. Test all existing query paths before enabling.

---

## 4. ENV VARS STATUS

```bash
# Razorpay ✅ already in env.config.js
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

# Twilio SMS ⚠️ confirm var name: twilioSmsService.js reads TWILIO_FROM_NUMBER, check env.config.js
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM_NUMBER=

# Workers
WORKER_CONCURRENCY=10
```

---

## 5. REMAINING DEPLOYMENT STEPS

1. **Apply pending DB migrations** — run the 14 pending migrations from `dev` in order (§2)
2. **Port RBAC system** — copy files, register `checkRbac` plugin BEFORE rbac routes in `server.js`
3. **Port Kanban board** — add `kanban.prisma`, copy routes, register in `server.js`
4. **Port Refresh Token** — add `RefreshToken` model, add `/auth/refresh` endpoint
5. **Create BillingPlan model** — resolve orphaned `billingPlanId` references in billing models
6. **Tenant Isolation** — port `prismaMiddleware.js`, test all query paths carefully
7. **Seed email templates** — run `emailTemplateSeeder.js` after DB is ready

---

## 6. RISK ASSESSMENT (Remaining Work)

| Feature | Risk | Notes |
|---------|------|-------|
| RBAC | 🟡 MEDIUM | Non-breaking if `requirePermission` is optional on existing routes |
| Kanban | 🟢 LOW | New feature, additive only |
| Refresh Tokens | 🟢 LOW | Additive only |
| BillingPlan model | 🟡 MEDIUM | Orphaned FK references need resolution |
| Tenant Isolation | 🔴 HIGH | Auto-injects orgId — test all queries carefully |
