import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Calendar,
  ToggleLeft,
  ToggleRight,
  Download,
  Upload,
  Shield,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { tr } from '../i18n/tr';
import { useHolidays } from '../hooks/useHolidays';
import { exportBackup, importBackup } from '../utils/backup';

export function HolidaySettings() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDate, setNewDate] = useState('');
  const [newName, setNewName] = useState('');
  const [backupStatus, setBackupStatus] = useState<'idle' | 'exported' | 'imported' | 'error'>('idle');
  const [importResult, setImportResult] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportBackup = async () => {
    try {
      await exportBackup();
      setBackupStatus('exported');
      setTimeout(() => setBackupStatus('idle'), 3000);
    } catch {
      setBackupStatus('error');
      setTimeout(() => setBackupStatus('idle'), 3000);
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await importBackup(file);
      setImportResult(`${result.workEntries} kayıt ve ${result.holidays} tatil geri yüklendi`);
      setBackupStatus('imported');
      setTimeout(() => { setBackupStatus('idle'); setImportResult(''); }, 4000);
      reload();
    } catch {
      setBackupStatus('error');
      setImportResult('Dosya okunamadı');
      setTimeout(() => { setBackupStatus('idle'); setImportResult(''); }, 3000);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const {
    holidays,
    toggleHoliday,
    addCustomHoliday,
    deleteCustomHoliday,
    reload,
  } = useHolidays(year);

  const builtInHolidays = holidays.filter(
    (h) => h.isBuiltIn && h.date.startsWith(String(year))
  );
  const customHolidays = holidays.filter(
    (h) => !h.isBuiltIn && h.date.startsWith(String(year))
  );

  const handleAdd = async () => {
    if (!newDate || !newName.trim()) return;
    await addCustomHoliday(newDate, newName.trim());
    setNewDate('');
    setNewName('');
    setShowAddForm(false);
  };

  return (
    <div className="px-4 pt-2 pb-24">
      {/* Year Navigator */}
      <div className="flex items-center justify-between mb-5">
        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => setYear(year - 1)}
          className="p-2 rounded-xl bg-white shadow-sm border border-border"
        >
          <ChevronLeft size={22} className="text-text-secondary" />
        </motion.button>

        <h1 className="text-lg font-bold text-text">
          {tr.holidays.title} — {year}
        </h1>

        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => setYear(year + 1)}
          className="p-2 rounded-xl bg-white shadow-sm border border-border"
        >
          <ChevronRight size={22} className="text-text-secondary" />
        </motion.button>
      </div>

      {/* Built-in Holidays */}
      <div className="mb-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-text-secondary mb-3">
          <Calendar size={16} />
          {tr.holidays.builtIn}
        </h2>

        <div className="bg-white rounded-2xl shadow-sm border border-border overflow-hidden">
          {builtInHolidays.map((holiday, i) => (
            <div
              key={holiday.id}
              className={`flex items-center justify-between px-4 py-3 ${
                i !== builtInHolidays.length - 1 ? 'border-b border-border' : ''
              }`}
            >
              <div className="flex-1">
                <div className="font-medium text-text text-sm">{holiday.name}</div>
                <div className="text-xs text-text-muted">
                  {holiday.date.split('-').reverse().join('.')}
                </div>
              </div>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => toggleHoliday(holiday.id!, !holiday.isActive)}
                className="p-1"
              >
                {holiday.isActive ? (
                  <ToggleRight size={28} className="text-success" />
                ) : (
                  <ToggleLeft size={28} className="text-text-muted" />
                )}
              </motion.button>
            </div>
          ))}
        </div>
      </div>

      {/* Custom Holidays */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-text-secondary">
            <Calendar size={16} />
            {tr.holidays.custom}
          </h2>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-1 text-sm text-primary font-medium px-3 py-1.5 rounded-lg bg-blue-50"
          >
            <Plus size={16} />
            {tr.holidays.addCustom}
          </motion.button>
        </div>

        {/* Add Form */}
        <AnimatePresence>
          {showAddForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-3"
            >
              <div className="bg-white rounded-2xl shadow-sm border border-border p-4">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={tr.holidays.name}
                  className="w-full py-2.5 px-3 rounded-xl border border-border bg-bg text-sm mb-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full py-2.5 px-3 rounded-xl border border-border bg-bg text-sm mb-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleAdd}
                  disabled={!newDate || !newName.trim()}
                  className={`w-full py-2.5 rounded-xl font-semibold text-sm ${
                    !newDate || !newName.trim()
                      ? 'bg-gray-200 text-gray-400'
                      : 'bg-primary text-white'
                  }`}
                >
                  {tr.holidays.save}
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Custom Holiday List */}
        {customHolidays.length > 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-border overflow-hidden">
            {customHolidays.map((holiday, i) => (
              <div
                key={holiday.id}
                className={`flex items-center justify-between px-4 py-3 ${
                  i !== customHolidays.length - 1 ? 'border-b border-border' : ''
                }`}
              >
                <div className="flex-1">
                  <div className="font-medium text-text text-sm">{holiday.name}</div>
                  <div className="text-xs text-text-muted">
                    {holiday.date.split('-').reverse().join('.')}
                  </div>
                </div>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => deleteCustomHoliday(holiday.id!)}
                  className="p-2 text-holiday"
                >
                  <Trash2 size={18} />
                </motion.button>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-border p-6 text-center">
            <p className="text-sm text-text-muted">{tr.holidays.noCustom}</p>
          </div>
        )}
      </div>

      {/* Backup & Restore */}
      <div className="mt-8">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-text-secondary mb-3">
          <Shield size={16} />
          Yedekleme
        </h2>

        <div className="bg-white rounded-2xl shadow-sm border border-border p-4 space-y-3">
          <p className="text-xs text-text-muted">
            Verilerinizi JSON dosyası olarak yedekleyin. iCloud veya Google Drive'a kaydedin.
          </p>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={handleExportBackup}
            className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all ${
              backupStatus === 'exported'
                ? 'bg-success-light text-success'
                : 'bg-primary text-white'
            }`}
          >
            {backupStatus === 'exported' ? (
              <><Check size={18} /> Yedek indirildi!</>
            ) : (
              <><Download size={18} /> Yedeği İndir</>
            )}
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => fileInputRef.current?.click()}
            className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm border-2 border-dashed transition-all ${
              backupStatus === 'imported'
                ? 'border-success bg-success-light text-success'
                : backupStatus === 'error'
                ? 'border-holiday bg-holiday-light text-holiday'
                : 'border-border text-text-secondary hover:border-primary'
            }`}
          >
            {backupStatus === 'imported' ? (
              <><Check size={18} /> {importResult}</>
            ) : backupStatus === 'error' ? (
              <><AlertTriangle size={18} /> {importResult || 'Hata oluştu'}</>
            ) : (
              <><Upload size={18} /> Yedeği Geri Yükle</>
            )}
          </motion.button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImportBackup}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
}
