import { useState, useEffect, useCallback } from 'react';
import {
  autoLocalBackup,
  getBackupStatus,
  shareBackup,
  dismissReminder,
  type BackupStatus,
} from '../utils/backup';

const LOCAL_BACKUP_KEY = 'lastAutoLocalBackup';

export function useAutoBackup() {
  const [status, setStatus] = useState<BackupStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshStatus = useCallback(async () => {
    const s = await getBackupStatus();
    setStatus(s);
    setLoading(false);
  }, []);

  // On mount: check status + run auto local backup if needed
  useEffect(() => {
    (async () => {
      // Auto local backup: at most once per 24h
      const lastAutoStr = localStorage.getItem(LOCAL_BACKUP_KEY);
      const lastAuto = lastAutoStr ? new Date(lastAutoStr).getTime() : 0;
      const hoursSince = (Date.now() - lastAuto) / (1000 * 60 * 60);

      if (hoursSince >= 24) {
        try {
          await autoLocalBackup();
          localStorage.setItem(LOCAL_BACKUP_KEY, new Date().toISOString());
        } catch {
          // silently fail - don't block app
        }
      }

      await refreshStatus();
    })();
  }, [refreshStatus]);

  const handleShare = useCallback(async (): Promise<boolean> => {
    const ok = await shareBackup();
    if (ok) await refreshStatus();
    return ok;
  }, [refreshStatus]);

  const handleDismiss = useCallback(async () => {
    await dismissReminder(6);
    await refreshStatus();
  }, [refreshStatus]);

  const showReminder =
    status !== null && status.needsBackup && !status.isDismissed;

  return {
    status,
    loading,
    showReminder,
    handleShare,
    handleDismiss,
    refreshStatus,
  };
}
