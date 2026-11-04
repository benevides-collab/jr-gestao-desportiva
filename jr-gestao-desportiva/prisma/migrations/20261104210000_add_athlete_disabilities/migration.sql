CREATE TYPE "AthleteDisability" AS ENUM ('di', 'tea', 'sd', 'physical');
ALTER TABLE "athletes" ADD COLUMN "disabilities" "AthleteDisability"[] NOT NULL DEFAULT ARRAY[]::"AthleteDisability"[];
