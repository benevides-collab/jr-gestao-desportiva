import Link from "next/link";

type AthleteTabsProps = {
  athleteId: string;
  activeTab: string;
};

const tabs = [
  ["dados", "Dados gerais"],
  ["responsaveis", "Responsáveis"],
  ["escola", "Escola"],
  ["medico", "Médico/Saúde"],
  ["documentos", "Documentos"],
  ["turmas", "Turmas"],
  ["presenca", "Presença"],
  ["competicoes", "Competições"],
  ["financeiro", "Financeiro"],
];

export function AthleteTabs({ athleteId, activeTab }: AthleteTabsProps) {
  return (
    <nav className="flex min-w-0 max-w-full gap-2 overflow-x-auto border-b border-zinc-200 pb-3" aria-label="Seções do atleta" tabIndex={0}>
      {tabs.map(([value, label]) => (
        <Link
          key={value}
          href={`/admin/atletas/${athleteId}${value === "dados" ? "" : `?aba=${value}`}`}
          className={`shrink-0 whitespace-nowrap rounded-md px-3 py-2 text-sm font-bold ${
            activeTab === value
              ? "bg-jr-red text-white"
              : "bg-white text-zinc-700 hover:bg-zinc-100"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
