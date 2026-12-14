import React, { useState } from 'react';
import { Download, Edit3, Plus, Trash2, Upload } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { downloadServerFile, readFileForUpload } from '../../lib/exportUtils';
import type { UploadFilePayload } from '../../lib/exportUtils';
import type { AssignmentItem, GuruWorkspace, LearningMaterial } from '../../types/eduplan';

export function GuruMaterialsManager({
  workspace,
  onReload,
  onFeedback,
}: {
  workspace: GuruWorkspace;
  onReload: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState(workspace.mySubjects[0]?.id ?? workspace.allSubjects[0]?.id ?? '');
  const [classIds, setClassIds] = useState<string[]>(
    workspace.myClasses.length > 0 ? [workspace.myClasses[0]!.id] : [workspace.allClasses[0]?.id ?? '']
  );
  const [uploadedFile, setUploadedFile] = useState<UploadFilePayload | null>(null);
  const [saving, setSaving] = useState(false);

  function startEdit(mat: LearningMaterial) {
    setEditingId(mat.id);
    setTitle(mat.title);
    setDescription(mat.description);
    setSubjectId(mat.subjectId);
    setClassIds(mat.classIds);
    setUploadedFile(null);
  }

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setUploadedFile(null);
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const payload = await readFileForUpload(file);
      setUploadedFile(payload);
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal membaca lampiran.');
    }
    e.target.value = '';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null, null);
    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/api/guru/materials/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify({ title, description, subjectId, classIds, file: uploadedFile }),
        });
        onFeedback('Materi pembelajaran diperbarui.', null);
      } else {
        await apiRequest('/api/guru/materials', {
          method: 'POST',
          body: JSON.stringify({ title, description, subjectId, classIds, file: uploadedFile }),
        });
        onFeedback('Materi pembelajaran berhasil diunggah dan notifikasi dikirim ke Siswa.', null);
      }
      resetForm();
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menyimpan materi.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    onFeedback(null, null);
    try {
      await apiRequest(`/api/guru/materials/${id}`, { method: 'DELETE' });
      onFeedback('Materi dihapus.', null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menghapus materi.');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-white">
              {editingId ? 'Edit Materi Pembelajaran' : 'Tambah Materi Pembelajaran (PDF, Word, PowerPoint)'}
            </h2>
            <p className="text-xs text-[#A1A1AA]">Tentukan mata pelajaran, kelas penerima, dan lampirkan dokumen.</p>
          </div>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-[#EC4899]">
              Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul materi pembelajaran..."
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          />
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          >
            {workspace.allSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Ringkasan atau petunjuk belajar materi..."
          className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white"
        />

        <div>
          <div className="text-xs text-[#A1A1AA] mb-1.5">Kelas Penerima Materi</div>
          <div className="flex flex-wrap gap-1.5">
            {workspace.allClasses.map((cls) => {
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
                  className={`px-3 py-1.5 rounded-md text-xs border ${
                    active ? 'bg-[#3B82F6] border-[#3B82F6] text-white' : 'bg-[#0B0B0F] border-white/10 text-[#A1A1AA]'
                  }`}
                >
                  {cls.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/10">
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B0B0F] border border-white/15 hover:border-[#3B82F6] text-xs font-medium text-white cursor-pointer min-h-[40px]">
            <Upload className="w-4 h-4 text-[#3B82F6]" />
            <span>
              {uploadedFile ? uploadedFile.fileName : 'Unggah File (PDF / Word / PPT, maks 2MB)'}
            </span>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-60 text-sm font-semibold text-white min-h-[42px]"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Publikasikan Materi'}</span>
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {workspace.materials.length === 0 ? (
          <div className="md:col-span-2 bg-[#20202B] border border-white/10 rounded-xl p-8 text-center text-sm text-[#A1A1AA]">
            Belum ada materi yang Anda unggah. Gunakan formulir di atas untuk mengunggah materi pertama.
          </div>
        ) : (
          workspace.materials.map((mat) => (
            <article key={mat.id} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-[#3B82F6]">
                    {workspace.allSubjects.find((s) => s.id === mat.subjectId)?.name ?? '-'} ·{' '}
                    {mat.classIds
                      .map((cid) => workspace.allClasses.find((c) => c.id === cid)?.name)
                      .filter(Boolean)
                      .join(', ')}
                  </div>
                  <h3 className="font-display text-base font-bold text-white mt-1">{mat.title}</h3>
                </div>
              </div>
              <p className="text-xs text-[#A1A1AA] line-clamp-2">{mat.description || 'Materi pembelajaran digital'}</p>
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
                {mat.fileId && (
                  <button
                    type="button"
                    onClick={() => void downloadServerFile(mat.fileId!)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#0B0B0F] border border-[#3B82F6]/40 text-xs text-[#3B82F6]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{mat.fileName}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => startEdit(mat)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-white/15 text-xs text-white"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(mat.id)}
                  className="ml-auto inline-flex items-center px-2.5 py-1.5 rounded-md border border-red-500/30 text-xs text-red-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}

export function GuruTaskForm({
  workspace,
  editingTask,
  onDone,
  onReload,
  onFeedback,
}: {
  workspace: GuruWorkspace;
  editingTask: AssignmentItem | null;
  onDone: () => void;
  onReload: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const nextWeek = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);

  const [title, setTitle] = useState(editingTask?.title ?? '');
  const [description, setDescription] = useState(editingTask?.description ?? '');
  const [subjectId, setSubjectId] = useState(
    editingTask?.subjectId ?? workspace.mySubjects[0]?.id ?? workspace.allSubjects[0]?.id ?? ''
  );
  const [classId, setClassId] = useState(
    editingTask?.classId ?? workspace.myClasses[0]?.id ?? workspace.allClasses[0]?.id ?? ''
  );
  const [assignedDate, setAssignedDate] = useState(editingTask?.assignedDate ?? today);
  const [dueDate, setDueDate] = useState(editingTask?.dueDate ?? nextWeek);
  const [uploadedFile, setUploadedFile] = useState<UploadFilePayload | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadedFile(await readFileForUpload(file));
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal membaca file.');
    }
    e.target.value = '';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null, null);
    setSaving(true);
    try {
      const payload = { title, description, subjectId, classId, assignedDate, dueDate, file: uploadedFile };
      if (editingTask) {
        await apiRequest(`/api/guru/assignments/${editingTask.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onFeedback('Tugas berhasil diperbarui.', null);
      } else {
        await apiRequest('/api/guru/assignments', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onFeedback('Tugas baru berhasil dibuat dan notifikasi dikirim ke Siswa kelas tersebut.', null);
      }
      await onReload();
      onDone();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menyimpan tugas.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-4">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            {editingTask ? 'Edit Tugas Pembelajaran' : 'Buat Tugas Baru'}
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Tentukan mata pelajaran, kelas penerima, tanggal pemberian, dan batas pengumpulan.
          </p>
        </div>
        {editingTask && (
          <button type="button" onClick={onDone} className="text-xs text-[#EC4899]">
            Batal Edit
          </button>
        )}
      </div>

      <div>
        <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Judul Tugas</label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Contoh: Latihan Soal Aljabar Linear"
          className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Deskripsi & Instruksi Tugas</label>
        <textarea
          rows={3}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Jelaskan instruksi pengerjaan dan format pengumpulan..."
          className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Mata Pelajaran</label>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white min-h-[42px]"
          >
            {workspace.allSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Kelas</label>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white min-h-[42px]"
          >
            {workspace.allClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Tanggal Pemberian</label>
          <input
            type="date"
            required
            value={assignedDate}
            onChange={(e) => setAssignedDate(e.target.value)}
            className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white min-h-[42px]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Batas Pengumpulan</label>
          <input
            type="date"
            required
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white min-h-[42px]"
          />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/10">
        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B0B0F] border border-white/15 hover:border-[#3B82F6] text-xs text-white cursor-pointer min-h-[40px]">
          <Upload className="w-4 h-4 text-[#3B82F6]" />
          <span>{uploadedFile ? uploadedFile.fileName : 'Unggah File Pendukung (Opsional)'}</span>
          <input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt" onChange={handleFileSelect} className="hidden" />
        </label>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-lg bg-[#EC4899] hover:bg-[#DB2777] disabled:opacity-60 text-sm font-semibold text-white min-h-[42px]"
        >
          {saving ? 'Menyimpan...' : editingTask ? 'Simpan Perubahan Tugas' : 'Terbitkan Tugas'}
        </button>
      </div>
    </form>
  );
}
