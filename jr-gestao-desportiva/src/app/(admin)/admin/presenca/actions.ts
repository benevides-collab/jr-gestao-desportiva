"use server";

import type { AttendanceStatus } from "@prisma/client";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth";
import {
  attendanceStatusOptions,
  canAccessTrainingClass,
  isToday,
  parseAttendanceDate,
} from "@/lib/attendance";
import {
  canManageAttendance,
  canManageRetroactiveAttendance,
} from "@/lib/permissions";
import { getPrisma } from "@/lib/prisma";

function text(formData: FormData, key: string) {
  const value = String(formData.get(key) ?? "").trim();
  return value.length > 0 ? value : null;
}

function statusValue(value: FormDataEntryValue | null): AttendanceStatus {
  const normalized = String(value ?? "present");
  return attendanceStatusOptions.some((option) => option.value === normalized)
    ? (normalized as AttendanceStatus)
    : "present";
}

export async function saveAttendanceCall(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !canManageAttendance(user.role)) {
    redirect("/acesso-negado");
  }

  const trainingClassId = text(formData, "trainingClassId");
  const attendanceDate = parseAttendanceDate(text(formData, "attendanceDate"));

  if (!trainingClassId) {
    redirect("/admin/presenca");
  }

  if (!isToday(attendanceDate) && !canManageRetroactiveAttendance(user.role)) {
    redirect("/acesso-negado");
  }

  if (!(await canAccessTrainingClass(user, trainingClassId))) {
    redirect("/acesso-negado");
  }

  const athleteIds = [...new Set(formData.getAll("athleteId").map((value) => String(value)))];
  const eligible = await getPrisma().athleteClass.count({ where: { athleteId: { in: athleteIds }, trainingClassId, isActive: true, OR: [{ weekdays: { isEmpty: true } }, { weekdays: { has: attendanceDate.getUTCDay() } }, { athlete: { attendance: { some: { trainingClassId, attendanceDate } } } }] } });
  if (eligible !== athleteIds.length) redirect(`/admin/turmas/${trainingClassId}/presenca?data=${attendanceDate.toISOString().slice(0, 10)}&erro=fora-dia`);
  await getPrisma().$transaction(
    athleteIds.map((athleteId) => {
      const status = statusValue(formData.get(`status-${athleteId}`));
      const notes = text(formData, `notes-${athleteId}`);

      return getPrisma().attendance.upsert({
        where: {
          athleteId_trainingClassId_attendanceDate: {
            athleteId,
            trainingClassId,
            attendanceDate,
          },
        },
        create: {
          athleteId,
          trainingClassId,
          attendanceDate,
          status,
          notes,
          recordedByUserId: user.id === "dev-admin" ? null : user.id,
          updatedByUserId: user.id === "dev-admin" ? null : user.id,
        },
        update: {
          status,
          ...(formData.has(`notes-${athleteId}`) ? { notes } : {}),
          updatedByUserId: user.id === "dev-admin" ? null : user.id,
        },
      });
    })
  );

  for (const athleteId of athleteIds) revalidatePath(`/admin/atletas/${athleteId}`);
  for (const path of [
    `/admin/turmas/${trainingClassId}/presenca`,
    `/admin/turmas/${trainingClassId}`,
    "/professor/chamada",
    "/professor/historico-presenca",
    "/admin/presenca",
    "/admin/relatorios/presenca",
    "/admin/dashboard",
  ]) revalidatePath(path);

  redirect(`/admin/turmas/${trainingClassId}/presenca?data=${attendanceDate.toISOString().slice(0, 10)}`);
}
