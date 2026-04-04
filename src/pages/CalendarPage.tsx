import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  format,
  isToday,
  isSameMonth,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import { tr } from '../i18n/tr';
import { useWorkEntries } from '../hooks/useWorkEntries';
import { useHolidays } from '../hooks/useHolidays';
import { formatMinutesToHours } from '../utils/overtime';

export function CalendarPage() {
  const navigate = useNavigate();
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const { entries } = useWorkEntries(year, month);
  const { isHoliday } = useHolidays(year);

  const currentDate = new Date(year, month, 1);
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Offset for the first day of the month (Monday = 0)
  const firstDayOffset = (getDay(monthStart) + 6) % 7;

  const entryMap = useMemo(() => {
    const map = new Map<string, { overtime: number; km: number }>();
    entries.forEach((e) => {
      map.set(e.date, { overtime: e.overtimeMinutes, km: e.totalKm });
    });
    return map;
  }, [entries]);

  const totals = useMemo(() => {
    let totalOvertime = 0;
    let totalKm = 0;
    entries.forEach((e) => {
      totalOvertime += e.overtimeMinutes;
      totalKm += e.totalKm;
    });
    return { totalOvertime, totalKm, workDays: entries.length };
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

  const handleDayClick = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    navigate(`/?date=${dateStr}`);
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
        <div className="bg-overtime-light rounded-2xl p-3 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <Clock size={14} className="text-overtime" />
            <span className="text-xs text-overtime font-medium">
              {tr.calendar.totalOvertime}
            </span>
          </div>
          <div className="text-2xl font-bold text-overtime">
            {formatMinutesToHours(totals.totalOvertime)}
          </div>
        </div>
        <div className="bg-km-light rounded-2xl p-3 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <MapPin size={14} className="text-km" />
            <span className="text-xs text-km font-medium">
              {tr.calendar.totalKm}
            </span>
          </div>
          <div className="text-2xl font-bold text-km">
            {totals.totalKm.toFixed(0)} km
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white rounded-2xl shadow-sm border border-border p-3">
        {/* Day Headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {tr.calendar.days.map((day, i) => (
            <div
              key={day}
              className={`text-center text-xs font-semibold py-1 ${
                i >= 5 ? 'text-holiday' : 'text-text-muted'
              }`}
            >
              {day}
            </div>
          ))}
        </div>

        {/* Day Cells */}
        <div className="grid grid-cols-7 gap-1">
          {/* Empty cells for offset */}
          {Array.from({ length: firstDayOffset }).map((_, i) => (
            <div key={`empty-${i}`} className="aspect-square" />
          ))}

          {days.map((date) => {
            const dateStr = format(date, 'yyyy-MM-dd');
            const entry = entryMap.get(dateStr);
            const dayNum = getDay(date);
            const weekend = dayNum === 0 || dayNum === 6;
            const holiday = isHoliday(dateStr);
            const today_check = isToday(date);
            const hasEntry = !!entry;

            return (
              <motion.button
                key={dateStr}
                whileTap={{ scale: 0.9 }}
                onClick={() => handleDayClick(date)}
                className={`aspect-square rounded-xl flex flex-col items-center justify-center text-xs relative transition-all ${
                  today_check
                    ? 'bg-primary text-white shadow-md'
                    : weekend || holiday
                    ? 'bg-holiday-light/50'
                    : hasEntry
                    ? 'bg-blue-50'
                    : 'hover:bg-gray-50'
                }`}
              >
                <span
                  className={`font-semibold text-sm ${
                    today_check
                      ? 'text-white'
                      : weekend || holiday
                      ? 'text-holiday'
                      : 'text-text'
                  }`}
                >
                  {format(date, 'd')}
                </span>

                {hasEntry && (
                  <div className="flex gap-0.5 mt-0.5">
                    {entry!.overtime > 0 && (
                      <div
                        className={`w-1.5 h-1.5 rounded-full ${
                          today_check ? 'bg-white/70' : 'bg-overtime'
                        }`}
                      />
                    )}
                    {entry!.km > 0 && (
                      <div
                        className={`w-1.5 h-1.5 rounded-full ${
                          today_check ? 'bg-white/50' : 'bg-km'
                        }`}
                      />
                    )}
                  </div>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Work days count */}
      <div className="text-center mt-3 text-sm text-text-muted">
        {totals.workDays} iş günü kaydedildi
      </div>
    </div>
  );
}
