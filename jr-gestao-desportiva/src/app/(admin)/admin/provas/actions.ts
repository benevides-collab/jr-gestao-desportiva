"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { canManageCompetitions } from "@/lib/permissions";
import { getPrisma } from "@/lib/prisma";
import { replaceAthleteSportEvents } from "@/lib/sport-events";

async function manager() {
  const user = await getCurrentUser();
  if (!user || !canManageCompetitions(user.role)) redirect("/acesso-negado");
}

export async function saveSportEvent(form: FormData) {
  await manager();
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const modalityId = String(form.get("modalityId") ?? "");
  if (!name) redirect("/admin/provas?erro=campos");
  try {
    if (id) await getPrisma().sportEvent.update({ where: { id }, data: { name, isActive: form.get("isActive") === "on" } });
    else {
      await getPrisma().modality.findUniqueOrThrow({ where: { id: modalityId } });
      await getPrisma().sportEvent.create({ data: { name, modalityId } });
    }
  } catch (error) {
    if (typeof error === "object" && error && "code" in error && error.code === "P2002") redirect("/admin/provas?erro=duplicada");
    throw error;
  }
  redirect("/admin/provas");
}

export async function saveAthleteSportEvents(form: FormData) {
  await manager();
  const athleteId = String(form.get("athleteId") ?? "");
  try {
    await getPrisma().$transaction((tx) => replaceAthleteSportEvents(tx, athleteId, form.getAll("sportEventId").map(String)));
  } catch (error) {
    if (error instanceof Error && error.message === "invalid-sport-event") redirect(`/admin/atletas/${athleteId}?aba=competicoes&erro=prova-invalida`);
    throw error;
  }
  redirect(`/admin/atletas/${athleteId}?aba=competicoes`);
}
