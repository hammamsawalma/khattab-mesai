import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { format, getDay } from 'date-fns';
import { tr as trLocale } from 'date-fns/locale/tr';
import { tr } from '../i18n/tr';
import { formatMinutesToHours, formatMinutesToDecimal } from './overtime';
import type { WorkEntry } from '../models/types';

interface ReportData {
  year: number;
  month: number;
  entries: WorkEntry[];
  isHoliday: (date: string) => boolean;
  getHolidayName: (date: string) => string | null;
}

function getDayType(
  dateStr: string,
  isHoliday: (d: string) => boolean,
  getHolidayName: (d: string) => string | null
): string {
  const d = new Date(dateStr);
  const dow = getDay(d);
  if (dow === 0 || dow === 6) return tr.report.weekend;
  const hName = getHolidayName(dateStr);
  if (hName) return hName;
  if (isHoliday(dateStr)) return tr.report.holiday;
  return tr.report.workday;
}

function buildTableRows(data: ReportData) {
  const rows: string[][] = [];
  for (const entry of data.entries) {
    const d = new Date(entry.date);
    rows.push([
      format(d, 'dd.MM.yyyy'),
      format(d, 'EEE', { locale: trLocale }),
      getDayType(entry.date, data.isHoliday, data.getHolidayName),
      entry.startTime,
      entry.endTime,
      entry.location || 'SSH',
      formatMinutesToHours(entry.overtimeMinutes),
      entry.totalKm > 0 ? String(entry.totalKm) : '-',
    ]);
  }
  return rows;
}

export function exportToPDF(data: ReportData) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const monthName = tr.calendar.months[data.month];
  const title = `Fazla Mesai Raporu — ${monthName} ${data.year}`;

  doc.setFontSize(16);
  doc.text(title, 14, 20);

  const totalOvertime = data.entries.reduce(
    (sum, e) => sum + e.overtimeMinutes,
    0
  );
  const totalKm = data.entries.reduce((sum, e) => sum + e.totalKm, 0);

  doc.setFontSize(11);
  doc.text(
    `Toplam Fazla Mesai: ${formatMinutesToHours(totalOvertime)} (${formatMinutesToDecimal(totalOvertime)} saat)`,
    14,
    30
  );
  doc.text(`Toplam Kilometre: ${totalKm.toFixed(1)} km`, 14, 37);
  doc.text(`Kayıtlı Gün: ${data.entries.length}`, 14, 44);

  const rows = buildTableRows(data);

  autoTable(doc, {
    startY: 50,
    head: [
      [
        tr.report.date,
        tr.report.day,
        tr.report.type,
        tr.report.start,
        tr.report.end,
        'Konum',
        tr.report.overtimeH,
        tr.report.km,
      ],
    ],
    body: rows,
    foot: [
      [
        '',
        '',
        '',
        '',
        '',
        tr.report.total,
        formatMinutesToHours(totalOvertime),
        `${totalKm.toFixed(1)}`,
      ],
    ],
    styles: { fontSize: 9, cellPadding: 2 },
    headStyles: { fillColor: [30, 64, 175] },
    footStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  doc.save(`mesai-rapor-${data.year}-${String(data.month + 1).padStart(2, '0')}.pdf`);
}

export function exportToExcel(data: ReportData) {
  const monthName = tr.calendar.months[data.month];

  const headers = [
    tr.report.date,
    tr.report.day,
    tr.report.type,
    tr.report.start,
    tr.report.end,
    'Konum',
    `${tr.report.overtimeH} (saat)`,
    `${tr.report.overtimeH} (dakika)`,
    tr.report.km,
  ];

  const rows = data.entries.map((entry) => {
    const d = new Date(entry.date);
    return [
      format(d, 'dd.MM.yyyy'),
      format(d, 'EEEE', { locale: trLocale }),
      getDayType(entry.date, data.isHoliday, data.getHolidayName),
      entry.startTime,
      entry.endTime,
      entry.location || 'SSH',
      parseFloat(formatMinutesToDecimal(entry.overtimeMinutes)),
      entry.overtimeMinutes,
      entry.totalKm,
    ];
  });

  const totalOvertime = data.entries.reduce(
    (sum, e) => sum + e.overtimeMinutes,
    0
  );
  const totalKm = data.entries.reduce((sum, e) => sum + e.totalKm, 0);

  rows.push([
    '',
    '',
    '',
    '',
    '',
    'TOPLAM',
    parseFloat(formatMinutesToDecimal(totalOvertime)),
    totalOvertime,
    totalKm,
  ]);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);

  // Set column widths
  ws['!cols'] = [
    { wch: 12 },
    { wch: 12 },
    { wch: 15 },
    { wch: 10 },
    { wch: 10 },
    { wch: 15 },
    { wch: 14 },
    { wch: 14 },
    { wch: 8 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `${monthName} ${data.year}`);
  XLSX.writeFile(
    wb,
    `mesai-rapor-${data.year}-${String(data.month + 1).padStart(2, '0')}.xlsx`
  );
}
