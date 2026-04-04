import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { format, getDay } from 'date-fns';
import { tr as trLocale } from 'date-fns/locale/tr';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  FileDown,
  FileSpreadsheet,
} from 'lucide-react';
import { tr } from '../i18n/tr';
import { useWorkEntries } from '../hooks/useWorkEntries';
import { useHolidays } from '../hooks/useHolidays';
import { formatMinutesToHours } from '../utils/overtime';
import { exportToPDF, exportToExcel } from '../utils/exportReport';

export function MonthlyReport() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const { entries } = useWorkEntries(year, month);
  const { isHoliday, getHolidayName } = useHolidays(year);

  const totals = useMemo(() => {
    let totalOvertime = 0;
    let totalKm = 0;
    entries.forEach((e) => {
      totalOvertime += e.overtimeMinutes;
      totalKm += e.totalKm;
    });
    return { totalOvertime, totalKm };
  }, [entries]);

  const navigateMonth = (dir: number) => {
    let newMonth = month + dir;
    let newYear = year;
    if (newMonth < 0) {
      newMonth = 11;
      newYear--;
    } else if (newMonth > 11) {
      newMonth = 0;
      newYear++;
    }
    setMonth(newMonth);
    setYear(newYear);
  };

  const handleExportPDF = () => {
    exportToPDF({ year, month, entries, isHoliday, getHolidayName });
  };

  const handleExportExcel = () => {
    exportToExcel({ year, month, entries, isHoliday, getHolidayName });
  };

  const getDayType = (dateStr: string) => {
    const d = new Date(dateStr);
    const dow = getDay(d);
    if (dow === 0 || dow === 6) return { label: tr.report.weekend, color: 'text-holiday' };
    const hName = getHolidayName(dateStr);
    if (hName) return { label: hName, color: 'text-holiday' };
    if (isHoliday(dateStr)) return { label: tr.report.holiday, color: 'text-holiday' };
    return { label: tr.report.workday, color: 'text-text-muted' };
  };

  return (
    <div className="px-4 pt-2 pb-24">
      {/* Month Navigator */}
      <div className="flex items-center justify-between mb-4">
        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => navigateMonth(-1)}
          className="p-2 rounded-xl bg-white shadow-sm border border-border"
        >
          <ChevronLeft size={22} className="text-text-secondary" />
        </motion.button>

        <motion.h1
          key={`${year}-${month}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-lg font-bold text-text"
        >
          {tr.calendar.months[month]} {year}
        </motion.h1>

        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => navigateMonth(1)}
          className="p-2 rounded-xl bg-white shadow-sm border border-border"
        >
          <ChevronRight size={22} className="text-text-secondary" />
        </motion.button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-overtime-light rounded-2xl p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-1.5">
            <Clock size={16} className="text-overtime" />
            <span className="text-xs text-overtime font-medium">Fazla Mesai</span>
          </div>
          <div className="text-3xl font-bold text-overtime">
            {formatMinutesToHours(totals.totalOvertime)}
          </div>
        </div>
        <div className="bg-km-light rounded-2xl p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-1.5">
            <MapPin size={16} className="text-km" />
            <span className="text-xs text-km font-medium">Kilometre</span>
          </div>
          <div className="text-3xl font-bold text-km">
            {totals.totalKm.toFixed(0)}
            <span className="text-lg ml-1">km</span>
          </div>
        </div>
      </div>

      {/* Table */}
      {entries.length > 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-border overflow-hidden mb-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-primary text-white">
                  <th className="py-2.5 px-3 text-left font-medium">{tr.report.date}</th>
                  <th className="py-2.5 px-2 text-left font-medium">{tr.report.type}</th>
                  <th className="py-2.5 px-2 text-center font-medium">{tr.report.start}</th>
                  <th className="py-2.5 px-2 text-center font-medium">{tr.report.end}</th>
                  <th className="py-2.5 px-2 text-center font-medium">Konum</th>
                  <th className="py-2.5 px-2 text-center font-medium">Mesai</th>
                  <th className="py-2.5 px-3 text-center font-medium">KM</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, i) => {
                  const d = new Date(entry.date);
                  const dayType = getDayType(entry.date);
                  return (
                    <tr
                      key={entry.date}
                      className={i % 2 === 0 ? 'bg-white' : 'bg-bg'}
                    >
                      <td className="py-2 px-3 font-medium text-text">
                        <div>{format(d, 'dd.MM')}</div>
                        <div className="text-xs text-text-muted">
                          {format(d, 'EEE', { locale: trLocale })}
                        </div>
                      </td>
                      <td className={`py-2 px-2 text-xs font-medium ${dayType.color}`}>
                        {dayType.label}
                      </td>
                      <td className="py-2 px-2 text-center text-text-secondary">
                        {entry.startTime}
                      </td>
                      <td className="py-2 px-2 text-center text-text-secondary">
                        {entry.endTime}
                      </td>
                      <td className="py-2 px-2 text-center text-xs text-success font-medium">
                        {entry.location || 'SSH'}
                      </td>
                      <td className={`py-2 px-2 text-center font-semibold ${
                        entry.overtimeMinutes > 0 ? 'text-overtime' : 'text-text-muted'
                      }`}>
                        {entry.overtimeMinutes > 0
                          ? formatMinutesToHours(entry.overtimeMinutes)
                          : '-'}
                      </td>
                      <td className="py-2 px-3 text-center text-km font-medium">
                        {entry.totalKm > 0 ? entry.totalKm : '-'}
                      </td>
                    </tr>
                  );
                })}
                {/* Totals Row */}
                <tr className="bg-gray-100 font-bold border-t-2 border-border">
                  <td colSpan={5} className="py-2.5 px-3 text-right text-text">
                    {tr.report.total}
                  </td>
                  <td className="py-2.5 px-2 text-center text-overtime">
                    {formatMinutesToHours(totals.totalOvertime)}
                  </td>
                  <td className="py-2.5 px-3 text-center text-km">
                    {totals.totalKm.toFixed(0)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-border p-8 text-center mb-4">
          <p className="text-text-muted">{tr.report.noData}</p>
        </div>
      )}

      {/* Export Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={handleExportPDF}
          disabled={entries.length === 0}
          className={`flex items-center justify-center gap-2 py-3.5 rounded-2xl font-semibold shadow-sm transition-all ${
            entries.length === 0
              ? 'bg-gray-200 text-gray-400'
              : 'bg-holiday text-white active:opacity-90'
          }`}
        >
          <FileDown size={20} />
          {tr.report.exportPdf}
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={handleExportExcel}
          disabled={entries.length === 0}
          className={`flex items-center justify-center gap-2 py-3.5 rounded-2xl font-semibold shadow-sm transition-all ${
            entries.length === 0
              ? 'bg-gray-200 text-gray-400'
              : 'bg-success text-white active:opacity-90'
          }`}
        >
          <FileSpreadsheet size={20} />
          {tr.report.exportExcel}
        </motion.button>
      </div>
    </div>
  );
}
