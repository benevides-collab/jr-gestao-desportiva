import { scheduleLabel } from "@/lib/training";
﻿import Link from "next/link";
import { redirect } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth";
import {
  canManageTrainingStructure,
  canViewTrainingStructure,
} from "@/lib/permissions";
import { getPrisma } from "@/lib/prisma";

export default async function TurmasPage({
  searchParams,
}: {
  searchParams: Promise<{ modalidade?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || !canViewTrainingStructure(user.role)) {
    redirect("/acesso-negado");
  }

  const classes = await getPrisma().trainingClass.findMany({
    include: {
      modality: true,
      trainingLocation: true,
      teacher: true,
      teachers: { include: { staffMember: true } },
      assistants: { include: { staffMember: true } },
      schedules: { orderBy: [{ weekday: "asc" }, { startTime: "asc" }] },
      athletes: true,
    },
    orderBy: { name: "asc" },
  });
  const canManage = canManageTrainingStructure(user.role);
  const query = await searchParams;
  const modalities = Array.from(
    new Map(classes.map((trainingClass) => [trainingClass.modalityId, trainingClass.modality])).values()
  ).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const selectedModality = modalities.find((modality) => modality.id === query.modalidade);
  const visibleClasses = selectedModality
    ? classes.filter((trainingClass) => trainingClass.modalityId === selectedModality.id)
    : classes;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-black text-zinc-950 sm:text-3xl">
            Turmas
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Organização de modalidades, locais, equipe técnica e horários.
          </p>
        </div>
        {canManage ? (
          <Button asChild>
            <Link href="/admin/turmas/nova">Nova turma</Link>
          </Button>
        ) : null}
      </div>

      <nav aria-label="Turmas por modalidade" className="flex min-w-0 max-w-full gap-2 overflow-x-auto border-b border-zinc-200 pb-3" tabIndex={0}>
        {[{ id: "", name: "Todas" }, ...modalities].map((modality) => {
          const active = modality.id === (selectedModality?.id ?? "");
          const count = modality.id ? classes.filter((item) => item.modalityId === modality.id).length : classes.length;
          return (
            <Link
              key={modality.id}
              href={modality.id ? `/admin/turmas?modalidade=${modality.id}` : "/admin/turmas"}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 whitespace-nowrap rounded-md px-3 py-2 text-sm font-bold ${active ? "bg-jr-red text-white" : "bg-white text-zinc-700 hover:bg-zinc-100"}`}
            >
              {modality.name} ({count})
            </Link>
          );
        })}
      </nav>

      <div className="grid gap-4">
        {visibleClasses.map((trainingClass) => (
          <Card key={trainingClass.id}>
            <CardContent className="grid gap-4 p-5 lg:grid-cols-[1fr_auto]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-black text-zinc-950">
                    {trainingClass.name}
                  </h2>
                  <Badge>{trainingClass.isActive ? "Ativa" : "Inativa"}</Badge>
                </div>
                <p className="mt-2 text-sm font-semibold text-zinc-700">
                  {trainingClass.modality.name} • {trainingClass.trainingLocation.name}
                </p>
                <p className="mt-1 text-sm text-zinc-600">
                  Treinadores:{" "}
                  {trainerNames(trainingClass).join(", ") || "Responsável pendente"}
                </p>
                <p className="mt-1 text-sm text-zinc-600">
                  Assistentes:{" "}
                  {trainingClass.assistants
                    .map((link) => link.staffMember.fullName)
                    .join(", ") || "-"}
                </p>
                <p className="mt-1 text-sm text-zinc-600">
                  Horários:{" "}
                  {trainingClass.schedules
                    .map(
                      (schedule) =>
                        scheduleLabel(schedule)
                    )
                    .join("; ") || "-"}
                </p>
              </div>
              <div className="flex flex-wrap items-start gap-2 lg:justify-end">
                <Button asChild variant="secondary">
                  <Link href={`/admin/turmas/${trainingClass.id}`}>Ver</Link>
                </Button>
                {canManage ? (
                  <Button asChild variant="secondary">
                    <Link href={`/admin/turmas/${trainingClass.id}/editar`}>
                      Editar
                    </Link>
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>
        ))}
        {visibleClasses.length === 0 ? <p className="text-sm text-zinc-600">Nenhuma turma cadastrada.</p> : null}
      </div>
    </div>
  );
}

function trainerNames(trainingClass: {
  teacher: { fullName: string } | null;
  teachers: Array<{ staffMember: { fullName: string } }>;
}) {
  return Array.from(
    new Set([
      ...(trainingClass.teacher ? [trainingClass.teacher.fullName] : []),
      ...trainingClass.teachers.map((link) => link.staffMember.fullName),
    ])
  );
}
