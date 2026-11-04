"use server";

import { redirect } from "next/navigation";
import type {
  CompetitionAthleteStatus,
  CompetitionMedal,
  CompetitionStatus,
} from "@prisma/client";

import { eligibleSportEvents } from "@/lib/sport-events";
import { findStaffMemberForUser } from "@/lib/attendance";
import { getCurrentUser } from "@/lib/auth";
import {
  competitionAthleteStatusOptions,
  competitionStatusOptions,
  medalOptions,
} from "@/lib/competitions";
import {
  canManageCompetitions,
  canUpdateCompetitionParticipation,
} from "@/lib/permissions";
import { getPrisma } from "@/lib/prisma";
import { competitionTeacherIds, validateCompetitionTeachers } from "@/lib/competition-teachers";
import { scopedCompetitionWhere } from "@/lib/competition-scope";

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function requiredText(formData: FormData, key: string) {
  const value = text(formData, key);
  if (!value) {
    throw new Error(`Campo obrigatório: ${key}`);
  }
  return value;
}

function optionalDate(formData: FormData, key: string) {
  const value = text(formData, key);
  return value ? new Date(`${value}T00:00:00.000Z`) : null;
}

function requiredDate(formData: FormData, key: string) {
  return optionalDate(formData, key) ?? new Date();
}

function checkbox(formData: FormData, key: string) {
  return formData.get(key) === "on";
}

function competitionStatus(formData: FormData): CompetitionStatus {
  const value = text(formData, "status");
  return competitionStatusOptions.some((option) => option.value === value)
    ? (value as CompetitionStatus)
    : "planned";
}

function athleteStatus(formData: FormData): CompetitionAthleteStatus {
  const value = text(formData, "status");
  return competitionAthleteStatusOptions.some((option) => option.value === value)
    ? (value as CompetitionAthleteStatus)
    : "called";
}

function medalValue(formData: FormData): CompetitionMedal {
  const value = text(formData, "medal");
  return medalOptions.some((option) => option.value === value)
    ? (value as CompetitionMedal)
    : "none";
}

function assistantLinks(formData: FormData) {
  return formData
    .getAll("assistantIds")
    .map((value) => String(value))
    .filter(Boolean)
    .map((staffMemberId) => ({ staffMemberId }));
}

async function requireCompetitionManager() {
  const user = await getCurrentUser();
  if (!user || !canManageCompetitions(user.role)) {
    redirect("/acesso-negado");
  }
  return user;
}

export async function createCompetition(formData: FormData) {
  await requireCompetitionManager();

  const teacherIds = competitionTeacherIds(formData);
  const competition = await getPrisma().$transaction(async (tx) => {
    await validateCompetitionTeachers(tx, teacherIds);
    return tx.competition.create({
      data: {
        name: requiredText(formData, "name"),
        modalityId: text(formData, "modalityId"),
        responsibleTeacherId: teacherIds[0] ?? null,
        teachers: { create: teacherIds.map((staffMemberId) => ({ staffMemberId })) },
        location: text(formData, "location"),
        address: text(formData, "address"),
        city: text(formData, "city"),
        state: text(formData, "state"),
        organizer: text(formData, "organizer"),
        meetingTime: text(formData, "meetingTime"),
        transportation: text(formData, "transportation"),
        status: competitionStatus(formData),
        startsAt: requiredDate(formData, "startsAt"),
        endsAt: optionalDate(formData, "endsAt"),
        notes: text(formData, "notes"),
        assistants: { create: assistantLinks(formData) },
      },
    });
  });

  redirect(`/admin/competicoes/${competition.id}`);
}

export async function updateCompetition(formData: FormData) {
  await requireCompetitionManager();
  const id = text(formData, "id");

  if (!id) {
    redirect("/admin/competicoes");
  }

  const teacherIds = competitionTeacherIds(formData);
  await getPrisma().$transaction(async (tx) => {
    const existing = await tx.competition.findUniqueOrThrow({ where: { id }, include: { teachers: true } });
    const preserved = [
      ...(existing.responsibleTeacherId ? [existing.responsibleTeacherId] : []),
      ...existing.teachers.map((teacher) => teacher.staffMemberId),
    ];
    await validateCompetitionTeachers(tx, teacherIds, preserved);
    return tx.competition.update({
      where: { id },
      data: {
        name: requiredText(formData, "name"),
        modalityId: text(formData, "modalityId"),
        responsibleTeacherId: teacherIds[0] ?? null,
        teachers: {
          deleteMany: { staffMemberId: { notIn: teacherIds } },
          createMany: { data: teacherIds.map((staffMemberId) => ({ staffMemberId })), skipDuplicates: true },
        },
        location: text(formData, "location"),
        address: text(formData, "address"),
        city: text(formData, "city"),
        state: text(formData, "state"),
        organizer: text(formData, "organizer"),
        meetingTime: text(formData, "meetingTime"),
        transportation: text(formData, "transportation"),
        status: competitionStatus(formData),
        startsAt: requiredDate(formData, "startsAt"),
        endsAt: optionalDate(formData, "endsAt"),
        notes: text(formData, "notes"),
        assistants: {
          deleteMany: {},
          create: assistantLinks(formData),
        },
      },
    });
  });

  redirect(`/admin/competicoes/${id}`);
}

