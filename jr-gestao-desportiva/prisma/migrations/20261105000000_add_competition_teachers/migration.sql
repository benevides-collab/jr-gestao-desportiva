CREATE TABLE "competition_teachers" (
    "id" UUID NOT NULL,
    "competitionId" UUID NOT NULL,
    "staffMemberId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "competition_teachers_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "competition_teachers_competitionId_staffMemberId_key" ON "competition_teachers"("competitionId", "staffMemberId");
CREATE INDEX "competition_teachers_staffMemberId_idx" ON "competition_teachers"("staffMemberId");

ALTER TABLE "competition_teachers" ADD CONSTRAINT "competition_teachers_competitionId_fkey" FOREIGN KEY ("competitionId") REFERENCES "competitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "competition_teachers" ADD CONSTRAINT "competition_teachers_staffMemberId_fkey" FOREIGN KEY ("staffMemberId") REFERENCES "staff_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "competition_teachers" ("id", "competitionId", "staffMemberId")
SELECT gen_random_uuid(), "id", "responsibleTeacherId"
FROM "competitions"
WHERE "responsibleTeacherId" IS NOT NULL;
