-- CreateTable
CREATE TABLE "recallWebhookData" (
    "id" SERIAL NOT NULL,
    "data" JSONB NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "recallWebhookData_id_key" ON "recallWebhookData"("id");
