/*
  Warnings:

  - A unique constraint covering the columns `[name,organizationId]` on the table `teams` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "teams_name_organizationId_key" ON "teams"("name", "organizationId");
