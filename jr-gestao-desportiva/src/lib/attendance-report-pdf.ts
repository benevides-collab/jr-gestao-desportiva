import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import type { AttendanceReport } from "@/lib/attendance-report";
import { formatPercent } from "@/lib/reports";

export function createAttendancePdf(report: AttendanceReport) {
  const doc = new jsPDF({ format: "a4", compress: true });
  const margin = 15;
  let y = 20;
  const text = (value: string, size = 10, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    const lines: string[] = doc.splitTextToSize(value, 180);
    for (const line of lines) {
      if (y > 275) { doc.addPage(); y = 20; }
      doc.text(line, margin, y);
      y += size * 0.45 + 1;
    }
  };
  doc.setProperties({ title: "Relatório de presença - Projeto JR" });
  text("PROJETO JR", 10, true);
  y += 4;
  text("Relatório de presença", 19, true);
  y += 3;
  text(`Período: ${report.period}`);
  if (report.athlete) text(`Atleta: ${report.athlete}`);
  if (report.status) text(`Filtro de status: ${report.status}`);
  y += 3;
  text(`${report.summary.present} presenças / ${report.summary.total} registros - ${formatPercent(report.summary.percentage)} de presença`, 12, true);
  text("Frequência calculada sobre todos os registros do período. Sem treino não conta como falta.", 8);
  if (report.status) text("O filtro de status seleciona as linhas; a frequência considera o período completo.", 8);
  for (const section of report.sections) {
    if (y > 235) { doc.addPage(); y = 20; }
    y += 8;
    text(section.title, 13, true);
    for (const context of section.context) text(context, 9);
    text(section.summary.replace("·", "-"), 9, true);
    y += 3;
    autoTable(doc, {
      startY: y,
      head: [section.columns], body: section.rows,
      margin: { left: margin, right: margin, top: 20, bottom: 18 },
      styles: { font: "helvetica", fontSize: 9, cellPadding: 3, overflow: "linebreak" },
      headStyles: { fillColor: [161, 28, 60], textColor: 255 },
      alternateRowStyles: { fillColor: [247, 247, 248] },
      rowPageBreak: "avoid",
      didDrawPage: (data) => { y = data.cursor?.y ?? 20; },
    });
    y += 3;
  }
  if (!report.sections.length) { y += 10; text("Nenhum registro encontrado para os filtros selecionados."); }
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(100);
    doc.text(`Projeto JR - Relatório de presença | Página ${page} de ${pages}`, margin, 287);
  }
  return doc;
}
