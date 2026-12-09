"use client";

import type { AttendanceStatus } from "@prisma/client";
import { useState } from "react";
import { useFormStatus } from "react-dom";

import { saveAttendanceCall } from "@/app/(admin)/admin/presenca/actions";
import { AthleteAvatar } from "@/components/app/athlete-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { attendanceStatusLabel, attendanceStatusOptions } from "@/lib/attendance-status";

type Attendee = { id: string; name: string; photoUrl: string | null; preferredName: string | null; age: number | null; classStatus: string; restrictions: string | null; emergency: string; status: AttendanceStatus | null; notes: string };

function SaveCall() {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending}>{pending ? "Salvando..." : "Salvar chamada"}</Button>;
}

export function AttendanceCallForm({ trainingClassId, date, attendees, canEdit }: { trainingClassId: string; date: string; attendees: Attendee[]; canEdit: boolean }) {
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>(() => Object.fromEntries(attendees.map((athlete) => [athlete.id, athlete.status ?? "present"])));
  return (
    <form action={saveAttendanceCall} className="space-y-4">
      <input type="hidden" name="trainingClassId" value={trainingClassId} />
      <input type="hidden" name="attendanceDate" value={date} />
      {canEdit && attendees.length > 0 ? <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="secondary" onClick={() => setStatuses(Object.fromEntries(attendees.map((athlete) => [athlete.id, "present"])))}>Marcar todos como presentes</Button>
        <p className="text-sm text-zinc-600" aria-live="polite">Presentes: {Object.values(statuses).filter((status) => status === "present").length} de {attendees.length}</p>
      </div> : null}
      {attendees.length === 0 ? <p className="text-sm text-zinc-600">Nenhum atleta ativo vinculado a esta turma.</p> : attendees.map((athlete) => <Card key={athlete.id}>
        <CardContent className="grid grid-cols-[minmax(0,1fr)_minmax(9rem,0.8fr)] items-center gap-3 p-3 md:grid-cols-[64px_minmax(0,1fr)_190px_minmax(0,1fr)] md:items-start md:gap-4 md:p-4">
          <div className="hidden md:block"><AthleteAvatar name={athlete.name} photoUrl={athlete.photoUrl} className="w-16" /></div>
          <div>
            <h2 className="text-sm font-black text-zinc-950 md:text-base">{athlete.name}</h2>
            <div className="hidden md:block">
              {athlete.preferredName ? <p className="text-sm font-semibold text-zinc-600">{athlete.preferredName}</p> : null}
              <p className="mt-1 text-sm text-zinc-600">{athlete.age === null ? "Idade não informada" : `${athlete.age} anos`} • {athlete.classStatus}</p>
              <p className="mt-1 text-sm text-zinc-600">Restrição: {athlete.restrictions ?? "-"}</p>
              <p className="mt-1 text-sm text-zinc-600">Emergência: {athlete.emergency || "-"}</p>
            </div>
          </div>
          <div className="space-y-2">
            <input type="hidden" name="athleteId" value={athlete.id} />
            <Label htmlFor={`status-${athlete.id}`} className="sr-only md:not-sr-only">Status de {athlete.name}</Label>
            {canEdit ? <select id={`status-${athlete.id}`} name={`status-${athlete.id}`} value={statuses[athlete.id]} onChange={(event) => setStatuses((current) => ({ ...current, [athlete.id]: event.target.value as AttendanceStatus }))} className="h-11 w-full rounded-md border border-zinc-300 bg-white px-2 text-sm font-semibold text-zinc-950">
              {attendanceStatusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select> : <Badge>{attendanceStatusLabel(athlete.status)}</Badge>}
          </div>
          <div className="hidden space-y-2 md:block">
            <Label htmlFor={`notes-${athlete.id}`}>Observação</Label>
            {canEdit ? <textarea id={`notes-${athlete.id}`} name={`notes-${athlete.id}`} defaultValue={athlete.notes} rows={3} className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950" /> : <p className="text-sm text-zinc-600">{athlete.notes || "-"}</p>}
          </div>
        </CardContent>
      </Card>)}
      {canEdit ? <div className="flex justify-end"><SaveCall /></div> : <p className="text-sm text-zinc-600">Edição indisponível para esta data ou perfil.</p>}
    </form>
  );
}
