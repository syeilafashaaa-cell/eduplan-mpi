import React, { useState } from 'react';
import { Archive, Download, Plus, Search, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { downloadCsvReport, downloadServerFile } from '../../lib/exportUtils';
import type { AdminWorkspace, CalendarEventType, DayOfWeek, ScheduleSlot } from '../../types/eduplan';
import WeeklyScheduleView from '../ui/WeeklyScheduleView';

const DAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function AdminSchedulesView({
  workspace,
  onReload,
  onFeedback,
}: {
  workspace: AdminWorkspace;
  onReload: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [day, setDay] = useState<DayOfWeek>('Senin');
  const [startTime, setStartTime] = useState('07:30');
  const [endTime, setEndTime] = useState('09:00');
  const [subjectId, setSubjectId] = useState(workspace.subjects[0]?.id ?? '');
  const [teacherId, setTeacherId] = useState(workspace.teachers[0]?.id ?? '');
  const [classId, setClassId] = useState(workspace.classes[0]?.id ?? '');
  const [room, setRoom] = useState(workspace.settings.rooms[0] ?? 'Ruang 101');

  function startEdit(slot: ScheduleSlot) {
    setEditingId(slot.id);
    setDay(slot.day);
    setStartTime(slot.startTime);
    setEndTime(slot.endTime);
    setSubjectId(slot.subjectId);
    setTeacherId(slot.teacherId);
    setClassId(slot.classId);
    setRoom(slot.room);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null, null);
    try {
      if (editingId) {
        await apiRequest(`/api/admin/schedules/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify({ day, startTime, endTime, subjectId, teacherId, classId, room }),
        });
        onFeedback('Jadwal berhasil diperbarui tanpa bentrok.', null);
      } else {
        await apiRequest('/api/admin/schedules', {
          method: 'POST',
          body: JSON.stringify({ day, startTime, endTime, subjectId, teacherId, classId, room }),
        });
        onFeedback('Jadwal baru berhasil ditambahkan.', null);
      }
      setEditingId(null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Terjadi bentrok atau gagal menyimpan jadwal.');
    }
  }

  async function handleDelete(slotId: string) {
    onFeedback(null, null);
    try {
      await apiRequest(`/api/admin/schedules/${slotId}`, { method: 'DELETE' });
      onFeedback('Jadwal berhasil dihapus.', null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menghapus jadwal.');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-white">
              {editingId ? 'Edit Jadwal Pelajaran' : 'Tambah Jadwal Pelajaran (Anti-Bentrok)'}
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Sistem otomatis memblokir jadwal jika Guru, Kelas, atau Ruangan bentrok di waktu yang sama.
            </p>
          </div>
          {editingId && (
            <button type="button" onClick={() => setEditingId(null)} className="text-xs text-[#EC4899]">
              Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={day}
            onChange={(e) => setDay(e.target.value as DayOfWeek)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white min-h-[42px]"
          >
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <input
            type="time"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2.5 text-sm font-mono text-white min-h-[42px]"
          />
          <input
            type="time"
            required
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2.5 text-sm font-mono text-white min-h-[42px]"
          />
          <select
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white min-h-[42px]"
          >
            {workspace.settings.rooms.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white min-h-[42px]"
          >
            {workspace.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={teacherId}
            onChange={(e) => setTeacherId(e.target.value)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white min-h-[42px]"
          >
            {workspace.teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white min-h-[42px]"
          >
            {workspace.classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-sm font-semibold text-white min-h-[42px]"
          >
            {editingId ? 'Simpan Jadwal' : 'Tambah Jadwal'}
          </button>
        </div>
      </form>

      <WeeklyScheduleView
        schedules={workspace.schedules}
        subjects={workspace.subjects}
        teachers={workspace.teachers}
        classes={workspace.classes}
        onEditSlot={startEdit}
        onDeleteSlot={(id) => void handleDelete(id)}
      />
    </div>
  );
}

export function AdminTasksView({ workspace }: { workspace: AdminWorkspace }) {
  const [search, setSearch] = useState('');
  const filtered = workspace.assignments.filter(
    (a) =>
      !search.trim() ||
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.teacherName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-white">Manajemen & Pemantauan Tugas</h2>
          <p className="text-xs text-[#A1A1AA]">Seluruh tugas Guru beserta rasio pengumpulan Siswa per kelas.</p>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari tugas atau Guru..."
            className="bg-[#0B0B0F] border border-white/15 rounded-lg pl-9 pr-3 py-2 text-sm text-white min-h-[40px]"
          />
        </div>
      </div>

      <div className="overflow-x-auto border-t border-white/10">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
              <th className="py-3 pr-4">Judul Tugas</th>
              <th className="py-3 px-4">Mata Pelajaran</th>
              <th className="py-3 px-4">Guru Pembuat</th>
              <th className="py-3 px-4">Kelas</th>
              <th className="py-3 px-4">Batas</th>
              <th className="py-3 px-4 text-right">Sudah Kumpul</th>
              <th className="py-3 pl-4 text-right">Belum Kumpul</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {filtered.map((a) => {
              const totalClassStudents = workspace.students.filter((s) => s.classId === a.classId).length;
              const submittedCount = workspace.submissions.filter((sub) => sub.assignmentId === a.id).length;
              const unsubmittedCount = Math.max(0, totalClassStudents - submittedCount);
              return (
                <tr key={a.id}>
                  <td className="py-3 pr-4 font-medium text-white">{a.title}</td>
                  <td className="py-3 px-4 text-xs text-[#3B82F6]">
                    {workspace.subjects.find((s) => s.id === a.subjectId)?.name ?? '-'}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#A1A1AA]">{a.teacherName}</td>
                  <td className="py-3 px-4 text-white/90">
                    {workspace.classes.find((c) => c.id === a.classId)?.name ?? a.classId}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-[#EC4899] tabular-nums">{a.dueDate}</td>
                  <td className="py-3 px-4 text-right font-mono text-emerald-400 tabular-nums">{submittedCount}</td>
                  <td className="py-3 pl-4 text-right font-mono text-amber-400 tabular-nums">{unsubmittedCount}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminGradesView({ workspace }: { workspace: AdminWorkspace }) {
  const [subjectFilter, setSubjectFilter] = useState('Semua');
  const [search, setSearch] = useState('');

  const rows = workspace.submissions.filter((sub) => {
    const asg = workspace.assignments.find((a) => a.id === sub.assignmentId);
    if (subjectFilter !== 'Semua' && asg?.subjectId !== subjectFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return sub.studentName.toLowerCase().includes(q) || (asg?.title ?? '').toLowerCase().includes(q);
    }
    return true;
  });

  const gradedScores = rows.filter((r) => r.score !== null).map((r) => r.score as number);
  const avgScore = gradedScores.length > 0 ? Math.round(gradedScores.reduce((a, b) => a + b, 0) / gradedScores.length) : 0;

  return (
    <div className="space-y-5">
      <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-white">Manajemen & Rekapitulasi Nilai</h2>
          <p className="text-xs text-[#A1A1AA]">
            Rata-rata nilai filter aktif: <span className="font-mono text-[#3B82F6] font-bold">{avgScore}</span> · KKM:{' '}
            <span className="font-mono text-white">{workspace.settings.passingGradeKkm}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari siswa atau tugas..."
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-sm text-white min-h-[40px]"
          />
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-sm text-white min-h-[40px]"
          >
            <option value="Semua">Semua Mapel</option>
            {workspace.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              downloadCsvReport(
                'rekap-nilai-admin.csv',
                ['Siswa', 'Kelas', 'Tugas', 'Mapel', 'Nilai', 'Status'],
                rows.map((r) => {
                  const asg = workspace.assignments.find((a) => a.id === r.assignmentId);
                  return [
                    r.studentName,
                    workspace.classes.find((c) => c.id === r.classId)?.name ?? '-',
                    asg?.title ?? '-',
                    workspace.subjects.find((s) => s.id === asg?.subjectId)?.name ?? '-',
                    r.score ?? 'Belum Dinilai',
                    r.locked ? 'Final' : r.status,
                  ];
                })
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3B82F6] text-xs font-semibold text-white min-h-[40px]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh Nilai</span>
          </button>
        </div>
      </div>

      {/* Active Grading Categories & Scale Summary */}
      {(workspace.settings.gradingCategories?.length || workspace.settings.gradeScale?.length) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {workspace.settings.gradingCategories && workspace.settings.gradingCategories.length > 0 && (
            <div className="bg-[#20202B] border border-white/10 rounded-xl p-4 space-y-2">
              <div className="text-xs font-semibold text-[#14B8A6]">Komponen & Bobot Nilai Aktif</div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {workspace.settings.gradingCategories.map((cat) => (
                  <div key={cat.id} className="p-2.5 rounded-lg bg-[#0B0B0F] border border-white/10 flex justify-between gap-2">
                    <span className="text-white/85 truncate">{cat.name}</span>
                    <span className="font-mono font-bold text-[#3B82F6] tabular-nums">{cat.weightPercent}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {workspace.settings.gradeScale && workspace.settings.gradeScale.length > 0 && (
            <div className="bg-[#20202B] border border-white/10 rounded-xl p-4 space-y-2">
              <div className="text-xs font-semibold text-[#8B5CF6]">Rentang Predikat Nilai</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {workspace.settings.gradeScale.map((gs, idx) => (
                  <div key={gs.grade + idx} className="p-2.5 rounded-lg bg-[#0B0B0F] border border-white/10">
                    <div className="font-display font-bold text-white">{gs.grade} · {gs.minScore}–{gs.maxScore}</div>
                    <div className="text-[11px] text-[#A1A1AA] truncate">{gs.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="bg-[#20202B] border border-white/10 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
              <th className="py-3 px-4">Siswa</th>
              <th className="py-3 px-4">Kelas</th>
              <th className="py-3 px-4">Mata Pelajaran</th>
              <th className="py-3 px-4">Tugas</th>
              <th className="py-3 px-4 text-right">Nilai</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {rows.map((r) => {
              const asg = workspace.assignments.find((a) => a.id === r.assignmentId);
              return (
                <tr key={r.id}>
                  <td className="py-3 px-4 font-medium text-white">{r.studentName}</td>
                  <td className="py-3 px-4 text-[#A1A1AA]">
                    {workspace.classes.find((c) => c.id === r.classId)?.name ?? '-'}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#3B82F6]">
                    {workspace.subjects.find((s) => s.id === asg?.subjectId)?.name ?? '-'}
                  </td>
                  <td className="py-3 px-4 text-white/85">{asg?.title ?? '-'}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-white">
                    {r.score ?? '—'}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    {r.locked ? (
                      <span className="text-emerald-400">Terkunci (Final)</span>
                    ) : r.score !== null ? (
                      <span className="text-[#3B82F6]">Dinilai</span>
                    ) : (
                      <span className="text-amber-400">Menunggu Penilaian</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminMaterialsView({
  workspace,
  onReload,
  onFeedback,
}: {
  workspace: AdminWorkspace;
  onReload: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const [subjectFilter, setSubjectFilter] = useState('Semua');

  async function toggleArchive(id: string, archived: boolean) {
    onFeedback(null, null);
    try {
      await apiRequest(`/api/admin/materials/${id}/archive`, {
        method: 'PATCH',
        body: JSON.stringify({ archived: !archived }),
      });
      onFeedback('Status arsip materi diperbarui.', null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal mengubah status materi.');
    }
  }

  async function deleteMaterial(id: string) {
    onFeedback(null, null);
    try {
      await apiRequest(`/api/admin/materials/${id}`, { method: 'DELETE' });
      onFeedback('Materi dihapus.', null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menghapus materi.');
    }
  }

  const filtered = workspace.materials.filter(
    (m) => subjectFilter === 'Semua' || m.subjectId === subjectFilter
  );

  return (
    <div className="space-y-6">
      <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white">Manajemen & Arsip Materi Pembelajaran</h2>
            <p className="text-xs text-[#A1A1AA]">Pantau materi yang diunggah Guru dan kelola arsip.</p>
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-sm text-white min-h-[40px]"
          >
            <option value="Semua">Semua Mata Pelajaran</option>
            {workspace.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto border-t border-white/10">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
                <th className="py-3 pr-4">Judul Materi</th>
                <th className="py-3 px-4">Mapel</th>
                <th className="py-3 px-4">Guru</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 pl-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.map((m) => (
                <tr key={m.id}>
                  <td className="py-3 pr-4">
                    <div className="font-medium text-white">{m.title}</div>
                    {m.fileName && <div className="text-xs font-mono text-[#3B82F6]">{m.fileName}</div>}
                  </td>
                  <td className="py-3 px-4 text-xs text-white/80">
                    {workspace.subjects.find((s) => s.id === m.subjectId)?.name ?? '-'}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#A1A1AA]">{m.teacherName}</td>
                  <td className="py-3 px-4 text-xs">
                    <span className={m.archived ? 'text-amber-400' : 'text-emerald-400'}>
                      {m.archived ? 'Diarsipkan' : 'Aktif'}
                    </span>
                  </td>
                  <td className="py-3 pl-4 text-right whitespace-nowrap space-x-2">
                    {m.fileId && (
                      <button
                        type="button"
                        onClick={() => void downloadServerFile(m.fileId!)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#3B82F6]/40 text-xs text-[#3B82F6]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Unduh</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void toggleArchive(m.id, m.archived)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-white/15 text-xs text-white"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>{m.archived ? 'Aktifkan' : 'Arsipkan'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteMaterial(m.id)}
                      className="inline-flex items-center px-2.5 py-1.5 rounded-md border border-red-500/30 text-xs text-red-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminAttendanceView({ workspace }: { workspace: AdminWorkspace }) {
  const [dateFilter, setDateFilter] = useState('');
  const [classFilter, setClassFilter] = useState('Semua');

  const rows = workspace.attendance.filter((a) => {
    if (dateFilter && a.date !== dateFilter) return false;
    if (classFilter !== 'Semua' && a.classId !== classFilter) return false;
    return true;
  });

  const hadir = rows.filter((r) => r.status === 'Hadir').length;
  const pct = rows.length > 0 ? Math.round((hadir / rows.length) * 100) : 100;

  return (
    <div className="space-y-5">
      <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-white">Laporan & Rekapitulasi Absensi Siswa</h2>
          <p className="text-xs text-[#A1A1AA]">
            Persentase Kehadiran: <span className="font-mono font-bold text-emerald-400">{pct}%</span> ({hadir} dari{' '}
            {rows.length} catatan)
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-sm text-white min-h-[40px]"
          />
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-sm text-white min-h-[40px]"
          >
            <option value="Semua">Semua Kelas</option>
            {workspace.classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-[#20202B] border border-white/10 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
              <th className="py-3 px-4">Tanggal</th>
              <th className="py-3 px-4">Nama Siswa</th>
              <th className="py-3 px-4">Kelas</th>
              <th className="py-3 px-4">Mapel</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Catatan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="py-3 px-4 font-mono text-xs text-[#A1A1AA]">{r.date}</td>
                <td className="py-3 px-4 font-medium text-white">
                  {workspace.students.find((s) => s.id === r.studentId)?.name ?? r.studentId}
                </td>
                <td className="py-3 px-4 text-white/80">
                  {workspace.classes.find((c) => c.id === r.classId)?.name ?? r.classId}
                </td>
                <td className="py-3 px-4 text-xs text-[#3B82F6]">
                  {workspace.subjects.find((s) => s.id === r.subjectId)?.name ?? '-'}
                </td>
                <td className="py-3 px-4 text-xs font-semibold text-emerald-400">{r.status}</td>
                <td className="py-3 px-4 text-xs text-[#A1A1AA]">{r.note || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCalendarView({
  workspace,
  onReload,
  onFeedback,
}: {
  workspace: AdminWorkspace;
  onReload: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [type, setType] = useState<CalendarEventType>('Kegiatan Sekolah');
  const [description, setDescription] = useState('');

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null, null);
    try {
      await apiRequest('/api/admin/calendar', {
        method: 'POST',
        body: JSON.stringify({ title, date, endDate, type, description }),
      });
      setTitle('');
      setDescription('');
      onFeedback('Agenda kalender akademik berhasil ditambahkan.', null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menambah agenda.');
    }
  }

  async function handleDelete(id: string) {
    onFeedback(null, null);
    try {
      await apiRequest(`/api/admin/calendar/${id}`, { method: 'DELETE' });
      onFeedback('Agenda dihapus.', null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menghapus agenda.');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <h2 className="font-display text-base font-bold text-white">Tambah Agenda Kalender Pendidikan</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul kegiatan / ujian / libur"
            className="md:col-span-2 bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as CalendarEventType)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white min-h-[42px]"
          >
            <option value="Kegiatan Sekolah">Kegiatan Sekolah</option>
            <option value="Ujian">Ujian</option>
            <option value="Libur Akademik">Libur Akademik</option>
            <option value="Pembelajaran">Pembelajaran</option>
          </select>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setEndDate(e.target.value);
            }}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white min-h-[42px]"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Keterangan singkat..."
            className="md:col-span-3 bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#EC4899] hover:bg-[#DB2777] text-sm font-semibold text-white min-h-[42px]"
          >
            <Plus className="w-4 h-4" />
            <span>Simpan Agenda</span>
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-white">Agenda Sekolah, Ujian & Libur</h3>
          <div className="space-y-2.5">
            {workspace.calendarEvents.map((ev) => (
              <div key={ev.id} className="p-3.5 rounded-lg bg-[#0B0B0F] border border-white/10 flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#EC4899]">
                    {ev.type} · <span className="font-mono text-[#A1A1AA]">{ev.date}</span>
                  </div>
                  <div className="text-sm font-bold text-white mt-0.5">{ev.title}</div>
                  {ev.description && <p className="text-xs text-[#A1A1AA] mt-1">{ev.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(ev.id)}
                  className="text-xs text-red-400 hover:underline shrink-0"
                >
                  Hapus
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-white">Batas Pengumpulan Tugas Aktif</h3>
          <div className="space-y-2.5">
            {workspace.assignments.map((asg) => (
              <div key={asg.id} className="p-3.5 rounded-lg bg-[#0B0B0F] border border-white/10 flex justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-white">{asg.title}</div>
                  <div className="text-xs text-[#A1A1AA]">
                    {workspace.classes.find((c) => c.id === asg.classId)?.name} · {asg.teacherName}
                  </div>
                </div>
                <div className="font-mono text-xs font-semibold text-[#3B82F6] shrink-0 tabular-nums">
                  {asg.dueDate}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
