import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  SYSCOHADA_CLASS_LABELS,
  SyscohadaAccountEntry,
  SyscohadaClassNumber,
} from '../data/syscohadaPlanComptable';

const CLASS_COLORS: Record<SyscohadaClassNumber, [number, number, number]> = {
  1: [15, 76, 129],
  2: [3, 105, 161],
  3: [13, 148, 136],
  4: [21, 128, 61],
  5: [4, 120, 87],
  6: [180, 83, 9],
  7: [109, 40, 217],
  8: [159, 18, 57],
  9: [51, 65, 85],
};

function sanitizePdfText(value: string): string {
  return value.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/—/g, '-').replace(/·/g, '-');
}

export function exportSyscohadaPdf(
  accounts: SyscohadaAccountEntry[],
  referentielLabel = 'SYSCOHADA Révisé (Classes 1 à 9)'
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const generatedDate = new Date().toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  // Cover / Title Banner
  doc.setFillColor(15, 76, 129);
  doc.rect(0, 0, pageWidth, 42, 'F');
  doc.setFillColor(56, 189, 248);
  doc.rect(0, 42, pageWidth, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('ACADEMIE PROGRESSIVE AEHS - REFERENTIEL COMPTABLE OFFICIEL', 14, 15);

  doc.setFontSize(19);
  doc.text('Plan Comptable General', 14, 26);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'normal');
  doc.text(sanitizePdfText(referentielLabel), 14, 34);

  // KPI summary boxes
  const reformCount = accounts.filter((a) => a.isReform2018).length;
  const distinctClasses = new Set(accounts.map((a) => a.classNumber)).size;

  const kpis = [
    { label: 'COMPTES INCLUS', value: String(accounts.length) },
    { label: 'CLASSES COUVERTES', value: `${distinctClasses} / 9` },
    { label: 'NOUVEAUTES REFORME 2018', value: String(reformCount) },
    { label: 'EDITION GENEREE LE', value: sanitizePdfText(generatedDate) },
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
    doc.setFontSize(idx === 3 ? 8.5 : 11);
    doc.text(k.value, x + 3, 64.5);
  });

  // Class summary table
  let cursorY = 78;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Sommaire des classes du referentiel', 14, cursorY);

  const summaryRows = ([1, 2, 3, 4, 5, 6, 7, 8, 9] as SyscohadaClassNumber[])
    .map((num) => {
      const count = accounts.filter((a) => a.classNumber === num).length;
      if (count === 0) return null;
      return [
        `Classe ${num}`,
        sanitizePdfText(SYSCOHADA_CLASS_LABELS[num].replace(/^Classe \d+\s*[—-]\s*/, '')),
        String(count),
      ];
    })
    .filter((r): r is [string, string, string] => r !== null);

  autoTable(doc, {
    startY: cursorY + 3,
    head: [['Classe', 'Intitule officiel', 'Comptes']],
    body: summaryRows,
    theme: 'grid',
    headStyles: {
      fillColor: [15, 76, 129],
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: 'bold',
    },
    bodyStyles: { fontSize: 8, textColor: [15, 23, 42] },
    columnStyles: {
      0: { cellWidth: 22, fontStyle: 'bold' },
      2: { cellWidth: 20, halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  // Detailed accounts grouped by class
  const classesPresent = ([1, 2, 3, 4, 5, 6, 7, 8, 9] as SyscohadaClassNumber[]).filter((num) =>
    accounts.some((a) => a.classNumber === num)
  );

  for (const classNum of classesPresent) {
    const classAccounts = accounts.filter((a) => a.classNumber === classNum);
    const rgb = CLASS_COLORS[classNum] || [15, 76, 129];
    doc.addPage();

    doc.setFillColor(rgb[0], rgb[1], rgb[2]);
    doc.roundedRect(14, 14, pageWidth - 28, 12, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(sanitizePdfText(SYSCOHADA_CLASS_LABELS[classNum]), 18, 21.5);
    doc.setFontSize(8.5);
    doc.text(`${classAccounts.length} comptes`, pageWidth - 18, 21.5, { align: 'right' });

    const bodyRows = classAccounts.map((acc) => [
      acc.code,
      sanitizePdfText(acc.label),
      sanitizePdfText(acc.nature),
      acc.isReform2018 ? '2018' : '',
    ]);

    autoTable(doc, {
      startY: 30,
      head: [['Code', 'Libelle officiel du compte', 'Nature', 'Ref.']],
      body: bodyRows,
      theme: 'striped',
      headStyles: {
        fillColor: rgb,
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: 'bold',
      },
      bodyStyles: { fontSize: 7.4, textColor: [15, 23, 42], cellPadding: 1.8 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { cellWidth: 18, fontStyle: 'bold', textColor: rgb },
        1: { cellWidth: 108 },
        2: { cellWidth: 42 },
        3: { cellWidth: 14, halign: 'center', fontStyle: 'bold' },
      },
      margin: { top: 20, bottom: 16, left: 14, right: 14 },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 3 && data.cell.raw === '2018') {
          data.cell.styles.textColor = [15, 76, 129];
        }
      },
    });
  }

  // Footers & page numbering across all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(217, 225, 236);
    doc.line(14, pageHeight - 10, pageWidth - 14, pageHeight - 10);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(
      "Academie d'Excellence & Hautes Sciences (AEHS) - Plan Comptable SYSCOHADA Revise (AUDCIF)",
      14,
      pageHeight - 6
    );
    doc.text(`Page ${p} / ${totalPages}`, pageWidth - 14, pageHeight - 6, { align: 'right' });
  }

  const slug = referentielLabel.toLowerCase().includes('syscohada')
    ? 'plan_comptable_syscohada_revise_aehs.pdf'
    : 'plan_comptable_aehs.pdf';
  doc.save(slug);
}
