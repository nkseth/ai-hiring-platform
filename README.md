# HireFlow: AI hiring platform

An end-to-end AI recruiting platform: resume sourcing and job-fit scoring, **voice screening calls run by ElevenLabs agents**, AI interview reports from meeting recordings, coding/MCQ assessments, and auto-progression of candidates between stages. Built for production: queue-backed workers, credit billing, RBAC, audit logs and observability.

```
 Job ──► Sourcing ──► Screening call ──► Assessment ──► Interview ──► Decision
          │              │                  │              │
   resume parsing   ElevenLabs voice   webhook scoring  Recall.ai bot joins the
   + LLM job-fit    agent + webhook    + auto-advance   meeting; transcript →
   score, skill     → transcript →                      LLM report (Zod schema)
   matching         LLM report
```

## AI pieces worth reading

| Area | Where | What it does |
|---|---|---|
| Structured LLM calls | `backend/services/ai/aiService.js` | Vercel AI SDK `generateObject` over OpenRouter with Zod schemas, so every report is typed |
| Resume sourcing | `backend/services/sourcing/` | File extraction → LLM profile extraction → deterministic `computeJobFitScore`, `markSkillMatches`, `deriveCareerMetrics` (unit tested) |
| Voice screening | `backend/services/screening/`, `backend/services/elevenlabs/` | Builds per-job ElevenLabs agent configs and questions, places calls, normalises webhook transcripts, validates call scenarios, refunds credits exactly once on failed calls |
| Interview intelligence | `backend/services/interview/` | Recall.ai meeting bot, Google/Azure transcripts, prompt + report schema for interview scoring |
| Auto-progression | `backend/services/autoProgression/` | Moves candidates between stages based on scores and calendar availability |
| Workers | `backend/scripts/runWorker.js`, `backend/services/queue/` | BullMQ queues per stage (resume, screening, assessment, interview-transcript, call-initiation, bulk, analytics), with health monitoring |

## Stack

- **Backend:** Node.js, Fastify, Prisma + Postgres, BullMQ + Redis, Vercel AI SDK, ElevenLabs, Recall.ai, Stripe/Razorpay, Sentry, S3
- **Frontend:** Next.js (App Router), TypeScript, shadcn/ui, TanStack Table
- **Ops:** Docker Compose, nginx + Certbot, Makefile deploys

## Run locally

```bash
# backend
cd backend && cp .env.example .env   # fill in DB, Redis, OpenRouter, ElevenLabs keys
pnpm install && pnpm dev             # API on :3000 with Swagger UI
pnpm workers                         # all queue workers
pnpm test                            # node --test unit tests

# frontend
cd ../frontend && pnpm install && pnpm dev
```

Detailed design docs for screening, interviews, assessments and auto-progression are in `backend/mainDocs/`.

> Portfolio copy of a production system I built. Names, domains, keys and customer data have been removed.
