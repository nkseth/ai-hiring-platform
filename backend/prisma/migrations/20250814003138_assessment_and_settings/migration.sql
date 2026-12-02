-- CreateTable
CREATE TABLE "assessments" (
    "id" SERIAL NOT NULL,
    "assessment_id" INTEGER NOT NULL,
    "assessment_name" VARCHAR(255) NOT NULL,
    "min_percentage" SMALLINT NOT NULL,
    "duration" VARCHAR(10) NOT NULL,
    "start_time" TIMESTAMPTZ,
    "end_time" TIMESTAMPTZ,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by" INTEGER NOT NULL,
    "assessment_status" SMALLINT NOT NULL,
    "is_proctored" BOOLEAN NOT NULL DEFAULT false,
    "assessment_type" SMALLINT NOT NULL,
    "show_result" BOOLEAN NOT NULL DEFAULT true,
    "is_flexi_end" BOOLEAN NOT NULL DEFAULT true,
    "assessment_url" TEXT,
    "question_count" SMALLINT NOT NULL,
    "instructions" TEXT,
    "allowed_languages" JSONB,
    "organization_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "assessments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "candidate_assessment_results" (
    "id" SERIAL NOT NULL,
    "candidate_id" INTEGER NOT NULL,
    "assessment_id" INTEGER NOT NULL,
    "job_id" INTEGER NOT NULL,
    "score" DECIMAL(65,30),
    "percentage" DECIMAL(65,30),
    "status" VARCHAR(50) NOT NULL,
    "started_at" TIMESTAMPTZ,
    "completed_at" TIMESTAMPTZ,
    "time_spent_seconds" INTEGER,
    "is_passed" BOOLEAN,
    "raw_result" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "candidate_assessment_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "quote" TEXT NOT NULL,
    "quotedBy" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "assessments_assessment_id_key" ON "assessments"("assessment_id");

-- CreateIndex
CREATE INDEX "assessments_organization_id_idx" ON "assessments"("organization_id");

-- CreateIndex
CREATE INDEX "assessments_created_by_idx" ON "assessments"("created_by");

-- CreateIndex
CREATE INDEX "assessments_is_active_idx" ON "assessments"("is_active");

-- CreateIndex
CREATE INDEX "assessments_assessment_status_idx" ON "assessments"("assessment_status");

-- CreateIndex
CREATE INDEX "assessments_start_time_end_time_idx" ON "assessments"("start_time", "end_time");

-- CreateIndex
CREATE INDEX "candidate_assessment_results_candidate_id_idx" ON "candidate_assessment_results"("candidate_id");

-- CreateIndex
CREATE INDEX "candidate_assessment_results_assessment_id_idx" ON "candidate_assessment_results"("assessment_id");

-- CreateIndex
CREATE INDEX "candidate_assessment_results_job_id_idx" ON "candidate_assessment_results"("job_id");

-- CreateIndex
CREATE INDEX "candidate_assessment_results_status_idx" ON "candidate_assessment_results"("status");

-- CreateIndex
CREATE INDEX "candidate_assessment_results_is_passed_idx" ON "candidate_assessment_results"("is_passed");

-- CreateIndex
CREATE UNIQUE INDEX "candidate_assessment_results_candidate_id_assessment_id_job_key" ON "candidate_assessment_results"("candidate_id", "assessment_id", "job_id");

-- CreateIndex
CREATE UNIQUE INDEX "settings_quotedBy_key" ON "settings"("quotedBy");

-- CreateIndex
CREATE INDEX "jobs_assessment_id_idx" ON "jobs"("assessment_id");

-- CreateIndex
CREATE INDEX "jobs_org_hiring_flow_id_idx" ON "jobs"("org_hiring_flow_id");

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_assessment_id_fkey" FOREIGN KEY ("assessment_id") REFERENCES "assessments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidate_assessment_results" ADD CONSTRAINT "candidate_assessment_results_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "job_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidate_assessment_results" ADD CONSTRAINT "candidate_assessment_results_assessment_id_fkey" FOREIGN KEY ("assessment_id") REFERENCES "assessments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
