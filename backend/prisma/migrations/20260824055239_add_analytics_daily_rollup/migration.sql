-- CreateIndex
CREATE INDEX "level_attempts_updated_at_idx" ON "level_attempts"("updated_at");

-- CreateTable
CREATE TABLE "analytics_daily_stage_stats" (
    "id" SERIAL NOT NULL,
    "date" DATE NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "job_id" INTEGER NOT NULL,
    "stage_type" "HiringStageType" NOT NULL,
    "status" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "analytics_daily_stage_stats_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "analytics_daily_stage_stats_date_organization_id_job_id_s_key" ON "analytics_daily_stage_stats"("date", "organization_id", "job_id", "stage_type", "status");

-- CreateIndex
CREATE INDEX "analytics_daily_stage_stats_organization_id_date_idx" ON "analytics_daily_stage_stats"("organization_id", "date");

-- CreateIndex
CREATE INDEX "analytics_daily_stage_stats_job_id_date_idx" ON "analytics_daily_stage_stats"("job_id", "date");
