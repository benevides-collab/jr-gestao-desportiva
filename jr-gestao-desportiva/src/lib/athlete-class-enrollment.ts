import { athleteClassStatusOptions } from "@/lib/training";

export function parseAthleteClassEnrollment(formData: FormData, trainingClassId?: string) {
  const value = (name: string) => String(formData.get(trainingClassId ? `${name}:${trainingClassId}` : name) ?? "").trim();
  const date = (name: string) => {
    const raw = value(name);
    if (!raw) return null;
    const parsed = new Date(`${raw}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) {
      throw new Error("invalid-enrollment");
    }
    return parsed;
  };
  const weekdays = [...new Set(formData.getAll(trainingClassId ? `weekdays:${trainingClassId}` : "weekdays").map((day) => {
    if (!/^[0-6]$/.test(String(day))) throw new Error("invalid-enrollment");
    return Number(day);
  }))];
  const joinedAt = date("joinedAt");
  const leftAt = date("leftAt");
  const status = value("status");
  if (!athleteClassStatusOptions.some((option) => option.value === status) || (joinedAt && leftAt && leftAt < joinedAt)) {
    throw new Error("invalid-enrollment");
  }
  return { weekdays, joinedAt, leftAt, status, isActive: status !== "inactive", notes: value("notes") || null };
}
