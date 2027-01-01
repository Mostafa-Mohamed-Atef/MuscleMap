// ─── Auth Types ─────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  height_cm: string | null;
  weight_kg: string | null;
  created_at: string;
  updated_at: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  username: string;
  password: string;
  password_confirm: string;
  first_name?: string;
  last_name?: string;
}

export interface AuthResponse {
  message: string;
  user: User;
}

// ─── Muscle Types ───────────────────────────────────────────

export interface Muscle {
  id: string;
  name: string;
  slug: string;
  svg_id: string;
  body_side: 'front' | 'back' | 'both';
  description: string;
  muscle_group: string;
  muscle_group_name: string;
  muscle_group_slug: string;
}

export type MuscleRole = 'primary' | 'secondary' | 'stabilizer';

export interface ExerciseMuscle {
  id: string;
  muscle: string;
  muscle_name: string;
  muscle_slug: string;
  role: MuscleRole;
  activation_percent: number;
}

export interface Exercise {
  id: string;
  name: string;
  description: string;
  video_url: string;
  is_library: boolean;
  is_archived: boolean;
  muscle_targets: ExerciseMuscle[];
  created_at: string;
}

export interface ExerciseCreateData {
  name: string;
  description?: string;
  video_url?: string;
  muscle_targets?: {
    muscle: string;
    role: MuscleRole;
    activation_percent: number;
  }[];
}

// ─── Workout Types ──────────────────────────────────────────

export type WorkoutStatus = 'draft' | 'active' | 'archived';

export interface WorkoutExercise {
  id: string;
  exercise: string;
  exercise_detail: Exercise;
  order: number;
  notes: string;
  video_url: string;
}

export interface Workout {
  id: string;
  name: string;
  description: string;
  status: WorkoutStatus;
  notes: string;
  exercises: WorkoutExercise[];
  session_count: number;
  created_at: string;
  updated_at: string;
}

export interface WorkoutListItem {
  id: string;
  name: string;
  description: string;
  status: WorkoutStatus;
  exercise_count: number;
  session_count: number;
  created_at: string;
  updated_at: string;
}

export interface ExerciseSet {
  id: string;
  set_number: number;
  reps: number | null;
  weight_kg: string | null; // decimals arrive as strings
  is_warmup: boolean;
  is_dropset: boolean;
  rpe: string | null;
  notes: string;
  completed: boolean;
}

export interface SessionExercise {
  id: string;
  exercise: string;
  exercise_detail: Exercise;
  workout_exercise: string | null;
  order: number;
  notes: string;
  video_url: string;
  sets: ExerciseSet[];
}

export interface WorkoutSession {
  id: string;
  workout: string | null;
  workout_name: string | null;
  performed_at: string;
  duration_min: number | null;
  notes: string;
  completed: boolean;
  exercises: SessionExercise[];
  created_at: string;
}

export interface WorkoutSessionListItem {
  id: string;
  workout: string | null;
  workout_name: string | null;
  performed_at: string;
  duration_min: number | null;
  completed: boolean;
  exercise_count: number;
  created_at: string;
}

export interface PreviousSet {
  reps: number;
  weight_kg: number | string | null;
  performed_at: string;
}

// ─── Statistics ─────────────────────────────────────────────

export interface MuscleStat {
  slug: string;
  name: string;
  svg_id: string;
  body_side: string;
  muscle_group: string;
  weekly_sets: number;
  level: number; // 0 = not trained, 4 = very high
  last_trained: string | null;
}

export interface ExerciseProgress {
  session: string;
  performed_at: string;
  best_set: { weight_kg: number; reps: number };
  estimated_1rm: number | null;
  volume_kg: number;
}

export interface TrainingSummary {
  sessions_this_week: number;
  week_streak: number;
  records: {
    exercise: string;
    exercise_name: string;
    performed_at: string;
    estimated_1rm: number;
    improvement_kg: number;
  }[];
}

// ─── API Types ──────────────────────────────────────────────

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
