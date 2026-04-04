import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { format, addDays, subDays, getDay, parseISO } from 'date-fns';
import { tr as trLocale } from 'date-fns/locale/tr';
import {
  ChevronLeft,
  ChevronRight,
  Save,
  Trash2,
  Copy,
  Clock,
  MapPin,
  AlertTriangle,
  Check,
} from 'lucide-react';
import { tr } from '../i18n/tr';
import { useWorkEntries } from '../hooks/useWorkEntries';
import { useHolidays } from '../hooks/useHolidays';
import { calculateOvertimeMinutes, formatMinutesToHours } from '../utils/overtime';

export function DailyEntry() {
  const [searchParams, setSearchParams] = useSearchParams();
  const dateParam = searchParams.get('date');
  const [selectedDate, setSelectedDate] = useState(
    dateParam || format(new Date(), 'yyyy-MM-dd')
  );
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [totalKm, setTotalKm] = useState('');
  const [location, setLocation] = useState('SSH');
  const [customLocation, setCustomLocation] = useState('');
  const [saved, setSaved] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const dateObj = parseISO(selectedDate);
  const year = dateObj.getFullYear();
  const month = dateObj.getMonth();

  const { saveEntry, deleteEntry, getEntryByDate, getYesterdayEntry } =
    useWorkEntries(year, month);
  const { isHoliday, getHolidayName } = useHolidays(year);

  const dayOfWeek = getDay(dateObj);
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const holidayName = getHolidayName(selectedDate);
  const isHolidayDay = isHoliday(selectedDate);
  const isOvertimeDay = isWeekend || isHolidayDay;

  // Load entry when date changes
  useEffect(() => {
    (async () => {
      const entry = await getEntryByDate(selectedDate);
      if (entry) {
        setStartTime(entry.startTime);
        setEndTime(entry.endTime);
        setTotalKm(entry.totalKm > 0 ? String(entry.totalKm) : '');
        const loc = entry.location || 'SSH';
        if (loc === 'SSH') {
          setLocation('SSH');
          setCustomLocation('');
        } else {
          setLocation('custom');
          setCustomLocation(loc);
        }
      } else {
        setStartTime('');
        setEndTime('');
        setTotalKm('');
        setLocation('SSH');
        setCustomLocation('');
      }
      setSaved(false);
    })();
  }, [selectedDate, getEntryByDate]);

  // Calculate overtime in real-time
  const overtime = useMemo(() => {
    if (!startTime || !endTime) return 0;
    return calculateOvertimeMinutes(selectedDate, startTime, endTime, isOvertimeDay);
  }, [selectedDate, startTime, endTime, isOvertimeDay]);

  const totalWorked = useMemo(() => {
    if (!startTime || !endTime) return 0;
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    let diff = (eh * 60 + em) - (sh * 60 + sm);
    if (diff <= 0) diff += 24 * 60;
    return diff;
  }, [startTime, endTime]);

  const navigateDate = (dir: number) => {
    const newDate = dir > 0 ? addDays(dateObj, 1) : subDays(dateObj, 1);
    const dateStr = format(newDate, 'yyyy-MM-dd');
    setSelectedDate(dateStr);
    setSearchParams({ date: dateStr });
  };

  const handleSave = async () => {
    if (!startTime || !endTime) return;
    await saveEntry({
      date: selectedDate,
      startTime,
      endTime,
      totalKm: totalKm ? parseFloat(totalKm) : 0,
      location: location === 'SSH' ? 'SSH' : customLocation || 'Dış Saha',
      overtimeMinutes: overtime,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleDelete = async () => {
    await deleteEntry(selectedDate);
    setStartTime('');
    setEndTime('');
    setTotalKm('');
    setShowDeleteConfirm(false);
  };

  const handleCopyYesterday = async () => {
    const yesterday = await getYesterdayEntry(selectedDate);
    if (yesterday) {
      setStartTime(yesterday.startTime);
      setEndTime(yesterday.endTime);
      setTotalKm(yesterday.totalKm > 0 ? String(yesterday.totalKm) : '');
    }
  };

  const dayStatusColor = isOvertimeDay
    ? 'bg-overtime-light text-overtime'
    : 'bg-blue-50 text-primary';
  const dayStatusText = holidayName
    ? holidayName
    : isWeekend
    ? tr.daily.weekend
    : tr.daily.workday;

  return (
    <div className="px-4 pt-2 pb-24">
      {/* Date Navigator */}
      <div className="flex items-center justify-between mb-4">
        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => navigateDate(-1)}
          className="p-2 rounded-xl bg-white shadow-sm border border-border active:bg-gray-50"
        >
          <ChevronLeft size={22} className="text-text-secondary" />
        </motion.button>

        <div className="text-center">
          <motion.div
            key={selectedDate}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-lg font-bold text-text"
          >
            {format(dateObj, 'd MMMM yyyy', { locale: trLocale })}
          </motion.div>
          <div className="text-sm text-text-secondary">
            {format(dateObj, 'EEEE', { locale: trLocale })}
          </div>
        </div>

        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => navigateDate(1)}
          className="p-2 rounded-xl bg-white shadow-sm border border-border active:bg-gray-50"
        >
          <ChevronRight size={22} className="text-text-secondary" />
        </motion.button>
      </div>

      {/* Day Status Badge */}
      <motion.div
        key={selectedDate + '-badge'}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-sm font-medium mb-5 ${dayStatusColor}`}
      >
        {isOvertimeDay && <AlertTriangle size={14} />}
        {dayStatusText}
        {isOvertimeDay && (
          <span className="text-xs opacity-75">
            — tüm saatler fazla mesai
          </span>
        )}
      </motion.div>

      {/* Location */}
      <div className="bg-white rounded-2xl shadow-sm border border-border p-4 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <MapPin size={18} className="text-success" />
          <span className="font-semibold text-text">Konum</span>
        </div>
        <div className="flex gap-2 mb-2">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setLocation('SSH')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              location === 'SSH'
                ? 'bg-success text-white'
                : 'bg-gray-100 text-text-secondary'
            }`}
          >
            SSH
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setLocation('custom')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              location === 'custom'
                ? 'bg-success text-white'
                : 'bg-gray-100 text-text-secondary'
            }`}
          >
            Dış Saha
          </motion.button>
        </div>
        <AnimatePresence>
          {location === 'custom' && (
            <motion.input
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              type="text"
              value={customLocation}
              onChange={(e) => setCustomLocation(e.target.value)}
              placeholder="Konum adı girin..."
              className="w-full py-2.5 px-3 rounded-xl border border-border bg-bg text-sm outline-none focus:border-success focus:ring-2 focus:ring-success/20"
            />
          )}
        </AnimatePresence>
      </div>

      {/* Time Inputs */}
      <div className="bg-white rounded-2xl shadow-sm border border-border p-4 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <Clock size={18} className="text-primary" />
          <span className="font-semibold text-text">Çalışma Saatleri</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-text-muted mb-1.5 font-medium">
              {tr.daily.startTime}
            </label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full text-center text-2xl font-bold py-3 px-2 rounded-xl border border-border bg-bg focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
            />
          </div>
          <div>
            <label className="block text-xs text-text-muted mb-1.5 font-medium">
              {tr.daily.endTime}
            </label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full text-center text-2xl font-bold py-3 px-2 rounded-xl border border-border bg-bg focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
            />
          </div>
        </div>

        {/* Copy yesterday button */}
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={handleCopyYesterday}
          className="mt-3 flex items-center gap-1.5 text-sm text-primary font-medium px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors"
        >
          <Copy size={14} />
          {tr.daily.copyYesterday}
        </motion.button>
      </div>

      {/* KM Input */}
      <div className="bg-white rounded-2xl shadow-sm border border-border p-4 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <MapPin size={18} className="text-km" />
          <span className="font-semibold text-text">{tr.daily.km}</span>
        </div>
        <input
          type="number"
          inputMode="decimal"
          value={totalKm}
          onChange={(e) => setTotalKm(e.target.value)}
          placeholder="0"
          className="w-full text-center text-3xl font-bold py-3 px-2 rounded-xl border border-border bg-bg focus:border-km focus:ring-2 focus:ring-km/20 outline-none transition-all"
        />
        <div className="text-center text-xs text-text-muted mt-1">km</div>
      </div>

      {/* Live Summary */}
      <AnimatePresence mode="wait">
        {startTime && endTime && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-white rounded-2xl shadow-sm border border-border p-4 mb-5"
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="text-center p-3 bg-blue-50 rounded-xl">
                <div className="text-xs text-text-muted mb-1">{tr.daily.totalWork}</div>
                <div className="text-xl font-bold text-primary">
                  {formatMinutesToHours(totalWorked)}
                </div>
              </div>
              <div className={`text-center p-3 rounded-xl ${overtime > 0 ? 'bg-overtime-light' : 'bg-gray-50'}`}>
                <div className="text-xs text-text-muted mb-1">{tr.daily.overtime}</div>
                <motion.div
                  key={overtime}
                  initial={{ scale: 1.2 }}
                  animate={{ scale: 1 }}
                  className={`text-xl font-bold ${overtime > 0 ? 'text-overtime' : 'text-text-muted'}`}
                >
                  {formatMinutesToHours(overtime)}
                </motion.div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={handleSave}
          disabled={!startTime || !endTime}
          className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl font-semibold text-white text-lg shadow-lg transition-all ${
            !startTime || !endTime
              ? 'bg-gray-300 shadow-none'
              : saved
              ? 'bg-success'
              : 'bg-primary active:bg-primary-dark'
          }`}
        >
          {saved ? (
            <>
              <Check size={22} />
              {tr.daily.saved}
            </>
          ) : (
            <>
              <Save size={22} />
              {tr.daily.save}
            </>
          )}
        </motion.button>

        {startTime && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowDeleteConfirm(true)}
            className="p-4 rounded-2xl bg-white border border-holiday/30 text-holiday shadow-sm"
          >
            <Trash2 size={22} />
          </motion.button>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-end justify-center p-4"
            onClick={() => setShowDeleteConfirm(false)}
          >
            <motion.div
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-xl"
              style={{ marginBottom: 'env(safe-area-inset-bottom, 16px)' }}
            >
              <p className="text-center text-text font-medium mb-4">
                {tr.daily.deleteConfirm}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-3 rounded-xl bg-gray-100 text-text-secondary font-medium"
                >
                  İptal
                </button>
                <button
                  onClick={handleDelete}
                  className="flex-1 py-3 rounded-xl bg-holiday text-white font-medium"
                >
                  {tr.daily.delete}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
