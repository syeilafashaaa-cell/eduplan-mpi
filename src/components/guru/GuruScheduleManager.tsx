import React, { useState } from 'react';
import { CalendarPlus, Check, Edit3, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { DayOfWeek, GuruWorkspace, ScheduleSlot } from '../../types/eduplan';
import WeeklyScheduleView from '../ui/WeeklyScheduleView';

const DAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export default function GuruScheduleManager({
  workspace,
  onReload,
  onFeedback,
}: {
  workspace: GuruWorkspace;
  onReload: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const defaultSubjectId = workspace.mySubjects[0]?.id ?? workspace.allSubjects[0]?.id ?? '';
  const defaultClassId = workspace.myClasses[0]?.id ?? workspace.allClasses[0]?.id ?? '';
  const defaultRoom = workspace.settings.rooms?.[0] ?? 'Ruang 101';

  const [editingId, setEditingId] = useState<string | null>(null);
  const [day, setDay] = useState<DayOfWeek>('Senin');
  const [startTime, setStartTime] = useState('07:30');
  const [endTime, setEndTime] = useState('09:00');
  const [subjectId, setSubjectId] = useState(defaultSubjectId);
  const [classId, setClassId] = useState(defaultClassId);
  const [room, setRoom] = useState(defaultRoom);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const availableSubjects = workspace.mySubjects.length > 0 ? workspace.mySubjects : workspace.allSubjects;
  const availableClasses = workspace.myClasses.length > 0 ? workspace.myClasses : workspace.allClasses;

  function startEdit(slot: ScheduleSlot) {
    onFeedback(null, null);
    setEditingId(slot.id);
    setDay(slot.day);
    setStartTime(slot.startTime);
    setEndTime(slot.endTime);
    setSubjectId(slot.subjectId);
    setClassId(slot.classId);
    setRoom(slot.room);
  }

  function resetForm() {
    setEditingId(null);
    setDay('Senin');
    setStartTime('07:30');
    setEndTime('09:00');
    setSubjectId(defaultSubjectId);
    setClassId(defaultClassId);
    setRoom(defaultRoom);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null, null);
    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/api/guru/schedules/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify({ day, startTime, endTime, subjectId, classId, room }),
        });
        onFeedback('Jadwal mengajar Anda berhasil diperbarui.', null);
      } else {
        await apiRequest('/api/guru/schedules', {
          method: 'POST',
          body: JSON.stringify({ day, startTime, endTime, subjectId, classId, room }),
        });
        onFeedback('Jadwal mengajar baru berhasil ditambahkan.', null);
      }
      resetForm();
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menyimpan jadwal mengajar.');
    } finally {
      setSaving(false);
    }
  }

  async function executeDelete(slotId: string) {
    onFeedback(null, null);
    try {
      await apiRequest(`/api/guru/schedules/${slotId}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      if (editingId === slotId) resetForm();
      onFeedback('Jadwal mengajar dihapus.', null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menghapus jadwal.');
    }
  }

  const slotToConfirm = workspace.schedules.find((s) => s.id === confirmDeleteId);

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
              {editingId ? (
                <Edit3 className="w-4 h-4 text-[#EC4899]" />
              ) : (
                <CalendarPlus className="w-4 h-4 text-[#14B8A6]" />
              )}
              <span>{editingId ? 'Edit Jadwal Mengajar Saya' : 'Tambah Jadwal Mengajar Saya'}</span>
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Anda hanya dapat mengatur jadwal mengajar milik Anda sendiri. Sistem otomatis menolak bentrok kelas, ruangan, atau jam mengajar.
            </p>
          </div>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-[#EC4899] hover:underline self-start">
              Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1">Hari</label>
            <select
              value={day}
              onChange={(e) => setDay(e.target.value as DayOfWeek)}
              className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#14B8A6] focus:outline-none rounded-lg px-3 py-2 text-sm text-white min-h-[42px]"
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1">Jam Mulai</label>
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#14B8A6] focus:outline-none rounded-lg px-3 py-2 text-sm font-mono text-white min-h-[42px]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1">Jam Selesai</label>
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#14B8A6] focus:outline-none rounded-lg px-3 py-2 text-sm font-mono text-white min-h-[42px]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1">Mata Pelajaran</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#14B8A6] focus:outline-none rounded-lg px-3 py-2 text-sm text-white min-h-[42px]"
            >
              {availableSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1">Kelas</label>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#14B8A6] focus:outline-none rounded-lg px-3 py-2 text-sm text-white min-h-[42px]"
            >
              {availableClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1">Ruangan</label>
            {workspace.settings.rooms?.length ? (
              <select
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#14B8A6] focus:outline-none rounded-lg px-3 py-2 text-sm text-white min-h-[42px]"
              >
                {workspace.settings.rooms.map((rm) => (
                  <option key={rm} value={rm}>
                    {rm}
                  </option>
                ))}
                {!workspace.settings.rooms.includes(room) && <option value={room}>{room}</option>}
              </select>
            ) : (
              <input
                type="text"
                required
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="Ruang 101"
                className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#14B8A6] focus:outline-none rounded-lg px-3 py-2 text-sm text-white min-h-[42px]"
              />
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] disabled:opacity-60 text-sm font-semibold text-white min-h-[42px]"
        >
          <CalendarPlus className="w-4 h-4" />
          <span>{saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan Jadwal' : 'Tambah Jadwal Mengajar'}</span>
        </button>
      </form>

      {slotToConfirm && (
        <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-red-100 flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-red-400 shrink-0" />
            <span>
              Hapus jadwal hari <strong>{slotToConfirm.day}</strong> ({slotToConfirm.startTime}–{slotToConfirm.endTime})?
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void executeDelete(slotToConfirm.id)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-semibold text-white"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Ya, Hapus</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteId(null)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#20202B] border border-white/15 text-xs text-white"
            >
              <X className="w-3.5 h-3.5" />
              <span>Batal</span>
            </button>
          </div>
        </div>
      )}

      <WeeklyScheduleView
        schedules={workspace.schedules}
        subjects={workspace.allSubjects}
        teachers={workspace.allTeachers}
        classes={workspace.allClasses}
        onEditSlot={startEdit}
        onDeleteSlot={(slotId) => setConfirmDeleteId(slotId)}
      />
    </div>
  );
}
