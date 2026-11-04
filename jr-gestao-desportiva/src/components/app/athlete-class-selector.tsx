"use client";

import { useState } from "react";

import { AthleteClassFields } from "@/components/app/athlete-class-fields";

export function AthleteClassSelector({ classes }: { classes: Array<{ id: string; name: string; modality: { name: string }; trainingLocation: { name: string }; schedules: Array<{ weekday: number }> }> }) {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <div className="space-y-3">
      <p className="text-sm text-zinc-600">Selecione as turmas e preencha os dados de cada vínculo separadamente.</p>
      {classes.map((trainingClass) => {
        const checked = selected.includes(trainingClass.id);
        return (
          <div key={trainingClass.id} className="space-y-4 rounded-md border border-zinc-200 bg-zinc-50 p-4">
            <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-zinc-800">
              <input type="checkbox" name="trainingClassId" value={trainingClass.id} checked={checked} onChange={() => setSelected((current) => checked ? current.filter((id) => id !== trainingClass.id) : [...current, trainingClass.id])} aria-controls={`class-fields-${trainingClass.id}`} aria-expanded={checked} className="size-4 rounded border-zinc-300 accent-jr-red" />
              <span><span className="block font-black text-zinc-950">{trainingClass.name}</span><span className="block text-xs text-zinc-600">{trainingClass.modality.name} • {trainingClass.trainingLocation.name}</span></span>
            </label>
            <fieldset id={`class-fields-${trainingClass.id}`} hidden={!checked} disabled={!checked}>
              <legend className="sr-only">Vínculo com {trainingClass.modality.name} — {trainingClass.name}</legend>
              <AthleteClassFields id={`new-${trainingClass.id}`} fieldKey={trainingClass.id} classWeekdays={trainingClass.schedules.map((schedule) => schedule.weekday)} />
            </fieldset>
          </div>
        );
      })}
    </div>
  );
}
