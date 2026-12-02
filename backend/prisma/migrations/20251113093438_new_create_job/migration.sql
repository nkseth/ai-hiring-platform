/*
  Warnings:

  - A unique constraint covering the columns `[unique_id]` on the table `jobs` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "QuestionTypeEnum" AS ENUM ('SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TEXT', 'NUMBER', 'DATE', 'BOOLEAN', 'EMAIL', 'PHONE', 'URL', 'FILE');

-- AlterTable
ALTER TABLE "jobs" ADD COLUMN     "unique_id" VARCHAR(100),
ALTER COLUMN "title" DROP NOT NULL,
ALTER COLUMN "description" DROP NOT NULL,
ALTER COLUMN "location" DROP NOT NULL,
ALTER COLUMN "skills" DROP NOT NULL,
ALTER COLUMN "max_education" DROP NOT NULL,
ALTER COLUMN "joining_date" DROP NOT NULL,
ALTER COLUMN "expiry_date" DROP NOT NULL,
ALTER COLUMN "job_type" DROP NOT NULL,
ALTER COLUMN "job_category" DROP NOT NULL,
ALTER COLUMN "job_industry" DROP NOT NULL,
ALTER COLUMN "salaryMax" DROP NOT NULL,
ALTER COLUMN "salaryMin" DROP NOT NULL;

-- CreateTable
CREATE TABLE "job_questionnaires" (
    "id" SERIAL NOT NULL,
    "job_id" INTEGER NOT NULL,
    "question" TEXT NOT NULL,
    "question_type" "QuestionTypeEnum" NOT NULL,
    "options" JSONB,
    "is_required" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "expected_answer" TEXT,
    "weightage" INTEGER NOT NULL DEFAULT 1,
    "category" VARCHAR(100),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "job_questionnaires_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "candidate_questionnaire_responses" (
    "id" SERIAL NOT NULL,
    "question_id" INTEGER NOT NULL,
    "candidate_id" INTEGER NOT NULL,
    "job_id" INTEGER NOT NULL,
    "answer" TEXT NOT NULL,
    "answerMetadata" JSONB,
    "score" INTEGER DEFAULT 0,
    "is_correct" BOOLEAN,
    "responded_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "candidate_questionnaire_responses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "job_questionnaires_job_id_is_active_idx" ON "job_questionnaires"("job_id", "is_active");

-- CreateIndex
CREATE INDEX "job_questionnaires_job_id_order_idx" ON "job_questionnaires"("job_id", "order");

-- CreateIndex
CREATE INDEX "job_questionnaires_category_idx" ON "job_questionnaires"("category");

-- CreateIndex
CREATE INDEX "candidate_questionnaire_responses_job_id_candidate_id_idx" ON "candidate_questionnaire_responses"("job_id", "candidate_id");

-- CreateIndex
CREATE INDEX "candidate_questionnaire_responses_question_id_idx" ON "candidate_questionnaire_responses"("question_id");

-- CreateIndex
CREATE INDEX "candidate_questionnaire_responses_candidate_id_idx" ON "candidate_questionnaire_responses"("candidate_id");

-- CreateIndex
CREATE INDEX "candidate_questionnaire_responses_job_id_is_correct_idx" ON "candidate_questionnaire_responses"("job_id", "is_correct");

-- CreateIndex
CREATE INDEX "candidate_questionnaire_responses_job_id_score_idx" ON "candidate_questionnaire_responses"("job_id", "score");

-- CreateIndex
CREATE INDEX "candidate_questionnaire_responses_responded_at_idx" ON "candidate_questionnaire_responses"("responded_at");

-- CreateIndex
CREATE UNIQUE INDEX "candidate_questionnaire_responses_question_id_candidate_id_key" ON "candidate_questionnaire_responses"("question_id", "candidate_id");

-- CreateIndex
CREATE UNIQUE INDEX "jobs_unique_id_key" ON "jobs"("unique_id");

-- CreateIndex
CREATE INDEX "jobs_unique_id_idx" ON "jobs"("unique_id");

-- CreateIndex
CREATE INDEX "jobs_job_email_idx" ON "jobs"("job_email");

-- AddForeignKey
ALTER TABLE "job_questionnaires" ADD CONSTRAINT "job_questionnaires_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidate_questionnaire_responses" ADD CONSTRAINT "candidate_questionnaire_responses_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "job_questionnaires"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidate_questionnaire_responses" ADD CONSTRAINT "candidate_questionnaire_responses_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "job_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
