import type { Prisma } from "@prisma/client";

import type { SessionUser } from "@/lib/auth";
import { findStaffMemberForUser } from "@/lib/attendance";

export async function scopedCompetitionWhere(user: SessionUser): Promise<Prisma.CompetitionWhereInput> {
  if (user.role !== "PROFESSOR" && user.role !== "ASSISTENTE") return {};
  const staff = await findStaffMemberForUser(user);
  if (!staff) return { id: { in: [] } };
  return {
    OR: [
      { responsibleTeacherId: staff.id },
      { teachers: { some: { staffMemberId: staff.id } } },
      { assistants: { some: { staffMemberId: staff.id } } },
    ],
  };
}
