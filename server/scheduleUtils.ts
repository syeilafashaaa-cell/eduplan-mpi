import type { DayOfWeek, ScheduleSlot } from './types.ts';

export const VALID_DAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function timeToMinutes(hhmm: string): number {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!m) return -1;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function findScheduleConflict(
  schedules: ScheduleSlot[],
  candidate: Omit<ScheduleSlot, 'id'>,
  ignoreId?: string
): string | null {
  const startA = timeToMinutes(candidate.startTime);
  const endA = timeToMinutes(candidate.endTime);
  if (startA < 0 || endA <= startA) {
    return 'Format jam tidak valid atau jam selesai harus lebih besar dari jam mulai.';
  }

  for (const existing of schedules) {
    if (ignoreId && existing.id === ignoreId) continue;
    if (existing.day !== candidate.day) continue;
    const startB = timeToMinutes(existing.startTime);
    const endB = timeToMinutes(existing.endTime);
    const overlaps = startA < endB && startB < endA;
    if (!overlaps) continue;

    if (existing.teacherId === candidate.teacherId) {
      return `Bentrok jadwal Guru pada hari ${candidate.day} (${existing.startTime}–${existing.endTime}).`;
    }
    if (existing.classId === candidate.classId) {
      return `Bentrok jadwal Kelas pada hari ${candidate.day} (${existing.startTime}–${existing.endTime}).`;
    }
    if (existing.room.toLowerCase() === candidate.room.trim().toLowerCase()) {
      return `Bentrok penggunaan ruangan ${candidate.room} pada hari ${candidate.day} (${existing.startTime}–${existing.endTime}).`;
    }
  }
  return null;
}
