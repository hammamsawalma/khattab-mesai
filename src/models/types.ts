export interface WorkEntry {
  id?: number;
  date: string;            // "2026-04-04" ISO format
  startTime: string;       // "07:30" HH:mm
  endTime: string;         // "19:00" HH:mm
  totalKm: number;         // 45.5
  location: string;        // "SSH" default, or custom location
  overtimeMinutes: number; // computed before save
  createdAt: Date;
  updatedAt: Date;
}

export interface Holiday {
  id?: number;
  date: string;          // "2026-01-01"
  name: string;          // "Yılbaşı"
  isBuiltIn: boolean;    // true for Turkish holidays
  isActive: boolean;     // can disable built-in holidays
}

export interface MonthlyReport {
  year: number;
  month: number; // 0-indexed
  totalOvertimeMinutes: number;
  totalKm: number;
  workDays: number;
  entries: WorkEntry[];
}
