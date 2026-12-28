/* ==========================================================================
   Daily Goal — Pure Domain Logic

   Measures progress toward a configurable per-day session target. Used by the
   dashboard summary and the activity map. Kept pure and timezone-safe by
   deriving the local calendar day from each session timestamp.
   ========================================================================== */

import type { SessionRecord } from '@/types/engines';
import { clamp } from '@/lib/math';
import { toDateString } from '@/lib/time';
import { DAILY_GOAL_MIN, DAILY_GOAL_MAX } from '@/lib/constants';

export interface DailyGoalProgress {
    goal: number;
    count: number;
    remaining: number;
    complete: boolean;
    /** 0–1 share of the goal reached today. */
    ratio: number;
}

/** Keep a stored or imported goal within supported bounds. */
export function normalizeDailyGoal(goal: number): number {
    if (!Number.isFinite(goal)) return DAILY_GOAL_MIN;
    return clamp(Math.round(goal), DAILY_GOAL_MIN, DAILY_GOAL_MAX);
}

/** Compute progress toward the daily session goal for a given local day. */
export function dailyGoalProgress(
    sessions: SessionRecord[],
    goal: number,
    today: string,
): DailyGoalProgress {
    const safeGoal = normalizeDailyGoal(goal);
    const count = sessions.reduce(
        (total, session) => (toDateString(session.timestamp) === today ? total + 1 : total),
        0,
    );
    return {
        goal: safeGoal,
        count,
        remaining: Math.max(0, safeGoal - count),
        complete: count >= safeGoal,
        ratio: clamp(count / safeGoal, 0, 1),
    };
}
