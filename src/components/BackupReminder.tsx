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
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 50 }}
        className={`fixed bottom-20 left-3 right-3 max-w-lg mx-auto z-40 rounded-2xl ${bgColor} text-white p-3 shadow-xl`}
        style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="flex items-center gap-2.5">
          <div className="shrink-0">
            {isUrgent ? <AlertTriangle size={20} /> : <Shield size={20} />}
          </div>

          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm leading-tight">{message}</div>
          </div>

          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={onShare}
            disabled={sharing}
            className="shrink-0 flex items-center gap-1.5 bg-white/25 rounded-xl px-3 py-2 text-sm font-bold"
          >
            <Share2 size={14} />
            {sharing ? '...' : 'Yedekle'}
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={handleDismiss}
            className="shrink-0 p-2 -mr-1 bg-white/15 rounded-xl"
          >
            <X size={18} />
          </motion.button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