export async function callAthletesToCompetition(formData: FormData) {
  await requireCompetitionManager();
  const competitionId = requiredText(formData, "competitionId");
  const athleteIds = formData
    .getAll("athleteIds")
    .map((value) => String(value))
    .filter(Boolean);

  const competitionForEvents = await getPrisma().competition.findUniqueOrThrow({ where: { id: competitionId } });
  for (const athleteId of athleteIds) {
    const calledLink = await getPrisma().competitionAthlete.upsert({
      where: { competitionId_athleteId: { competitionId, athleteId } },
      create: {
        competitionId,
        athleteId,
        status: "called",
        documentsOk: checkbox(formData, `documentsOk-${athleteId}`),
        medicalClearanceOk: checkbox(formData, `medicalOk-${athleteId}`),
        guardianOk: checkbox(formData, `guardianOk-${athleteId}`),
      },
      update: {
        status: "called",
        documentsOk: checkbox(formData, `documentsOk-${athleteId}`),
        medicalClearanceOk: checkbox(formData, `medicalOk-${athleteId}`),
        guardianOk: checkbox(formData, `guardianOk-${athleteId}`),
      },
    });
    const eligible = await eligibleSportEvents(getPrisma(), athleteId);
    const preferences = await getPrisma().athleteSportEvent.findMany({ where: { athleteId } });
    const ids = preferences.filter((preference) => eligible.some((event) => event.id === preference.sportEventId && (!competitionForEvents.modalityId || event.modalityId === competitionForEvents.modalityId))).map((preference) => preference.sportEventId);
    if (ids.length) await getPrisma().competitionEventResult.createMany({ data: ids.map((sportEventId) => ({ competitionAthleteId: calledLink.id, sportEventId })), skipDuplicates: true });
  }

  redirect(`/admin/competicoes/${competitionId}`);
}

export async function removeAthleteFromCompetition(formData: FormData) {
  await requireCompetitionManager();
  const competitionId = requiredText(formData, "competitionId");
  const athleteId = requiredText(formData, "athleteId");

  await getPrisma().competitionAthlete.delete({
    where: { competitionId_athleteId: { competitionId, athleteId } },
  });

  redirect(`/admin/competicoes/${competitionId}`);
}

export async function updateCompetitionAthlete(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !canUpdateCompetitionParticipation(user.role)) {
    redirect("/acesso-negado");
  }

  const id = requiredText(formData, "competitionAthleteId");
  const competitionId = requiredText(formData, "competitionId");
  const scope = await scopedCompetitionWhere(user);
  const allowed = await getPrisma().competition.findFirst({ where: { id: competitionId, AND: [scope] }, select: { id: true } });
  if (!allowed) redirect("/acesso-negado");

  await getPrisma().competitionAthlete.update({
    where: { id, competitionId },
    data: {
      status: athleteStatus(formData),
      documentsOk: checkbox(formData, "documentsOk"),
      medicalClearanceOk: checkbox(formData, "medicalClearanceOk"),
      guardianOk: checkbox(formData, "guardianOk"),
      presenceConfirmed: checkbox(formData, "presenceConfirmed"),
      participated: checkbox(formData, "participated"),
      result: text(formData, "result"),
      placement: text(formData, "placement"),
      medal: medalValue(formData),
      notes: text(formData, "notes"),
    },
  });

  redirect(`/admin/competicoes/${competitionId}`);
}

export async function saveCompetitionEventResults(form: FormData) {
  const user = await getCurrentUser();
  if (!user || !canUpdateCompetitionParticipation(user.role)) redirect("/acesso-negado");
  const competitionId = requiredText(form, "competitionId");
  const competitionAthleteId = requiredText(form, "competitionAthleteId");
  const competition = await getPrisma().competition.findUniqueOrThrow({ where: { id: competitionId }, include: { assistants: true, teachers: true } });
  if (!canManageCompetitions(user.role)) {
    const staff = await findStaffMemberForUser(user);
    if (!staff || (competition.responsibleTeacherId !== staff.id && !competition.teachers.some((link) => link.staffMemberId === staff.id) && !competition.assistants.some((link) => link.staffMemberId === staff.id))) redirect("/acesso-negado");
  }
  await getPrisma().$transaction(async (tx) => {
    const link = await tx.competitionAthlete.findFirstOrThrow({ where: { id: competitionAthleteId, competitionId }, include: { eventResults: true } });
    const eligible = await eligibleSportEvents(tx, link.athleteId);
    const allowed = new Set([...eligible.filter((event) => !competition.modalityId || event.modalityId === competition.modalityId).map((event) => event.id), ...link.eventResults.map((result) => result.sportEventId)]);
    const ids = [...new Set(form.getAll("eventId").map(String))];
    for (const sportEventId of ids) {
      if (!allowed.has(sportEventId)) throw new Error("Prova não permitida para este atleta e competição.");
      const medal = medalOptions.find((option) => option.value === form.get(`eventMedal:${sportEventId}`))?.value;
      if (!medal) throw new Error("Medalha inválida.");
      const data = { result: text(form, `eventResult:${sportEventId}`), placement: text(form, `eventPlacement:${sportEventId}`), medal };
      await tx.competitionEventResult.upsert({ where: { competitionAthleteId_sportEventId: { competitionAthleteId, sportEventId } }, create: { competitionAthleteId, sportEventId, ...data }, update: data });
    }
  });
  redirect(`/admin/competicoes/${competitionId}`);
}
