import type { ExportData } from '@/types/storage';
import { exportSnapshot, replaceData } from '@/infrastructure/state/store';
import { toDateString } from '@/lib/time';
import { validateBackup } from './validation';
import { sessionsToCsv } from './csv';

export const exportAllData = exportSnapshot;
export async function downloadExport() {
    const data = await exportSnapshot();
    triggerDownload(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `mindsensei-backup-${toDateString(Date.now())}.json`);
}
function triggerDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function downloadCsv() {
    const data = await exportSnapshot();
    if (data.sessions.length === 0) throw new Error('Complete a session before exporting a CSV.');
    triggerDownload(new Blob([sessionsToCsv(data.sessions)], { type: 'text/csv;charset=utf-8' }), `mindsensei-sessions-${toDateString(Date.now())}.csv`);
}
export function parseBackup(json: string): ExportData { return validateBackup(JSON.parse(json)); }
export async function importData(json: string): Promise<{ success: boolean; error?: string }> {
    try { await replaceData(parseBackup(json)); return { success: true }; }
    catch (error) { return { success: false, error: error instanceof Error ? error.message : 'Import failed.' }; }
}
