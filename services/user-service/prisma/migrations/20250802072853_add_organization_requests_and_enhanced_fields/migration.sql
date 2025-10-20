-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "address" TEXT,
ADD COLUMN     "annualRevenue" DECIMAL(65,30),
ADD COLUMN     "businessHours" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "businessType" TEXT,
ADD COLUMN     "city" TEXT,
ADD COLUMN     "country" TEXT,
ADD COLUMN     "customFields" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "email" TEXT,
ADD COLUMN     "employeeCount" INTEGER,
ADD COLUMN     "establishedYear" INTEGER,
ADD COLUMN     "industry" TEXT,
ADD COLUMN     "maxProjects" INTEGER NOT NULL DEFAULT 50,
ADD COLUMN     "maxTeams" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN     "maxUsers" INTEGER NOT NULL DEFAULT 100,
ADD COLUMN     "parentOrgId" TEXT,
ADD COLUMN     "phoneNumber" TEXT,
ADD COLUMN     "postalCode" TEXT,
ADD COLUMN     "sizeCategory" TEXT,
ADD COLUMN     "state" TEXT,
ADD COLUMN     "subsidiaries" TEXT[],
ADD COLUMN     "taxId" TEXT,
ADD COLUMN     "timezone" TEXT DEFAULT 'UTC',
ADD COLUMN     "website" TEXT;

-- CreateTable
CREATE TABLE "organization_requests" (
    "id" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "organizationData" JSONB NOT NULL,
    "businessType" TEXT NOT NULL,
    "requestType" TEXT NOT NULL DEFAULT 'new',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewerId" TEXT,
    "reviewNotes" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "documents" TEXT[],
    "verificationData" JSONB NOT NULL DEFAULT '{}',
    "businessJustification" TEXT NOT NULL,
    "expectedUsers" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organization_requests_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_parentOrgId_fkey" FOREIGN KEY ("parentOrgId") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_requests" ADD CONSTRAINT "organization_requests_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "user_profiles"("userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_requests" ADD CONSTRAINT "organization_requests_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "user_profiles"("userId") ON DELETE SET NULL ON UPDATE CASCADE;
