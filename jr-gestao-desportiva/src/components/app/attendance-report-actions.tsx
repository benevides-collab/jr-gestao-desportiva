"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { AttendanceReport } from "@/lib/attendance-report";

export function AttendanceReportActions({ report, exportHref }: { report: AttendanceReport; exportHref: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  useEffect(() => {
    let cancelled = false;
    import("@/lib/attendance-report-pdf").then(({ createAttendancePdf }) => {
      if (cancelled) return;
      const blob = createAttendancePdf(report).output("blob");
      setFile(new File([blob], "relatorio-presenca.pdf", { type: "application/pdf" }));
    }).catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [report]);

  function download() {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url; link.download = file.name; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  async function share() {
    if (!file) return;
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: "Relatório de presença - Projeto JR", files: [file] });
      } else {
        download();
        setMessage("O PDF foi baixado. Anexe o arquivo no WhatsApp, e-mail ou aplicativo de sua preferência.");
      }
    } catch (cause) {
      if (cause instanceof Error && cause.name === "AbortError") return;
      setMessage("Não foi possível compartilhar. Use Baixar PDF e envie o arquivo pelo aplicativo de sua preferência.");
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="secondary"><a href={exportHref}>Exportar CSV</a></Button>
        <Button disabled={!file} onClick={download}>{!file && !error ? "Preparando PDF…" : "Baixar PDF"}</Button>
        <Button variant="secondary" disabled={!file} onClick={share}>Compartilhar</Button>
      </div>
      <p role="status" className="max-w-xl text-sm text-zinc-600">{error ? "Não foi possível preparar o PDF. Atualize a página para tentar novamente." : message}</p>
    </div>
  );
}
