import type { Booking } from '../types';

export function timeToMinutes(time: string): number {
  const [hoursStr, minutesStr] = time.split(':');
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return NaN;
  }
  return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function generateTimeSlots(
  openTime: string,
  closeTime: string,
  stepMinutes = 30
): string[] {
  const start = timeToMinutes(openTime);
  const end = timeToMinutes(closeTime);
  if (Number.isNaN(start) || Number.isNaN(end) || start > end) {
    return [];
  }

  const slots: string[] = [];
  for (let mins = start; mins <= end; mins += stepMinutes) {
    slots.push(minutesToTime(mins));
  }
  return slots;
}



export function isOverlapping(
  starta: number,
  enda: number,
  startb: number,
  endb: number
): boolean {
  return starta < endb && startb < enda;
}

export function formatDateToYMD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseYMDToLocalDate(dateStr: string): Date {
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

export function isValidYMD(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const parsed = parseYMDToLocalDate(dateStr);
  return !Number.isNaN(parsed.getTime()) && formatDateToYMD(parsed) === dateStr;
}

export function getTodayYMD(now = new Date()): string {
  return formatDateToYMD(now);
}

export function addDaysToYMD(dateStr: string, days: number): string {
  const date = parseYMDToLocalDate(dateStr);
  date.setDate(date.getDate() + days);
  return formatDateToYMD(date);
}

export function getDayOfWeek(dateStr: string): number {
  return parseYMDToLocalDate(dateStr).getDay(); 
}

export function getDiffDaysFromToday(dateStr: string, now = new Date()): number {
  const target = parseYMDToLocalDate(dateStr);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((target.getTime() - today.getTime()) / msPerDay);
}


export function isBookingPast(
  booking: Pick<Booking, 'date' | 'endTime'>,
  now = new Date()
): boolean {
  const date = parseYMDToLocalDate(booking.date);
  const endMinutes = timeToMinutes(booking.endTime);
  const endDateTime = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    Math.floor(endMinutes / 60),
    endMinutes % 60,
    0,
    0
  );
  return endDateTime.getTime() <= now.getTime();
}

export function formatShortDate(dateStr: string): string {
  const date = parseYMDToLocalDate(dateStr);
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function formatLongDate(dateStr: string): string {
  const date = parseYMDToLocalDate(dateStr);
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}