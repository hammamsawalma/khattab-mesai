import { useState, useEffect, useCallback } from 'react';
import { db } from '../db/database';
import type { WorkEntry } from '../models/types';

export function useWorkEntries(year: number, month: number) {
  const [entries, setEntries] = useState<WorkEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const startDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
    const endDate = `${year}-${String(month + 1).padStart(2, '0')}-31`;
    const result = await db.workEntries
      .where('date')
      .between(startDate, endDate + '\uffff')
      .toArray();
    setEntries(result.sort((a, b) => a.date.localeCompare(b.date)));
    setLoading(false);
  }, [year, month]);

  useEffect(() => {
    load();
  }, [load]);

  const saveEntry = useCallback(
    async (entry: Omit<WorkEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
      const existing = await db.workEntries
        .where('date')
        .equals(entry.date)
        .first();
      const now = new Date();

      if (existing) {
        await db.workEntries.update(existing.id!, {
          ...entry,
          updatedAt: now,
        });
      } else {
        await db.workEntries.add({
          ...entry,
          createdAt: now,
          updatedAt: now,
        } as WorkEntry);
      }
      await load();
    },
    [load]
  );

  const deleteEntry = useCallback(
    async (date: string) => {
      const existing = await db.workEntries
        .where('date')
        .equals(date)
        .first();
      if (existing) {
        await db.workEntries.delete(existing.id!);
        await load();
      }
    },
    [load]
  );

  const getEntryByDate = useCallback(
    async (date: string): Promise<WorkEntry | undefined> => {
      return db.workEntries.where('date').equals(date).first();
    },
    []
  );

  const getYesterdayEntry = useCallback(
    async (todayDate: string): Promise<WorkEntry | undefined> => {
      const d = new Date(todayDate);
      d.setDate(d.getDate() - 1);
      const yesterday = d.toISOString().slice(0, 10);
      return db.workEntries.where('date').equals(yesterday).first();
    },
    []
  );

  return {
    entries,
    loading,
    saveEntry,
    deleteEntry,
    getEntryByDate,
    getYesterdayEntry,
    reload: load,
  };
}
