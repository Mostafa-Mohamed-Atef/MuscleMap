import { useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { workoutsApi } from '../api/workouts';
import { musclesApi } from '../api/muscles';
import { Play, Plus, Trash2, Settings, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';

export function WorkoutDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isAddingExercise, setIsAddingExercise] = useState(false);
  const [selectedMuscle, setSelectedMuscle] = useState('');
  const [selectedExercise, setSelectedExercise] = useState('');

  const { data: workout, isLoading } = useQuery({
    queryKey: ['workout', id],
    queryFn: () => workoutsApi.getWorkout(id!).then(r => r.data),
    enabled: !!id,
  });

  const { data: musclesData } = useQuery({
    queryKey: ['muscles'],
    queryFn: () => musclesApi.getMuscles().then(r => r.data),
  });

  const { data: exercisesData } = useQuery({
    queryKey: ['muscle-exercises', selectedMuscle],
    queryFn: () => musclesApi.getMuscleExercises(selectedMuscle).then(r => r.data.results),
    enabled: !!selectedMuscle,
  });

  const addExerciseMutation = useMutation({
    mutationFn: (exerciseId: string) => workoutsApi.addExerciseToWorkout(id!, { exercise: exerciseId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workout', id] });
      setIsAddingExercise(false);
      setSelectedExercise('');
    },
  });

  const startSessionMutation = useMutation({
    mutationFn: () => workoutsApi.startSession(id!, { performed_at: new Date().toISOString().split('T')[0] }),
    onSuccess: (response) => {
      navigate(`/sessions/${response.data.id}`);
    },
  });

  const removeExerciseMutation = useMutation({
    mutationFn: (exerciseId: string) => workoutsApi.removeExerciseFromWorkout(id!, exerciseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workout', id] });
    }
  });

  if (isLoading) return <div className="page-container"><div className="skeleton" style={{ height: 400 }} /></div>;
  if (!workout) return <div className="page-container">Workout not found</div>;

  return (
    <div className="page-container animate-fade-in">
      <Link to="/workouts" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-4)', color: 'var(--text-secondary)' }}>
        <ArrowLeft size={16} /> Back to Workouts
      </Link>

      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">{workout.name}</h1>
          <p className="page-subtitle">{workout.description || 'No description'}</p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
          <button className="btn btn-secondary">
            <Settings size={18} />
            Edit Info
          </button>
          <button 
            className="btn btn-primary" 
            onClick={() => startSessionMutation.mutate()}
            disabled={startSessionMutation.isPending || workout.exercises.length === 0}
          >
            <Play size={18} />
            {startSessionMutation.isPending ? 'Starting...' : 'Start Session'}
          </button>
        </div>
      </div>

      <div className="glass-card" style={{ padding: 'var(--space-6)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
          <h2 style={{ fontSize: 'var(--text-xl)' }}>Exercises</h2>
          <button className="btn btn-secondary btn-sm" onClick={() => setIsAddingExercise(!isAddingExercise)}>
            <Plus size={16} /> Add Exercise
          </button>
        </div>

        {isAddingExercise && (
          <div style={{ padding: 'var(--space-4)', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-6)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 'var(--space-4)', alignItems: 'end' }}>
              <div className="input-group">
                <label className="input-label">Filter by Muscle</label>
                <select className="input" value={selectedMuscle} onChange={(e) => setSelectedMuscle(e.target.value)}>
                  <option value="">All Muscles</option>
                  {musclesData?.map(m => (
                    <option key={m.id} value={m.slug}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Select Exercise</label>
                <select className="input" value={selectedExercise} onChange={(e) => setSelectedExercise(e.target.value)} disabled={!selectedMuscle && (!exercisesData || exercisesData.length === 0)}>
                  <option value="">Choose an exercise...</option>
                  {exercisesData?.map(e => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>
              <button 
                className="btn btn-primary" 
                disabled={!selectedExercise || addExerciseMutation.isPending}
                onClick={() => addExerciseMutation.mutate(selectedExercise)}
              >
                Add
              </button>
            </div>
          </div>
        )}

        {workout.exercises.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 'var(--space-8) 0', color: 'var(--text-muted)' }}>
            No exercises added yet.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {workout.exercises.map((ex, index) => (
              <div key={ex.id} className="glass-card-hover" style={{ display: 'flex', alignItems: 'center', padding: 'var(--space-4)', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ width: 30, color: 'var(--text-muted)', fontWeight: 600 }}>
                  {index + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-lg)' }}>{ex.exercise_detail.name}</div>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
                    {ex.notes || 'No notes'}
                  </div>
                </div>
                <div>
                  <button className="btn btn-ghost btn-sm" onClick={() => removeExerciseMutation.mutate(ex.id)} style={{ color: 'var(--error)' }}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
