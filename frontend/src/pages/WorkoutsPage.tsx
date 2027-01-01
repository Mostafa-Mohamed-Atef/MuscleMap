import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Calendar, Dumbbell, Plus } from 'lucide-react';
import { workoutsApi } from '../api/workouts';
import { LoadMore } from '../components/ui/LoadMore';
import { WorkoutForm } from '../components/workouts/WorkoutForm';
import { usePages } from '../hooks/usePages';

export function WorkoutsPage() {
  const navigate = useNavigate();
  const [isCreating, setIsCreating] = useState(false);
  const workouts = usePages(['workouts', 'pages'], workoutsApi.getWorkouts);

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">Workouts</h1>
          <p className="page-subtitle">Your reusable workout plans</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsCreating(true)}>
          <Plus size={18} /> New workout
        </button>
      </div>

      {workouts.isLoading ? (
        <div className="stack">{[1, 2, 3].map((i) => <div key={i} className="skeleton skeleton-row" />)}</div>
      ) : workouts.isError ? (
        <p className="empty-state glass-card">Could not load workouts. Refresh the page to try again.</p>
      ) : workouts.items.length === 0 ? (
        <p className="empty-state glass-card">No workouts yet. Create one, then add exercises to it.</p>
      ) : (
        <div className="card-grid">
          {workouts.items.map((workout) => (
            <Link key={workout.id} to={`/workouts/${workout.id}`} className="glass-card glass-card-hover workout-card">
              <div className="workout-card-header">
                <h2 className="card-title" dir="auto">{workout.name}</h2>
                <span className={`badge badge-${workout.status === 'active' ? 'success' : 'secondary'}`}>{workout.status}</span>
              </div>
              {workout.description && <p className="card-text" dir="auto">{workout.description}</p>}
              <div className="workout-card-meta">
                <span><Dumbbell size={12} /> {workout.exercise_count} exercises</span>
                <span><Calendar size={12} /> {workout.session_count} sessions</span>
              </div>
            </Link>
          ))}
        </div>
      )}
      <LoadMore {...workouts} />

      {isCreating && (
        <WorkoutForm onSaved={(workout) => navigate(`/workouts/${workout.id}`)} onClose={() => setIsCreating(false)} />
      )}
    </div>
  );
}
