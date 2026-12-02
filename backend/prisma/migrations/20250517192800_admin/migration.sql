-- CreateTable
CREATE TABLE "job_industry" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "job_industry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "max_education" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "max_education_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "job_industry_name_key" ON "job_industry"("name");

-- CreateIndex
CREATE UNIQUE INDEX "max_education_name_key" ON "max_education"("name");
