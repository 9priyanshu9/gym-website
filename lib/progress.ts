import { WorkoutLogEntry } from './gym-data';

export interface ExercisePr {
  exercise: string;
  bestWeightLbs: number;
  bestReps: number;
  estimatedOneRepMax: number;
  loggedDate: string;
  sessionCount: number;
}

export interface ExerciseTrendPoint {
  loggedDate: string;
  weightLbs: number;
  reps: number;
  estimatedOneRepMax: number;
}

export interface WeeklyProgressSummary {
  totalSessionsLast30Days: number;
  totalVolumeLbsLast30Days: number;
  totalMinutesLast30Days: number;
  averageRpe: number;
  uniqueExercises: number;
}

export function estimateOneRepMax(weightLbs: number, reps: number): number {
  if (weightLbs <= 0 || reps <= 0) {
    return 0;
  }
  if (reps === 1) {
    return Math.round(weightLbs);
  }
  // Epley formula rounded to nearest whole pound
  return Math.round(weightLbs * (1 + reps / 30));
}

export function computeExercisePrs(logs: WorkoutLogEntry[]): ExercisePr[] {
  const map = new Map<string, ExercisePr>();

  for (const log of logs) {
    if (log.weightLbs <= 0) {
      continue;
    }
    const key = log.exercise.trim().toLowerCase();
    const e1rm = estimateOneRepMax(log.weightLbs, log.reps);
    const existing = map.get(key);

    if (!existing) {
      map.set(key, {
        exercise: log.exercise.trim(),
        bestWeightLbs: log.weightLbs,
        bestReps: log.reps,
        estimatedOneRepMax: e1rm,
        loggedDate: log.loggedDate,
        sessionCount: 1,
      });
    } else {
      existing.sessionCount += 1;
      if (
        e1rm > existing.estimatedOneRepMax ||
        (e1rm === existing.estimatedOneRepMax && log.weightLbs > existing.bestWeightLbs)
      ) {
        existing.bestWeightLbs = log.weightLbs;
        existing.bestReps = log.reps;
        existing.estimatedOneRepMax = e1rm;
        existing.loggedDate = log.loggedDate;
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => b.estimatedOneRepMax - a.estimatedOneRepMax);
}

export function getExerciseHistory(logs: WorkoutLogEntry[], exercise: string): ExerciseTrendPoint[] {
  const normalized = exercise.trim().toLowerCase();
  return logs
    .filter((log) => log.exercise.trim().toLowerCase() === normalized && log.weightLbs > 0)
    .sort((a, b) => a.loggedDate.localeCompare(b.loggedDate))
    .map((log) => ({
      loggedDate: log.loggedDate,
      weightLbs: log.weightLbs,
      reps: log.reps,
      estimatedOneRepMax: estimateOneRepMax(log.weightLbs, log.reps),
    }));
}

export function computeMonthlySummary(
  logs: WorkoutLogEntry[],
  referenceDateIso: string = new Date().toISOString().slice(0, 10)
): WeeklyProgressSummary {
  const refMs = Date.parse(`${referenceDateIso}T00:00:00Z`);
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

  const recentLogs = logs.filter((log) => {
    const logMs = Date.parse(`${log.loggedDate}T00:00:00Z`);
    if (Number.isNaN(logMs)) {
      return false;
    }
    return refMs - logMs <= thirtyDaysMs && logMs <= refMs + 24 * 60 * 60 * 1000;
  });

  let totalVolumeLbsLast30Days = 0;
  let totalMinutesLast30Days = 0;
  let rpeSum = 0;
  const exercises = new Set<string>();

  for (const log of recentLogs) {
    totalVolumeLbsLast30Days += Math.round(log.weightLbs * log.reps * log.sets);
    totalMinutesLast30Days += log.durationMinutes;
    rpeSum += log.rpe;
    exercises.add(log.exercise.trim().toLowerCase());
  }

  return {
    totalSessionsLast30Days: recentLogs.length,
    totalVolumeLbsLast30Days,
    totalMinutesLast30Days,
    averageRpe: recentLogs.length > 0 ? Number((rpeSum / recentLogs.length).toFixed(1)) : 0,
    uniqueExercises: exercises.size,
  };
}
