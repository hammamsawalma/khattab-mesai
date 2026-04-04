import Dexie, { type Table } from 'dexie';
import type { WorkEntry, Holiday } from '../models/types';

export interface BackupLog {
  id?: number;
  type: 'local' | 'shared';
  createdAt: Date;
  entryCount: number;
}

export interface LocalBackup {
  id?: number;
  data: string; // JSON string
  createdAt: Date;
  entryCount: number;
}

export interface BackupSettings {
  id?: number;
  key: string;
  value: string;
}

class KhattabDB extends Dexie {
  workEntries!: Table<WorkEntry>;
  holidays!: Table<Holiday>;
  backupLog!: Table<BackupLog>;
  localBackups!: Table<LocalBackup>;
  backupSettings!: Table<BackupSettings>;

  constructor() {
    super('khattab-mesai');
    this.version(1).stores({
      workEntries: '++id, &date',
      holidays: '++id, &date, isBuiltIn',
    });
    this.version(2).stores({
      workEntries: '++id, &date',
      holidays: '++id, &date, isBuiltIn',
      backupLog: '++id, type, createdAt',
      localBackups: '++id, createdAt',
      backupSettings: '++id, &key',
    });
    this.version(3).stores({
      workEntries: '++id, &date',
      holidays: '++id, &date, isBuiltIn',
      backupLog: '++id, type, createdAt',
      localBackups: '++id, createdAt',
      backupSettings: '++id, &key',
    }).upgrade((tx) => {
      return tx.table('workEntries').toCollection().modify((entry) => {
        if (!entry.location) entry.location = 'SSH';
      });
    });
  }
}

export const db = new KhattabDB();
