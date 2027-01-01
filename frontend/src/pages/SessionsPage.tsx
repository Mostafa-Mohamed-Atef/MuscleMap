import { Link } from 'react-router';
import { Calendar, CheckCircle2, ChevronRight, Clock } from 'lucide-react';
import { workoutsApi } from '../api/workouts';
import { LoadMore } from '../components/ui/LoadMore';
import { usePages } from '../hooks/usePages';
import { formatDate } from '../lib/dates';

export function SessionsPage() {
  const sessions = usePages(['sessions'], workoutsApi.getSessions);

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Workout history</h1>
        <p className="page-subtitle">Every session you have logged</p>
      </div>

      {sessions.isLoading ? (
        <div className="stack">{[1, 2, 3].map((i) => <div key={i} className="skeleton skeleton-row" />)}</div>
      ) : sessions.isError ? (
        <p className="empty-state glass-card">Could not load sessions. Refresh the page to try again.</p>
      ) : sessions.items.length === 0 ? (
        <p className="empty-state glass-card">
          No sessions yet. <Link to="/workouts">Open a workout</Link> and start one.
        </p>
      ) : (
        <div className="stack">
          {sessions.items.map((session) => (
            <Link key={session.id} to={`/sessions/${session.id}`} className="glass-card glass-card-hover session-row">
              <div>
                <h2 className="card-title row" dir="auto">
                  {session.workout_name ?? 'Deleted workout'}
                  {session.completed
                    ? <CheckCircle2 size={16} className="text-success" aria-label="Completed" />
                    : <span className="badge badge-warning">In progress</span>}
                </h2>
                <div className="workout-card-meta">
                  <span><Calendar size={14} /> {formatDate(session.performed_at)}</span>
                  {session.duration_min && <span><Clock size={14} /> {session.duration_min} min</span>}
                  <span>{session.exercise_count} exercises</span>
                </div>
              </div>
              <ChevronRight size={18} aria-hidden />
            </Link>
          ))}
        </div>
      )}
      <LoadMore {...sessions} />
    </div>
  );
}
