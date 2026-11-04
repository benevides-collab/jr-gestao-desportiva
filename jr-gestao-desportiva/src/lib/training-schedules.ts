import { trainingPeriodOptions } from "@/lib/training";

export function parseClassSchedules(form: FormData) {
  const weekdays = form.getAll("weekday");
  const periods = form.getAll("trainingPeriod");
  const starts = form.getAll("startTime");
  const ends = form.getAll("endTime");
  const notes = form.getAll("scheduleNotes");
  return weekdays.flatMap((raw, index) => {
    const weekday = Number(raw);
    const period = String(periods[index] ?? "");
    const startTime = String(starts[index] ?? "");
    const endTime = String(ends[index] ?? "");
    if (!period && !startTime && !endTime) return [];
    if (!/^[0-6]$/.test(String(raw)) || (period && !trainingPeriodOptions.some((option) => option.value === period))) throw new Error("Dia ou período de treino inválido.");
    if ((startTime || endTime) && (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime) || endTime <= startTime)) throw new Error("Confira os horários de início e fim do treino.");
    return [{ weekday, period: period || null, startTime, endTime, notes: String(notes[index] ?? "").trim() || null }];
  });
}

export function validateEnrollmentWeekdays(days: number[], schedules: Array<{ weekday: number }>) {
  return !schedules.length || days.every((day) => schedules.some((schedule) => schedule.weekday === day));
}
