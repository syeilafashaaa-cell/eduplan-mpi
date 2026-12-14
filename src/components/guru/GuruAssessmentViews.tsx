import React, { useState } from 'react';
import { CheckCircle2, Download, Lock, Printer, Search } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { downloadCsvReport, downloadServerFile, printPdfReport } from '../../lib/exportUtils';
import type { AssignmentSubmission, AttendanceStatus, GuruWorkspace } from '../../types/eduplan';

export function GuruSubmissionsAndGradingView({
  workspace,
  mode,
  onReload,
  onFeedback,
}: {
  workspace: GuruWorkspace;
  mode: 'submissions' | 'grading';
  onReload: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const [search, setSearch] = useState('');
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(workspace.assignments[0]?.id ?? '');
  const [selectedSub, setSelectedSub] = useState<AssignmentSubmission | null>(null);
  const [score, setScore] = useState<number>(85);
  const [comment, setComment] = useState('');
  const [lockNow, setLockNow] = useState(false);

  const inspectedAssignment =
    workspace.assignments.find((a) => a.id === selectedAssignmentId) ?? workspace.assignments[0] ?? null;
  const targetStudents = inspectedAssignment
    ? workspace.myStudents.filter((s) => s.classId === inspectedAssignment.classId)
    : [];
  const submittedStudentIds = new Set(
    workspace.submissions
      .filter((sub) => inspectedAssignment && sub.assignmentId === inspectedAssignment.id)
      .map((sub) => sub.studentId)
  );
  const submittedCountForTask = targetStudents.filter((s) => submittedStudentIds.has(s.id)).length;
  const notSubmittedStudents = targetStudents.filter((s) => !submittedStudentIds.has(s.id));

  function openGradeModal(sub: AssignmentSubmission) {
    setSelectedSub(sub);
    setScore(sub.score ?? 85);
    setComment(sub.teacherComment || sub.feedback || '');
    setLockNow(sub.locked);
  }

  async function saveGrade(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSub) return;
    onFeedback(null, null);
    try {
      await apiRequest(`/api/guru/submissions/${selectedSub.id}/grade`, {
        method: 'PUT',
        body: JSON.stringify({
          score: Number(score),
          teacherComment: comment,
          feedback: comment,
          locked: lockNow,
        }),
      });
      onFeedback(
        lockNow
          ? `Nilai ${selectedSub.studentName} difinalisasi & dikunci.`
          : `Nilai untuk ${selectedSub.studentName} berhasil disimpan.`,
        null
      );
      setSelectedSub(null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menyimpan nilai.');
    }
  }

  const filtered = workspace.submissions.filter((sub) => {
    const asg = workspace.assignments.find((a) => a.id === sub.assignmentId);
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return sub.studentName.toLowerCase().includes(q) || (asg?.title ?? '').toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            {mode === 'submissions' ? 'Daftar Pengumpulan Tugas Siswa' : 'Penilaian & Umpan Balik Siswa'}
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            {mode === 'submissions'
              ? 'Lihat siapa yang sudah atau belum mengumpulkan tugas, unduh file jawaban, dan pantau tanggal pengiriman.'
              : 'Berikan nilai, komentar, lihat riwayat nilai, serta kunci nilai setelah finalisasi.'}
          </p>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari siswa atau judul tugas..."
            className="bg-[#0B0B0F] border border-white/15 rounded-lg pl-9 pr-3 py-2 text-sm text-white min-h-[40px]"
          />
        </div>
      </div>

      {mode === 'submissions' && workspace.assignments.length > 0 && inspectedAssignment && (
        <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h3 className="font-display text-sm font-bold text-white">
                Pantauan Pengumpulan per Tugas ({submittedCountForTask}/{targetStudents.length} siswa)
              </h3>
              <p className="text-xs text-[#A1A1AA]">
                Kelas {workspace.allClasses.find((c) => c.id === inspectedAssignment.classId)?.name ?? '-'} · Batas{' '}
                {inspectedAssignment.dueDate}
              </p>
            </div>
            <select
              value={inspectedAssignment.id}
              onChange={(e) => setSelectedAssignmentId(e.target.value)}
              className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-xs text-white min-h-[38px]"
            >
              {workspace.assignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title} ({workspace.allClasses.find((c) => c.id === a.classId)?.name ?? '-'})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-xl bg-[#0B0B0F] border border-[#22C55E]/30 space-y-2">
              <div className="text-xs font-semibold text-[#22C55E]">
                Sudah Mengumpulkan ({submittedCountForTask})
              </div>
              {submittedCountForTask === 0 ? (
                <p className="text-xs text-[#A1A1AA]">Belum ada siswa di kelas ini yang mengumpulkan.</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {targetStudents
                    .filter((s) => submittedStudentIds.has(s.id))
                    .map((s) => {
                      const sub = workspace.submissions.find(
                        (x) => x.assignmentId === inspectedAssignment.id && x.studentId === s.id
                      );
                      return (
                        <li key={s.id} className="flex items-center justify-between text-white/90">
                          <span>{s.name}</span>
                          <span className="font-mono text-[#22C55E] tabular-nums">
                            {sub?.score !== null && sub?.score !== undefined ? `Nilai ${sub.score}` : 'Menunggu Nilai'}
                          </span>
                        </li>
                      );
                    })}
                </ul>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-[#0B0B0F] border border-[#F59E0B]/30 space-y-2">
              <div className="text-xs font-semibold text-[#F59E0B]">
                Belum Mengumpulkan ({notSubmittedStudents.length})
              </div>
              {notSubmittedStudents.length === 0 ? (
                <p className="text-xs text-[#22C55E]">Seluruh siswa pada kelas ini sudah mengumpulkan tugas.</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {notSubmittedStudents.map((s) => (
                    <li key={s.id} className="flex items-center justify-between text-white/85">
                      <span>{s.name}</span>
                      <span className="font-mono text-[#F59E0B]">{s.nisSimulasi}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="bg-[#20202B] border border-white/10 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
              <th className="py-3 px-4">Nama Siswa</th>
              <th className="py-3 px-4">Kelas</th>
              <th className="py-3 px-4">Judul Tugas</th>
              <th className="py-3 px-4">Tanggal Kumpul</th>
              <th className="py-3 px-4">File Jawaban</th>
              <th className="py-3 px-4">Status / Nilai</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-[#A1A1AA]">
                  Belum ada pengumpulan tugas untuk pencarian ini.
                </td>
              </tr>
            ) : (
              filtered.map((sub) => {
                const asg = workspace.assignments.find((a) => a.id === sub.assignmentId);
                const cls = workspace.allClasses.find((c) => c.id === sub.classId);
                return (
                  <tr key={sub.id}>
                    <td className="py-3 px-4 font-medium text-white">{sub.studentName}</td>
                    <td className="py-3 px-4 text-[#A1A1AA]">{cls?.name ?? '-'}</td>
                    <td className="py-3 px-4 text-white/90">{asg?.title ?? '-'}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#A1A1AA] tabular-nums">
                      {new Date(sub.submittedAt).toLocaleDateString('id-ID')}
                    </td>
                    <td className="py-3 px-4">
                      {sub.fileId ? (
                        <button
                          type="button"
                          onClick={() => void downloadServerFile(sub.fileId!)}
                          className="inline-flex items-center gap-1 text-xs text-[#3B82F6] hover:underline"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{sub.fileName}</span>
                        </button>
                      ) : (
                        <span className="text-xs text-[#A1A1AA]">Teks Jawaban</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {sub.score !== null ? (
                        <span className="font-mono font-bold text-emerald-400">
                          {sub.score}/100 {sub.locked ? '· Terkunci' : ''}
                        </span>
                      ) : (
                        <span className="text-amber-400">Menunggu Nilai</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openGradeModal(sub)}
                        className="px-3 py-1.5 rounded-md bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white"
                      >
                        {sub.locked ? 'Riwayat Nilai' : sub.score !== null ? 'Edit / Kunci Nilai' : 'Beri Nilai'}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Grading Modal */}
      {selectedSub && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#20202B] border border-white/15 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Penilaian: {selectedSub.studentName}
                </h3>
                <p className="text-xs text-[#A1A1AA]">
                  {workspace.assignments.find((a) => a.id === selectedSub.assignmentId)?.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSub(null)}
                className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white"
              >
                Tutup
              </button>
            </div>

            <div className="p-3.5 rounded-lg bg-[#0B0B0F] border border-white/10 text-xs text-white/85 space-y-1.5">
              <div className="font-semibold text-[#3B82F6]">Jawaban Siswa:</div>
              <p>{selectedSub.answerText || 'Tidak ada teks tambahan.'}</p>
            </div>

            {selectedSub.locked ? (
              <div className="p-3.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-xs text-emerald-200 flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" />
                <span>Nilai sudah dikunci setelah finalisasi ({selectedSub.score}/100).</span>
              </div>
            ) : (
              <form onSubmit={saveGrade} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Nilai (0 – 100)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={score}
                    onChange={(e) => setScore(Number(e.target.value))}
                    className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2 text-sm font-mono text-white min-h-[42px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
                    Komentar & Umpan Balik Guru
                  </label>
                  <textarea
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Tulis catatan evaluasi untuk Siswa..."
                    className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-white"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-white/85 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lockNow}
                    onChange={(e) => setLockNow(e.target.checked)}
                    className="w-4 h-4 accent-[#EC4899]"
                  />
                  <span>Kunci nilai setelah finalisasi (nilai tidak dapat diubah lagi)</span>
                </label>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-[#EC4899] hover:bg-[#DB2777] text-sm font-semibold text-white min-h-[42px]"
                >
                  Simpan Nilai
                </button>
              </form>
            )}

            {selectedSub.gradeHistory.length > 0 && (
              <div className="border-t border-white/10 pt-3 space-y-1.5">
                <div className="text-xs font-semibold text-[#A1A1AA]">Riwayat Penilaian</div>
                {selectedSub.gradeHistory.map((h, i) => (
                  <div key={i} className="text-xs text-white/75 flex justify-between gap-2">
                    <span>
                      Skor {h.score} · {h.comment || 'Tanpa komentar'}
                    </span>
                    <span className="font-mono text-[#A1A1AA] tabular-nums">
                      {new Date(h.gradedAt).toLocaleDateString('id-ID')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function GuruAttendanceView({
  workspace,
  onReload,
  onFeedback,
}: {
  workspace: GuruWorkspace;
  onReload: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [classId, setClassId] = useState(workspace.myClasses[0]?.id ?? workspace.allClasses[0]?.id ?? '');
  const [subjectId, setSubjectId] = useState(
    workspace.mySubjects[0]?.id ?? workspace.allSubjects[0]?.id ?? ''
  );
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const classStudents = workspace.allClasses.some((c) => c.id === classId)
    ? workspace.myStudents.filter((s) => s.classId === classId)
    : [];

  function getStatus(studentId: string): AttendanceStatus {
    if (draftStatuses[studentId]) return draftStatuses[studentId];
    const existing = workspace.attendance.find(
      (a) => a.date === date && a.classId === classId && a.subjectId === subjectId && a.studentId === studentId
    );
    return existing?.status ?? 'Hadir';
  }

  async function handleSaveAttendance() {
    onFeedback(null, null);
    setSaving(true);
    try {
      const entries = classStudents.map((stu) => ({
        studentId: stu.id,
        status: getStatus(stu.id),
        note: draftNotes[stu.id] ?? '',
      }));
      await apiRequest('/api/guru/attendance', {
        method: 'POST',
        body: JSON.stringify({ date, classId, subjectId, entries }),
      });
      onFeedback(`Absensi ${entries.length} siswa tanggal ${date} berhasil disimpan.`, null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menyimpan absensi.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-xs text-[#A1A1AA] mb-1">Tanggal</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-sm text-white min-h-[42px]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#A1A1AA] mb-1">Kelas</label>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-sm text-white min-h-[42px]"
          >
            {(workspace.myClasses.length > 0 ? workspace.myClasses : workspace.allClasses).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-[#A1A1AA] mb-1">Mata Pelajaran</label>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-sm text-white min-h-[42px]"
          >
            {(workspace.mySubjects.length > 0 ? workspace.mySubjects : workspace.allSubjects).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          disabled={saving || classStudents.length === 0}
          onClick={() => void handleSaveAttendance()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-60 text-sm font-semibold text-white min-h-[42px]"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{saving ? 'Menyimpan...' : 'Simpan Absensi'}</span>
        </button>
      </div>

      <div className="bg-[#20202B] border border-white/10 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
              <th className="py-3 px-4">Nama Siswa</th>
              <th className="py-3 px-4">Kehadiran</th>
              <th className="py-3 px-4">Catatan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {classStudents.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-8 text-center text-[#A1A1AA]">
                  Belum ada siswa terdaftar di kelas ini.
                </td>
              </tr>
            ) : (
              classStudents.map((stu) => {
                const st = getStatus(stu.id);
                return (
                  <tr key={stu.id}>
                    <td className="py-3 px-4 font-medium text-white">{stu.name}</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        {(['Hadir', 'Izin', 'Sakit', 'Alpa'] as AttendanceStatus[]).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setDraftStatuses((prev) => ({ ...prev, [stu.id]: opt }))}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                              st === opt
                                ? opt === 'Hadir'
                                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                                  : 'bg-[#EC4899]/20 border-[#EC4899] text-white'
                                : 'bg-[#0B0B0F] border-white/10 text-[#A1A1AA]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="text"
                        value={draftNotes[stu.id] ?? ''}
                        onChange={(e) => setDraftNotes((prev) => ({ ...prev, [stu.id]: e.target.value }))}
                        placeholder="Catatan (opsional)"
                        className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white min-h-[36px]"
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function GuruReportAndGradeRecapView({ workspace }: { workspace: GuruWorkspace }) {
  const graded = workspace.submissions.filter((s) => s.score !== null);
  const avg =
    graded.length > 0 ? Math.round(graded.reduce((a, b) => a + (b.score ?? 0), 0) / graded.length) : 0;

  return (
    <div className="space-y-5">
      <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="font-display text-lg font-bold text-white">Rekapitulasi Nilai & Laporan Pembelajaran</h2>
          <p className="text-xs text-[#A1A1AA]">
            Rata-rata nilai tugas Anda: <span className="font-mono text-[#3B82F6] font-bold">{avg}</span> · KKM:{' '}
            {workspace.settings.passingGradeKkm}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() =>
              downloadCsvReport(
                'rekap-nilai-guru.csv',
                ['Siswa', 'Kelas', 'Tugas', 'Nilai', 'Status', 'Komentar'],
                workspace.submissions.map((sub) => [
                  sub.studentName,
                  workspace.allClasses.find((c) => c.id === sub.classId)?.name ?? '-',
                  workspace.assignments.find((a) => a.id === sub.assignmentId)?.title ?? '-',
                  sub.score ?? 'Belum Dinilai',
                  sub.locked ? 'Final' : sub.status,
                  sub.teacherComment,
                ])
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#3B82F6] text-xs font-semibold text-white min-h-[40px]"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor Excel (CSV)</span>
          </button>
          <button
            type="button"
            onClick={printPdfReport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EC4899] text-xs font-semibold text-white min-h-[40px]"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak PDF</span>
          </button>
        </div>
      </div>

      <div className="bg-[#20202B] border border-white/10 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
              <th className="py-3 px-4">Siswa</th>
              <th className="py-3 px-4">Kelas</th>
              <th className="py-3 px-4">Tugas</th>
              <th className="py-3 px-4 text-right">Nilai</th>
              <th className="py-3 px-4">Keterangan KKM</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {workspace.submissions.map((sub) => {
              const passed = sub.score !== null && sub.score >= workspace.settings.passingGradeKkm;
              return (
                <tr key={sub.id}>
                  <td className="py-3 px-4 font-medium text-white">{sub.studentName}</td>
                  <td className="py-3 px-4 text-[#A1A1AA]">
                    {workspace.allClasses.find((c) => c.id === sub.classId)?.name ?? '-'}
                  </td>
                  <td className="py-3 px-4 text-white/85">
                    {workspace.assignments.find((a) => a.id === sub.assignmentId)?.title ?? '-'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-white">
                    {sub.score ?? '—'}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    {sub.score === null ? (
                      <span className="text-[#A1A1AA]">Menunggu</span>
                    ) : passed ? (
                      <span className="text-emerald-400">Tuntas (≥ {workspace.settings.passingGradeKkm})</span>
                    ) : (
                      <span className="text-amber-400">Perlu Remedial</span>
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
