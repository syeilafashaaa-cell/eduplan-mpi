import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Lock,
  Search,
  Send,
  Upload,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { downloadServerFile, readFileForUpload } from '../../lib/exportUtils';
import type { UploadFilePayload } from '../../lib/exportUtils';
import type {
  AssignmentItem,
  LearningMaterial,
  SiswaWorkspace,
  StudentModuleView,
  StudentProgress,
} from '../../types/eduplan';

export function SiswaMaterialsAndModulesView({
  workspace,
  modules,
  onReloadModules,
  onFeedback,
}: {
  workspace: SiswaWorkspace;
  modules: StudentModuleView[];
  onReloadModules: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const [subTab, setSubTab] = useState<'docs' | 'mpi'>('docs');
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('Semua');
  const [selectedMaterial, setSelectedMaterial] = useState<LearningMaterial | null>(null);

  // Interactive MPI Module states (preserved from Turn 1)
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  const activeModule = modules.find((m) => m.id === activeModuleId) ?? null;

  async function toggleStepComplete(mod: StudentModuleView, stepId: string) {
    const existingIds = mod.myProgress?.completedStepIds ?? [];
    const nextIds = existingIds.includes(stepId)
      ? existingIds.filter((id) => id !== stepId)
      : [...existingIds, stepId];
    onFeedback(null, null);
    try {
      await apiRequest<{ progress: StudentProgress }>(`/api/siswa/modules/${mod.id}/progress`, {
        method: 'POST',
        body: JSON.stringify({ completedStepIds: nextIds }),
      });
      await onReloadModules();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menyimpan progres belajar.');
    }
  }

  async function submitQuiz(mod: StudentModuleView) {
    onFeedback(null, null);
    const answersArray = mod.quiz.map((q) => selectedAnswers[q.id]);
    if (answersArray.some((a) => typeof a !== 'number')) {
      onFeedback(null, 'Harap pilih jawaban untuk seluruh soal kuis sebelum mengirim.');
      return;
    }
    setSubmittingQuiz(true);
    try {
      await apiRequest(`/api/siswa/modules/${mod.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers: answersArray }),
      });
      onFeedback('Jawaban kuis MPI berhasil dikirim dan dinilai otomatis.', null);
      await onReloadModules();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal mengirim jawaban kuis.');
    } finally {
      setSubmittingQuiz(false);
    }
  }

  const filteredMaterials = workspace.materials.filter((mat) => {
    const subjName = workspace.subjects.find((s) => s.id === mat.subjectId)?.name ?? '';
    if (subjectFilter !== 'Semua' && mat.subjectId !== subjectFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        mat.title.toLowerCase().includes(q) ||
        mat.description.toLowerCase().includes(q) ||
        subjName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredModules = modules.filter((m) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return m.title.toLowerCase().includes(q) || m.subject.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-lg bg-[#20202B] border border-white/10 self-start">
          <button
            type="button"
            onClick={() => {
              setSubTab('docs');
              setActiveModuleId(null);
            }}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors ${
              subTab === 'docs' ? 'bg-[#3B82F6] text-white' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Materi Dokumen Kelas ({workspace.materials.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab('mpi');
              setSelectedMaterial(null);
            }}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors ${
              subTab === 'mpi' ? 'bg-[#EC4899] text-white' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Modul Interaktif MPI ({modules.length})
          </button>
        </div>

        {!activeModule && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari materi atau mapel..."
                className="bg-[#20202B] border border-white/15 focus:border-[#3B82F6] focus:outline-none rounded-lg pl-9 pr-3 py-2 text-sm text-white min-h-[40px]"
              />
            </div>
            {subTab === 'docs' && (
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="bg-[#20202B] border border-white/15 rounded-lg px-3 py-2 text-sm text-white min-h-[40px]"
              >
                <option value="Semua">Semua Mapel</option>
                {workspace.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      {subTab === 'docs' ? (
        selectedMaterial ? (
          <div className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-4">
            <button
              type="button"
              onClick={() => setSelectedMaterial(null)}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#3B82F6] hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Daftar Materi</span>
            </button>
            <div className="text-xs text-[#EC4899]">
              {workspace.subjects.find((s) => s.id === selectedMaterial.subjectId)?.name ?? 'Mata Pelajaran'} ·{' '}
              {selectedMaterial.teacherName}
            </div>
            <h2 className="font-display text-xl font-bold text-white">{selectedMaterial.title}</h2>
            <p className="text-sm text-white/85 leading-relaxed whitespace-pre-wrap">
              {selectedMaterial.description || 'Silakan pelajari dokumen lampiran di bawah ini.'}
            </p>
            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-mono text-[#A1A1AA]">
                Diperbarui: {new Date(selectedMaterial.updatedAt).toLocaleDateString('id-ID')}
              </span>
              {selectedMaterial.fileId && (
                <button
                  type="button"
                  onClick={() => void downloadServerFile(selectedMaterial.fileId!)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white min-h-[40px]"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh {selectedMaterial.fileName || 'Dokumen'}</span>
                </button>
              )}
            </div>
          </div>
        ) : filteredMaterials.length === 0 ? (
          <div className="bg-[#20202B] border border-white/10 rounded-xl p-8 text-center text-sm text-[#A1A1AA]">
            Belum ada materi dokumen yang cocok dengan pencarian Anda.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMaterials.map((mat) => {
              const subjName = workspace.subjects.find((s) => s.id === mat.subjectId)?.name ?? 'Mata Pelajaran';
              return (
                <article
                  key={mat.id}
                  className="bg-[#20202B] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#3B82F6] font-medium">{subjName}</span>
                      <span className="font-mono text-[#A1A1AA]">{mat.fileType || 'Materi'}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-white leading-snug">{mat.title}</h3>
                    <p className="text-xs text-[#A1A1AA] line-clamp-3">{mat.description}</p>
                    <div className="text-xs text-white/70">Pengajar: {mat.teacherName}</div>
                  </div>
                  <div className="flex items-center gap-2 pt-3 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => setSelectedMaterial(mat)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B0B0F] border border-white/15 hover:border-[#3B82F6] text-xs font-semibold text-white min-h-[38px]"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#3B82F6]" />
                      <span>Buka Materi</span>
                    </button>
                    {mat.fileId && (
                      <button
                        type="button"
                        onClick={() => void downloadServerFile(mat.fileId!)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white min-h-[38px]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Unduh</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : activeModule ? (
        /* INTERACTIVE MPI MODULE WORKSPACE */
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => setActiveModuleId(null)}
            className="inline-flex items-center gap-2 text-sm text-white/75 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Daftar Modul MPI</span>
          </button>

          <div className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-3">
            <div className="text-xs text-[#3B82F6]">
              {activeModule.subject} · {activeModule.gradeLevel} · {activeModule.durationMinutes} menit
            </div>
            <h2 className="font-display text-2xl font-bold text-white">{activeModule.title}</h2>
            <p className="text-sm text-white/75 leading-relaxed">{activeModule.learningObjective}</p>
          </div>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">Tahapan Materi Interaktif</h3>
              <span className="text-xs text-[#A1A1AA] tabular-nums">
                {activeModule.myProgress?.completedStepIds.length ?? 0} / {activeModule.steps.length} selesai
              </span>
            </div>

            <div className="space-y-3">
              {activeModule.steps.map((step, idx) => {
                const isDone = activeModule.myProgress?.completedStepIds.includes(step.id) ?? false;
                return (
                  <div
                    key={step.id}
                    className={`p-5 rounded-xl border transition-colors ${
                      isDone ? 'bg-[#20202B] border-emerald-500/40' : 'bg-[#20202B] border-white/10'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[#3B82F6]">Langkah 0{idx + 1}</div>
                        <h4 className="font-display text-base font-bold text-white">{step.title}</h4>
                        <p className="text-sm text-white/75 leading-relaxed">{step.summary}</p>
                        {step.keyConcept && (
                          <div className="inline-block mt-1 px-3 py-1.5 rounded-md bg-[#0B0B0F] border border-white/10 font-mono text-xs text-[#EC4899]">
                            {step.keyConcept}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => void toggleStepComplete(activeModule, step.id)}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold shrink-0 min-h-[40px] border transition-colors ${
                          isDone
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-[#0B0B0F] border-white/15 text-white hover:border-[#3B82F6]'
                        }`}
                      >
                        {isDone ? 'Selesai Dipelajari' : 'Tandai Selesai'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-white">Evaluasi Pemahaman (Kuis MPI)</h3>
                <p className="text-xs text-[#A1A1AA]">
                  Pilih jawaban paling tepat. Skor dan pembahasan akan tersimpan otomatis.
                </p>
              </div>
              {activeModule.myProgress?.submittedAt && (
                <div className="text-sm font-semibold text-emerald-400 tabular-nums">
                  Nilai Anda: {activeModule.myProgress.quizScore}%
                </div>
              )}
            </div>

            <div className="space-y-5">
              {activeModule.quiz.map((q, qIdx) => {
                const hasSubmitted = Boolean(activeModule.myProgress?.submittedAt);
                const savedChoice = activeModule.myProgress?.answers[qIdx];
                const currentChoice = hasSubmitted ? savedChoice : selectedAnswers[q.id];

                return (
                  <div key={q.id} className="p-4 rounded-lg bg-[#0B0B0F] border border-white/10 space-y-3">
                    <div className="text-sm font-semibold text-white">
                      {qIdx + 1}. {q.prompt}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, optIdx) => {
                        const isChosen = currentChoice === optIdx;
                        const isCorrectOption = hasSubmitted && q.correctIndex === optIdx;
                        const isWrongChosen = hasSubmitted && isChosen && q.correctIndex !== optIdx;

                        let styleClass = 'border-white/15 bg-[#20202B] text-white/85 hover:border-[#3B82F6]';
                        if (isCorrectOption) {
                          styleClass = 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200';
                        } else if (isWrongChosen) {
                          styleClass = 'border-red-500/60 bg-red-500/15 text-red-200';
                        } else if (isChosen) {
                          styleClass = 'border-[#3B82F6] bg-[#3B82F6]/20 text-white';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={hasSubmitted}
                            onClick={() => setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                            className={`text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors min-h-[44px] ${styleClass}`}
                          >
                            <span className="font-mono text-xs mr-2 opacity-70">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {hasSubmitted && q.explanation && (
                      <div className="text-xs text-white/70 pt-2 border-t border-white/10">
                        <span className="font-semibold text-[#3B82F6]">Pembahasan:</span> {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {!activeModule.myProgress?.submittedAt && (
              <button
                type="button"
                disabled={submittingQuiz}
                onClick={() => void submitQuiz(activeModule)}
                className="px-6 py-3 rounded-lg bg-[#EC4899] hover:bg-[#DB2777] disabled:opacity-60 text-sm font-semibold text-white min-h-[44px]"
              >
                {submittingQuiz ? 'Memeriksa Jawaban...' : 'Kirim Jawaban Kuis'}
              </button>
            )}
          </section>
        </div>
      ) : filteredModules.length === 0 ? (
        <div className="bg-[#20202B] border border-white/10 rounded-xl p-8 text-center text-sm text-[#A1A1AA]">
          Belum ada modul interaktif MPI yang tersedia.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredModules.map((mod) => {
            const doneSteps = mod.myProgress?.completedStepIds.length ?? 0;
            const score = mod.myProgress?.quizScore;
            return (
              <article
                key={mod.id}
                className="bg-[#20202B] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                    <span className="text-[#3B82F6] font-medium">
                      {mod.subject} · {mod.gradeLevel}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      {mod.durationMinutes}m
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-white leading-snug">{mod.title}</h3>
                  <p className="text-xs text-[#A1A1AA] line-clamp-3">{mod.learningObjective}</p>
                </div>
                <div className="space-y-3 pt-3 border-t border-white/10">
                  <div className="flex items-center justify-between text-xs text-[#A1A1AA] tabular-nums">
                    <span>
                      Materi: {doneSteps}/{mod.steps.length}
                    </span>
                    {score !== null && score !== undefined ? (
                      <span className="text-emerald-400 font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Skor {score}%
                      </span>
                    ) : (
                      <span>{mod.quiz.length} soal kuis</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAnswers({});
                      setActiveModuleId(mod.id);
                    }}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white inline-flex items-center justify-center gap-2 min-h-[40px]"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>{score !== null && score !== undefined ? 'Tinjau Modul' : 'Mulai Belajar'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SiswaTasksView({
  workspace,
  onSelectForSubmission,
}: {
  workspace: SiswaWorkspace;
  onSelectForSubmission: (assignment: AssignmentItem) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'pending' | 'submitted' | 'graded'>('Semua');

  const filtered = workspace.assignments.filter((asg) => {
    const sub = workspace.mySubmissions.find((s) => s.assignmentId === asg.id);
    if (statusFilter === 'pending' && sub) return false;
    if (statusFilter === 'submitted' && (!sub || sub.score !== null)) return false;
    if (statusFilter === 'graded' && (!sub || sub.score === null)) return false;

    if (search.trim()) {
      const q = search.toLowerCase();
      const subjName = workspace.subjects.find((s) => s.id === asg.subjectId)?.name ?? '';
      return (
        asg.title.toLowerCase().includes(q) ||
        subjName.toLowerCase().includes(q) ||
        asg.teacherName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="bg-[#20202B] border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul tugas, mapel, atau guru..."
            className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg pl-9 pr-3 py-2 text-sm text-white min-h-[40px]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'Semua' | 'pending' | 'submitted' | 'graded')}
          className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-sm text-white min-h-[40px]"
        >
          <option value="Semua">Semua Status</option>
          <option value="pending">Belum Dikumpulkan</option>
          <option value="submitted">Menunggu Dinilai</option>
          <option value="graded">Sudah Dinilai</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#20202B] border border-white/10 rounded-xl p-8 text-center text-sm text-[#A1A1AA]">
          Tidak ada tugas yang sesuai dengan filter saat ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((asg) => {
            const sub = workspace.mySubmissions.find((s) => s.assignmentId === asg.id);
            const subjName = workspace.subjects.find((s) => s.id === asg.subjectId)?.name ?? 'Mapel';
            return (
              <article key={asg.id} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#3B82F6] font-medium">
                    {subjName} · {asg.teacherName}
                  </span>
                  {sub?.score !== null && sub?.score !== undefined ? (
                    <span className="font-mono font-bold text-emerald-400">Nilai: {sub.score}/100</span>
                  ) : sub ? (
                    <span className="text-amber-400 font-medium">Terkumpul</span>
                  ) : (
                    <span className="text-[#EC4899] font-medium">Belum Kumpul</span>
                  )}
                </div>

                <h3 className="font-display text-base font-bold text-white">{asg.title}</h3>
                <p className="text-xs text-[#A1A1AA] leading-relaxed">{asg.description}</p>

                <div className="text-xs text-[#A1A1AA] font-mono tabular-nums flex flex-wrap gap-4">
                  <span>Diberikan: {asg.assignedDate}</span>
                  <span className="text-[#EC4899]">Batas: {asg.dueDate}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
                  {asg.fileId && (
                    <button
                      type="button"
                      onClick={() => void downloadServerFile(asg.fileId!)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B0B0F] border border-white/15 text-xs text-white"
                    >
                      <Download className="w-3.5 h-3.5 text-[#3B82F6]" />
                      <span>{asg.fileName || 'Lampiran Tugas'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={Boolean(sub?.locked)}
                    onClick={() => onSelectForSubmission(asg)}
                    className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-50 text-xs font-semibold text-white min-h-[38px]"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{sub?.locked ? 'Nilai Terkunci' : sub ? 'Perbarui Jawaban' : 'Kumpulkan Tugas'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SiswaSubmitTaskForm({
  workspace,
  initialAssignmentId,
  onSubmitted,
  onFeedback,
}: {
  workspace: SiswaWorkspace;
  initialAssignmentId: string;
  onSubmitted: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const [assignmentId, setAssignmentId] = useState(
    initialAssignmentId || workspace.assignments[0]?.id || ''
  );
  const existingSub = workspace.mySubmissions.find((s) => s.assignmentId === assignmentId);
  const [answerText, setAnswerText] = useState(existingSub?.answerText ?? '');
  const [uploadedFile, setUploadedFile] = useState<UploadFilePayload | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedAssignment = workspace.assignments.find((a) => a.id === assignmentId);

  function handleSelectAssignment(nextId: string) {
    setAssignmentId(nextId);
    const sub = workspace.mySubmissions.find((s) => s.assignmentId === nextId);
    setAnswerText(sub?.answerText ?? '');
    setUploadedFile(null);
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadedFile(await readFileForUpload(file));
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal membaca file jawaban.');
    }
    e.target.value = '';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null, null);
    setSubmitting(true);
    try {
      await apiRequest('/api/siswa/submissions', {
        method: 'POST',
        body: JSON.stringify({
          assignmentId,
          answerText,
          file: uploadedFile,
        }),
      });
      onFeedback('Jawaban tugas berhasil dikumpulkan.', null);
      setUploadedFile(null);
      await onSubmitted();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal mengumpulkan tugas.');
    } finally {
      setSubmitting(false);
    }
  }

  if (workspace.assignments.length === 0) {
    return (
      <div className="bg-[#20202B] border border-white/10 rounded-xl p-8 text-center text-sm text-[#A1A1AA]">
        Belum ada tugas yang diberikan untuk kelas Anda saat ini.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-4 max-w-3xl">
      <div className="border-b border-white/10 pb-3">
        <h2 className="font-display text-lg font-bold text-white">Formulir Pengumpulan Tugas</h2>
        <p className="text-xs text-[#A1A1AA]">
          Pilih tugas, tulis ringkasan jawaban, dan unggah dokumen tugas (PDF, Word, PPT, atau teks).
        </p>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Pilih Tugas</label>
        <select
          value={assignmentId}
          onChange={(e) => handleSelectAssignment(e.target.value)}
          className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
        >
          {workspace.assignments.map((a) => (
            <option key={a.id} value={a.id}>
              {a.title} (Batas: {a.dueDate})
            </option>
          ))}
        </select>
      </div>

      {selectedAssignment && (
        <div className="p-3.5 rounded-lg bg-[#0B0B0F] border border-white/10 text-xs text-white/80 space-y-1">
          <div className="font-semibold text-[#3B82F6]">
            {workspace.subjects.find((s) => s.id === selectedAssignment.subjectId)?.name} · Batas{' '}
            {selectedAssignment.dueDate}
          </div>
          <p>{selectedAssignment.description}</p>
        </div>
      )}

      {existingSub?.locked ? (
        <div className="p-4 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-xs text-emerald-200 flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Nilai tugas ini ({existingSub.score}/100) sudah dikunci setelah finalisasi oleh Guru. Jawaban tidak dapat diubah.
          </span>
        </div>
      ) : (
        <>
          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Teks Jawaban / Catatan Siswa</label>
            <textarea
              rows={4}
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder="Tuliskan jawaban atau keterangan file yang Anda unggah..."
              className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/10">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B0B0F] border border-white/15 hover:border-[#3B82F6] text-xs text-white cursor-pointer min-h-[40px]">
              <Upload className="w-4 h-4 text-[#3B82F6]" />
              <span>
                {uploadedFile
                  ? uploadedFile.fileName
                  : existingSub?.fileName
                    ? `Ganti File (${existingSub.fileName})`
                    : 'Unggah File Jawaban (maks 2MB)'}
              </span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.jpg,.png"
                onChange={handleFileSelect}
                className="hidden"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-[#EC4899] hover:bg-[#DB2777] disabled:opacity-60 text-sm font-semibold text-white min-h-[42px]"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Mengirim...' : existingSub ? 'Perbarui Jawaban' : 'Kirim Jawaban Tugas'}</span>
            </button>
          </div>
        </>
      )}
    </form>
  );
}

export function SiswaCalendarView({ workspace }: { workspace: SiswaWorkspace }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Calendar className="w-4 h-4 text-[#3B82F6]" />
          <h2 className="font-display text-base font-bold text-white">Agenda Kalender Akademik Sekolah</h2>
        </div>
        {workspace.calendarEvents.length === 0 ? (
          <p className="text-xs text-[#A1A1AA]">Belum ada agenda akademik terjadwal.</p>
        ) : (
          <div className="space-y-2.5">
            {workspace.calendarEvents.map((ev) => (
              <div key={ev.id} className="p-3.5 rounded-lg bg-[#0B0B0F] border border-white/10 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#EC4899] font-semibold">{ev.type}</span>
                  <span className="font-mono text-[#3B82F6] tabular-nums">
                    {ev.date}
                    {ev.endDate !== ev.date ? ` – ${ev.endDate}` : ''}
                  </span>
                </div>
                <div className="text-sm font-semibold text-white">{ev.title}</div>
                <p className="text-xs text-[#A1A1AA]">{ev.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Clock className="w-4 h-4 text-[#EC4899]" />
          <h2 className="font-display text-base font-bold text-white">Tenggat Pengumpulan Tugas Anda</h2>
        </div>
        {workspace.assignments.length === 0 ? (
          <p className="text-xs text-[#A1A1AA]">Tidak ada tenggat tugas saat ini.</p>
        ) : (
          <div className="space-y-2.5">
            {workspace.assignments.map((asg) => {
              const sub = workspace.mySubmissions.find((s) => s.assignmentId === asg.id);
              const subj = workspace.subjects.find((s) => s.id === asg.subjectId)?.name ?? 'Mapel';
              return (
                <div key={asg.id} className="p-3.5 rounded-lg bg-[#0B0B0F] border border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#3B82F6]">{subj}</div>
                    <div className="text-sm font-semibold text-white">{asg.title}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-xs text-[#EC4899] tabular-nums">{asg.dueDate}</div>
                    <div className={`text-[11px] mt-0.5 ${sub ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {sub ? 'Sudah Kumpul' : 'Belum Kumpul'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
