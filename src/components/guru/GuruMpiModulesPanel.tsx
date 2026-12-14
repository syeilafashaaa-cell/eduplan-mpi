import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Eye, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { LessonStep, MpiModule, QuizQuestion } from '../../types/eduplan';

export default function GuruMpiModulesPanel({
  onFeedback,
}: {
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const [ownModules, setOwnModules] = useState<MpiModule[]>([]);
  const [referenceModules, setReferenceModules] = useState<MpiModule[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Matematika');
  const [gradeLevel, setGradeLevel] = useState('Kelas VII A');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [learningObjective, setLearningObjective] = useState('');
  const [steps, setSteps] = useState<LessonStep[]>([
    { id: 'step-1', title: 'Pengantar Konsep', summary: '', keyConcept: '' },
  ]);
  const [quiz, setQuiz] = useState<QuizQuestion[]>([
    {
      id: 'q-1',
      prompt: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      explanation: '',
    },
  ]);
  const [saving, setSaving] = useState(false);

  const [scoresModal, setScoresModal] = useState<{
    moduleTitle: string;
    submissions: {
      studentEmail: string;
      completedSteps: number;
      totalSteps: number;
      quizScore: number | null;
      submittedAt: string | null;
    }[];
  } | null>(null);

  const loadModules = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ ownModules: MpiModule[]; referenceModules: MpiModule[] }>('/api/guru/modules');
      setOwnModules(res.ownModules);
      setReferenceModules(res.referenceModules);
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal memuat modul MPI.');
    } finally {
      setLoading(false);
    }
  }, [onFeedback]);

  useEffect(() => {
    void loadModules();
  }, [loadModules]);

  async function handleCreateModule(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null, null);
    setSaving(true);
    try {
      await apiRequest('/api/guru/modules', {
        method: 'POST',
        body: JSON.stringify({
          title,
          subject,
          gradeLevel,
          durationMinutes,
          learningObjective,
          steps,
          quiz,
          published: true,
        }),
      });
      setTitle('');
      setLearningObjective('');
      setSteps([{ id: 'step-1', title: 'Pengantar Konsep', summary: '', keyConcept: '' }]);
      setQuiz([{ id: 'q-1', prompt: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' }]);
      onFeedback('Modul interaktif MPI berhasil dipublikasikan ke Siswa.', null);
      await loadModules();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menyimpan modul MPI.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    onFeedback(null, null);
    try {
      await apiRequest(`/api/guru/modules/${id}`, { method: 'DELETE' });
      onFeedback('Modul MPI dihapus.', null);
      await loadModules();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menghapus modul MPI.');
    }
  }

  async function openScores(id: string) {
    try {
      const res = await apiRequest<{
        moduleTitle: string;
        submissions: {
          studentEmail: string;
          completedSteps: number;
          totalSteps: number;
          quizScore: number | null;
          submittedAt: string | null;
        }[];
      }>(`/api/guru/modules/${id}/submissions`);
      setScoresModal(res);
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal memuat progres kuis Siswa.');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreateModule} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <div>
          <h3 className="font-display text-base font-bold text-white">Buat Modul Interaktif & Kuis MPI</h3>
          <p className="text-xs text-[#A1A1AA]">
            Susun langkah belajar bertahap dan evaluasi kuis otomatis untuk dikerjakan Siswa.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul modul interaktif..."
            className="md:col-span-2 bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          />
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Mata pelajaran"
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          />
          <input
            type="text"
            required
            value={gradeLevel}
            onChange={(e) => setGradeLevel(e.target.value)}
            placeholder="Kelas"
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={learningObjective}
            onChange={(e) => setLearningObjective(e.target.value)}
            placeholder="Tujuan pembelajaran (minimal 10 karakter)..."
            className="md:col-span-3 bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          />
          <input
            type="number"
            min={5}
            max={240}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm font-mono text-white min-h-[42px]"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#3B82F6]">Tahap Materi ({steps.length})</span>
            <button
              type="button"
              onClick={() =>
                setSteps((prev) => [
                  ...prev,
                  { id: `step-${prev.length + 1}`, title: '', summary: '', keyConcept: '' },
                ])
              }
              className="text-xs text-[#3B82F6] hover:underline"
            >
              + Tambah Tahap
            </button>
          </div>
          {steps.map((st, idx) => (
            <div key={idx} className="p-3 rounded-lg bg-[#0B0B0F] border border-white/10 grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                value={st.title}
                onChange={(e) =>
                  setSteps((prev) => prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                }
                placeholder={`Judul Tahap ${idx + 1}`}
                className="bg-[#20202B] border border-white/10 rounded px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                required
                value={st.summary}
                onChange={(e) =>
                  setSteps((prev) => prev.map((x, i) => (i === idx ? { ...x, summary: e.target.value } : x)))
                }
                placeholder="Ringkasan materi (min 10 karakter)"
                className="bg-[#20202B] border border-white/10 rounded px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={st.keyConcept}
                onChange={(e) =>
                  setSteps((prev) => prev.map((x, i) => (i === idx ? { ...x, keyConcept: e.target.value } : x)))
                }
                placeholder="Rumus / konsep kunci (opsional)"
                className="bg-[#20202B] border border-white/10 rounded px-3 py-2 text-xs text-white"
              />
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#EC4899]">Soal Kuis Evaluasi ({quiz.length})</span>
            <button
              type="button"
              onClick={() =>
                setQuiz((prev) => [
                  ...prev,
                  { id: `q-${prev.length + 1}`, prompt: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' },
                ])
              }
              className="text-xs text-[#EC4899] hover:underline"
            >
              + Tambah Soal
            </button>
          </div>
          {quiz.map((q, qIdx) => (
            <div key={qIdx} className="p-3 rounded-lg bg-[#0B0B0F] border border-white/10 space-y-2">
              <input
                type="text"
                required
                value={q.prompt}
                onChange={(e) =>
                  setQuiz((prev) => prev.map((x, i) => (i === qIdx ? { ...x, prompt: e.target.value } : x)))
                }
                placeholder={`Pertanyaan #${qIdx + 1}`}
                className="w-full bg-[#20202B] border border-white/10 rounded px-3 py-2 text-xs text-white"
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {q.options.map((opt, oIdx) => (
                  <input
                    key={oIdx}
                    type="text"
                    required
                    value={opt}
                    onChange={(e) =>
                      setQuiz((prev) =>
                        prev.map((x, i) =>
                          i === qIdx
                            ? { ...x, options: x.options.map((o, j) => (j === oIdx ? e.target.value : o)) }
                            : x
                        )
                      )
                    }
                    placeholder={`Opsi ${String.fromCharCode(65 + oIdx)}`}
                    className="bg-[#20202B] border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                  />
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={q.correctIndex}
                  onChange={(e) =>
                    setQuiz((prev) =>
                      prev.map((x, i) => (i === qIdx ? { ...x, correctIndex: Number(e.target.value) } : x))
                    )
                  }
                  className="bg-[#20202B] border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                >
                  {q.options.map((_, oIdx) => (
                    <option key={oIdx} value={oIdx}>
                      Jawaban Benar: {String.fromCharCode(65 + oIdx)}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={q.explanation}
                  onChange={(e) =>
                    setQuiz((prev) => prev.map((x, i) => (i === qIdx ? { ...x, explanation: e.target.value } : x)))
                  }
                  placeholder="Pembahasan jawaban"
                  className="sm:col-span-2 bg-[#20202B] border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#EC4899] hover:bg-[#DB2777] text-xs font-semibold text-white min-h-[40px]"
        >
          <Plus className="w-4 h-4" />
          <span>{saving ? 'Menyimpan...' : 'Publikasikan Modul MPI'}</span>
        </button>
      </form>

      {loading ? (
        <div className="text-sm text-[#A1A1AA]">Memuat daftar modul MPI...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...ownModules, ...referenceModules].map((mod) => {
            const isOwn = ownModules.some((m) => m.id === mod.id);
            return (
              <div key={mod.id} className="bg-[#20202B] border border-white/10 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#3B82F6] font-medium">
                    {mod.subject} · {mod.gradeLevel}
                  </span>
                  <span className="text-[#A1A1AA]">{isOwn ? 'Milik Anda' : 'Referensi Kurikulum'}</span>
                </div>
                <div className="font-display text-base font-bold text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#EC4899] shrink-0" />
                  <span>{mod.title}</span>
                </div>
                <p className="text-xs text-[#A1A1AA] line-clamp-2">{mod.learningObjective}</p>
                <div className="flex items-center gap-2 pt-2 border-t border-white/10 text-xs">
                  <span className="text-[#A1A1AA]">
                    {mod.steps.length} tahap · {mod.quiz.length} soal
                  </span>
                  {isOwn && (
                    <>
                      <button
                        type="button"
                        onClick={() => void openScores(mod.id)}
                        className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded border border-white/15 text-white"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#3B82F6]" />
                        <span>Progres ({mod.submissionCount ?? 0})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(mod.id)}
                        className="inline-flex items-center px-2 py-1 rounded border border-red-500/30 text-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {scoresModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#20202B] border border-white/15 rounded-xl max-w-lg w-full p-5 space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="font-display text-base font-bold text-white">{scoresModal.moduleTitle}</h4>
              <button
                type="button"
                onClick={() => setScoresModal(null)}
                className="text-xs text-[#EC4899]"
              >
                Tutup
              </button>
            </div>
            {scoresModal.submissions.length === 0 ? (
              <p className="text-xs text-[#A1A1AA]">Belum ada Siswa yang mengerjakan kuis modul ini.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {scoresModal.submissions.map((s, i) => (
                  <div key={i} className="p-3 rounded bg-[#0B0B0F] border border-white/10 flex justify-between text-xs">
                    <div>
                      <div className="font-mono text-white">{s.studentEmail}</div>
                      <div className="text-[#A1A1AA]">
                        Langkah: {s.completedSteps}/{s.totalSteps}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{s.quizScore !== null ? `${s.quizScore}%` : 'Berjalan'}</span>
                    </div>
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
