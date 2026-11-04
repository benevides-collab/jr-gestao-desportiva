import { scheduleLabel } from "@/lib/training";
import { notFound, redirect } from "next/navigation";

import { AttendanceCallForm } from "@/components/app/attendance-call-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calculateAge } from "@/lib/athletes";
import {
  canAccessTrainingClass,
  isToday,
  parseAttendanceDate,
  toDateInputValue,
} from "@/lib/attendance";
import { getCurrentUser } from "@/lib/auth";
import {
  canManageAttendance,
  canManageRetroactiveAttendance,
  canViewAttendance,
} from "@/lib/permissions";
import { getPrisma } from "@/lib/prisma";
import { athleteClassStatusLabel } from "@/lib/training";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ data?: string; erro?: string }>;
};

export default async function TurmaPresencaPage({
  params,
  searchParams,
}: PageProps) {
  const user = await getCurrentUser();
  if (!user || !canViewAttendance(user.role)) {
    redirect("/acesso-negado");
  }

  const { id } = await params;
  const query = await searchParams;
  const attendanceDate = parseAttendanceDate(query.data);
  const dateInput = toDateInputValue(attendanceDate);

  if (!(await canAccessTrainingClass(user, id)) && user.role !== "CONSULTA") {
    redirect("/acesso-negado");
  }

  const canEdit =
    canManageAttendance(user.role) &&
    (isToday(attendanceDate) || canManageRetroactiveAttendance(user.role));

  const trainingClass = await getPrisma().trainingClass.findUnique({
    where: { id },
    include: {
      modality: true,
      trainingLocation: true,
      teacher: true,
      assistants: { include: { staffMember: true } },
      schedules: { orderBy: [{ weekday: "asc" }, { startTime: "asc" }] },
      athletes: {
        where: { isActive: true, OR: [{ weekdays: { isEmpty: true } }, { weekdays: { has: attendanceDate.getUTCDay() } }, { athlete: { attendance: { some: { trainingClassId: id, attendanceDate } } } }] },
        include: {
          athlete: {
            include: {
              medicalInfo: true,
              guardians: {
                where: { isEmergencyContact: true },
                include: { guardian: true },
              },
            },
          },
        },
        orderBy: { athlete: { fullName: "asc" } },
      },
      attendance: {
        where: { attendanceDate },
      },
    },
  });

  if (!trainingClass) {
    notFound();
  }

  const attendanceByAthlete = new Map(
    trainingClass.attendance.map((attendance) => [attendance.athleteId, attendance])
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-zinc-950 sm:text-3xl">
          Chamada da turma
        </h1>
        <p className="mt-2 text-sm font-semibold text-zinc-700">
          {trainingClass.name} • {trainingClass.modality.name} •{" "}
          {trainingClass.trainingLocation.name}
        </p>
        <p className="mt-1 text-sm text-zinc-600">
          {trainingClass.schedules
            .map(
              (schedule) =>
                scheduleLabel(schedule)
            )
            .join("; ") || "Sem horários cadastrados"}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Data da chamada</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <Label htmlFor="data">Data</Label>
              <Input id="data" name="data" type="date" defaultValue={dateInput} />
            </div>
            <Button type="submit" variant="secondary">
              Filtrar data
            </Button>
          </form>
        </CardContent>
      </Card>

      {query.erro === "fora-dia" ? <p role="alert" className="text-sm font-semibold text-jr-red">Confira os vínculos e os dias de treino dos atletas antes de salvar a chamada.</p> : null}
      <AttendanceCallForm
        key={`${trainingClass.id}:${dateInput}`}
        trainingClassId={trainingClass.id}
        date={dateInput}
        canEdit={canEdit}
        attendees={trainingClass.athletes.map((link) => {
          const athlete = link.athlete;
          const attendance = attendanceByAthlete.get(athlete.id);
          const emergency = athlete.guardians[0]?.guardian;
          return {
            id: athlete.id,
            name: athlete.fullName,
            photoUrl: athlete.photoUrl,
            preferredName: athlete.preferredName,
            age: calculateAge(athlete.birthDate),
            classStatus: athleteClassStatusLabel(link.status),
            restrictions: athlete.medicalInfo?.physicalRestrictions ?? null,
            emergency: [emergency?.fullName, emergency?.phone].filter(Boolean).join(" "),
            status: attendance?.status ?? null,
            notes: attendance?.notes ?? "",
          };
        })}
      />
    </div>
  );
}
