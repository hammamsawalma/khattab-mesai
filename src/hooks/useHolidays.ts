import { useState, useEffect, useCallback } from 'react';
import { db } from '../db/database';
import type { Holiday } from '../models/types';
import { getAllBuiltInHolidaysForYear } from '../utils/turkishHolidays';

export function useHolidays(year: number) {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const all = await db.holidays.toArray();

    // Check if built-in holidays for this year exist
    const yearStr = String(year);
    const hasBuiltIn = all.some(
      (h) => h.isBuiltIn && h.date.startsWith(yearStr)
    );

    if (!hasBuiltIn) {
      const builtIn = getAllBuiltInHolidaysForYear(year);
      await db.holidays.bulkAdd(builtIn as Holiday[]);
      const updated = await db.holidays.toArray();
      setHolidays(updated);
    } else {
      setHolidays(all);
    }
    setLoading(false);
  }, [year]);

  useEffect(() => {
    load();
  }, [load]);

  const isHoliday = useCallback(
    (date: string): boolean => {
      return holidays.some((h) => h.date === date && h.isActive);
    },
    [holidays]
  );

  const getHolidayName = useCallback(
    (date: string): string | null => {
      const h = holidays.find((h) => h.date === date && h.isActive);
      return h ? h.name : null;
    },
    [holidays]
  );

  const toggleHoliday = useCallback(
    async (id: number, isActive: boolean) => {
      await db.holidays.update(id, { isActive });
      await load();
    },
    [load]
  );

  const addCustomHoliday = useCallback(
    async (date: string, name: string) => {
      const existing = await db.holidays.where('date').equals(date).first();
      if (existing) {
        await db.holidays.update(existing.id!, { name, isActive: true });
      } else {
        await db.holidays.add({
          date,
          name,
          isBuiltIn: false,
          isActive: true,
        } as Holiday);
      }
      await load();
    },
    [load]
  );

  const deleteCustomHoliday = useCallback(
    async (id: number) => {
      await db.holidays.delete(id);
      await load();
    },
    [load]
  );

  return {
    holidays,
    loading,
    isHoliday,
    getHolidayName,
    toggleHoliday,
    addCustomHoliday,
    deleteCustomHoliday,
    reload: load,
  };
}
