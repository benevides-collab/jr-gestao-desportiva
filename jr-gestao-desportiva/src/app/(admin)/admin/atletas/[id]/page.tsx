import { eligibleSportEvents } from "@/lib/sport-events";
import { saveAthleteSportEvents } from "@/app/(admin)/admin/provas/actions";
import { scheduleLabel } from "@/lib/training";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Edit, ShieldAlert } from "lucide-react";

import { inactivateAthlete } from "@/app/(admin)/admin/atletas/actions";
import { saveAthleteEducationStatus, saveAthleteSchool } from "@/app/(admin)/admin/atletas/[id]/escola/actions";
import { saveAthleteMedicalInfo } from "@/app/(admin)/admin/atletas/[id]/medico/actions";
import {
  linkAthleteToClass,
  updateAthleteClassEnrollment,
} from "@/app/(admin)/admin/turmas/actions";
import {
  removeAthleteGuardian,
  updateAthleteGuardian,
} from "@/app/(admin)/admin/responsaveis/actions";
import {
  cancelMonthlyFee,
  createMonthlyFee,
  markMonthlyFeeExempt,
  registerPayment,
  updateAthleteMonthlyFeeAmount,
} from "@/app/(admin)/admin/mensalidades/actions";
import { AthleteClassFields } from "@/components/app/athlete-class-fields";
import { AthleteClassSelector } from "@/components/app/athlete-class-selector";
import { AthletePaymentCalendar } from "@/components/app/athlete-payment-calendar";
import { AthleteTabs } from "@/components/app/athlete-tabs";
import { AthleteAvatar } from "@/components/app/athlete-avatar";
import { AthleteDocumentsTab } from "@/components/app/athlete-documents-tab";
import { PersonAvatar } from "@/components/app/person-avatar";
import { SurgeryFields } from "@/components/app/surgery-fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getCurrentUser } from "@/lib/auth";
import { educationStatusLabel, educationStatusOptions } from "@/lib/education";
import { disabilityLabels } from "@/lib/disabilities";
import type { AttendanceStatus } from "@prisma/client";
import {
  athleteStatusLabels,
  calculateAge,
  formatDate,
  genderLabels,
  isMinor,
} from "@/lib/athletes";
import { relationshipLabel, relationshipOptions } from "@/lib/guardians";
import {
  canManageAthletes,
  canManageGuardians,
  canManageMedicalInfo,
  canViewAthletes,
  canViewFullGuardianData,
  canViewFullMedicalInfo,
  canViewMedicalSummary,
  canManageTrainingStructure,
  canViewTrainingStructure,
  canViewAttendance,
  canViewCompetitions,
  canManageMonthlyFees,
  canViewMonthlyFees,
} from "@/lib/permissions";
import {
  canManageDocuments,
  canViewDocumentSummary,
  canViewFullDocuments,
  currentReferenceYear,
  documentStatusOptions,
} from "@/lib/documents";
import { getPrisma } from "@/lib/prisma";
import { attendanceStatusLabel, attendanceStatusOptions } from "@/lib/attendance";
import { attendanceSummary, attendanceByModality } from "@/lib/athlete-attendance";
import { athleteClassStatusLabel, weekdayLabel } from "@/lib/training";
import {
  medalLabel,
} from "@/lib/competitions";
import {
  effectiveMonthlyFeeStatus,
  formatCurrency,
  monthlyFeeStatusClass,
  monthlyFeeStatusLabel,
  monthlyFeeStatusOptions,
  outstandingAmount,
  paidAmount,
  paymentMethodLabel,
  paymentMethodOptions,
} from "@/lib/finance";

async function loadAthleteDetails(id: string) {
  return getPrisma().athlete.findUnique({
    where: { id },
    include: {
      sportEvents: { include: { sportEvent: { include: { modality: true } } } },
      address: true,
      guardians: {
        include: { guardian: true },
        orderBy: { createdAt: "asc" },
      },
      schools: {
        include: { school: { include: { address: true } } },
        orderBy: [{ isCurrent: "desc" }, { startedAt: "desc" }],
      },
      medicalInfo: {
        include: {
          doctor: { include: { address: true } },
          surgeries: { orderBy: { surgeryDate: "desc" } },
        },
      },
      classes: {
        include: {
          trainingClass: {
            include: {
              modality: true,
              trainingLocation: true,
              teacher: true,
              teachers: { include: { staffMember: true } },
              assistants: { include: { staffMember: true } },
              schedules: { orderBy: [{ weekday: "asc" }, { startTime: "asc" }] },
            },
          },
        },
        orderBy: { joinedAt: "desc" },
      },
      competitions: {
        include: { competition: { include: { modality: true } }, eventResults: { include: { sportEvent: { include: { modality: true } } } } },
        orderBy: { createdAt: "desc" },
      },
      monthlyFees: {
        include: {
          financialGuardian: true,
          payments: { orderBy: { paidAt: "desc" } },
        },
        orderBy: [{ referenceYear: "desc" }, { referenceMonth: "desc" }],
      },
    },
  });
}

type AthleteDetails = NonNullable<Awaited<ReturnType<typeof loadAthleteDetails>>>;

type AthleteAttendanceRow = {
  id: string;
  attendanceDate: Date;
  status: AttendanceStatus;
  notes: string | null;
  trainingClass: {
    name: string;
    modality: {
      id: string;
      name: string;
    };
  };
  recordedByUser: {
    name: string | null;
  } | null;
};

type AttendanceClassOption = {
  id: string;
  name: string;
  modalityId: string;
  modalityName: string;
};

type GuardianLink = AthleteDetails["guardians"][number];

const schoolGradeOptions = [
  "Ensino Infantil",
  "1º ano do Ensino Fundamental I",
  "2º ano do Ensino Fundamental I",
  "3º ano do Ensino Fundamental I",
  "4º ano do Ensino Fundamental I",
  "5º ano do Ensino Fundamental I",
  "6º ano do Ensino Fundamental II",
  "7º ano do Ensino Fundamental II",
  "8º ano do Ensino Fundamental II",
  "9º ano do Ensino Fundamental II",
  "1º ano do Ensino Médio",
  "2º ano do Ensino Médio",
  "3º ano do Ensino Médio",
  "Ensino Especial",
];

const schoolShiftOptions = [
  { value: "morning", label: "Manhã" },
  { value: "afternoon", label: "Tarde" },
  { value: "full_time", label: "Integral" },
  { value: "night", label: "Noite" },
  { value: "not_informed", label: "Não informado" },
];

const schoolTypeOptions = [
  { value: "not_informed", label: "Não informado" },
  { value: "public", label: "Pública" },
  { value: "private", label: "Privada" },
  { value: "special", label: "Especial" },
  { value: "other", label: "Outra" },
];

type AtletaDetalhesPageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    aba?: string;
    turma?: string;
    modalidade?: string;
    dataInicial?: string;
    dataFinal?: string;
    status?: string;
    ano?: string;
    documentoStatus?: string;
    tipoDocumento?: string;
    erro?: string;
  }>;
};

