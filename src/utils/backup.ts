import { db } from '../db/database';

interface BackupData {
  version: 1;
  exportedAt: string;
  workEntries: unknown[];
  holidays: unknown[];
}

export async function exportBackup(): Promise<void> {
  const workEntries = await db.workEntries.toArray();
  const holidays = await db.holidays.toArray();

  const backup: BackupData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    workEntries,
    holidays,
  };

  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const date = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mesai-yedek-${date}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importBackup(file: File): Promise<{ workEntries: number; holidays: number }> {
  const text = await file.text();
  const data: BackupData = JSON.parse(text);

  if (!data.version || !data.workEntries || !data.holidays) {
    throw new Error('Geçersiz yedek dosyası');
  }

  // Clear existing data and import
  await db.transaction('rw', db.workEntries, db.holidays, async () => {
    await db.workEntries.clear();
    await db.holidays.clear();
    await db.workEntries.bulkAdd(data.workEntries as any[]);
    await db.holidays.bulkAdd(data.holidays as any[]);
  });

  return {
    workEntries: data.workEntries.length,
    holidays: data.holidays.length,
  };
}
