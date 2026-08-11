-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "requestedRole" "Role" NOT NULL DEFAULT 'SALES',
ADD COLUMN     "status" "UserStatus" NOT NULL DEFAULT 'APPROVED';

-- CreateIndex
CREATE INDEX "User_status_idx" ON "User"("status");
