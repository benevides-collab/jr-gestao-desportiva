import "dotenv/config";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { SignJWT } from "jose";
import ts from "typescript";

async function loadSource(relativePath, replacements = {}) {
  const source = await readFile(new URL(relativePath, import.meta.url), "utf8");
  let javascript = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  for (const [specifier, url] of Object.entries(replacements)) {
    javascript = javascript.replace(JSON.stringify(specifier), JSON.stringify(url));
  }
  return import(`data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`);
}

const rolesSource = await readFile(new URL("../src/lib/roles.ts", import.meta.url), "utf8");
const rolesJs = ts.transpileModule(rolesSource, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const rolesUrl = `data:text/javascript;base64,${Buffer.from(rolesJs).toString("base64")}`;
const { createSessionToken, verifySessionToken } = await loadSource("../src/lib/session.ts", {
  jose: import.meta.resolve("jose"),
  "@/lib/roles": rolesUrl,
});
const user = { id: "runtime-check", name: "Teste", email: "test@example.invalid", role: "SUPER_ADMIN" };
assert.deepEqual(await verifySessionToken(await createSessionToken(user)), user);
const key = new TextEncoder().encode(process.env.AUTH_SECRET ?? "jr-dev-secret-change-me");
const invalidTokens = [
  undefined,
  "malformed",
  await new SignJWT(user).setProtectedHeader({ alg: "HS256" }).setExpirationTime("-1h").sign(key),
  await new SignJWT({ ...user, role: "UNKNOWN" }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("5m").sign(key),
  await new SignJWT(user).setProtectedHeader({ alg: "HS256" }).sign(key),
  await new SignJWT({ role: "SUPER_ADMIN" }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("5m").sign(key),
  await new SignJWT(user).setProtectedHeader({ alg: "HS256" }).setExpirationTime("5m").sign(new TextEncoder().encode("wrong-key")),
  await new SignJWT(user).setProtectedHeader({ alg: "HS384" }).setExpirationTime("5m").sign(key),
];
for (const token of invalidTokens) assert.equal(await verifySessionToken(token), null);

const { normalizePageFilters, invalidRecordParent } = await loadSource("../src/lib/page-filters.ts");
const clean = (pathname, query) => normalizePageFilters(pathname, new URLSearchParams(query)).toString();
const filterCases = [
  ["/admin/presenca", "status=invalido", ""],
  ["/admin/relatorios/mensalidades", "ano=abc&mes=15&status=bogus", ""],
  ["/admin/documentos", "modalidade=invalida", ""],
  ["/admin/presenca", "atleta=Maria", "atleta=Maria"],
  ["/admin/relatorios/atletas", "atleta=Maria", ""],
  ["/admin/relatorios/presenca", "inicio=2026-02-30", ""],
  ["/admin/relatorios/presenca", "inicio=2024-02-29", "inicio=2024-02-29"],
  ["/admin/mensalidades", "status=paid&mes=11&ano=2026", "status=paid&mes=11&ano=2026"],
  ["/admin/presenca", "status=present&status=absent", "status=present"],
  ["/admin/atletas", "busca=Maria&busca=Joao", "busca=Maria"],
  ["/admin/relatorios/documentos", "tipo=expired", ""],
  ["/admin/relatorios/pendencias", "tipo=school", "tipo=school"],
];
for (const [pathname, query, expected] of filterCases) assert.equal(clean(pathname, query), expected);
assert.equal(invalidRecordParent("/admin/modalidades/bogus/editar"), "/admin/modalidades");
assert.equal(invalidRecordParent("/admin/modalidades/nova"), null);
assert.equal(invalidRecordParent("/admin/documentos/tipos/invalid/editar"), "/admin/documentos/tipos");
assert.equal(invalidRecordParent("/admin/atletas/00000000-0000-4000-8000-000000000000"), null);

const filtersSource = ts.transpileModule(await readFile(new URL("../src/lib/page-filters.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ESNext },
}).outputText;
const { competitionTeacherIds } = await loadSource("../src/lib/competition-teachers.ts", {
  "@/lib/page-filters": `data:text/javascript;base64,${Buffer.from(filtersSource).toString("base64")}`,
});
const { competitionTeacherNames } = await loadSource("../src/lib/competitions.ts");
const teacherForm = new FormData();
teacherForm.set("teacherSelection", "multiple");
teacherForm.append("teacherIds", "a");
teacherForm.append("teacherIds", "a");
teacherForm.append("teacherIds", "b");
assert.deepEqual(competitionTeacherIds(teacherForm), ["a", "b"]);
teacherForm.delete("teacherIds");
teacherForm.set("responsibleTeacherId", "legacy");
assert.deepEqual(competitionTeacherIds(teacherForm), []);
teacherForm.delete("teacherSelection");
assert.deepEqual(competitionTeacherIds(teacherForm), ["legacy"]);
teacherForm.delete("responsibleTeacherId");
assert.deepEqual(competitionTeacherIds(teacherForm), []);
assert.deepEqual(competitionTeacherNames({ responsibleTeacher: { fullName: "Ana" }, teachers: [{ staffMember: { fullName: "Bruno" } }, { staffMember: { fullName: "Ana" } }] }), ["Ana", "Bruno"]);
assert.deepEqual(competitionTeacherNames({ responsibleTeacher: { fullName: "Ana" } }), ["Ana"]);

const { attendanceSummary, attendanceByModality } = await loadSource("../src/lib/athlete-attendance.ts");
const sampleAttendance = ["present", "partial", "late", "absent", "justified_absence", "medical_leave"].map((status, index) => ({
  status,
  trainingClass: { modality: index < 3 ? { id: "swimming", name: "Natação" } : { id: "athletics", name: "Atletismo" } },
}));
assert.deepEqual(attendanceSummary(sampleAttendance), { total: 6, present: 3, absent: 1, justified: 1, percentage: 50 });
const modalityTotals = attendanceByModality(sampleAttendance);
assert.equal(modalityTotals[0].name, "Atletismo");
assert.deepEqual(modalityTotals.find((item) => item.id === "swimming"), { id: "swimming", name: "Natação", total: 3, present: 3, absent: 0, justified: 0, percentage: 100 });
assert.equal(modalityTotals.find((item) => item.id === "athletics").absent, 1);
assert.equal(attendanceSummary([]).percentage, 0);
assert.deepEqual(attendanceByModality([]), []);

console.log(`${invalidTokens.length + filterCases.length + 17} verificações aprovadas: sessão, filtros, treinadores e presença por modalidade.`);
