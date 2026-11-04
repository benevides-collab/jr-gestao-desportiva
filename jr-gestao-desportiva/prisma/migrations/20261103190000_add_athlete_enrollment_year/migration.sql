ALTER TABLE "athletes" ADD COLUMN "enrollmentYear" INTEGER;

UPDATE "athletes"
SET "enrollmentYear" = EXTRACT(YEAR FROM "joinedAt")::INTEGER
WHERE "joinedAt" IS NOT NULL;
