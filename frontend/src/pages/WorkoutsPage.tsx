import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { workoutsApi } from '../api/workouts';
import { Dumbbell, Plus, Calendar } from 'lucide-react';

export function WorkoutsPage() {
  const queryClient = useQueryClient();
  const [isCreating, setIsCreating] = useState(false);
  const [newWorkoutName, setNewWorkoutName] = useState('');

  const { data: workoutsData, isLoading } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => workoutsApi.getWorkouts().then(r => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (name: string) => workoutsApi.createWorkout({ name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workouts'] });
      setIsCreating(false);
      setNewWorkoutName('');
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newWorkoutName.trim()) {
      createMutation.mutate(newWorkoutName);
    }
  };

  const workouts = workoutsData?.results ?? [];

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">Workouts</h1>
          <p className="page-subtitle">Manage your workout templates</p>
        </div>
        {!isCreating && (
          <button className="btn btn-primary" onClick={() => setIsCreating(true)}>
            <Plus size={18} />
            New Workout
          </button>
        )}
      </div>

      {isCreating && (
        <form onSubmit={handleCreate} className="glass-card" style={{ padding: 'var(--space-6)', marginBottom: 'var(--space-6)' }}>
          <h3 style={{ marginBottom: 'var(--space-4)' }}>Create New Workout</h3>
          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <input
              type="text"
              className="input"
              placeholder="e.g. Push Day, Full Body"
              value={newWorkoutName}
              onChange={(e) => setNewWorkoutName(e.target.value)}
              autoFocus
              required
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn btn-primary" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creating...' : 'Create'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setIsCreating(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
          {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 100 }} />)}
        </div>
      ) : workouts.length === 0 ? (
        <div className="glass-card" style={{ padding: 'var(--space-12)', textAlign: 'center' }}>
          <Dumbbell size={48} style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-4)' }} />
          <h3 style={{ fontSize: 'var(--text-xl)', marginBottom: 'var(--space-2)' }}>No workouts yet</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-6)' }}>
            Create your first workout template to get started.
          </p>
          <button className="btn btn-primary" onClick={() => setIsCreating(true)}>
            <Plus size={18} />
            Create Workout
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 'var(--space-6)' }}>
          {workouts.map(workout => (
            <Link key={workout.id} to={`/workouts/${workout.id}`} className="glass-card glass-card-hover" style={{ padding: 'var(--space-6)', display: 'block' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
                <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}>{workout.name}</h3>
                <span className={`badge badge-${workout.status === 'active' ? 'success' : 'secondary'}`}>
                  {workout.status}
                </span>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-4)', minHeight: '2.5rem' }}>
                {workout.description || 'No description provided.'}
              </p>
              <div style={{ display: 'flex', gap: 'var(--space-4)', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                  <Dumbbell size={14} /> {workout.exercise_count} Exercises
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                  <Calendar size={14} /> {workout.session_count} Sessions
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
