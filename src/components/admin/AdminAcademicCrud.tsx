import React, { useState } from 'react';
import { Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { AdminWorkspace, SchoolClass, StudentProfile, SubjectItem, TeacherProfile } from '../../types/eduplan';

export function AdminTeachersView({
  workspace,
  onReload,
  onFeedback,
}: {
  workspace: AdminWorkspace;
  onReload: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subjectIds, setSubjectIds] = useState<string[]>([]);
  const [classIds, setClassIds] = useState<string[]>([]);

  function startEdit(t: TeacherProfile) {
    setEditingId(t.id);
    setName(t.name);
    setEmail(t.email);
    setSubjectIds(t.subjectIds);
    setClassIds(t.classIds);
  }

  function resetForm() {
    setEditingId(null);
    setName('');
    setEmail('');
    setSubjectIds([]);
    setClassIds([]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null, null);
    try {
      if (editingId) {
        await apiRequest(`/api/admin/teachers/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify({ name, subjectIds, classIds }),
        });
        onFeedback('Data Guru berhasil diperbarui.', null);
      } else {
        await apiRequest('/api/admin/teachers', {
          method: 'POST',
          body: JSON.stringify({ name, email, subjectIds, classIds }),
        });
        onFeedback('Data Guru baru berhasil ditambahkan.', null);
      }
      resetForm();
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menyimpan data Guru.');
    }
  }

  async function handleDelete(t: TeacherProfile) {
    onFeedback(null, null);
    try {
      await apiRequest(`/api/admin/teachers/${t.id}`, { method: 'DELETE' });
      onFeedback(`Guru ${t.name} dihapus.`, null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menghapus Guru.');
    }
  }

  const filtered = workspace.teachers.filter(
    (t) =>
      !search.trim() ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-white">
            {editingId ? 'Edit Data Guru' : 'Tambah Data Guru'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-[#EC4899] hover:underline">
              Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama lengkap & gelar Guru"
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          />
          <input
            type="email"
            required
            disabled={Boolean(editingId)}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Guru"
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white disabled:opacity-50 min-h-[42px]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="text-xs text-[#A1A1AA] mb-1.5">Mata Pelajaran Diampu</div>
            <div className="flex flex-wrap gap-1.5">
              {workspace.subjects.map((subj) => {
                const active = subjectIds.includes(subj.id);
                return (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() =>
                      setSubjectIds((prev) =>
                        active ? prev.filter((id) => id !== subj.id) : [...prev, subj.id]
                      )
                    }
                    className={`px-2.5 py-1 rounded-md text-xs border ${
                      active
                        ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                        : 'bg-[#0B0B0F] border-white/10 text-[#A1A1AA]'
                    }`}
                  >
                    {subj.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#A1A1AA] mb-1.5">Kelas Diajar</div>
            <div className="flex flex-wrap gap-1.5">
              {workspace.classes.map((cls) => {
                const active = classIds.includes(cls.id);
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() =>
                      setClassIds((prev) =>
                        active ? prev.filter((id) => id !== cls.id) : [...prev, cls.id]
                      )
                    }
                    className={`px-2.5 py-1 rounded-md text-xs border ${
                      active
                        ? 'bg-[#EC4899] border-[#EC4899] text-white'
                        : 'bg-[#0B0B0F] border-white/10 text-[#A1A1AA]'
                    }`}
                  >
                    {cls.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-sm font-semibold text-white min-h-[42px]"
        >
          <Plus className="w-4 h-4" />
          <span>{editingId ? 'Simpan Perubahan Guru' : 'Tambah Guru'}</span>
        </button>
      </form>

      <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-white">Daftar Guru ({filtered.length})</h2>
          <div className="relative">
            <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau email Guru..."
              className="bg-[#0B0B0F] border border-white/15 rounded-lg pl-9 pr-3 py-2 text-sm text-white min-h-[40px]"
            />
          </div>
        </div>

        <div className="overflow-x-auto border-t border-white/10">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
                <th className="py-3 pr-4">Guru</th>
                <th className="py-3 px-4">Mata Pelajaran</th>
                <th className="py-3 px-4">Jadwal Mengajar</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 pl-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.map((t) => {
                const tchSchedules = workspace.schedules.filter((s) => s.teacherId === t.id);
                return (
                  <tr key={t.id}>
                    <td className="py-3 pr-4">
                      <div className="font-medium text-white">
                        {t.name}{' '}
                        {t.isSimulationData && <span className="text-[11px] text-[#3B82F6]">(DATA CONTOH)</span>}
                      </div>
                      <div className="font-mono text-xs text-[#A1A1AA]">{t.email}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-white/85">
                      {t.subjectIds
                        .map((sid) => workspace.subjects.find((s) => s.id === sid)?.name)
                        .filter(Boolean)
                        .join(', ') || 'Belum ditentukan'}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#A1A1AA] tabular-nums">
                      {tchSchedules.length} sesi / minggu
                    </td>
                    <td className="py-3 px-4 text-xs text-emerald-400">
                      {t.status === 'active' ? 'Aktif' : 'Nonaktif'}
                    </td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => startEdit(t)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-white/15 text-xs text-white hover:border-[#3B82F6]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(t)}
                        className="inline-flex items-center px-2.5 py-1.5 rounded-md border border-red-500/30 text-xs text-red-300 hover:bg-red-500/15"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminStudentsView({
  workspace,
  onReload,
  onFeedback,
}: {
  workspace: AdminWorkspace;
  onReload: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('Semua');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [classId, setClassId] = useState(workspace.classes[0]?.id ?? '');
  const [historyStudent, setHistoryStudent] = useState<StudentProfile | null>(null);

  function startEdit(s: StudentProfile) {
    setEditingId(s.id);
    setName(s.name);
    setEmail(s.email);
    setClassId(s.classId);
  }

  function resetForm() {
    setEditingId(null);
    setName('');
    setEmail('');
    setClassId(workspace.classes[0]?.id ?? '');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null, null);
    try {
      if (editingId) {
        await apiRequest(`/api/admin/students/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify({ name, classId }),
        });
        onFeedback('Data Siswa berhasil diperbarui.', null);
      } else {
        await apiRequest('/api/admin/students', {
          method: 'POST',
          body: JSON.stringify({ name, email, classId }),
        });
        onFeedback('Siswa baru berhasil ditambahkan.', null);
      }
      resetForm();
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menyimpan Siswa.');
    }
  }

  async function handleDelete(s: StudentProfile) {
    onFeedback(null, null);
    try {
      await apiRequest(`/api/admin/students/${s.id}`, { method: 'DELETE' });
      onFeedback(`Siswa ${s.name} dihapus.`, null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menghapus Siswa.');
    }
  }

  const filtered = workspace.students.filter((s) => {
    if (classFilter !== 'Semua' && s.classId !== classFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-white">
            {editingId ? 'Edit & Pembagian Kelas Siswa' : 'Tambah Siswa Baru'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-[#EC4899] hover:underline">
              Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama lengkap Siswa"
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          />
          <input
            type="email"
            required
            disabled={Boolean(editingId)}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Siswa"
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white disabled:opacity-50 min-h-[42px]"
          />
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          >
            {workspace.classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#EC4899] hover:bg-[#DB2777] text-sm font-semibold text-white min-h-[42px]"
        >
          <Plus className="w-4 h-4" />
          <span>{editingId ? 'Simpan Perubahan Siswa' : 'Tambah Siswa'}</span>
        </button>
      </form>

      <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-white">Daftar Siswa ({filtered.length})</h2>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama Siswa..."
                className="bg-[#0B0B0F] border border-white/15 rounded-lg pl-9 pr-3 py-2 text-sm text-white min-h-[40px]"
              />
            </div>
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

        <div className="overflow-x-auto border-t border-white/10">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
                <th className="py-3 pr-4">Siswa</th>
                <th className="py-3 px-4">NIS Simulasi</th>
                <th className="py-3 px-4">Kelas</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 pl-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 pr-4">
                    <div className="font-medium text-white">
                      {s.name}{' '}
                      {s.isSimulationData && <span className="text-[11px] text-[#EC4899]">(DATA CONTOH)</span>}
                    </div>
                    <div className="font-mono text-xs text-[#A1A1AA]">{s.email}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-[#A1A1AA]">{s.nisSimulasi}</td>
                  <td className="py-3 px-4 text-white/90">
                    {workspace.classes.find((c) => c.id === s.classId)?.name ?? s.classId}
                  </td>
                  <td className="py-3 px-4 text-xs text-emerald-400">
                    {s.status === 'active' ? 'Aktif' : 'Nonaktif'}
                  </td>
                  <td className="py-3 pl-4 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => setHistoryStudent(s)}
                      className="px-2.5 py-1.5 rounded-md border border-[#3B82F6]/40 text-xs text-[#3B82F6]"
                    >
                      Riwayat Akademik
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(s)}
                      className="px-2.5 py-1.5 rounded-md border border-white/15 text-xs text-white"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(s)}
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

      {/* Student Academic History Modal */}
      {historyStudent && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#20202B] border border-white/15 rounded-xl max-w-xl w-full p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-white">Riwayat Akademik: {historyStudent.name}</h3>
                <p className="text-xs text-[#A1A1AA]">
                  {workspace.classes.find((c) => c.id === historyStudent.classId)?.name} · {historyStudent.nisSimulasi}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryStudent(null)}
                className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white"
              >
                Tutup
              </button>
            </div>
            <div className="space-y-2 border-t border-white/10 pt-3">
              <div className="text-xs font-semibold text-[#3B82F6]">Nilai Tugas</div>
              {workspace.submissions.filter((sub) => sub.studentId === historyStudent.id).length === 0 ? (
                <p className="text-xs text-[#A1A1AA]">Belum ada pengumpulan tugas.</p>
              ) : (
                workspace.submissions
                  .filter((sub) => sub.studentId === historyStudent.id)
                  .map((sub) => (
                    <div key={sub.id} className="flex justify-between text-xs p-2.5 rounded-lg bg-[#0B0B0F]">
                      <span className="text-white">
                        {workspace.assignments.find((a) => a.id === sub.assignmentId)?.title ?? 'Tugas'}
                      </span>
                      <span className="font-mono font-bold text-[#EC4899]">
                        {sub.score !== null ? `${sub.score}/100` : 'Belum dinilai'}
                      </span>
                    </div>
                  ))
              )}
              <div className="text-xs font-semibold text-[#EC4899] pt-2">Rekap Kehadiran</div>
              <div className="text-xs text-[#A1A1AA]">
                Total catatan: {workspace.attendance.filter((a) => a.studentId === historyStudent.id).length} · Hadir:{' '}
                {
                  workspace.attendance.filter((a) => a.studentId === historyStudent.id && a.status === 'Hadir')
                    .length
                }
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminClassesView({
  workspace,
  onReload,
  onFeedback,
}: {
  workspace: AdminWorkspace;
  onReload: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('VII');
  const [homeroomTeacherId, setHomeroomTeacherId] = useState('');
  const [roomName, setRoomName] = useState('Ruang 101');
  const [selectedClass, setSelectedClass] = useState<SchoolClass | null>(null);

  function startEdit(c: SchoolClass) {
    setEditingId(c.id);
    setName(c.name);
    setGrade(c.grade);
    setHomeroomTeacherId(c.homeroomTeacherId ?? '');
    setRoomName(c.roomName);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null, null);
    try {
      if (editingId) {
        await apiRequest(`/api/admin/classes/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify({ name, grade, homeroomTeacherId: homeroomTeacherId || null, roomName }),
        });
        onFeedback('Data Kelas diperbarui.', null);
      } else {
        await apiRequest('/api/admin/classes', {
          method: 'POST',
          body: JSON.stringify({ name, grade, homeroomTeacherId: homeroomTeacherId || null, roomName }),
        });
        onFeedback('Kelas baru berhasil ditambahkan.', null);
      }
      setEditingId(null);
      setName('');
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menyimpan kelas.');
    }
  }

  async function handleDelete(c: SchoolClass) {
    onFeedback(null, null);
    try {
      await apiRequest(`/api/admin/classes/${c.id}`, { method: 'DELETE' });
      onFeedback(`Kelas ${c.name} dihapus.`, null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menghapus kelas.');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-white">
            {editingId ? 'Edit Kelas' : 'Tambah Kelas Baru'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setName('');
              }}
              className="text-xs text-[#EC4899]"
            >
              Batal
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Kelas VII C"
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          />
          <select
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          >
            <option value="VII">Tingkat VII</option>
            <option value="VIII">Tingkat VIII</option>
            <option value="IX">Tingkat IX</option>
          </select>
          <select
            value={homeroomTeacherId}
            onChange={(e) => setHomeroomTeacherId(e.target.value)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          >
            <option value="">-- Pilih Wali Kelas --</option>
            {workspace.teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            placeholder="Ruang Kelas"
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-sm font-semibold text-white min-h-[42px]"
        >
          {editingId ? 'Simpan Perubahan Kelas' : 'Tambah Kelas'}
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {workspace.classes.map((cls) => {
          const wali = workspace.teachers.find((t) => t.id === cls.homeroomTeacherId);
          const classStudents = workspace.students.filter((s) => s.classId === cls.id);
          const classSubjects = workspace.subjects.filter((sub) => sub.classIds.includes(cls.id));

          return (
            <article key={cls.id} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">{cls.name}</h3>
                  <div className="text-xs text-[#A1A1AA]">
                    {cls.roomName} · Tingkat {cls.grade}
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-[#3B82F6] tabular-nums">
                  {classStudents.length} siswa
                </span>
              </div>
              <div className="text-xs text-white/80">
                Wali Kelas: <span className="font-semibold text-white">{wali?.name ?? 'Belum ditentukan'}</span>
              </div>
              <div className="text-xs text-[#A1A1AA]">
                Mata Pelajaran aktif: <span className="text-white tabular-nums">{classSubjects.length} mapel</span>
              </div>
              <div className="flex items-center gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setSelectedClass(cls)}
                  className="px-3 py-1.5 rounded-md bg-[#0B0B0F] border border-white/15 text-xs text-white hover:border-[#3B82F6]"
                >
                  Daftar Siswa & Mapel
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(cls)}
                  className="px-2.5 py-1.5 rounded-md border border-white/15 text-xs text-white"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(cls)}
                  className="ml-auto px-2.5 py-1.5 rounded-md border border-red-500/30 text-xs text-red-300"
                >
                  Hapus
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {selectedClass && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#20202B] border border-white/15 rounded-xl max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">Detail {selectedClass.name}</h3>
              <button
                type="button"
                onClick={() => setSelectedClass(null)}
                className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white"
              >
                Tutup
              </button>
            </div>
            <div className="space-y-3 border-t border-white/10 pt-3 text-sm">
              <div className="text-xs font-semibold text-[#3B82F6]">Daftar Siswa</div>
              {workspace.students.filter((s) => s.classId === selectedClass.id).length === 0 ? (
                <p className="text-xs text-[#A1A1AA]">Belum ada siswa pada kelas ini.</p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {workspace.students
                    .filter((s) => s.classId === selectedClass.id)
                    .map((s) => (
                      <li key={s.id} className="flex justify-between p-2 rounded bg-[#0B0B0F]">
                        <span>{s.name}</span>
                        <span className="font-mono text-[#A1A1AA]">{s.nisSimulasi}</span>
                      </li>
                    ))}
                </ul>
              )}
              <div className="text-xs font-semibold text-[#EC4899] pt-2">Mata Pelajaran Diikuti</div>
              <div className="text-xs text-white/80">
                {workspace.subjects
                  .filter((sub) => sub.classIds.includes(selectedClass.id))
                  .map((sub) => sub.name)
                  .join(', ')}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminSubjectsView({
  workspace,
  onReload,
  onFeedback,
}: {
  workspace: AdminWorkspace;
  onReload: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [classIds, setClassIds] = useState<string[]>(workspace.classes.map((c) => c.id));

  function startEdit(s: SubjectItem) {
    setEditingId(s.id);
    setCode(s.code);
    setName(s.name);
    setTeacherId(s.teacherId ?? '');
    setClassIds(s.classIds);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null, null);
    try {
      if (editingId) {
        await apiRequest(`/api/admin/subjects/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify({ code, name, teacherId: teacherId || null, classIds }),
        });
        onFeedback('Mata pelajaran diperbarui.', null);
      } else {
        await apiRequest('/api/admin/subjects', {
          method: 'POST',
          body: JSON.stringify({ code, name, teacherId: teacherId || null, classIds }),
        });
        onFeedback('Mata pelajaran baru ditambahkan.', null);
      }
      setEditingId(null);
      setCode('');
      setName('');
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menyimpan mata pelajaran.');
    }
  }

  async function handleDelete(s: SubjectItem) {
    onFeedback(null, null);
    try {
      await apiRequest(`/api/admin/subjects/${s.id}`, { method: 'DELETE' });
      onFeedback(`Mata pelajaran ${s.name} dihapus.`, null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menghapus mata pelajaran.');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-white">
            {editingId ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setCode('');
                setName('');
              }}
              className="text-xs text-[#EC4899]"
            >
              Batal
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Kode (mis: MTK-04)"
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm font-mono text-white min-h-[42px]"
          />
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama Mata Pelajaran"
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          />
          <select
            value={teacherId}
            onChange={(e) => setTeacherId(e.target.value)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          >
            <option value="">-- Guru Pengampu --</option>
            {workspace.teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="text-xs text-[#A1A1AA] mb-1.5">Kelas yang Mengikuti Pelajaran</div>
          <div className="flex flex-wrap gap-1.5">
            {workspace.classes.map((cls) => {
              const active = classIds.includes(cls.id);
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() =>
                    setClassIds((prev) =>
                      active ? prev.filter((id) => id !== cls.id) : [...prev, cls.id]
                    )
                  }
                  className={`px-2.5 py-1 rounded-md text-xs border ${
                    active ? 'bg-[#3B82F6] border-[#3B82F6] text-white' : 'bg-[#0B0B0F] border-white/10 text-[#A1A1AA]'
                  }`}
                >
                  {cls.name}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-sm font-semibold text-white min-h-[42px]"
        >
          {editingId ? 'Simpan Perubahan' : 'Tambah Mata Pelajaran'}
        </button>
      </form>

      <div className="bg-[#20202B] border border-white/10 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
              <th className="py-3 px-4">Kode</th>
              <th className="py-3 px-4">Mata Pelajaran</th>
              <th className="py-3 px-4">Guru Pengampu</th>
              <th className="py-3 px-4">Kelas</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {workspace.subjects.map((sub) => (
              <tr key={sub.id}>
                <td className="py-3 px-4 font-mono text-xs text-[#3B82F6]">{sub.code}</td>
                <td className="py-3 px-4 font-medium text-white">{sub.name}</td>
                <td className="py-3 px-4 text-[#A1A1AA]">
                  {workspace.teachers.find((t) => t.id === sub.teacherId)?.name ?? 'Belum ditentukan'}
                </td>
                <td className="py-3 px-4 text-xs text-white/80 tabular-nums">{sub.classIds.length} kelas</td>
                <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                  <button
                    type="button"
                    onClick={() => startEdit(sub)}
                    className="px-2.5 py-1.5 rounded-md border border-white/15 text-xs text-white"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(sub)}
                    className="px-2.5 py-1.5 rounded-md border border-red-500/30 text-xs text-red-300"
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
