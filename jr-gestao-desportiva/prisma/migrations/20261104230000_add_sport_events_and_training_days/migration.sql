-- AlterTable
ALTER TABLE "class_schedules" ADD COLUMN     "period" TEXT;

-- AlterTable
ALTER TABLE "athlete_classes" ADD COLUMN     "weekdays" INTEGER[] DEFAULT ARRAY[]::INTEGER[];

-- CreateTable
CREATE TABLE "sport_events" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "modalityId" UUID NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sport_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "athlete_sport_events" (
    "id" UUID NOT NULL,
    "athleteId" UUID NOT NULL,
    "sportEventId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "athlete_sport_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "competition_event_results" (
    "id" UUID NOT NULL,
    "competitionAthleteId" UUID NOT NULL,
    "sportEventId" UUID NOT NULL,
    "result" TEXT,
    "placement" TEXT,
    "medal" "CompetitionMedal" NOT NULL DEFAULT 'none',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "competition_event_results_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sport_events_modalityId_idx" ON "sport_events"("modalityId");

-- CreateIndex
CREATE UNIQUE INDEX "sport_events_modalityId_name_key" ON "sport_events"("modalityId", "name");

-- CreateIndex
CREATE INDEX "athlete_sport_events_sportEventId_idx" ON "athlete_sport_events"("sportEventId");

-- CreateIndex
CREATE UNIQUE INDEX "athlete_sport_events_athleteId_sportEventId_key" ON "athlete_sport_events"("athleteId", "sportEventId");

-- CreateIndex
CREATE INDEX "competition_event_results_sportEventId_idx" ON "competition_event_results"("sportEventId");

-- CreateIndex
CREATE UNIQUE INDEX "competition_event_results_competitionAthleteId_sportEventId_key" ON "competition_event_results"("competitionAthleteId", "sportEventId");

-- AddForeignKey
ALTER TABLE "sport_events" ADD CONSTRAINT "sport_events_modalityId_fkey" FOREIGN KEY ("modalityId") REFERENCES "modalities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_sport_events" ADD CONSTRAINT "athlete_sport_events_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_sport_events" ADD CONSTRAINT "athlete_sport_events_sportEventId_fkey" FOREIGN KEY ("sportEventId") REFERENCES "sport_events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competition_event_results" ADD CONSTRAINT "competition_event_results_competitionAthleteId_fkey" FOREIGN KEY ("competitionAthleteId") REFERENCES "competition_athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competition_event_results" ADD CONSTRAINT "competition_event_results_sportEventId_fkey" FOREIGN KEY ("sportEventId") REFERENCES "sport_events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
