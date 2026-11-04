import type { SessionUser } from "@/lib/auth";
import {
  canManageRetroactiveAttendance,
  canManageAttendance,
} from "@/lib/permissions";
import { getPrisma } from "@/lib/prisma";

export { attendanceStatusLabel, attendanceStatusOptions } from "@/lib/attendance-status";

export function todayInputValue() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

export function parseAttendanceDate(value: string | null | undefined) {
  const normalized = value?.trim() || todayInputValue();
  return new Date(`${normalized}T00:00:00.000Z`);
}

export function toDateInputValue(value: Date | string | null | undefined) {
  if (!value) {
    return todayInputValue();
  }

  return new Date(value).toISOString().slice(0, 10);
}

export function isToday(date: Date) {
  return toDateInputValue(date) === todayInputValue();
}

export async function findStaffMemberForUser(user: SessionUser) {
  const account = await getPrisma().user.findFirst({
    where: { email: user.email, isActive: true },
    select: { staffMemberId: true, staffMember: true },
  });
  if (account?.staffMemberId) {
    return account.staffMember?.isActive ? account.staffMember : null;
  }

  return getPrisma().staffMember.findFirst({
    where: {
      email: user.email,
      isActive: true,
    },
  });
}

export async function canAccessTrainingClass(
  user: SessionUser,
  trainingClassId: string
) {
  if (canManageRetroactiveAttendance(user.role)) {
    return true;
  }

  if (!canManageAttendance(user.role)) {
    return false;
  }

  const staff = await findStaffMemberForUser(user);
  if (!staff) {
    return false;
  }

  const trainingClass = await getPrisma().trainingClass.findFirst({
    where: {
      id: trainingClassId,
      OR: [
        { teacherId: staff.id },
        { assistantId: staff.id },
        { teachers: { some: { staffMemberId: staff.id } } },
        { assistants: { some: { staffMemberId: staff.id } } },
      ],
    },
    select: { id: true },
  });

  return Boolean(trainingClass);
}

export async function scopedTrainingClassWhere(user: SessionUser) {
  if (canManageRetroactiveAttendance(user.role) || user.role === "CONSULTA") {
    return {};
  }

  const staff = await findStaffMemberForUser(user);
  if (!staff) {
    return { id: { in: [] as string[] } };
  }

  return {
    OR: [
      { teacherId: staff.id },
      { assistantId: staff.id },
      { teachers: { some: { staffMemberId: staff.id } } },
      { assistants: { some: { staffMemberId: staff.id } } },
    ],
  };
}
