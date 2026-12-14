import React, { useState } from 'react';
import { Calendar, Search, Table } from 'lucide-react';
import type { DayOfWeek, ScheduleSlot, SchoolClass, SubjectItem, TeacherProfile } from '../../types/eduplan';

const DAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const DAY_ACCENTS: Record<DayOfWeek, string> = {
  Senin: 'text-[#3B82F6]',
  Selasa: 'text-[#14B8A6]',
  Rabu: 'text-[#8B5CF6]',
  Kamis: 'text-[#EC4899]',
  Jumat: 'text-[#F59E0B]',
  Sabtu: 'text-[#22C55E]',
};

interface WeeklyScheduleViewProps {
  schedules: ScheduleSlot[];
  subjects: SubjectItem[];
  teachers: { id: string; name: string }[] | TeacherProfile[];
  classes: SchoolClass[];
  onEditSlot?: (slot: ScheduleSlot) => void;
  onDeleteSlot?: (slotId: string) => void;
}

export default function WeeklyScheduleView({
  schedules,
  subjects,
  teachers,
  classes,
  onEditSlot,
  onDeleteSlot,
}: WeeklyScheduleViewProps) {
  const [viewMode, setViewMode] = useState<'table' | 'weekly'>('weekly');
  const [dayFilter, setDayFilter] = useState<'Semua' | DayOfWeek>('Semua');
  const [classFilter, setClassFilter] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const getSubjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? 'Mata Pelajaran';
  const getTeacherName = (id: string) => teachers.find((t) => t.id === id)?.name ?? 'Guru';
  const getClassName = (id: string) => classes.find((c) => c.id === id)?.name ?? 'Kelas';

  const filtered = schedules
    .filter((slot) => {
      if (dayFilter !== 'Semua' && slot.day !== dayFilter) return false;
      if (classFilter !== 'Semua' && slot.classId !== classFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${getSubjectName(slot.subjectId)} ${getTeacherName(slot.teacherId)} ${getClassName(slot.classId)} ${slot.room}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .slice()
    .sort((a, b) => {
      const dayDiff = DAYS.indexOf(a.day) - DAYS.indexOf(b.day);
      if (dayDiff !== 0) return dayDiff;
      return a.startTime.localeCompare(b.startTime);
    });

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari mapel, guru, kelas..."
              className="bg-[#0B0B0F] border border-white/15 focus:border-[#3B82F6] focus:outline-none rounded-lg pl-9 pr-3 py-2 text-sm text-white min-h-[40px]"
            />
          </div>

          <select
            value={dayFilter}
            onChange={(e) => setDayFilter(e.target.value as 'Semua' | DayOfWeek)}
            className="bg-[#0B0B0F] border border-white/15 focus:border-[#3B82F6] focus:outline-none rounded-lg px-3 py-2 text-sm text-white min-h-[40px]"
          >
            <option value="Semua">Semua Hari</option>
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          {classes.length > 1 && (
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="bg-[#0B0B0F] border border-white/15 focus:border-[#3B82F6] focus:outline-none rounded-lg px-3 py-2 text-sm text-white min-h-[40px]"
            >
              <option value="Semua">Semua Kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="inline-flex p-1 rounded-lg bg-[#0B0B0F] border border-white/10 self-start">
          <button
            type="button"
            onClick={() => setViewMode('weekly')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              viewMode === 'weekly' ? 'bg-[#3B82F6] text-white' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Kalender Mingguan</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              viewMode === 'table' ? 'bg-[#EC4899] text-white' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Table className="w-3.5 h-3.5" />
            <span>Tabel</span>
          </button>
        </div>
      </div>

      {/* Weekly Calendar Grid */}
      {viewMode === 'weekly' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {DAYS.filter((d) => dayFilter === 'Semua' || d === dayFilter).map((day) => {
            const daySlots = filtered.filter((s) => s.day === day);
            return (
              <div key={day} className="bg-[#20202B] border border-white/10 rounded-xl p-4 space-y-3 card-interactive">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span className="font-display text-sm font-bold text-white">{day}</span>
                  <span className={`text-xs font-mono font-semibold tabular-nums ${DAY_ACCENTS[day]}`}>
                    {daySlots.length} sesi
                  </span>
                </div>

                {daySlots.length === 0 ? (
                  <p className="text-xs text-[#A1A1AA] py-4 text-center">Tidak ada jadwal.</p>
                ) : (
                  <div className="space-y-2.5">
                    {daySlots.map((slot) => (
                      <div key={slot.id} className="p-3 rounded-lg bg-[#0B0B0F] border border-white/10 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono text-[#EC4899] font-semibold tabular-nums">
                            {slot.startTime} – {slot.endTime}
                          </span>
                          <span className="text-[#A1A1AA]">{slot.room}</span>
                        </div>
                        <div className="text-sm font-semibold text-white">{getSubjectName(slot.subjectId)}</div>
                        <div className="text-xs text-[#A1A1AA]">
                          {getClassName(slot.classId)} · {getTeacherName(slot.teacherId)}
                        </div>
                        {(onEditSlot || onDeleteSlot) && (
                          <div className="flex gap-2 pt-1.5">
                            {onEditSlot && (
                              <button
                                type="button"
                                onClick={() => onEditSlot(slot)}
                                className="text-xs text-[#3B82F6] hover:underline"
                              >
                                Edit
                              </button>
                            )}
                            {onDeleteSlot && (
                              <button
                                type="button"
                                onClick={() => onDeleteSlot(slot.id)}
                                className="text-xs text-red-400 hover:underline"
                              >
                                Hapus
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Table Mode */
        <div className="bg-[#20202B] border border-white/10 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
                <th className="py-3 px-4 font-medium">Hari</th>
                <th className="py-3 px-4 font-medium">Jam</th>
                <th className="py-3 px-4 font-medium">Mata Pelajaran</th>
                <th className="py-3 px-4 font-medium">Guru</th>
                <th className="py-3 px-4 font-medium">Kelas</th>
                <th className="py-3 px-4 font-medium">Ruangan</th>
                {(onEditSlot || onDeleteSlot) && <th className="py-3 px-4 text-right font-medium">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-[#A1A1AA]">
                    Tidak ada jadwal yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filtered.map((slot) => (
                  <tr key={slot.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-4 font-medium text-white whitespace-nowrap">{slot.day}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#EC4899] tabular-nums whitespace-nowrap">
                      {slot.startTime}–{slot.endTime}
                    </td>
                    <td className="py-3 px-4 text-white">{getSubjectName(slot.subjectId)}</td>
                    <td className="py-3 px-4 text-[#A1A1AA]">{getTeacherName(slot.teacherId)}</td>
                    <td className="py-3 px-4 text-white/90 whitespace-nowrap">{getClassName(slot.classId)}</td>
                    <td className="py-3 px-4 text-[#A1A1AA] whitespace-nowrap">{slot.room}</td>
                    {(onEditSlot || onDeleteSlot) && (
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                        {onEditSlot && (
                          <button
                            type="button"
                            onClick={() => onEditSlot(slot)}
                            className="text-xs text-[#3B82F6] hover:underline"
                          >
                            Edit
                          </button>
                        )}
                        {onDeleteSlot && (
                          <button
                            type="button"
                            onClick={() => onDeleteSlot(slot.id)}
                            className="text-xs text-red-400 hover:underline"
                          >
                            Hapus
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
