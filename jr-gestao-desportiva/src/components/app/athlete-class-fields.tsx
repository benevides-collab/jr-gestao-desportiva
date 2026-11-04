import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { athleteClassStatusOptions, weekdayOptions } from "@/lib/training";

export function AthleteClassFields({ id, fieldKey, joinedAt = "", leftAt = "", status = "active", notes = "", weekdays = [], classWeekdays = [] }: {
  id: string;
  fieldKey?: string;
  joinedAt?: string;
  leftAt?: string;
  status?: string;
  notes?: string;
  weekdays?: number[];
  classWeekdays?: number[];
}) {
  const name = (field: string) => fieldKey ? `${field}:${fieldKey}` : field;
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <div className="space-y-2">
        <Label htmlFor={`joinedAt-${id}`}>Data de entrada</Label>
        <Input id={`joinedAt-${id}`} name={name("joinedAt")} type="date" defaultValue={joinedAt} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`leftAt-${id}`}>Data de saída</Label>
        <Input id={`leftAt-${id}`} name={name("leftAt")} type="date" defaultValue={leftAt} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`status-${id}`}>Status nesta turma</Label>
        <select id={`status-${id}`} name={name("status")} defaultValue={status} required className="h-11 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm font-semibold text-zinc-950">
          {athleteClassStatusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>
      <fieldset className="space-y-2 sm:col-span-2 xl:col-span-3">
        <legend className="text-sm font-semibold text-zinc-800">Dias em que o atleta treina</legend>
        <p className="text-xs text-zinc-600">Sem seleção, serão considerados todos os dias da turma.</p>
        <div className="flex flex-wrap gap-3">{weekdayOptions.filter((option) => !classWeekdays.length || classWeekdays.includes(Number(option.value))).map((option) => <label key={option.value} className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" name={name("weekdays")} value={option.value} defaultChecked={weekdays.includes(Number(option.value))} className="size-4 accent-jr-red" />{option.label}</label>)}</div>
      </fieldset>
      <div className="space-y-2 sm:col-span-2 xl:col-span-3">
        <Label htmlFor={`notes-${id}`}>Observações do vínculo</Label>
        <textarea id={`notes-${id}`} name={name("notes")} defaultValue={notes} rows={2} className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950" />
      </div>
    </div>
  );
}
