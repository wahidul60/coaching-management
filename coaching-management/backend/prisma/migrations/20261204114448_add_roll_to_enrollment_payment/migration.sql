-- AlterTable
ALTER TABLE "enrollments" ADD COLUMN     "roll" VARCHAR(50);
ALTER TABLE "payments" ADD COLUMN     "roll" VARCHAR(50);

-- Backfill roll in enrollments from students
UPDATE "enrollments" E
SET "roll" = S."roll"
FROM "students" S
WHERE E."student_id" = S."id";

-- Backfill roll in payments from enrollments
UPDATE "payments" P
SET "roll" = E."roll"
FROM "enrollments" E
WHERE P."enrollment_id" = E."id";

-- AlterTable NOT NULL
ALTER TABLE "enrollments" ALTER COLUMN "roll" SET NOT NULL;
ALTER TABLE "payments" ALTER COLUMN "roll" SET NOT NULL;

-- CreateIndex
CREATE INDEX "enrollments_roll_idx" ON "enrollments"("roll");

-- CreateIndex
CREATE INDEX "payments_roll_idx" ON "payments"("roll");

