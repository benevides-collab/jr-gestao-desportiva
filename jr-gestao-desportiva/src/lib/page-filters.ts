const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string) {
  return uuidPattern.test(value);
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Normalize GET filters before they reach Prisma; form submissions are untouched. */
export function normalizePageFilters(pathname: string, params: URLSearchParams) {
  const clean = new URLSearchParams(params);
  const validators = new Map<string, (value: string) => boolean>();
  const enumFilter = (key: string, values: string[]) => validators.set(key, (value) => values.includes(value));
  const athleteStatuses = ["active", "inactive", "away", "trial"];
  const attendanceStatuses = ["present", "absent", "justified_absence", "late", "medical_leave", "partial"];
  const documentStatuses = ["pending", "uploaded", "under_review", "approved", "rejected", "expiring", "expired", "waived"];

  for (const key of ["modalidade", "turma", "professor", "responsavel", "competicao", "prova", "tipoDocumento"]) {
    validators.set(key, isUuid);
  }
  // The athlete field on the daily attendance page is a name search, not an ID.
  if (pathname !== "/admin/presenca") validators.set("atleta", isUuid);
  if (/^\/admin\/(?:documentos|relatorios\/documentos)(?:\/|$)/.test(pathname)) validators.set("tipo", isUuid);

  for (const key of ["data", "inicio", "fim", "dataInicial", "dataFinal", "entradaInicial", "entradaFinal"]) {
    validators.set(key, validDate);
  }
  validators.set("ano", (value) => /^\d{4}$/.test(value) && Number(value) >= 1900 && Number(value) <= 9999);
  validators.set("mes", (value) => /^\d{1,2}$/.test(value) && Number(value) >= 1 && Number(value) <= 12);

  if (/^\/admin\/(?:presenca|relatorios\/presenca)(?:\/|$)/.test(pathname) || /^\/admin\/atletas\/[^/]+$/.test(pathname)) {
    enumFilter("status", attendanceStatuses);
  } else if (/^\/admin\/(?:mensalidades|relatorios\/mensalidades)(?:\/|$)/.test(pathname)) {
    enumFilter("status", ["open", "paid", "overdue", "exempt", "partial", "canceled"]);
  } else if (/^\/admin\/(?:documentos|relatorios\/documentos)(?:\/|$)/.test(pathname)) {
    enumFilter("status", documentStatuses);
  } else if (/^\/admin\/(?:atletas|relatorios\/(?:atletas|pendencias))(?:\/|$)/.test(pathname)) {
    enumFilter("status", athleteStatuses);
  }
  enumFilter("documentoStatus", documentStatuses);
  enumFilter("statusAtleta", athleteStatuses);
  enumFilter("sexo", ["female", "male", "non_binary", "not_informed"]);
  enumFilter("statusCompeticao", ["planned", "confirmed", "completed", "canceled"]);
  enumFilter("statusConvocacao", ["called", "confirmed", "pending", "canceled", "participated", "declined", "attended", "absent"]);
  enumFilter("medalha", ["gold", "silver", "bronze", "participation", "none"]);

  for (const [key, validate] of validators) {
    const values = clean.getAll(key);
    if (values.length === 0) continue;
    const value = values[0];
    if (!value || value === "all" || !validate(value)) clean.delete(key);
    else if (values.length > 1) clean.set(key, value);
  }
  // Page searchParams expect scalar strings, including free-text search fields.
  for (const key of new Set(clean.keys())) {
    if (clean.getAll(key).length > 1) clean.set(key, clean.get(key) ?? "");
  }
  return clean;
}

export function invalidRecordParent(pathname: string) {
  const match = pathname.match(/^\/admin\/(atletas|responsaveis|modalidades|locais|professores|turmas|competicoes|usuarios)\/([^/]+)(?:\/|$)/);
  if (match && !["novo", "nova"].includes(match[2]) && !isUuid(match[2])) return `/admin/${match[1]}`;
  const documentMatch = pathname.match(/^\/admin\/documentos\/(tipos|arquivo)\/([^/]+)(?:\/|$)/);
  if (documentMatch && documentMatch[2] !== "novo" && !isUuid(documentMatch[2])) {
    return documentMatch[1] === "tipos" ? "/admin/documentos/tipos" : "/admin/documentos";
  }
  return null;
}
