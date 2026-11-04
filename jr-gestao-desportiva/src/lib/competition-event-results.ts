import type { SessionUser } from "@/lib/auth";
import { scopedCompetitionWhere } from "@/lib/competition-scope";
import { getPrisma } from "@/lib/prisma";

export async function loadCompetitionEventResults(user: SessionUser, athleteId = "", sportEventId = "") {
  const competitionScope = await scopedCompetitionWhere(user);
  return getPrisma().competitionEventResult.findMany({
    where: {
      ...(sportEventId ? { sportEventId } : {}),
      competitionAthlete: {
        ...(athleteId ? { athleteId } : {}),
        competition: competitionScope,
      },
    },
    include: { sportEvent: { include: { modality: true } }, competitionAthlete: { include: { athlete: { select: { id: true, fullName: true } }, competition: true } } },
    orderBy: [{ competitionAthlete: { competition: { startsAt: "desc" } } }, { createdAt: "desc" }],
  });
}
