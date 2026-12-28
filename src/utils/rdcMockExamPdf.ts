import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { RdcMockExamDefinition, RdcMockExamEvaluation } from '../data/rdcMockExams';

function sanitizePdfText(value: string): string {
  return value.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/—/g, '-').replace(/·/g, '-');
}

export function exportRdcMockExamPdf(params: {
  learnerName: string;
  exam: RdcMockExamDefinition;
  evaluation: RdcMockExamEvaluation;
}): void {
  const { learnerName, exam, evaluation } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const generatedDate = new Date().toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const minsUsed = Math.floor(evaluation.durationUsedSeconds / 60);
  const secsUsed = evaluation.durationUsedSeconds % 60;

  // Header banner (matches syscohadaPdf.ts visual identity)
  doc.setFillColor(15, 76, 129);
  doc.rect(0, 0, pageWidth, 42, 'F');
  doc.setFillColor(56, 189, 248);
  doc.rect(0, 42, pageWidth, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('ACADEMIE PROGRESSIVE AEHS - EXAMEN BLANC CHRONOMETRE (RDC)', 14, 15);

  doc.setFontSize(18);
  doc.text(sanitizePdfText(`${exam.code} - Rapport de Correction`), 14, 26);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(sanitizePdfText(`Candidat : ${learnerName} | Conditions reelles (sans aide IA)`), 14, 34);

  // KPI summary boxes
  const kpis = [
    { label: 'SCORE OBTENU', value: `${evaluation.scorePoints} / ${evaluation.maxPoints}` },
    { label: 'POURCENTAGE', value: `${evaluation.percentage} %` },
    { label: 'MENTION', value: sanitizePdfText(evaluation.mention) },
    { label: 'TEMPS UTILISE', value: `${minsUsed} min ${String(secsUsed).padStart(2, '0')} s` },
  ];

  const boxWidth = (pageWidth - 28 - 9) / 4;
  kpis.forEach((k, idx) => {
    const x = 14 + idx * (boxWidth + 3);
    doc.setFillColor(239, 243, 248);
    doc.setDrawColor(217, 225, 236);
    doc.roundedRect(x, 51, boxWidth, 18, 2, 2, 'FD');
    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text(k.label, x + 3, 57);
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(idx === 2 ? 8 : 10.5);
    doc.text(k.value, x + 3, 64.5);
  });

  // Meta note
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    sanitizePdfText(
      `Epreuve : ${exam.levelLabel} | Date : ${generatedDate} | Seuil de reussite : ${exam.passingPercent}% | IA desactivee pendant l'epreuve.`
    ),
    14,
    77
  );

  // Detailed correction table
  const rows = evaluation.corrections.map((c, index) => {
    const q = exam.questions[index];
    const studentAnswer =
      c.selectedIndex >= 0 && q.options[c.selectedIndex] ? q.options[c.selectedIndex] : 'Non repondu';
    const expectedAnswer = q.options[c.correctIndex] || '';
    return [
      `${index + 1}. ${sanitizePdfText(c.subject)}`,
      sanitizePdfText(studentAnswer),
      sanitizePdfText(expectedAnswer),
      c.isCorrect ? `OK (${c.pointsEarned}/${c.maxPoints})` : `0/${c.maxPoints}`,
      sanitizePdfText(c.explanation),
    ];
  });

  autoTable(doc, {
    startY: 82,
    head: [['Matiere', 'Votre reponse', 'Bonne reponse', 'Note', 'Explication']],
    body: rows,
    theme: 'grid',
    headStyles: {
      fillColor: [15, 76, 129],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
    },
    bodyStyles: { fontSize: 7.5, textColor: [15, 23, 42] },
    columnStyles: {
      0: { cellWidth: 26, fontStyle: 'bold' },
      1: { cellWidth: 30 },
      2: { cellWidth: 30 },
      3: { cellWidth: 20, halign: 'center', fontStyle: 'bold' },
      4: { cellWidth: 'auto' },
    },
    margin: { left: 14, right: 14, bottom: 18 },
  });

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(7.5);
    doc.text(
      `AEHS - Rapport officiel simule ${exam.code} | Page ${p}/${totalPages} | Pre-monetisation : 0 AC`,
      14,
      pageHeight - 8
    );
  }

  const safeCode = exam.code.toLowerCase();
  doc.save(`AEHS_Examen_Blanc_${safeCode}_${new Date().toISOString().slice(0, 10)}.pdf`);
}
