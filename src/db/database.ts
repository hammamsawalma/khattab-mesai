import Dexie, { type Table } from 'dexie';
import type { WorkEntry, Holiday } from '../models/types';

class KhattabDB extends Dexie {
  workEntries!: Table<WorkEntry>;
  holidays!: Table<Holiday>;

  constructor() {
    super('khattab-mesai');
    this.version(1).stores({
      workEntries: '++id, &date',
      holidays: '++id, &date, isBuiltIn',
    });
  }
}

export const db = new KhattabDB();
