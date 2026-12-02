-- CreateTable
CREATE TABLE "country_language_mappings" (
    "id" SERIAL NOT NULL,
    "country_code" VARCHAR(5) NOT NULL,
    "country" VARCHAR(100) NOT NULL,
    "language_code" VARCHAR(10) NOT NULL,
    "language_name" VARCHAR(100) NOT NULL,
    "is_native" BOOLEAN NOT NULL DEFAULT false,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "priority" SMALLINT NOT NULL DEFAULT 1,
    "proficiency" VARCHAR(50),
    "percentage" SMALLINT,
    "region" VARCHAR(100),
    "dialect_variant" VARCHAR(100),
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" INTEGER,

    CONSTRAINT "country_language_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "country_language_mappings_country_code_idx" ON "country_language_mappings"("country_code");

-- CreateIndex
CREATE INDEX "country_language_mappings_language_code_idx" ON "country_language_mappings"("language_code");

-- CreateIndex
CREATE INDEX "country_language_mappings_country_code_is_primary_idx" ON "country_language_mappings"("country_code", "is_primary");

-- CreateIndex
CREATE INDEX "country_language_mappings_country_code_is_native_idx" ON "country_language_mappings"("country_code", "is_native");

-- CreateIndex
CREATE INDEX "country_language_mappings_is_active_idx" ON "country_language_mappings"("is_active");

-- CreateIndex
CREATE INDEX "country_language_mappings_priority_idx" ON "country_language_mappings"("priority");

-- CreateIndex
CREATE INDEX "country_language_mappings_proficiency_idx" ON "country_language_mappings"("proficiency");

-- CreateIndex
CREATE INDEX "country_language_mappings_region_idx" ON "country_language_mappings"("region");

-- CreateIndex
CREATE UNIQUE INDEX "country_language_mappings_country_code_language_code_key" ON "country_language_mappings"("country_code", "language_code");

-- AddForeignKey
ALTER TABLE "country_language_mappings" ADD CONSTRAINT "country_language_mappings_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
