import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Share2, X, AlertTriangle } from 'lucide-react';
import { useAutoBackup } from '../hooks/useAutoBackup';

export function BackupReminder() {
  const { status, showReminder, handleShare, handleDismiss } = useAutoBackup();
  const [sharing, setSharing] = useState(false);

  if (!showReminder || !status) return null;

  const isUrgent = status.isUrgent;
  const bgColor = isUrgent ? 'bg-holiday' : 'bg-overtime';
  const textColor = 'text-white';

  const daysSinceBackup = status.lastSharedBackup
    ? Math.floor(
        (Date.now() - status.lastSharedBackup.getTime()) / (1000 * 60 * 60 * 24)
      )
    : null;

  const message = isUrgent
    ? daysSinceBackup !== null
      ? `${daysSinceBackup} gündür yedekleme yapılmadı!`
      : 'Henüz hiç yedekleme yapılmadı!'
    : 'Verilerinizi yedekleme zamanı';

  const onShare = async () => {
    setSharing(true);
    try {
      await handleShare();
    } finally {
      setSharing(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className={`mx-4 mb-3 rounded-2xl ${bgColor} ${textColor} p-3 shadow-lg`}
      >
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5">
            {isUrgent ? (
              <AlertTriangle size={20} />
            ) : (
              <Shield size={20} />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm">{message}</div>
            <div className="text-xs opacity-80 mt-0.5">
              iCloud veya Google Drive'a kaydedin
            </div>

            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={onShare}
              disabled={sharing}
              className="mt-2 flex items-center gap-1.5 bg-white/20 hover:bg-white/30 rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors"
            >
              <Share2 size={14} />
              {sharing ? 'Paylaşılıyor...' : 'Şimdi Yedekle'}
            </motion.button>
          </div>

          <button
            onClick={handleDismiss}
            className="p-1 opacity-60 hover:opacity-100 transition-opacity"
          >
            <X size={18} />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
