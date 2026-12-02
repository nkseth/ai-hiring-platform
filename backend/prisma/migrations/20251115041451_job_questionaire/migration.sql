/*
  Warnings:

  - You are about to drop the column `question_id` on the `candidate_questionnaire_responses` table. All the data in the column will be lost.
  - You are about to drop the `job_questionnaires` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[questionnaire_id,candidate_id,job_id]` on the table `candidate_questionnaire_responses` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `questionnaire_id` to the `candidate_questionnaire_responses` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "candidate_questionnaire_responses" DROP CONSTRAINT "candidate_questionnaire_responses_question_id_fkey";

-- DropForeignKey
ALTER TABLE "job_questionnaires" DROP CONSTRAINT "job_questionnaires_job_id_fkey";

-- DropIndex
DROP INDEX "candidate_questionnaire_responses_question_id_candidate_id_key";

-- DropIndex
DROP INDEX "candidate_questionnaire_responses_question_id_idx";

-- AlterTable
ALTER TABLE "candidate_questionnaire_responses" DROP COLUMN "question_id",
ADD COLUMN     "questionnaire_id" INTEGER NOT NULL;

-- DropTable
DROP TABLE "job_questionnaires";

-- CreateTable
CREATE TABLE "questionnaires" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "question" TEXT NOT NULL,
    "question_type" "QuestionTypeEnum" NOT NULL,
    "options" JSONB,
    "expected_answer" TEXT,
    "weightage" INTEGER NOT NULL DEFAULT 1,
    "category" VARCHAR(100),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "questionnaires_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_questionnaire_links" (
    "id" SERIAL NOT NULL,
    "job_id" INTEGER NOT NULL,
    "questionnaire_id" INTEGER NOT NULL,
    "is_required" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "linked_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "linked_by" INTEGER NOT NULL,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "job_questionnaire_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "questionnaires_organization_id_is_active_idx" ON "questionnaires"("organization_id", "is_active");

-- CreateIndex
CREATE INDEX "questionnaires_category_idx" ON "questionnaires"("category");

-- CreateIndex
CREATE INDEX "questionnaires_created_by_idx" ON "questionnaires"("created_by");

-- CreateIndex
CREATE INDEX "job_questionnaire_links_job_id_is_active_idx" ON "job_questionnaire_links"("job_id", "is_active");

-- CreateIndex
CREATE INDEX "job_questionnaire_links_questionnaire_id_idx" ON "job_questionnaire_links"("questionnaire_id");

-- CreateIndex
CREATE INDEX "job_questionnaire_links_job_id_order_idx" ON "job_questionnaire_links"("job_id", "order");

-- CreateIndex
CREATE UNIQUE INDEX "job_questionnaire_links_job_id_questionnaire_id_key" ON "job_questionnaire_links"("job_id", "questionnaire_id");

-- CreateIndex
CREATE INDEX "candidate_questionnaire_responses_questionnaire_id_idx" ON "candidate_questionnaire_responses"("questionnaire_id");

-- CreateIndex
CREATE UNIQUE INDEX "candidate_questionnaire_responses_questionnaire_id_candidat_key" ON "candidate_questionnaire_responses"("questionnaire_id", "candidate_id", "job_id");

-- AddForeignKey
ALTER TABLE "questionnaires" ADD CONSTRAINT "questionnaires_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questionnaires" ADD CONSTRAINT "questionnaires_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_questionnaire_links" ADD CONSTRAINT "job_questionnaire_links_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_questionnaire_links" ADD CONSTRAINT "job_questionnaire_links_questionnaire_id_fkey" FOREIGN KEY ("questionnaire_id") REFERENCES "questionnaires"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_questionnaire_links" ADD CONSTRAINT "job_questionnaire_links_linked_by_fkey" FOREIGN KEY ("linked_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidate_questionnaire_responses" ADD CONSTRAINT "candidate_questionnaire_responses_questionnaire_id_fkey" FOREIGN KEY ("questionnaire_id") REFERENCES "questionnaires"("id") ON DELETE CASCADE ON UPDATE CASCADE;
