import type { ExerciseProgress, MuscleStat, TrainingSummary } from '../types';
import { todayISO } from '../lib/dates';
import api from './client';

export const statsApi = {
  getMuscles: (days: number) =>
    api.get<MuscleStat[]>('/stats/muscles/', { params: { days, today: todayISO() } }),

  getExercise: (id: string) =>
    api.get<ExerciseProgress[]>(`/stats/exercises/${id}/`, { params: { today: todayISO() } }),

  getSummary: () =>
    api.get<TrainingSummary>('/stats/summary/', { params: { today: todayISO() } }),
};
