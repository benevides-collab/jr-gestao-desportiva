CREATE TYPE "AthleteEducationStatus" AS ENUM ('not_informed', 'studying', 'not_studying', 'graduated', 'working');
ALTER TABLE "athletes" ADD COLUMN "educationStatus" "AthleteEducationStatus" NOT NULL DEFAULT 'not_informed';
