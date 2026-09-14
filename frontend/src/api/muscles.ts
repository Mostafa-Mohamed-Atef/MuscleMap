import api from './client';
import type {
  MuscleMapEntry, MuscleGroup, Muscle,
  Exercise, ExerciseCreateData, PaginatedResponse,
} from '../types';

export const musclesApi = {
  getMap: () =>
    api.get<MuscleMapEntry[]>('/muscles/map/'),

  getGroups: () =>
    api.get<MuscleGroup[]>('/muscles/groups/'),

  getGroupBySlug: (slug: string) =>
    api.get<MuscleGroup>(`/muscles/groups/${slug}/`),

  getMuscles: (params?: { body_side?: string }) =>
    api.get<Muscle[]>('/muscles/', { params }),

  getMuscleBySlug: (slug: string) =>
    api.get<Muscle>(`/muscles/${slug}/`),

  getMuscleExercises: (muscleSlug: string) =>
    api.get<PaginatedResponse<Exercise>>(`/muscles/${muscleSlug}/exercises/`),

  getExercises: (params?: { search?: string }) =>
    api.get<PaginatedResponse<Exercise>>('/exercises/', { params }),

  getExerciseBySlug: (slug: string) =>
    api.get<Exercise>(`/exercises/${slug}/`),

  createExercise: (data: ExerciseCreateData) =>
    api.post<Exercise>('/exercises/', data),

  updateExercise: (slug: string, data: Partial<ExerciseCreateData>) =>
    api.patch<Exercise>(`/exercises/${slug}/`, data),

  deleteExercise: (slug: string) =>
    api.delete(`/exercises/${slug}/`),
};
