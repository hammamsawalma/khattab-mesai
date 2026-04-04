import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Calendar,
  ToggleLeft,
  ToggleRight,
  Share2,
  Upload,
  Shield,
  Check,
  AlertTriangle,
  Clock,
  RotateCcw,
  Database,
} from 'lucide-react';
import { tr } from '../i18n/tr';
import { useHolidays } from '../hooks/useHolidays';
import {
  shareBackup,
  importBackup,
  getBackupStatus,
  getLocalBackups,
  restoreFromLocalBackup,
  getReminderInterval,
  setReminderInterval,
  type BackupStatus,
} from '../utils/backup';
import {
  isPushSupported,
  isPushEnabled,
  subscribeToPush,
  unsubscribeFromPush,
} from '../utils/notifications';
import type { LocalBackup } from '../db/database';

export function HolidaySettings() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDate, setNewDate] = useState('');
  const [newName, setNewName] = useState('');
  const [backupActionStatus, setBackupActionStatus] = useState<'idle' | 'shared' | 'imported' | 'error'>('idle');
  const [importResult, setImportResult] = useState('');
  const [backupStatus, setBackupStatusState] = useState<BackupStatus | null>(null);
  const [localBackups, setLocalBackups] = useState<LocalBackup[]>([]);
  const [reminderHours, setReminderHours] = useState(24);
  const [pushSupported, setPushSupported] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      setBackupStatusState(await getBackupStatus());
      setLocalBackups(await getLocalBackups());
      setReminderHours(await getReminderInterval());
      setPushSupported(await isPushSupported());
      setPushEnabled(isPushEnabled());
    })();
  }, []);

  const refreshBackupInfo = async () => {
    setBackupStatusState(await getBackupStatus());
    setLocalBackups(await getLocalBackups());
  };

  const handleShareBackup = async () => {
    try {
      const ok = await shareBackup();
      if (ok) {
        setBackupActionStatus('shared');
        await refreshBackupInfo();
        setTimeout(() => setBackupActionStatus('idle'), 3000);
      }
    } catch {
      setBackupActionStatus('error');
      setTimeout(() => setBackupActionStatus('idle'), 3000);
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await importBackup(file);
      setImportResult(`${result.workEntries} kayıt ve ${result.holidays} tatil geri yüklendi`);
      setBackupActionStatus('imported');
      setTimeout(() => { setBackupActionStatus('idle'); setImportResult(''); }, 4000);
      reload();
    } catch {
      setBackupActionStatus('error');
      setImportResult('Dosya okunamadı');
      setTimeout(() => { setBackupActionStatus('idle'); setImportResult(''); }, 3000);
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

      {/* Push Notifications */}
      {pushSupported && (
        <div className="mt-8">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-text-secondary mb-3">
            <AlertTriangle size={16} />
            Bildirimler
          </h2>
          <div className="bg-white rounded-2xl shadow-sm border border-border p-4">
            <p className="text-xs text-text-muted mb-3">
              Her gün saat 22:00'de mesai kaydı hatırlatması alın.
            </p>
            <motion.button
              whileTap={{ scale: 0.95 }}
              disabled={pushLoading}
              onClick={async () => {
                setPushLoading(true);
                if (pushEnabled) {
                  const ok = await unsubscribeFromPush();
                  if (ok) setPushEnabled(false);
                } else {
                  const ok = await subscribeToPush();
                  if (ok) setPushEnabled(true);
                }
                setPushLoading(false);
              }}
              className={`w-full py-3 rounded-xl font-semibold text-sm transition-all ${
                pushEnabled
                  ? 'bg-gray-100 text-text-secondary'
                  : 'bg-primary text-white'
              }`}
            >
              {pushLoading
                ? 'Yükleniyor...'
                : pushEnabled
                ? 'Bildirimleri Kapat'
                : 'Bildirimleri Etkinleştir'}
            </motion.button>
            {pushEnabled && (
              <div className="mt-2 text-center text-xs text-success font-medium">
                Bildirimler aktif - Her gün 22:00
              </div>
            )}
          </div>
        </div>
      )}

      {/* Backup & Restore */}
      <div className="mt-8">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-text-secondary mb-3">
          <Shield size={16} />
          Yedekleme
        </h2>

        {/* Backup Status */}
        {backupStatus && (
          <div className="bg-white rounded-2xl shadow-sm border border-border p-4 mb-3">
            <div className="grid grid-cols-2 gap-3 text-center">
              <div>
                <div className="text-xs text-text-muted mb-1">Son Bulut Yedeği</div>
                <div className={`text-sm font-semibold ${backupStatus.lastSharedBackup ? 'text-success' : 'text-text-muted'}`}>
                  {backupStatus.lastSharedBackup
                    ? new Date(backupStatus.lastSharedBackup).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
                    : 'Henüz yok'}
                </div>
              </div>
              <div>
                <div className="text-xs text-text-muted mb-1">Son Otomatik Yedek</div>
                <div className={`text-sm font-semibold ${backupStatus.lastLocalBackup ? 'text-primary' : 'text-text-muted'}`}>
                  {backupStatus.lastLocalBackup
                    ? new Date(backupStatus.lastLocalBackup).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
                    : 'Henüz yok'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Share to Cloud */}
        <div className="bg-white rounded-2xl shadow-sm border border-border p-4 space-y-3 mb-3">
          <p className="text-xs text-text-muted">
            iCloud Drive veya Google Drive'a paylaşarak verilerinizi güvende tutun.
          </p>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={handleShareBackup}
            className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all ${
              backupActionStatus === 'shared'
                ? 'bg-success-light text-success'
                : 'bg-primary text-white'
            }`}
          >
            {backupActionStatus === 'shared' ? (
              <><Check size={18} /> Yedeklendi!</>
            ) : (
              <><Share2 size={18} /> iCloud / Google Drive'a Yedekle</>
            )}
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => fileInputRef.current?.click()}
            className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm border-2 border-dashed transition-all ${
              backupActionStatus === 'imported'
                ? 'border-success bg-success-light text-success'
                : backupActionStatus === 'error'
                ? 'border-holiday bg-holiday-light text-holiday'
                : 'border-border text-text-secondary hover:border-primary'
            }`}
          >
            {backupActionStatus === 'imported' ? (
              <><Check size={18} /> {importResult}</>
            ) : backupActionStatus === 'error' ? (
              <><AlertTriangle size={18} /> {importResult || 'Hata oluştu'}</>
            ) : (
              <><Upload size={18} /> Dosyadan Geri Yükle</>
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

        {/* Reminder Settings */}
        <div className="bg-white rounded-2xl shadow-sm border border-border p-4 mb-3">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={16} className="text-text-secondary" />
            <span className="text-sm font-semibold text-text">Hatırlatma Sıklığı</span>
          </div>
          <div className="flex gap-2">
            {[12, 24, 48].map((h) => (
              <motion.button
                key={h}
                whileTap={{ scale: 0.95 }}
                onClick={async () => {
                  await setReminderInterval(h);
                  setReminderHours(h);
                }}
                className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
                  reminderHours === h
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 text-text-secondary'
                }`}
              >
                {h} saat
              </motion.button>
            ))}
          </div>
        </div>

        {/* Local Backups */}
        {localBackups.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-border overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
              <Database size={16} className="text-text-secondary" />
              <span className="text-sm font-semibold text-text">
                Otomatik Yedekler ({localBackups.length})
              </span>
            </div>
            {localBackups.map((backup, i) => (
              <div
                key={backup.id}
                className={`flex items-center justify-between px-4 py-2.5 ${
                  i !== localBackups.length - 1 ? 'border-b border-border' : ''
                }`}
              >
                <div>
                  <div className="text-sm text-text">
                    {new Date(backup.createdAt).toLocaleDateString('tr-TR', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                  <div className="text-xs text-text-muted">{backup.entryCount} kayıt</div>
                </div>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={async () => {
                    if (confirm('Bu yedekten geri yüklemek istediğinizden emin misiniz?')) {
                      await restoreFromLocalBackup(backup.id!);
                      reload();
                    }
                  }}
                  className="flex items-center gap-1 text-xs text-primary font-medium px-2 py-1 rounded-lg bg-blue-50"
                >
                  <RotateCcw size={12} />
                  Yükle
                </motion.button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
