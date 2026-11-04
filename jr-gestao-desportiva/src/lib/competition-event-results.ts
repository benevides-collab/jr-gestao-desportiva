import type { SessionUser } from "@/lib/auth";
import { findStaffMemberForUser } from "@/lib/attendance";
import { getPrisma } from "@/lib/prisma";

export async function loadCompetitionEventResults(user: SessionUser, athleteId = "", sportEventId = "") {
  const restricted = user.role === "PROFESSOR" || user.role === "ASSISTENTE";
  const staff = restricted ? await findStaffMemberForUser(user) : null;
  return getPrisma().competitionEventResult.findMany({
    where: {
      ...(sportEventId ? { sportEventId } : {}),
      competitionAthlete: {
        ...(athleteId ? { athleteId } : {}),
        ...(restricted ? { competition: { OR: [{ responsibleTeacherId: staff?.id ?? "00000000-0000-4000-8000-000000000000" }, { assistants: { some: { staffMemberId: staff?.id ?? "00000000-0000-4000-8000-000000000000" } } }] } } : {}),
      },
    },
    include: { sportEvent: { include: { modality: true } }, competitionAthlete: { include: { athlete: { select: { id: true, fullName: true } }, competition: true } } },
    orderBy: [{ competitionAthlete: { competition: { startsAt: "desc" } } }, { createdAt: "desc" }],
  });
}
