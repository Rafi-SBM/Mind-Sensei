/* ==========================================================================
   CSV Serialization — Pure, dependency-free so it is unit-testable.
   ========================================================================== */

import type { SessionRecord } from '@/types/engines';

const CSV_COLUMNS = ['id', 'skill', 'completedAt', 'score', 'difficulty', 'durationMs'] as const;

function csvCell(value: string | number): string {
    const text = String(value);
    return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** Serialize session history to CSV for spreadsheet analysis. Sorted newest-first. */
export function sessionsToCsv(sessions: SessionRecord[]): string {
    const rows = [...sessions]
        .sort((a, b) => b.timestamp - a.timestamp)
        .map(session => [
            session.id,
            session.engineType,
            new Date(session.timestamp).toISOString(),
            Math.round(session.score),
            Math.round(session.difficulty),
            Math.round(session.duration),
        ].map(csvCell).join(','));
    return [CSV_COLUMNS.join(','), ...rows].join('\r\n');
}
