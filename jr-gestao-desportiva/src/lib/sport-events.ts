import type { DatabaseTransaction } from "@/lib/prisma";

export async function eligibleSportEvents(tx: DatabaseTransaction, athleteId: string) {
  const links = await tx.athleteClass.findMany({ where: { athleteId, isActive: true, trainingClass: { isActive: true } }, select: { trainingClass: { select: { modalityId: true } } } });
  return tx.sportEvent.findMany({ where: { isActive: true, modalityId: { in: [...new Set(links.map((link) => link.trainingClass.modalityId))] } }, include: { modality: true }, orderBy: [{ modality: { name: "asc" } }, { name: "asc" }] });
}

export async function replaceAthleteSportEvents(tx: DatabaseTransaction, athleteId: string, ids: string[]) {
  const selected = [...new Set(ids)];
  const allowed = new Set((await eligibleSportEvents(tx, athleteId)).map((event) => event.id));
  if (selected.some((id) => !allowed.has(id))) throw new Error("invalid-sport-event");
  await tx.athleteSportEvent.deleteMany({ where: { athleteId } });
  if (selected.length) await tx.athleteSportEvent.createMany({ data: selected.map((sportEventId) => ({ athleteId, sportEventId })) });
}