export default async function AtletaDetalhesrage({
  params,
  searchParams,
}: AtletaDetalhesPageProps) {
  const user = await getCurrentUser();

  if (!user || !canViewAthletes(user.role)) {
    redirect("/acesso-negado");
  }

  const { id } = await params;
  const query = await searchParams;
  const athlete = await loadAthleteDetails(id);

  if (!athlete) {
    redirect("/admin/atletas");
  }

  const age = calculateAge(athlete.birthDate);
  const minor = isMinor(athlete.birthDate);
  const canManage = canManageAthletes(user.role);
  const canManageResponsible = canManageGuardians(user.role);
  const canViewFullGuardian = canViewFullGuardianData(user.role);
  const canManageMedical = canManageMedicalInfo(user.role);
  const canViewMedical = canViewMedicalSummary(user.role);
  const canViewFullMedical = canViewFullMedicalInfo(user.role);
  const canManageClasses = canManageTrainingStructure(user.role);
  const canViewClasses = canViewTrainingStructure(user.role);
  const canViewPresence = canViewAttendance(user.role);
  const canViewAthleteCompetitions = canViewCompetitions(user.role);
  const canManageFinance = canManageMonthlyFees(user.role);
  const canViewFinance = canViewMonthlyFees(user.role);
  const canManageDocumentos = canManageDocuments(user.role);
  const canViewDocumentos = canViewDocumentSummary(user.role);
  const canViewFullDocumentos = canViewFullDocuments(user.role);
  const availableEvents = query.aba === "competicoes" && canViewAthleteCompetitions ? await eligibleSportEvents(getPrisma(), athlete.id) : [];
  const availableClasses = canManageClasses
    ? await getPrisma().trainingClass.findMany({
        where: { isActive: true },
        include: { modality: true, trainingLocation: true, schedules: true },
        orderBy: { name: "asc" },
      })
    : [];
  const attendanceFilters = buildAttendanceFilters(query);
  const attendanceWhere = {
    athleteId: athlete.id,
    ...(attendanceFilters.modalityId ? { trainingClass: { modalityId: attendanceFilters.modalityId } } : {}),
    ...(attendanceFilters.trainingClassId
      ? { trainingClassId: attendanceFilters.trainingClassId }
      : {}),
    ...(attendanceFilters.status
      ? { status: attendanceFilters.status as AttendanceStatus }
      : {}),
    ...(attendanceFilters.dateFrom || attendanceFilters.dateTo
      ? {
          attendanceDate: {
            ...(attendanceFilters.dateFrom ? { gte: attendanceFilters.dateFrom } : {}),
            ...(attendanceFilters.dateTo ? { lte: attendanceFilters.dateTo } : {}),
          },
        }
      : {}),
  };
  const [attendanceRows, attendanceClassRows] = canViewPresence
    ? await Promise.all([
        getPrisma().attendance.findMany({
          where: attendanceWhere,
          include: {
            trainingClass: { include: { modality: true } },
            recordedByUser: true,
          },
          orderBy: { attendanceDate: "desc" },
        }),
        getPrisma().attendance.findMany({
          where: { athleteId: athlete.id },
          include: { trainingClass: { include: { modality: true } } },
          distinct: ["trainingClassId"],
          orderBy: { trainingClass: { name: "asc" } },
        }),
      ])
    : [[], []];
  const attendanceClassOptions = Array.from(
    new Map(
      [
        ...athlete.classes.map((link) => [
          link.trainingClassId,
          { id: link.trainingClassId, name: link.trainingClass.name, modalityId: link.trainingClass.modalityId, modalityName: link.trainingClass.modality.name },
        ]),
        ...attendanceClassRows.map((row) => [
          row.trainingClassId,
          { id: row.trainingClassId, name: row.trainingClass.name, modalityId: row.trainingClass.modalityId, modalityName: row.trainingClass.modality.name },
        ]),
      ].map(([id, value]) => [id, value as AttendanceClassOption])
    ).values()
  ).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const documentFilters = buildDocumentFilters(query);
  const documentWhere = {
    athleteId: athlete.id,
    ...(documentFilters.referenceYear
      ? { referenceYear: documentFilters.referenceYear }
      : {}),
    ...(documentFilters.status ? { status: documentFilters.status } : {}),
    ...(documentFilters.documentTypeId
      ? { documentTypeId: documentFilters.documentTypeId }
      : {}),
  };
  const [documentTypes, athleteDocuments] = canViewDocumentos
    ? await Promise.all([
        getPrisma().documentType.findMany({
          where: { isActive: true },
          orderBy: { name: "asc" },
        }),
        getPrisma().athleteDocument.findMany({
          where: documentWhere,
          include: {
            documentType: true,
            uploadedByUser: true,
            reviewedByUser: true,
          },
          orderBy: [{ referenceYear: "desc" }, { createdAt: "desc" }],
        }),
      ])
    : [[], []];
  const activeTab = query.aba ?? "dados";
  const visibleGuardianLinks = athlete.guardians.filter((link) => {
    if (user.role === "PROFESSOR" || user.role === "ASSISTENTE") {
      return link.isEmergencyContact;
    }

    if (user.role === "FINANCEIRO") {
      return link.isFinancialGuardian;
    }

    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-2xl font-black text-zinc-950 sm:text-3xl">
            {athlete.fullName}
          </h1>
          <p className="mt-2 text-sm leading-6 text-zinc-600">
            Detalhes básicos do atleta no sistema interno da JR.
          </p>
          {minor ? (
            <span className="mt-3 inline-flex items-center gap-2 rounded-md bg-jr-red/10 px-3 py-2 text-sm font-bold text-jr-red">
              <ShieldAlert className="size-4" aria-hidden="true" />
              Atleta menor de idade
            </span>
          ) : null}
        </div>
        {canManage ? (
          <div className="flex gap-2">
            <Button asChild variant="secondary">
              <Link href={`/admin/atletas/${athlete.id}/editar`}>
                <Edit className="size-4" aria-hidden="true" />
                Editar
              </Link>
            </Button>
            {athlete.status !== "inactive" ? (
              <form action={inactivateAthlete}>
                <input type="hidden" name="athleteId" value={athlete.id} />
                <Button type="submit" variant="ghost">
                  Inativar
                </Button>
              </form>
            ) : null}
          </div>
        ) : null}
      </div>

      <AthleteTabs athleteId={athlete.id} activeTab={activeTab} />

      {activeTab === "responsaveis" ? (
        <Responsiblerab
          athlete={athlete}
          links={visibleGuardianLinks}
          canManage={canManageResponsible}
          canViewFull={canViewFullGuardian}
        />
      ) : activeTab === "dados" ? (
        <GeneralDatarab athlete={athlete} age={age} />
      ) : activeTab === "escola" ? (
        <Schoolrab athlete={athlete} canManage={canManage} />
      ) : activeTab === "medico" ? (
        <Medicalrab
          athlete={athlete}
          canManage={canManageMedical}
          canViewMedical={canViewMedical}
          canViewFull={canViewFullMedical}
        />
      ) : activeTab === "turmas" ? (
        <Classesrab
          athlete={athlete}
          availableClasses={availableClasses}
          canManage={canManageClasses}
          canView={canViewClasses}
          error={query.erro}
        />
      ) : activeTab === "presenca" ? (
        <AttendanceTab
          athlete={athlete}
          canView={canViewPresence}
          attendances={attendanceRows}
          classOptions={attendanceClassOptions}
          filters={attendanceFilters}
        />
      ) : activeTab === "documentos" ? (
        <AthleteDocumentsTab
          athlete={athlete}
          documentTypes={documentTypes}
          documents={athleteDocuments}
          filters={documentFilters}
          canManage={canManageDocumentos}
          canView={canViewDocumentos}
          canViewFull={canViewFullDocumentos}
        />
      ) : activeTab === "competicoes" ? (
        <AthleteCompetitionsTab
          athlete={athlete}
          canView={canViewAthleteCompetitions}
          canManage={canManageClasses}
          availableEvents={availableEvents}
          error={query.erro}
        />
      ) : activeTab === "financeiro" ? (
        <AthleteFinanceTab
          athlete={athlete}
          canView={canViewFinance}
          canManage={canManageFinance}
        />
      ) : (
        <PlaceholderTab />
      )}
    </div>
  );
}

function GeneralDatarab({
  athlete,
  age,
}: {
  athlete: AthleteDetails;
  age: number | null;
}) {
  return (
    <>
      <section className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Foto 3x4</CardTitle>
          </CardHeader>
          <CardContent>
            <AthleteAvatar
              name={athlete.fullName}
              photoUrl={athlete.photoUrl}
              className="w-full"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Dados básicos</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Info label="Status" value={athleteStatusLabels[athlete.status]} />
            <Info label="Nome social / apelido" value={athlete.preferredName ?? "-"} />
            <Info label="Idade" value={age === null ? "Não informada" : `${age} anos`} />
            <Info label="Nascimento" value={formatDate(athlete.birthDate)} />
            <Info label="Ano da Matrícula" value={athlete.enrollmentYear?.toString() ?? "-"} />
            <Info label="Deficiências" value={disabilityLabels(athlete.disabilities)} />
            <Info label="CPF" value={athlete.cpf ?? "-"} />
            <Info label="RG" value={athlete.rg ?? "-"} />
            <Info label="Telefone" value={athlete.phone ?? "-"} />
            <Info label="E-mail" value={athlete.email ?? "-"} />
            <Info
              label="Sexo"
              value={athlete.gender ? genderLabels[athlete.gender] : "-"}
            />
            <Info label="Observações" value={athlete.notes ?? "-"} />
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Endereço</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Info label="CEP" value={athlete.address?.postalCode ?? "-"} />
          <Info label="Rua" value={athlete.address?.street ?? "-"} />
          <Info label="Número" value={athlete.address?.number ?? "-"} />
          <Info label="Complemento" value={athlete.address?.complement ?? "-"} />
          <Info label="Bairro" value={athlete.address?.neighborhood ?? "-"} />
          <Info label="Cidade" value={athlete.address?.city ?? "-"} />
          <Info label="Estado" value={athlete.address?.state ?? "-"} />
        </CardContent>
      </Card>
    </>
  );
}

function Schoolrab({
  athlete,
  canManage,
}: {
  athlete: AthleteDetails;
  canManage: boolean;
}) {
  const currentSchool = athlete.schools.find((link) => link.isCurrent);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Resumo escolar</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Info label="Situação escolar e profissional" value={educationStatusLabel(athlete.educationStatus)} />
          <Info label="Escola" value={currentSchool?.school.name ?? "-"} />
          <Info
            label="ripo da escola"
            value={schoolTypeLabel(currentSchool?.school.schoolType)}
          />
          <Info label="Série/Ano" value={currentSchool?.grade ?? "-"} />
          <Info label="rurno" value={schoolShiftLabel(currentSchool?.shift)} />
          <Info
            label="Matrícula escolar"
            value={currentSchool?.enrollmentNumber ?? "-"}
          />
          <Info label="Telefone da escola" value={currentSchool?.school.phone ?? "-"} />
          <Info label="E-mail da escola" value={currentSchool?.school.email ?? "-"} />
          <Info label="Início" value={formatDate(currentSchool?.startedAt)} />
          <Info label="Fim" value={formatDate(currentSchool?.endedAt)} />
        </CardContent>
      </Card>

      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle>Situação escolar e profissional</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={saveAthleteEducationStatus} className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
              <input type="hidden" name="athleteId" value={athlete.id} />
              <SelectInput
                label="Situação escolar e profissional"
                name="educationStatus"
                value={athlete.educationStatus}
                options={educationStatusOptions}
              />
              <Button type="submit">Salvar situação</Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle>{currentSchool ? "Editar escola" : "Cadastrar escola"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={saveAthleteSchool} className="space-y-6">
              <input type="hidden" name="athleteId" value={athlete.id} />
              {currentSchool ? (
                <input
                  type="hidden"
                  name="athleteSchoolId"
                  value={currentSchool.id}
                />
              ) : null}

              <div className="space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wide text-zinc-700">
                  Dados da escola
                </h3>
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="schoolName">Nome da escola</Label>
                    <Input
                      id="schoolName"
                      name="schoolName"
                      defaultValue={currentSchool?.school.name ?? ""}
                      required
                    />
                  </div>
                  <SelectInput
                    label="ripo da escola"
                    name="schoolType"
                    value={currentSchool?.school.schoolType}
                    options={schoolTypeOptions}
                  />
                  <TextInput
                    label="Telefone da escola"
                    name="schoolPhone"
                    value={currentSchool?.school.phone}
                  />
                  <TextInput
                    label="E-mail da escola"
                    name="schoolEmail"
                    value={currentSchool?.school.email}
                  />
                  <TextareaInput
                    label="Observações da escola"
                    name="schoolGeneralNotes"
                    value={currentSchool?.school.notes}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wide text-zinc-700">
                  Endereço da escola
                </h3>
                <div className="grid gap-5 md:grid-cols-2">
                  <TextInput
                    label="CEP"
                    name="schoolrostalCode"
                    value={currentSchool?.school.address?.postalCode}
                  />
                  <TextInput
                    label="Rua"
                    name="schoolStreet"
                    value={currentSchool?.school.address?.street}
                  />
                  <TextInput
                    label="Número"
                    name="schoolNumber"
                    value={currentSchool?.school.address?.number}
                  />
                  <TextInput
                    label="Complemento"
                    name="schoolComplement"
                    value={currentSchool?.school.address?.complement}
                  />
                  <TextInput
                    label="Bairro"
                    name="schoolNeighborhood"
                    value={currentSchool?.school.address?.neighborhood}
                  />
                  <TextInput
                    label="Cidade"
                    name="schoolCity"
                    value={currentSchool?.school.address?.city}
                  />
                  <TextInput
                    label="Estado"
                    name="schoolState"
                    value={currentSchool?.school.address?.state}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wide text-zinc-700">
                  Dados do atleta na escola
                </h3>
                <div className="grid gap-5 md:grid-cols-2">
                  <TextInput
                    label="Número da matrícula escolar"
                    name="enrollmentNumber"
                    value={currentSchool?.enrollmentNumber}
                  />
                  <SelectInput
                    label="Série/Ano"
                    name="grade"
                    value={currentSchool?.grade}
                    options={schoolGradeOptions}
                  />
                  <SelectInput
                    label="rurno"
                    name="shift"
                    value={currentSchool?.shift}
                    options={schoolShiftOptions}
                  />
                  <div className="space-y-2">
                    <Label htmlFor="startedAt">Data de início</Label>
                    <Input
                      id="startedAt"
                      name="startedAt"
                      type="date"
                      defaultValue={toDateInputValue(currentSchool?.startedAt)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endedAt">Data de fim</Label>
                    <Input
                      id="endedAt"
                      name="endedAt"
                      type="date"
                      defaultValue={toDateInputValue(currentSchool?.endedAt)}
                    />
                  </div>
                  <label className="flex items-center gap-3 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-semibold text-zinc-800 md:col-span-2">
                    <input
                      type="checkbox"
                      name="isCurrent"
                      defaultChecked={currentSchool?.isCurrent ?? true}
                      className="size-4 rounded border-zinc-300 accent-jr-red"
                    />
                    Escola atual do atleta
                  </label>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wide text-zinc-700">
                  Contatos da escola
                </h3>
                <div className="grid gap-5 md:grid-cols-2">
                  <TextInput
                    label="Nome da coordenadora"
                    name="coordinatorName"
                    value={currentSchool?.school.coordinatorName}
                  />
                  <TextInput
                    label="Telefone da coordenadora"
                    name="coordinatorPhone"
                    value={currentSchool?.school.coordinatorPhone}
                  />
                  <TextInput
                    label="E-mail da coordenadora"
                    name="coordinatorEmail"
                    value={currentSchool?.school.coordinatorEmail}
                  />
                  <TextInput
                    label="Nome do professor/contato pedagógico"
                    name="pedagogicalContactName"
                    value={currentSchool?.school.pedagogicalContactName}
                  />
                  <TextInput
                    label="Telefone do professor/contato pedagógico"
                    name="pedagogicalContactPhone"
                    value={currentSchool?.school.pedagogicalContactPhone}
                  />
                  <TextInput
                    label="E-mail do professor/contato pedagógico"
                    name="pedagogicalContactEmail"
                    value={currentSchool?.school.pedagogicalContactEmail}
                  />
                  <TextInput
                    label="Cargo/função do contato"
                    name="pedagogicalContactRole"
                    value={currentSchool?.school.pedagogicalContactRole}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wide text-zinc-700">
                  Apoio / AT
                </h3>
                <div className="grid gap-5 md:grid-cols-2">
                  <TextInput
                    label="Nome do AT"
                    name="therapeuticCompanionName"
                    value={currentSchool?.therapeuticCompanionName}
                  />
                  <TextInput
                    label="Telefone do AT"
                    name="therapeuticCompanionPhone"
                    value={currentSchool?.therapeuticCompanionPhone}
                  />
                  <TextInput
                    label="E-mail do AT"
                    name="therapeuticCompanionEmail"
                    value={currentSchool?.therapeuticCompanionEmail}
                  />
                  <TextareaInput
                    label="Observações do AT"
                    name="therapeuticCompanionNotes"
                    value={currentSchool?.therapeuticCompanionNotes}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wide text-zinc-700">
                  Observações
                </h3>
                <TextareaInput
                  label="Observações escolares do atleta"
                  name="schoolNotes"
                  value={currentSchool?.schoolNotes}
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit">
                  {currentSchool ? "Salvar escola" : "Cadastrar escola"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function schoolTypeLabel(value: string | null | undefined) {
  return schoolTypeOptions.find((option) => option.value === value)?.label ?? "-";
}

function schoolShiftLabel(value: string | null | undefined) {
  return schoolShiftOptions.find((option) => option.value === value)?.label ?? "-";
}

function Medicalrab({
  athlete,
  canManage,
  canViewMedical,
  canViewFull,
}: {
  athlete: AthleteDetails;
  canManage: boolean;
  canViewMedical: boolean;
  canViewFull: boolean;
}) {
  const medicalInfo = athlete.medicalInfo;
  const missingEmergencyContact =
    !medicalInfo?.emergencyMedicalContact || !medicalInfo?.emergencyMedicalPhone;

  if (!canViewMedical) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Acesso restrito</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm font-semibold text-zinc-600">
            Seu perfil não possui permissão para visualizar dados médicos deste
            atleta.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {missingEmergencyContact ? (
          <Badge className="border-zinc-300 bg-zinc-100 text-zinc-800">
            Sem contato médico/emergência
          </Badge>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Resumo para treino</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Info
            label="Apto para atividade física"
            value={fitLabel(medicalInfo?.isFitForPhysicalActivity)}
          />
          <Info
            label="Restrições para treino"
            value={medicalInfo?.physicalRestrictions ?? "-"}
          />
          <Info label="Alergias relevantes" value={medicalInfo?.allergies ?? "-"} />
          <Info
            label="Contato de emergência"
            value={medicalInfo?.emergencyMedicalContact ?? "-"}
          />
          <Info
            label="Telefone de emergência"
            value={medicalInfo?.emergencyMedicalPhone ?? "-"}
          />
        </CardContent>
      </Card>

      {canViewFull ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Médico principal</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Info label="Nome" value={medicalInfo?.doctor?.fullName ?? "-"} />
              <Info
                label="Especialidade"
                value={medicalInfo?.doctor?.specialty ?? "-"}
              />
              <Info label="CRM" value={medicalInfo?.doctor?.crm ?? "-"} />
              <Info label="Telefone" value={medicalInfo?.doctor?.phone ?? "-"} />
              <Info label="E-mail" value={medicalInfo?.doctor?.email ?? "-"} />
              <Info
                label="Clínica/Hospital"
                value={medicalInfo?.doctor?.clinicName ?? "-"}
              />
              <Info label="Cidade" value={medicalInfo?.doctor?.address?.city ?? "-"} />
              <Info label="Estado" value={medicalInfo?.doctor?.address?.state ?? "-"} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Informações de saúde</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Info
                label="Medicamentos de uso contínuo"
                value={medicalInfo?.continuousMedication ?? "-"}
              />
              <Info
                label="Condição/observação relevante para treino"
                value={medicalInfo?.trainingNotes ?? "-"}
              />
              <Info
                label="Observações médicas internas"
                value={medicalInfo?.internalMedicalNotes ?? "-"}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Cirurgias</CardTitle>
            </CardHeader>
            <CardContent>
              {medicalInfo?.surgeries.length ? (
                <div className="divide-y divide-zinc-200 rounded-md border border-zinc-200">
                  {medicalInfo.surgeries.map((surgery) => (
                    <div
                      key={surgery.id}
                      className="grid gap-2 p-4 sm:grid-cols-[1fr_180px]"
                    >
                      <Info label="Cirurgia" value={surgery.name} />
                      <Info
                        label="Data"
                        value={formatDate(surgery.surgeryDate)}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm font-semibold text-zinc-600">
                  Nenhuma cirurgia informada.
                </p>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}

      {canManage ? <MedicalForm athlete={athlete} /> : null}
    </div>
  );
}

function MedicalForm({ athlete }: { athlete: AthleteDetails }) {
  const medicalInfo = athlete.medicalInfo;
  const doctor = medicalInfo?.doctor;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Editar Médico/Saúde</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={saveAthleteMedicalInfo} className="space-y-6">
          <input type="hidden" name="athleteId" value={athlete.id} />

          <div className="space-y-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-zinc-700">
              Médico principal
            </h3>
            <div className="grid gap-5 md:grid-cols-2">
              <TextInput label="Nome do médico" name="doctorName" value={doctor?.fullName} />
              <TextInput
                label="Especialidade"
                name="doctorSpecialty"
                value={doctor?.specialty}
              />
              <TextInput label="CRM" name="doctorCrm" value={doctor?.crm} />
              <TextInput label="Telefone" name="doctorPhone" value={doctor?.phone} />
              <TextInput label="E-mail" name="doctorEmail" value={doctor?.email} />
              <TextInput
                label="Clínica/Hospital"
                name="doctorClinicName"
                value={doctor?.clinicName}
              />
              <TextInput
                label="CEP"
                name="doctorrostalCode"
                value={doctor?.address?.postalCode}
              />
              <TextInput label="Rua" name="doctorStreet" value={doctor?.address?.street} />
              <TextInput
                label="Número"
                name="doctorNumber"
                value={doctor?.address?.number}
              />
              <TextInput
                label="Complemento"
                name="doctorComplement"
                value={doctor?.address?.complement}
              />
              <TextInput
                label="Bairro"
                name="doctorNeighborhood"
                value={doctor?.address?.neighborhood}
              />
              <TextInput label="Cidade" name="doctorCity" value={doctor?.address?.city} />
              <TextInput label="Estado" name="doctorState" value={doctor?.address?.state} />
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-zinc-700">
              Informações de saúde
            </h3>
            <div className="grid gap-5 md:grid-cols-2">
              <TextareaInput
                label="Restrições para atividade física"
                name="physicalRestrictions"
                value={medicalInfo?.physicalRestrictions}
              />
              <TextareaInput
                label="Alergias relevantes"
                name="allergies"
                value={medicalInfo?.allergies}
              />
              <TextareaInput
                label="Medicamentos de uso contínuo"
                name="continuousMedication"
                value={medicalInfo?.continuousMedication}
              />
              <TextareaInput
                label="Condição/observação relevante para treino"
                name="trainingNotes"
                value={medicalInfo?.trainingNotes}
              />
              <TextInput
                label="Contato de emergência médica"
                name="emergencyMedicalContact"
                value={medicalInfo?.emergencyMedicalContact}
              />
              <TextInput
                label="Telefone de emergência médica"
                name="emergencyMedicalPhone"
                value={medicalInfo?.emergencyMedicalPhone}
              />
            </div>
          </div>

          <SurgeryFields surgeries={medicalInfo?.surgeries ?? []} />

          <div className="space-y-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-zinc-700">
              Resumo para treino
            </h3>
            <div className="grid gap-5 md:grid-cols-2">
              <SelectInput
                label="Atleta apto para atividade física"
                name="isFitForPhysicalActivity"
                value={booleanSelectValue(medicalInfo?.isFitForPhysicalActivity)}
                options={[
                  { value: "not_informed", label: "Não informado" },
                  { value: "true", label: "Sim" },
                  { value: "false", label: "Não" },
                ]}
              />
              <TextareaInput
                label="Observações médicas internas"
                name="internalMedicalNotes"
                value={medicalInfo?.internalMedicalNotes}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit">Salvar dados médicos</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function fitLabel(value: boolean | null | undefined) {
  if (value === true) {
    return "Sim";
  }

  if (value === false) {
    return "Não";
  }

  return "Não informado";
}

function booleanSelectValue(value: boolean | null | undefined) {
  if (value === true) {
    return "true";
  }

  if (value === false) {
    return "false";
  }

  return "not_informed";
}

type AvailableClass = {
  id: string;
  name: string;
  modality: { name: string };
  trainingLocation: { name: string };
  schedules: Array<{ weekday: number }>;
};

function Classesrab({
  athlete,
  availableClasses,
  canManage,
  canView,
  error,
}: {
  athlete: AthleteDetails;
  availableClasses: AvailableClass[];
  canManage: boolean;
  canView: boolean;
  error?: string;
}) {
  const linkedClassIds = new Set(athlete.classes.map((link) => link.trainingClassId));
  const classOptions = availableClasses.filter(
    (trainingClass) => !linkedClassIds.has(trainingClass.id)
  );

  if (!canView) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Acesso restrito</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm font-semibold text-zinc-600">
            Seu perfil não possui permissão para visualizar turmas deste atleta.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {error === "vinculo-invalido" ? <p role="alert" className="rounded-md border border-jr-red/20 bg-jr-red/10 p-3 text-sm font-semibold text-jr-red">Confira o status e as datas de cada turma. A data de saída não pode ser anterior à entrada.</p> : null}
      <Card>
        <CardHeader>
          <CardTitle>Turmas vinculadas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {athlete.classes.length === 0 ? (
            <p className="text-sm font-semibold text-zinc-600">
              Nenhuma turma vinculada.
            </p>
          ) : null}
          {athlete.classes.map((link) => (
            <div
              key={link.id}
              className="rounded-md border border-zinc-200 bg-white p-4"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row">
                <div>
                  <h3 className="text-base font-black text-zinc-950">
                    {link.trainingClass.name}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-zinc-700">
                    {link.trainingClass.modality.name} •{" "}
                    {link.trainingClass.trainingLocation.name}
                  </p>
                  <p className="mt-1 text-sm text-zinc-600">
                    Treinadores: {trainingClassTrainerNames(link.trainingClass).join(", ") || "-"}
                  </p>
                  <p className="mt-1 text-sm text-zinc-600">
                    Assistentes:{" "}
                    {link.trainingClass.assistants
                      .map((assistant) => assistant.staffMember.fullName)
                      .join(", ") || "-"}
                  </p>
                  <p className="mt-1 text-sm text-zinc-600">
                    Horários:{" "}
                    {link.trainingClass.schedules
                      .map(
                        (schedule) =>
                          scheduleLabel(schedule)
                      )
                      .join("; ") || "-"}
                  </p>
                  <p className="mt-1 text-sm text-zinc-600">
                    Entrada: {formatDate(link.joinedAt)} • Saída: {formatDate(link.leftAt)}
                  </p>
                  <p className="mt-1 text-sm text-zinc-600">Dias do atleta: {[...new Set(link.weekdays.length ? link.weekdays : link.trainingClass.schedules.map((schedule) => schedule.weekday))].map(weekdayLabel).join(", ") || "Não informado"}</p>
                </div>
                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <Badge>{athleteClassStatusLabel(link.status)}</Badge>

                </div>
              </div>
              {canManage ? (
                <form action={updateAthleteClassEnrollment} className="mt-4 space-y-4 border-t border-zinc-200 pt-4">
                  <input type="hidden" name="athleteId" value={athlete.id} />
                  <input type="hidden" name="athleteClassId" value={link.id} />
                  <AthleteClassFields id={link.id} joinedAt={toDateInputValue(link.joinedAt)} leftAt={toDateInputValue(link.leftAt)} status={link.status} notes={link.notes ?? ""} weekdays={link.weekdays} classWeekdays={link.trainingClass.schedules.map((schedule) => schedule.weekday)} />
                  <div className="flex justify-end"><Button type="submit">Salvar vínculo desta turma</Button></div>
                </form>
              ) : null}
            </div>
          ))}
        </CardContent>
      </Card>

      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle>Vincular novas turmas</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={linkAthleteToClass} className="space-y-5">
              <input type="hidden" name="athleteId" value={athlete.id} />
              {classOptions.length === 0 ? (
                <p className="rounded-md border border-dashed border-zinc-300 bg-zinc-50 p-4 text-sm font-semibold text-zinc-600">Todas as turmas ativas já possuem vínculo com este atleta. Edite os vínculos acima para atualizar datas ou status.</p>
              ) : <AthleteClassSelector classes={classOptions} />}
              <div className="flex justify-end"><Button type="submit" disabled={classOptions.length === 0}>Vincular turmas selecionadas</Button></div>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function parseFilterDate(value: string | undefined, endOfDay = false) {
  if (!value) {
    return null;
  }

  return new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`);
}

function buildAttendanceFilters(query: {
  turma?: string;
  modalidade?: string;
  dataInicial?: string;
  dataFinal?: string;
  status?: string;
}) {
  const dateFrom = parseFilterDate(query.dataInicial);
  const rawDateTo = parseFilterDate(query.dataFinal, true);
  const dateTo = dateFrom && rawDateTo && rawDateTo < dateFrom ? null : rawDateTo;
  const status =
    query.status && query.status !== "all"
      ? attendanceStatusOptions.find((option) => option.value === query.status)?.value
      : null;

  return {
    modalityId: query.modalidade || null,
    trainingClassId: query.turma || null,
    dateFrom,
    dateTo,
    status,
    dataInicial: query.dataInicial ?? "",
    dataFinal: dateTo ? query.dataFinal ?? "" : "",
    rawDataFinal: query.dataFinal ?? "",
    hasInvalidDateRange: Boolean(dateFrom && rawDateTo && rawDateTo < dateFrom),
  };
}

function buildDocumentFilters(query: {
  ano?: string;
  documentoStatus?: string;
  tipoDocumento?: string;
  erro?: string;
}) {
  const parsedYear = query.ano ? Number.parseInt(query.ano, 10) : Number.NaN;
  const referenceYear = Number.isFinite(parsedYear)
    ? parsedYear
    : currentReferenceYear();
  const status =
    query.documentoStatus && query.documentoStatus !== "all"
      ? documentStatusOptions.find(
          (option) => option.value === query.documentoStatus
        )?.value
      : null;

  return {
    referenceYear,
    status,
    documentTypeId: query.tipoDocumento || null,
    ano: String(referenceYear),
    documentoStatus: query.documentoStatus ?? "all",
    tipoDocumento: query.tipoDocumento ?? "",
    erro: query.erro ?? "",
  };
}

function AttendanceTab({
  athlete,
  canView,
  attendances,
  classOptions,
  filters,
}: {
  athlete: AthleteDetails;
  canView: boolean;
  attendances: AthleteAttendanceRow[];
  classOptions: AttendanceClassOption[];
  filters: ReturnType<typeof buildAttendanceFilters>;
}) {
  if (!canView) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Acesso restrito</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm font-semibold text-zinc-600">
            Seu perfil não possui permissão para visualizar presença deste atleta.
          </p>
        </CardContent>
      </Card>
    );
  }

  const summary = attendanceSummary(attendances);
  const modalitySummary = attendanceByModality(attendances);
  const modalityOptions = [...new Map(classOptions.map((item) => [item.modalityId, { id: item.modalityId, name: item.modalityName }])).values()]
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Filtros de presença</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-zinc-600">As chamadas salvas nas turmas aparecem aqui automaticamente, vinculadas à modalidade de cada treino.</p>
          <form className="grid gap-4 md:grid-cols-6">
            <input type="hidden" name="aba" value="presenca" />
            <div className="space-y-2">
              <Label htmlFor="modalidadePresenca">Modalidade</Label>
              <select id="modalidadePresenca" name="modalidade" defaultValue={filters.modalityId ?? ""} className="h-11 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm font-semibold text-zinc-950">
                <option value="">Todas as modalidades</option>
                {modalityOptions.map((modality) => <option key={modality.id} value={modality.id}>{modality.name}</option>)}
              </select>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="turma">Turma</Label>
              <select
                id="turma"
                name="turma"
                defaultValue={filters.trainingClassId ?? ""}
                className="h-11 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm font-semibold text-zinc-950 outline-none focus:border-jr-red focus:ring-2 focus:ring-jr-red/15"
              >
                <option value="">Todas as turmas</option>
                {classOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.modalityName} — {option.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="dataInicial">Data inicial</Label>
              <Input
                id="dataInicial"
                name="dataInicial"
                type="date"
                defaultValue={filters.dataInicial}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dataFinal">Data final</Label>
              <Input
                id="dataFinal"
                name="dataFinal"
                type="date"
                defaultValue={filters.rawDataFinal}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <select
                id="status"
                name="status"
                defaultValue={filters.status ?? "all"}
                className="h-11 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm font-semibold text-zinc-950 outline-none focus:border-jr-red focus:ring-2 focus:ring-jr-red/15"
              >
                <option value="all">Todos</option>
                {attendanceStatusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            {filters.hasInvalidDateRange ? (
              <div className="rounded-md border border-jr-red/20 bg-jr-red/10 p-3 text-sm font-bold text-jr-red md:col-span-6">
                Data final não pode ser anterior à data inicial.
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2 md:col-span-6 md:justify-end">
              <Button asChild variant="secondary">
                <Link href={`/admin/atletas/${athlete.id}?aba=presenca`}>
                  Limpar filtros
                </Link>
              </Button>
              <Button type="submit">Filtrar</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <SummaryCard label="Total de registros" value={String(summary.total)} />
        <SummaryCard label="Presenças" value={String(summary.present)} />
        <SummaryCard label="Faltas" value={String(summary.absent)} />
        <SummaryCard label="Faltas justificadas" value={String(summary.justified)} />
        <SummaryCard label="Percentual de presença" value={`${summary.percentage}%`} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Presença por modalidade</CardTitle>
          <p className="mt-2 text-sm text-zinc-600">Resumo dos registros conforme os filtros selecionados. Presenças incluem atrasos e participação parcial.</p>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-zinc-100 text-xs uppercase text-zinc-600">
              <tr>
                <th className="px-4 py-3">Modalidade</th>
                <th className="px-4 py-3">Chamadas</th>
                <th className="px-4 py-3">Presenças</th>
                <th className="px-4 py-3">Faltas</th>
                <th className="px-4 py-3">Faltas justificadas</th>
                <th className="px-4 py-3">Frequência</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {modalitySummary.map((modality) => (
                <tr key={modality.id}>
                  <td className="px-4 py-3 font-bold text-zinc-950">{modality.name}</td>
                  <td className="px-4 py-3">{modality.total}</td>
                  <td className="px-4 py-3">{modality.present}</td>
                  <td className="px-4 py-3">{modality.absent}</td>
                  <td className="px-4 py-3">{modality.justified}</td>
                  <td className="px-4 py-3">{modality.percentage}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          {modalitySummary.length === 0 ? <p className="p-4 text-sm text-zinc-600">Nenhuma chamada registrada para os filtros selecionados.</p> : null}
        </CardContent>
      </Card>

    <Card>
      <CardHeader>
        <CardTitle>Histórico de presença</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto p-0">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-zinc-100 text-xs uppercase text-zinc-600">
            <tr>
              <th className="px-4 py-3">Data</th>
              <th className="px-4 py-3">Turma</th>
              <th className="px-4 py-3">Modalidade</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Observação</th>
              <th className="px-4 py-3">Registrado por</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {attendances.map((attendance) => (
              <tr key={attendance.id}>
                <td className="px-4 py-3">
                  {formatDate(attendance.attendanceDate)}
                </td>
                <td className="px-4 py-3 font-bold text-zinc-950">
                  {attendance.trainingClass.name}
                </td>
                <td className="px-4 py-3">
                  {attendance.trainingClass.modality.name}
                </td>
                <td className="px-4 py-3">
                  <Badge>{attendanceStatusLabel(attendance.status)}</Badge>
                </td>
                <td className="px-4 py-3 text-zinc-600">
                  {attendance.notes ?? "-"}
                </td>
                <td className="px-4 py-3 text-zinc-600">
                  {attendance.recordedByUser?.name ?? "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {attendances.length === 0 ? (
          <div className="p-4 text-sm font-semibold text-zinc-600">
            Nenhum registro de presença encontrado.
          </div>
        ) : null}
      </CardContent>
    </Card>
    </div>
  );
}

function AthleteCompetitionsTab({ athlete, canView, canManage, availableEvents, error }: {
  athlete: AthleteDetails;
  canView: boolean;
  canManage: boolean;
  availableEvents: Array<{ id: string; name: string; modality: { name: string } }>;
  error?: string;
}) {
  if (!canView) return <Card><CardHeader><CardTitle>Acesso restrito</CardTitle></CardHeader><CardContent>Seu perfil não possui permissão para visualizar competições deste atleta.</CardContent></Card>;
  const selected = new Set(athlete.sportEvents.map((link) => link.sportEventId));
  return <div className="space-y-4">
    <Card><CardHeader><CardTitle>Provas em que o atleta compete</CardTitle></CardHeader><CardContent>
      <p className="mb-4 text-sm text-zinc-600">Selecione uma ou mais provas das modalidades em que o atleta treina.</p>
      {error === "prova-invalida" ? <p role="alert" className="mb-3 text-sm font-semibold text-jr-red">Escolha apenas provas das modalidades em que este atleta treina.</p> : null}
      {canManage ? <form action={saveAthleteSportEvents} className="space-y-4">
        <input type="hidden" name="athleteId" value={athlete.id} />
        <div className="grid gap-3 md:grid-cols-2">{availableEvents.map((event) => <label key={event.id} className="flex min-h-11 items-center gap-3 rounded-md border border-zinc-200 p-3 text-sm"><input type="checkbox" name="sportEventId" value={event.id} defaultChecked={selected.has(event.id)} className="size-4 accent-jr-red" /><span><strong>{event.name}</strong><span className="block text-xs text-zinc-600">{event.modality.name}</span></span></label>)}</div>
        {!availableEvents.length ? <p className="text-sm text-zinc-600">Nenhuma prova disponível nas modalidades treinadas. Cadastre as provas no menu Provas e confira as turmas do atleta.</p> : null}
        <div className="flex justify-end"><Button type="submit">Salvar provas do atleta</Button></div>
      </form> : <p className="text-sm text-zinc-700">{athlete.sportEvents.map((link) => `${link.sportEvent.modality.name} — ${link.sportEvent.name}`).join(", ") || "Nenhuma prova selecionada."}</p>}
    </CardContent></Card>
    <Card><CardHeader><CardTitle>Histórico de competições</CardTitle></CardHeader><CardContent className="overflow-x-auto p-0">
      <table className="w-full min-w-[820px] text-left text-sm"><thead className="bg-zinc-100 text-xs uppercase text-zinc-600"><tr>{["Competição", "Data", "Modalidade", "Prova", "Resultado", "Medalha", "Observações"].map((label) => <th key={label} className="px-4 py-3">{label}</th>)}</tr></thead>
      <tbody className="divide-y divide-zinc-200">{athlete.competitions.map((link) => (link.eventResults.length ? link.eventResults : [null]).map((result) => <tr key={result?.id ?? link.id}>
        <td className="px-4 py-3 font-bold"><Link href={`/admin/competicoes/${link.competitionId}`}>{link.competition.name}</Link></td>
        <td className="px-4 py-3">{formatDate(link.competition.startsAt)}</td>
        <td className="px-4 py-3">{result?.sportEvent.modality.name ?? link.competition.modality?.name ?? "-"}</td>
        <td className="px-4 py-3">{result?.sportEvent.name ?? "Não informada"}</td>
        <td className="px-4 py-3">{result ? result.result ?? "-" : link.result ?? "-"}{(result?.placement ?? (!result ? link.placement : null)) ? ` · Colocação: ${result?.placement ?? link.placement}` : ""}</td>
        <td className="px-4 py-3">{medalLabel(result ? result.medal : link.medal)}</td>
        <td className="px-4 py-3">{result ? result.notes ?? "-" : link.notes ?? "-"}</td>
      </tr>))}</tbody></table>
      {!athlete.competitions.length ? <p className="p-5 text-sm text-zinc-600">Nenhuma competição registrada para este atleta.</p> : null}
    </CardContent></Card>
  </div>;
}

function AthleteFinanceTab({
  athlete,
  canView,
  canManage,
}: {
  athlete: AthleteDetails;
  canView: boolean;
  canManage: boolean;
}) {
  if (!canView) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Acesso restrito</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm font-semibold text-zinc-600">
            Seu perfil não possui permissão para visualizar financeiro deste atleta.
          </p>
        </CardContent>
      </Card>
    );
  }

  const financialGuardians = athlete.guardians.filter(
    (link) => link.isFinancialGuardian
  );
  const defaultMonthlyFee = athlete.monthlyFeeAmount;
  const todayParts = new Intl.DateTimeFormat("en", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const today = ["year", "month", "day"].map((type) => todayParts.find((part) => part.type === type)?.value).join("-");

  return (
    <div className="space-y-4">
      {financialGuardians.length === 0 ? (
        <div className="rounded-md border border-jr-red/20 bg-jr-red/10 p-3 text-sm font-bold text-jr-red">
          Atleta sem responsável financeiro cadastrado.
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Resumo financeiro</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Info
            label="Responsável financeiro principal"
            value={financialGuardians[0]?.guardian.fullName ?? "-"}
          />
          <Info
            label="Valor mensal padrão"
            value={defaultMonthlyFee ? formatCurrency(defaultMonthlyFee) : "-"}
          />
          <Info
            label="Contribuições"
            value={String(athlete.monthlyFees.length)}
          />
          <Info
            label="Saldo em aberto"
            value={formatCurrency(
              athlete.monthlyFees.reduce(
                (total, fee) => total + outstandingAmount(fee),
                0
              )
            )}
          />
        </CardContent>
      </Card>

      <AthletePaymentCalendar
        today={today}
        fees={athlete.monthlyFees.map((fee) => ({
          id: fee.id,
          referenceMonth: fee.referenceMonth,
          referenceYear: fee.referenceYear,
          dueDate: fee.dueDate.toISOString().slice(0, 10),
          amount: fee.amount.toFixed(2),
          discountAmount: fee.discountAmount.toFixed(2),
          status: effectiveMonthlyFeeStatus(fee),
          payments: fee.payments.map((payment) => ({
            id: payment.id,
            date: payment.paidAt.toISOString().slice(0, 10),
            amount: payment.amount.toFixed(2),
            method: payment.method,
            notes: payment.notes,
          })),
        }))}
      />

      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle>Valor mensal combinado</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={updateAthleteMonthlyFeeAmount} className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
              <input type="hidden" name="athleteId" value={athlete.id} />
              <TextInput
                label="Valor da contribuição do atleta"
                name="monthlyFeeAmount"
                value={
                  athlete.monthlyFeeAmount
                    ? athlete.monthlyFeeAmount.toString().replace(".", ",")
                    : ""
                }
              />
              <Button type="submit">Salvar valor combinado</Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle>Lançar contribuição</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={createMonthlyFee} className="grid gap-4 md:grid-cols-3">
              <input type="hidden" name="athleteId" value={athlete.id} />
              <SelectInput
                label="Responsável financeiro"
                name="financialGuardianId"
                options={financialGuardians.map((link) => ({
                  value: link.guardianId,
                  label: link.guardian.fullName,
                }))}
              />
              <TextInput label="Mês" name="referenceMonth" value="" />
              <TextInput label="Ano" name="referenceYear" value={String(new Date().getFullYear())} />
              <TextInput
                label="Valor"
                name="amount"
                value={
                  athlete.monthlyFeeAmount
                    ? athlete.monthlyFeeAmount.toString().replace(".", ",")
                    : ""
                }
              />
              <TextInput label="Desconto" name="discountAmount" value="0,00" />
              <div className="space-y-2">
                <Label htmlFor="dueDate">Vencimento</Label>
                <Input id="dueDate" name="dueDate" type="date" required />
              </div>
              <SelectInput
                label="Status"
                name="status"
                value="open"
                options={monthlyFeeStatusOptions}
              />
              <TextareaInput label="Observações" name="notes" />
              <div className="flex justify-end md:col-span-3">
                <Button type="submit">Salvar contribuição</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Histórico financeiro</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {athlete.monthlyFees.map((fee) => {
            const status = effectiveMonthlyFeeStatus(fee);
            const lastPayment = fee.payments[0];

            return (
              <div
                key={fee.id}
                className="rounded-md border border-zinc-200 bg-white p-4"
              >
                <div className="grid gap-3 lg:grid-cols-6">
                  <Info
                    label="Competência"
                    value={`${String(fee.referenceMonth).padStart(2, "0")}/${fee.referenceYear}`}
                  />
                  <Info label="Vencimento" value={formatDate(fee.dueDate)} />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                      Status
                    </p>
                    <Badge className={monthlyFeeStatusClass(status)}>
                      {monthlyFeeStatusLabel(status)}
                    </Badge>
                  </div>
                  <Info label="Valor" value={formatCurrency(fee.amount)} />
                  <Info label="Pago" value={formatCurrency(paidAmount(fee.payments))} />
                  <Info label="Saldo" value={formatCurrency(outstandingAmount(fee))} />
                  <Info
                    label="Forma de pagamento"
                    value={lastPayment ? paymentMethodLabel(lastPayment.method) : "-"}
                  />
                  <Info
                    label="Responsável financeiro"
                    value={fee.financialGuardian?.fullName ?? "-"}
                  />
                  <Info label="Observações" value={fee.notes ?? "-"} />
                </div>

                {canManage ? (
                  <div className="mt-4 grid gap-3 rounded-md border border-zinc-200 bg-zinc-50 p-3">
                    <form action={registerPayment} className="grid gap-3 md:grid-cols-5">
                      <input type="hidden" name="monthlyFeeId" value={fee.id} />
                      <input type="hidden" name="athleteId" value={athlete.id} />
                      <TextInput label="Valor pago" name="amountPaid" value="" />
                      <div className="space-y-2">
                        <Label htmlFor={`paidAt-${fee.id}`}>Data de pagamento</Label>
                        <Input id={`paidAt-${fee.id}`} name="paidAt" type="date" required />
                      </div>
                      <SelectInput
                        label="Forma"
                        name="paymentMethod"
                        value="not_informed"
                        options={paymentMethodOptions}
                      />
                      <TextInput label="Observações" name="paymentNotes" value="" />
                      <div className="flex items-end">
                        <Button type="submit" size="sm">Registrar pagamento</Button>
                      </div>
                    </form>
                    <div className="flex flex-wrap justify-end gap-2">
                      <form action={markMonthlyFeeExempt}>
                        <input type="hidden" name="monthlyFeeId" value={fee.id} />
                        <input type="hidden" name="athleteId" value={athlete.id} />
                        <Button type="submit" variant="secondary" size="sm">
                          Marcar isento
                        </Button>
                      </form>
                      <form action={cancelMonthlyFee}>
                        <input type="hidden" name="monthlyFeeId" value={fee.id} />
                        <input type="hidden" name="athleteId" value={athlete.id} />
                        <Button type="submit" variant="ghost" size="sm">
                          Cancelar contribuição
                        </Button>
                      </form>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}

          {athlete.monthlyFees.length === 0 ? (
            <p className="text-sm font-semibold text-zinc-600">
              Nenhuma contribuição lançada para este atleta.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs font-black uppercase text-zinc-500">{label}</p>
        <p className="mt-2 text-2xl font-black text-zinc-950">{value}</p>
      </CardContent>
    </Card>
  );
}

function Responsiblerab({
  athlete,
  links,
  canManage,
  canViewFull,
}: {
  athlete: AthleteDetails;
  links: GuardianLink[];
  canManage: boolean;
  canViewFull: boolean;
}) {
  const hasLegalGuardian = athlete.guardians.some((link) => link.isLegalGuardian);
  const hasEmergencyContact = athlete.guardians.some(
    (link) => link.isEmergencyContact
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="space-y-2">
          {isMinor(athlete.birthDate) && !hasLegalGuardian ? (
            <Badge className="border-jr-red/25 bg-jr-red/10 text-jr-red">
              Pendência: atleta menor sem responsável legal
            </Badge>
          ) : null}
          {athlete.status === "active" && !hasEmergencyContact ? (
            <Badge className="border-zinc-300 bg-zinc-100 text-zinc-800">
              Recomendado: cadastrar contato de emergência
            </Badge>
          ) : null}
        </div>
        {canManage ? (
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href={`/admin/responsaveis/novo?athleteId=${athlete.id}`}>
                Novo responsável
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href={`/admin/atletas/${athlete.id}/responsaveis/vincular`}>
                Vincular existente
              </Link>
            </Button>
          </div>
        ) : null}
      </div>

      {links.map((link) => (
        <Card key={link.id}>
          <CardContent className="grid gap-4 pt-5 lg:grid-cols-[96px_1fr]">
            <PersonAvatar
              name={link.guardian.fullName}
              photoUrl={link.guardian.photoUrl}
              className="w-24"
            />
            <div className="space-y-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row">
                <div>
                  <h2 className="text-lg font-black text-zinc-950">
                    {link.guardian.fullName}
                  </h2>
                  <p className="text-sm font-semibold text-zinc-600">
                    {relationshipLabel(link.relationship)}
                  </p>
                </div>
                {canManage ? (
                  <Button asChild variant="secondary" size="sm">
                    <Link href={`/admin/responsaveis/${link.guardian.id}/editar`}>
                      Editar dados
                    </Link>
                  </Button>
                ) : null}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Info label="Telefone" value={link.guardian.phone ?? "-"} />
                <Info
                  label="WhatsApp"
                  value={canViewFull ? link.guardian.whatsapp ?? "-" : "-"}
                />
                <Info
                  label="E-mail"
                  value={canViewFull ? link.guardian.email ?? "-" : "-"}
                />
                <Info
                  label="CPF"
                  value={canViewFull ? link.guardian.cpf ?? "-" : "-"}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {link.isLegalGuardian ? <Badge>Responsável legal</Badge> : null}
                {link.isFinancialGuardian ? <Badge>Responsável financeiro</Badge> : null}
                {link.isEmergencyContact ? <Badge>Contato de emergência</Badge> : null}
                {link.canPickup ? <Badge>Autorizado a retirar</Badge> : null}
              </div>

              {canManage ? (
                <LinkEditorForm athleteId={athlete.id} link={link} />
              ) : null}
            </div>
          </CardContent>
        </Card>
      ))}

      {links.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm font-semibold text-zinc-500">
            Nenhum responsável disponível para o seu perfil.
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function TextInput({
  label,
  name,
  value,
}: {
  label: string;
  name: string;
  value?: string | null;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} defaultValue={value ?? ""} />
    </div>
  );
}

function TextareaInput({
  label,
  name,
  value,
}: {
  label: string;
  name: string;
  value?: string | null;
}) {
  return (
    <div className="space-y-2 md:col-span-2">
      <Label htmlFor={name}>{label}</Label>
      <textarea
        id={name}
        name={name}
        defaultValue={value ?? ""}
        rows={3}
        className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 outline-none focus:border-jr-red focus:ring-2 focus:ring-jr-red/15"
      />
    </div>
  );
}

function SelectInput({
  label,
  name,
  value,
  options,
}: {
  label: string;
  name: string;
  value?: string | null;
  options: Array<string | { value: string; label: string }>;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <select
        id={name}
        name={name}
        defaultValue={value ?? ""}
        className="h-11 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm font-semibold text-zinc-950 outline-none focus:border-jr-red focus:ring-2 focus:ring-jr-red/15"
      >
        <option value="">Selecione</option>
        {options.map((option) => (
          <option
            key={typeof option === "string" ? option : option.value}
            value={typeof option === "string" ? option : option.value}
          >
            {typeof option === "string" ? option : option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function toDateInputValue(date: Date | null | undefined) {
  if (!date) {
    return "";
  }

  return date.toISOString().slice(0, 10);
}

function LinkEditorForm({
  athleteId,
  link,
}: {
  athleteId: string;
  link: GuardianLink;
}) {
  return (
    <>
      <form
        action={updateAthleteGuardian}
        className="grid gap-3 rounded-md border border-zinc-200 bg-zinc-50 p-3"
      >
        <input type="hidden" name="athleteGuardianId" value={link.id} />
        <input type="hidden" name="athleteId" value={athleteId} />
        <div className="space-y-2">
          <Label htmlFor={`relationship-${link.id}`}>Grau de parentesco</Label>
          <select
            id={`relationship-${link.id}`}
            name="relationship"
            defaultValue={link.relationship}
            className="h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm font-semibold text-zinc-950 outline-none focus:border-jr-red focus:ring-2 focus:ring-jr-red/15"
          >
            {relationshipOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <LinkCheckbox
            name="isLegalGuardian"
            label="Responsável legal"
            defaultChecked={link.isLegalGuardian}
          />
          <LinkCheckbox
            name="isFinancialGuardian"
            label="Responsável financeiro"
            defaultChecked={link.isFinancialGuardian}
          />
          <LinkCheckbox
            name="isEmergencyContact"
            label="Contato de emergência"
            defaultChecked={link.isEmergencyContact}
          />
          <LinkCheckbox
            name="canPickup"
            label="Autorizado a retirar"
            defaultChecked={link.canPickup}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`linkNotes-${link.id}`}>Observações do vínculo</Label>
          <textarea
            id={`linkNotes-${link.id}`}
            name="linkNotes"
            defaultValue={link.notes ?? ""}
            rows={2}
            className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 outline-none focus:border-jr-red focus:ring-2 focus:ring-jr-red/15"
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button type="submit" variant="secondary" size="sm">
            Salvar vínculo
          </Button>
        </div>
      </form>

      <form action={removeAthleteGuardian} className="flex justify-end">
        <input type="hidden" name="athleteGuardianId" value={link.id} />
        <input type="hidden" name="athleteId" value={athleteId} />
        <Button type="submit" variant="ghost" size="sm">
          Remover vínculo
        </Button>
      </form>
    </>
  );
}

function LinkCheckbox({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="flex items-center gap-3 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm font-semibold text-zinc-800">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="size-4 rounded border-zinc-300 accent-jr-red"
      />
      {label}
    </label>
  );
}

function PlaceholderTab() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Módulo preparado</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-6 text-zinc-600">
          Esta aba será implementada em card futuro. Neste card, apenas a aba
          Responsáveis está ativa.
        </p>
      </CardContent>
    </Card>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-zinc-950">{value}</p>
    </div>
  );
}

function trainingClassTrainerNames(trainingClass: {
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
