import type { Holiday } from '../models/types';

// Fixed Turkish public holidays (same date every year)
const FIXED_HOLIDAYS: Array<{ month: number; day: number; name: string }> = [
  { month: 1, day: 1, name: 'Yılbaşı' },
  { month: 4, day: 23, name: 'Ulusal Egemenlik ve Çocuk Bayramı' },
  { month: 5, day: 1, name: 'Emek ve Dayanışma Günü' },
  { month: 5, day: 19, name: "Atatürk'ü Anma, Gençlik ve Spor Bayramı" },
  { month: 7, day: 15, name: 'Demokrasi ve Millî Birlik Günü' },
  { month: 8, day: 30, name: 'Zafer Bayramı' },
  { month: 10, day: 29, name: 'Cumhuriyet Bayramı' },
];

// Religious holidays (dates change each year - Hijri calendar)
// These are approximate for 2025-2027, user can adjust via settings
const RELIGIOUS_HOLIDAYS: Array<{ date: string; name: string }> = [
  // Ramazan Bayramı 2025
  { date: '2025-03-30', name: 'Ramazan Bayramı (1. gün)' },
  { date: '2025-03-31', name: 'Ramazan Bayramı (2. gün)' },
  { date: '2025-04-01', name: 'Ramazan Bayramı (3. gün)' },
  // Kurban Bayramı 2025
  { date: '2025-06-06', name: 'Kurban Bayramı (1. gün)' },
  { date: '2025-06-07', name: 'Kurban Bayramı (2. gün)' },
  { date: '2025-06-08', name: 'Kurban Bayramı (3. gün)' },
  { date: '2025-06-09', name: 'Kurban Bayramı (4. gün)' },
  // Ramazan Bayramı 2026
  { date: '2026-03-20', name: 'Ramazan Bayramı (1. gün)' },
  { date: '2026-03-21', name: 'Ramazan Bayramı (2. gün)' },
  { date: '2026-03-22', name: 'Ramazan Bayramı (3. gün)' },
  // Kurban Bayramı 2026
  { date: '2026-05-27', name: 'Kurban Bayramı (1. gün)' },
  { date: '2026-05-28', name: 'Kurban Bayramı (2. gün)' },
  { date: '2026-05-29', name: 'Kurban Bayramı (3. gün)' },
  { date: '2026-05-30', name: 'Kurban Bayramı (4. gün)' },
  // Ramazan Bayramı 2027
  { date: '2027-03-09', name: 'Ramazan Bayramı (1. gün)' },
  { date: '2027-03-10', name: 'Ramazan Bayramı (2. gün)' },
  { date: '2027-03-11', name: 'Ramazan Bayramı (3. gün)' },
  // Kurban Bayramı 2027
  { date: '2027-05-16', name: 'Kurban Bayramı (1. gün)' },
  { date: '2027-05-17', name: 'Kurban Bayramı (2. gün)' },
  { date: '2027-05-18', name: 'Kurban Bayramı (3. gün)' },
  { date: '2027-05-19', name: 'Kurban Bayramı (4. gün)' },
];

export function generateFixedHolidaysForYear(year: number): Omit<Holiday, 'id'>[] {
  return FIXED_HOLIDAYS.map((h) => ({
    date: `${year}-${String(h.month).padStart(2, '0')}-${String(h.day).padStart(2, '0')}`,
    name: h.name,
    isBuiltIn: true,
    isActive: true,
  }));
}

export function getReligiousHolidaysForYear(year: number): Omit<Holiday, 'id'>[] {
  return RELIGIOUS_HOLIDAYS
    .filter((h) => h.date.startsWith(String(year)))
    .map((h) => ({
      date: h.date,
      name: h.name,
      isBuiltIn: true,
      isActive: true,
    }));
}

export function getAllBuiltInHolidaysForYear(year: number): Omit<Holiday, 'id'>[] {
  return [...generateFixedHolidaysForYear(year), ...getReligiousHolidaysForYear(year)];
}
