import type { DatabaseTransaction } from "@/lib/prisma";

import { isUuid } from "@/lib/page-filters";

export function competitionTeacherIds(form: FormData) {
  const selected = form.getAll("teacherIds").map(String).map((id) => id.trim()).filter(Boolean);
  const legacy = String(form.get("responsibleTeacherId") ?? "").trim();
  return [...new Set(selected.length || form.has("teacherSelection") ? selected : legacy ? [legacy] : [])];
}

export async function validateCompetitionTeachers(tx: DatabaseTransaction, ids: string[], preserved: string[] = []) {
  if (ids.some((id) => !isUuid(id))) throw new Error("Treinador inválido.");
  if (!ids.length) return;
  const valid = await tx.staffMember.count({
    where: {
      id: { in: ids },
      OR: [
        { isActive: true, type: { in: ["teacher", "professor"] } },
        { id: { in: preserved } },
      ],
    },
  });
  if (valid !== ids.length) throw new Error("Selecione apenas treinadores ativos ou já vinculados à competição.");
}
