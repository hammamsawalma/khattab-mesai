import { db } from '../db/database';
import type { BackupLog, LocalBackup } from '../db/database';

const MAX_LOCAL_BACKUPS = 7;
const SETTING_LAST_SHARED = 'lastSharedBackup';
const SETTING_REMINDER_INTERVAL = 'reminderIntervalHours';
const SETTING_DISMISSED_UNTIL = 'dismissedUntil';

interface BackupData {
  version: 1;
  exportedAt: string;
  workEntries: unknown[];
  holidays: unknown[];
}

// ─── Build backup data ───

async function buildBackupData(): Promise<BackupData> {
  const workEntries = await db.workEntries.toArray();
  const holidays = await db.holidays.toArray();
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    workEntries,
    holidays,
  };
}

function backupToBlob(data: BackupData): Blob {
  return new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
}

function backupFileName(): string {
  const date = new Date().toISOString().slice(0, 10);
  return `mesai-yedek-${date}.json`;
}

// ─── Manual download (legacy) ───

export async function exportBackup(): Promise<void> {
  const data = await buildBackupData();
  const blob = backupToBlob(data);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = backupFileName();
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Share API (iCloud / Google Drive) ───

export async function shareBackup(): Promise<boolean> {
  const data = await buildBackupData();
  const blob = backupToBlob(data);
  const file = new File([blob], backupFileName(), { type: 'application/json' });

  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        title: 'Mesai Yedek',
        text: 'Mesai takip yedek dosyası',
        files: [file],
      });
      // Log as shared backup
      await logBackup('shared', data.workEntries.length);
      return true;
    } catch (err: any) {
      if (err.name === 'AbortError') return false; // user cancelled
      throw err;
    }
  } else {
    // Fallback to download if share not supported
    await exportBackup();
    await logBackup('shared', data.workEntries.length);
    return true;
  }
}

// ─── Auto local backup ───

export async function autoLocalBackup(): Promise<void> {
  const data = await buildBackupData();
  if (data.workEntries.length === 0) return; // nothing to backup

  await db.localBackups.add({
    data: JSON.stringify(data),
    createdAt: new Date(),
    entryCount: data.workEntries.length,
  } as LocalBackup);

  await logBackup('local', data.workEntries.length);

  // Keep only last N backups
  const all = await db.localBackups.orderBy('createdAt').reverse().toArray();
  if (all.length > MAX_LOCAL_BACKUPS) {
    const toDelete = all.slice(MAX_LOCAL_BACKUPS).map((b) => b.id!);
    await db.localBackups.bulkDelete(toDelete);
  }
}

// ─── Get local backups list ───

export async function getLocalBackups(): Promise<LocalBackup[]> {
  return db.localBackups.orderBy('createdAt').reverse().toArray();
}

// ─── Restore from local backup ───

export async function restoreFromLocalBackup(
  id: number
): Promise<{ workEntries: number; holidays: number }> {
  const backup = await db.localBackups.get(id);
  if (!backup) throw new Error('Yedek bulunamadı');

  const data: BackupData = JSON.parse(backup.data);
  return applyBackupData(data);
}

// ─── Import from file ───

export async function importBackup(
  file: File
): Promise<{ workEntries: number; holidays: number }> {
  const text = await file.text();
  const data: BackupData = JSON.parse(text);

  if (!data.version || !data.workEntries || !data.holidays) {
    throw new Error('Geçersiz yedek dosyası');
  }

  return applyBackupData(data);
}

async function applyBackupData(
  data: BackupData
): Promise<{ workEntries: number; holidays: number }> {
  await db.transaction('rw', db.workEntries, db.holidays, async () => {
    await db.workEntries.clear();
    await db.holidays.clear();
    await db.workEntries.bulkAdd(data.workEntries as any[]);
    await db.holidays.bulkAdd(data.holidays as any[]);
  });
  return { workEntries: data.workEntries.length, holidays: data.holidays.length };
}

// ─── Backup log ───

async function logBackup(type: 'local' | 'shared', entryCount: number) {
  await db.backupLog.add({
    type,
    createdAt: new Date(),
    entryCount,
  } as BackupLog);

  if (type === 'shared') {
    await setSetting(SETTING_LAST_SHARED, new Date().toISOString());
  }
}

// ─── Backup status ───

export interface BackupStatus {
  lastLocalBackup: Date | null;
  lastSharedBackup: Date | null;
  needsBackup: boolean;       // 24h+ since last shared
  isUrgent: boolean;           // 72h+ since last shared
  reminderIntervalHours: number;
  isDismissed: boolean;
}

export async function getBackupStatus(): Promise<BackupStatus> {
  const reminderHours = await getReminderInterval();
  const now = Date.now();

  // Last local backup
  const lastLocal = await db.backupLog
    .where('type')
    .equals('local')
    .reverse()
    .sortBy('createdAt');
  const lastLocalDate = lastLocal[0]?.createdAt ?? null;

  // Last shared backup
  const lastSharedStr = await getSetting(SETTING_LAST_SHARED);
  const lastSharedDate = lastSharedStr ? new Date(lastSharedStr) : null;

  // Dismissed?
  const dismissedStr = await getSetting(SETTING_DISMISSED_UNTIL);
  const isDismissed = dismissedStr ? now < new Date(dismissedStr).getTime() : false;

  const hoursSinceShared = lastSharedDate
    ? (now - lastSharedDate.getTime()) / (1000 * 60 * 60)
    : Infinity;

  return {
    lastLocalBackup: lastLocalDate,
    lastSharedBackup: lastSharedDate,
    needsBackup: hoursSinceShared >= reminderHours,
    isUrgent: hoursSinceShared >= 72,
    reminderIntervalHours: reminderHours,
    isDismissed,
  };
}

// ─── Dismiss reminder ───

export async function dismissReminder(hours: number = 6): Promise<void> {
  const until = new Date(Date.now() + hours * 60 * 60 * 1000);
  await setSetting(SETTING_DISMISSED_UNTIL, until.toISOString());
}

// ─── Settings helpers ───

export async function getReminderInterval(): Promise<number> {
  const val = await getSetting(SETTING_REMINDER_INTERVAL);
  return val ? parseInt(val, 10) : 24;
}

export async function setReminderInterval(hours: number): Promise<void> {
  await setSetting(SETTING_REMINDER_INTERVAL, String(hours));
}

async function getSetting(key: string): Promise<string | null> {
  const row = await db.backupSettings.where('key').equals(key).first();
  return row?.value ?? null;
}

async function setSetting(key: string, value: string): Promise<void> {
  const existing = await db.backupSettings.where('key').equals(key).first();
  if (existing) {
    await db.backupSettings.update(existing.id!, { value });
  } else {
    await db.backupSettings.add({ key, value } as any);
  }
}
