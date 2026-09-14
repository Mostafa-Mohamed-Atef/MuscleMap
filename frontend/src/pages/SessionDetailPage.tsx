import { useParams, Link } from 'react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { workoutsApi } from '../api/workouts';
import { ArrowLeft, Check, CheckCircle2, Save } from 'lucide-react';
import { format } from 'date-fns';
import { useState, useEffect } from 'react';
import type { ExerciseSet } from '../types';

export function SessionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const { data: session, isLoading } = useQuery({
    queryKey: ['session', id],
    queryFn: () => workoutsApi.getSession(id!).then(r => r.data),
    enabled: !!id,
  });

  const completeSessionMutation = useMutation({
    mutationFn: (duration_min?: number) => workoutsApi.updateSession(id!, { completed: true, duration_min }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['session', id] });
    }
  });

  if (isLoading) return <div className="page-container"><div className="skeleton" style={{ height: 400 }} /></div>;
  if (!session) return <div className="page-container">Session not found</div>;

  return (
    <div className="page-container animate-fade-in">
      <Link to="/sessions" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-4)', color: 'var(--text-secondary)' }}>
        <ArrowLeft size={16} /> Back to History
      </Link>

      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">{session.workout_name || 'Ad-hoc Session'}</h1>
          <p className="page-subtitle">
            {format(new Date(session.performed_at), 'PPPP')}
            {session.completed && <span className="badge badge-success" style={{ marginLeft: 'var(--space-3)' }}>Completed</span>}
          </p>
        </div>
        {!session.completed && (
          <button 
            className="btn btn-primary" 
            onClick={() => {
              const durationStr = prompt('Enter duration in minutes (optional):');
              const duration = durationStr ? parseInt(durationStr, 10) : undefined;
              completeSessionMutation.mutate(duration);
            }}
            disabled={completeSessionMutation.isPending}
          >
            <CheckCircle2 size={18} />
            Finish Workout
          </button>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
        {session.exercises.map((se) => (
          <div key={se.id} className="glass-card" style={{ padding: 'var(--space-6)' }}>
            <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: 'var(--space-4)' }}>{se.exercise_detail.name}</h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr auto', gap: 'var(--space-4)', marginBottom: 'var(--space-2)', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', fontWeight: 600 }}>
              <div>Set</div>
              <div>Weight (kg)</div>
              <div>Reps</div>
              <div style={{ width: 80, textAlign: 'center' }}>Done</div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {se.sets.map((set) => (
                <SetRow key={set.id} sessionId={id!} exerciseId={se.id} set={set} disabled={session.completed} />
              ))}
            </div>
            
            {!session.completed && (
              <button 
                className="btn btn-ghost btn-sm" 
                style={{ marginTop: 'var(--space-4)' }}
                onClick={() => workoutsApi.addSet(id!, se.id).then(() => queryClient.invalidateQueries({ queryKey: ['session', id] }))}
              >
                + Add Set
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function SetRow({ sessionId, exerciseId, set, disabled }: { sessionId: string, exerciseId: string, set: ExerciseSet, disabled: boolean }) {
  const queryClient = useQueryClient();
  const [weight, setWeight] = useState(set.weight_kg?.toString() || '');
  const [reps, setReps] = useState(set.reps?.toString() || '');
  const [completed, setCompleted] = useState(set.completed);

  // Sync state if props change (e.g. from network)
  useEffect(() => {
    setWeight(set.weight_kg?.toString() || '');
    setReps(set.reps?.toString() || '');
    setCompleted(set.completed);
  }, [set]);

  const updateSetMutation = useMutation({
    mutationFn: (data: Partial<ExerciseSet>) => workoutsApi.updateSet(sessionId, exerciseId, set.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['session', sessionId] });
    }
  });

  const handleSave = () => {
    updateSetMutation.mutate({
      weight_kg: weight ? parseFloat(weight) : null,
      reps: reps ? parseInt(reps, 10) : null,
    });
  };

  const handleToggleComplete = () => {
    const newCompleted = !completed;
    setCompleted(newCompleted);
    updateSetMutation.mutate({
      weight_kg: weight ? parseFloat(weight) : null,
      reps: reps ? parseInt(reps, 10) : null,
      completed: newCompleted,
    });
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr auto', gap: 'var(--space-4)', alignItems: 'center', background: completed ? 'hsla(145, 65%, 48%, 0.1)' : 'var(--bg-tertiary)', padding: 'var(--space-2)', borderRadius: 'var(--radius-md)', transition: 'background 0.2s' }}>
      <div style={{ fontWeight: 600, color: 'var(--text-muted)' }}>{set.set_number}</div>
      <div>
        <input 
          type="number" 
          step="0.5" 
          className="input" 
          style={{ padding: 'var(--space-2)', background: 'transparent' }} 
          value={weight} 
          onChange={(e) => setWeight(e.target.value)} 
          onBlur={handleSave}
          disabled={disabled || completed}
        />
      </div>
      <div>
        <input 
          type="number" 
          className="input" 
          style={{ padding: 'var(--space-2)', background: 'transparent' }} 
          value={reps} 
          onChange={(e) => setReps(e.target.value)} 
          onBlur={handleSave}
          disabled={disabled || completed}
        />
      </div>
      <div style={{ width: 80, display: 'flex', justifyContent: 'center' }}>
        <button 
          className={`btn ${completed ? 'btn-success' : 'btn-secondary'} btn-sm`} 
          style={{ padding: 'var(--space-2)', background: completed ? 'var(--success)' : '', color: completed ? 'white' : '' }}
          onClick={handleToggleComplete}
          disabled={disabled}
        >
          {completed ? <Check size={16} /> : <Check size={16} color="transparent" style={{ stroke: 'var(--text-muted)' }} />}
        </button>
      </div>
    </div>
  );
}
