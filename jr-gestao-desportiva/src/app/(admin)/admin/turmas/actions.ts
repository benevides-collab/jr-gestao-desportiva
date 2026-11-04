"use server";

import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";
import { parseClassSchedules, validateEnrollmentWeekdays } from "@/lib/training-schedules";
import { parseAthleteClassEnrollment } from "@/lib/athlete-class-enrollment";
import { canManageTrainingStructure } from "@/lib/permissions";
import { getPrisma } from "@/lib/prisma";

function text(formData: FormData, key: string) {
  const value = String(formData.get(key) ?? "").trim();
  return value.length > 0 ? value : null;
}

function numberValue(formData: FormData, key: string) {
  const value = text(formData, key);
  return value ? Number(value) : null;
}

async function requireManager() {
  const user = await getCurrentUser();
  if (!user || !canManageTrainingStructure(user.role)) {
    redirect("/acesso-negado");
  }
}

function scheduleData(formData: FormData) {
  return parseClassSchedules(formData);
}

function assistantIds(formData: FormData) {
  return formData.getAll("assistantId").map((value) => String(value));
}

function teacherIds(formData: FormData) {
  return formData
    .getAll("teacherId")
    .map((value) => String(value).trim())
    .filter(Boolean);
}

export async function createTrainingClass(formData: FormData) {
  await requireManager();
  const schedules = scheduleData(formData);
  const teachers = teacherIds(formData);
  const assistants = assistantIds(formData);
  const primaryTeacherId = teachers[0] ?? null;

  const trainingClass = await getPrisma().trainingClass.create({
    data: {
      name: text(formData, "name") ?? "",
      modalityId: text(formData, "modalityId") ?? "",
      trainingLocationId: text(formData, "trainingLocationId") ?? "",
      teacherId: primaryTeacherId,
      capacity: numberValue(formData, "capacity"),
      notes: text(formData, "notes"),
      isActive: formData.get("status") !== "inactive",
      schedules: { create: schedules },
      teachers: {
        create: teachers.map((staffMemberId) => ({ staffMemberId })),
      },
      assistants: {
        create: assistants.map((staffMemberId) => ({ staffMemberId })),
      },
    },
  });

  redirect(`/admin/turmas/${trainingClass.id}`);
}

export async function updateTrainingClass(formData: FormData) {
  await requireManager();
  const id = text(formData, "id");
  if (!id) {
    redirect("/admin/turmas");
  }

  const schedules = scheduleData(formData);
  const teachers = teacherIds(formData);
  const assistants = assistantIds(formData);
  const primaryTeacherId = teachers[0] ?? null;

  await getPrisma().trainingClass.update({
    where: { id },
    data: {
      name: text(formData, "name") ?? "",
      modalityId: text(formData, "modalityId") ?? "",
      trainingLocationId: text(formData, "trainingLocationId") ?? "",
      teacherId: primaryTeacherId,
      capacity: numberValue(formData, "capacity"),
      notes: text(formData, "notes"),
      isActive: formData.get("status") !== "inactive",
      schedules: {
        deleteMany: {},
        create: schedules,
      },
      teachers: {
        deleteMany: {},
        create: teachers.map((staffMemberId) => ({ staffMemberId })),
      },
      assistants: {
        deleteMany: {},
        create: assistants.map((staffMemberId) => ({ staffMemberId })),
      },
    },
  });

  redirect(`/admin/turmas/${id}`);
}

function enrollmentData(formData: FormData, athleteId: string, trainingClassId?: string) {
  try {
    return parseAthleteClassEnrollment(formData, trainingClassId);
  } catch (error) {
    if (error instanceof Error && error.message === "invalid-enrollment") {
      redirect(`/admin/atletas/${athleteId}?aba=turmas&erro=vinculo-invalido`);
    }
    throw error;
  }
}

export async function linkAthleteToClass(formData: FormData) {
  await requireManager();
  const athleteId = text(formData, "athleteId");
  const trainingClassIds = [...new Set(formData.getAll("trainingClassId").map(String).map((id) => id.trim()).filter(Boolean))];
  if (!athleteId || trainingClassIds.length === 0) {
    redirect(athleteId ? `/admin/atletas/${athleteId}?aba=turmas` : "/admin/atletas");
  }
  const data = trainingClassIds.map((trainingClassId) => ({
    athleteId,
    trainingClassId,
    ...enrollmentData(formData, athleteId, trainingClassId),
  }));
  const validClasses = await getPrisma().trainingClass.findMany({ where: { id: { in: trainingClassIds }, isActive: true }, select: { id: true, schedules: { select: { weekday: true } } } });
  if (validClasses.length !== trainingClassIds.length) {
    redirect(`/admin/atletas/${athleteId}?aba=turmas&erro=vinculo-invalido`);
  }
  for (const row of data) {
    const schedules = validClasses.find((item) => item.id === row.trainingClassId)?.schedules ?? [];
    if (!validateEnrollmentWeekdays(row.weekdays, schedules)) redirect(`/admin/atletas/${athleteId}?aba=turmas&erro=vinculo-invalido`);
  }
  await getPrisma().athleteClass.createMany({ data, skipDuplicates: true });
  redirect(`/admin/atletas/${athleteId}?aba=turmas`);
}

export async function updateAthleteClassEnrollment(formData: FormData) {
  await requireManager();
  const athleteId = text(formData, "athleteId");
  const athleteClassId = text(formData, "athleteClassId");
  if (!athleteId || !athleteClassId) redirect("/admin/atletas");
  const data = enrollmentData(formData, athleteId);
  const link = await getPrisma().athleteClass.findFirst({ where: { id: athleteClassId, athleteId }, include: { trainingClass: { include: { schedules: true } } } });
  if (!link || !validateEnrollmentWeekdays(data.weekdays, link.trainingClass.schedules)) redirect(`/admin/atletas/${athleteId}?aba=turmas&erro=vinculo-invalido`);
  const result = await getPrisma().athleteClass.updateMany({ where: { id: athleteClassId, athleteId }, data });
  if (result.count !== 1) redirect(`/admin/atletas/${athleteId}?aba=turmas&erro=vinculo-invalido`);
  redirect(`/admin/atletas/${athleteId}?aba=turmas`);
}

export async function unlinkAthleteFromClass(formData: FormData) {
  await requireManager();
  const athleteClassId = text(formData, "athleteClassId");
  const athleteId = text(formData, "athleteId");
  if (!athleteClassId || !athleteId) {
    redirect("/admin/atletas");
  }

  await getPrisma().athleteClass.updateMany({
    where: { id: athleteClassId, athleteId },
    data: { status: "inactive", isActive: false, leftAt: new Date() },
  });

  redirect(`/admin/atletas/${athleteId}?aba=turmas`);
}
