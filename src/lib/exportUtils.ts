import { apiRequest } from './api';

export interface UploadFilePayload {
  fileName: string;
  mimeType: string;
  dataUrl: string;
}

export async function readFileForUpload(file: File): Promise<UploadFilePayload> {
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Ukuran file maksimal 2 MB agar dapat diunggah.');
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Gagal membaca isi file.'));
        return;
      }
      resolve({
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        dataUrl: reader.result,
      });
    };
    reader.onerror = () => reject(new Error('Gagal membaca file dari perangkat.'));
    reader.readAsDataURL(file);
  });
}

export async function downloadServerFile(fileId: string): Promise<void> {
  const res = await apiRequest<{
    id: string;
    fileName: string;
    mimeType: string;
    dataUrl: string;
  }>(`/api/files/${fileId}`);

  const link = document.createElement('a');
  link.href = res.dataUrl;
  link.download = res.fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function downloadCsvReport(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
): void {
  const escapeCell = (val: string | number | null | undefined) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadJsonFile(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printPdfReport(): void {
  window.print();
}
