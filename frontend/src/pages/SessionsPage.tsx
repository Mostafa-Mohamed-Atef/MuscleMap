import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { workoutsApi } from '../api/workouts';
import { Calendar, CheckCircle2, Clock } from 'lucide-react';
import { format } from 'date-fns';

export function SessionsPage() {
  const { data: sessionsData, isLoading } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => workoutsApi.getSessions().then(r => r.data),
  });

  const sessions = sessionsData?.results ?? [];

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Workout History</h1>
        <p className="page-subtitle">Track your past sessions</p>
      </div>

      {isLoading ? (
        <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
          {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 80 }} />)}
        </div>
      ) : sessions.length === 0 ? (
        <div className="glass-card" style={{ padding: 'var(--space-12)', textAlign: 'center' }}>
          <Calendar size={48} style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-4)' }} />
          <h3 style={{ fontSize: 'var(--text-xl)', marginBottom: 'var(--space-2)' }}>No sessions yet</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-6)' }}>
            Start a workout session to see it here.
          </p>
          <Link to="/workouts" className="btn btn-primary">
            Go to Workouts
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {sessions.map(session => (
            <Link key={session.id} to={`/sessions/${session.id}`} className="glass-card glass-card-hover" style={{ padding: 'var(--space-5)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-1)' }}>
                  <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}>
                    {session.workout_name || 'Ad-hoc Session'}
                  </h3>
                  {session.completed && <CheckCircle2 size={16} color="var(--success)" />}
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-4)', color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                    <Calendar size={14} /> {format(new Date(session.performed_at), 'PPP')}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                    <Clock size={14} /> {session.duration_min ? `${session.duration_min} min` : 'N/A'}
                  </span>
                  <span>{session.exercise_count} Exercises</span>
                </div>
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>
                View →
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
