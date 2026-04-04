import { getDay } from 'date-fns';

const OFFICIAL_START = 8 * 60;  // 08:00 in minutes
const OFFICIAL_END = 18 * 60;   // 18:00 in minutes

function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

function getTotalWorkedMinutes(startTime: string, endTime: string): number {
  const start = timeToMinutes(startTime);
  let end = timeToMinutes(endTime);
  // If end is before start, work crossed midnight
  if (end <= start) {
    end += 24 * 60;
  }
  return end - start;
}

export function calculateOvertimeMinutes(
  date: string,
  startTime: string,
  endTime: string,
  isHoliday: boolean
): number {
  if (!startTime || !endTime) return 0;

  const totalWorked = getTotalWorkedMinutes(startTime, endTime);
  if (totalWorked <= 0) return 0;

  const dayOfWeek = getDay(new Date(date)); // 0=Sunday, 6=Saturday

  // Weekend or holiday: all hours are overtime
  if (dayOfWeek === 0 || dayOfWeek === 6 || isHoliday) {
    return totalWorked;
  }

  // Weekday: overtime = time outside 08:00-18:00
  const start = timeToMinutes(startTime);
  let end = timeToMinutes(endTime);
  if (end <= start) end += 24 * 60;

  let overtimeMinutes = 0;

  // Time before official start (before 08:00)
  if (start < OFFICIAL_START) {
    overtimeMinutes += Math.min(OFFICIAL_START, end) - start;
  }

  // Time after official end (after 18:00)
  if (end > OFFICIAL_END) {
    overtimeMinutes += end - Math.max(OFFICIAL_END, start);
  }

  return Math.max(0, overtimeMinutes);
}

export function formatMinutesToHours(minutes: number): string {
  if (minutes === 0) return '0s';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}dk`;
  if (m === 0) return `${h}s`;
  return `${h}s ${m}dk`;
}

export function formatMinutesToDecimal(minutes: number): string {
  return (minutes / 60).toFixed(1);
}
