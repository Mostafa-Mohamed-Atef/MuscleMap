import api from './client';
import type {
  Workout, WorkoutListItem, WorkoutSession,
  WorkoutSessionListItem, ExerciseSet, PreviousSet,
  PaginatedResponse,
} from '../types';

export const workoutsApi = {
  // Workout templates
  getWorkouts: (page = 1) =>
    api.get<PaginatedResponse<WorkoutListItem>>('/workouts/', { params: { page } }),

  getWorkout: (id: string) =>
    api.get<Workout>(`/workouts/${id}/`),

  createWorkout: (data: { name: string; description?: string; status?: string }) =>
    api.post<Workout>('/workouts/', data),

  updateWorkout: (id: string, data: Partial<Workout>) =>
    api.patch<Workout>(`/workouts/${id}/`, data),

  deleteWorkout: (id: string) =>
    api.delete(`/workouts/${id}/`),

  // Exercises in workout
  addExerciseToWorkout: (workoutId: string, data: { exercise: string; notes?: string }) =>
    api.post(`/workouts/${workoutId}/exercises/`, data),

  reorderExercises: (workoutId: string, order: string[]) =>
    api.post(`/workouts/${workoutId}/reorder/`, { order }),

  removeExerciseFromWorkout: (workoutId: string, exerciseId: string) =>
    api.delete(`/workouts/${workoutId}/exercises/${exerciseId}/`),

  // Sessions
  startSession: (workoutId: string, data: { performed_at: string; notes?: string }) =>
    api.post<WorkoutSession>(`/workouts/${workoutId}/start-session/`, data),

  getSessions: (page = 1) =>
    api.get<PaginatedResponse<WorkoutSessionListItem>>('/sessions/', { params: { page } }),

  getPrevious: (id: string) =>
    api.get<Record<string, PreviousSet>>(`/sessions/${id}/previous/`),

  getSession: (id: string) =>
    api.get<WorkoutSession>(`/sessions/${id}/`),

  updateSession: (id: string, data: Partial<WorkoutSession>) =>
    api.patch<WorkoutSession>(`/sessions/${id}/`, data),

  deleteSession: (id: string) =>
    api.delete(`/sessions/${id}/`),

  // Sets
  addSet: (sessionId: string, exerciseId: string) =>
    api.post<ExerciseSet>(`/sessions/${sessionId}/exercises/${exerciseId}/sets/`, {}),

  updateSet: (sessionId: string, exerciseId: string, setId: string, data: Partial<ExerciseSet>) =>
    api.patch<ExerciseSet>(`/sessions/${sessionId}/exercises/${exerciseId}/sets/${setId}/`, data),

  deleteSet: (sessionId: string, exerciseId: string, setId: string) =>
    api.delete(`/sessions/${sessionId}/exercises/${exerciseId}/sets/${setId}/`),
};
