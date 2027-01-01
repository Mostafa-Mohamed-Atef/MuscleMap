import api from './client';
import type {
  MuscleMapEntry, Muscle,
  Exercise, ExerciseCreateData, PaginatedResponse,
} from '../types';

export const musclesApi = {
  getMap: () =>
    api.get<MuscleMapEntry[]>('/muscles/map/'),

  getMuscles: (params?: { body_side?: string }) =>
    api.get<Muscle[]>('/muscles/', { params }),

  getExercises: (params?: { search?: string; muscle?: string; mine?: boolean; page?: number }) =>
    api.get<PaginatedResponse<Exercise>>('/exercises/', { params }),

  getExercise: (id: string) =>
    api.get<Exercise>(`/exercises/${id}/`),

  createExercise: (data: ExerciseCreateData) =>
    api.post<Exercise>('/exercises/', data),

  updateExercise: (id: string, data: Partial<ExerciseCreateData>) =>
    api.patch<Exercise>(`/exercises/${id}/`, data),

  deleteExercise: (id: string) =>
    api.delete(`/exercises/${id}/`),
};
