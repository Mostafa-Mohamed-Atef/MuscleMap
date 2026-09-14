import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { AnimatePresence } from 'framer-motion';
import { BodyMap, MuscleDetailPanel } from '../components/muscle-map/BodyMap';
import { workoutsApi } from '../api/workouts';
import type { MuscleMapEntry } from '../types';
import { Dumbbell, Calendar, ChevronRight } from 'lucide-react';
import '../components/muscle-map/Dashboard.css';

export function DashboardPage() {
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleMapEntry | null>(null);

  const { data: workoutData } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => workoutsApi.getWorkouts().then((r) => r.data),
  });

  const workouts = workoutData?.results ?? [];

  return (
    <div className="dashboard animate-fade-in">
      <div className="dashboard-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Click a muscle group to explore exercises</p>
      </div>

      <div className="dashboard-grid">
        {/* Left: Body Map */}
        <div className="glass-card" style={{ padding: 'var(--space-6)' }}>
          <BodyMap
            onMuscleSelect={setSelectedMuscle}
            selectedMuscle={selectedMuscle}
          />
        </div>

        {/* Right: Muscle Detail or Empty State */}
        <AnimatePresence mode="wait">
          {selectedMuscle ? (
            <MuscleDetailPanel
              key={selectedMuscle.slug}
              muscle={selectedMuscle}
              onClose={() => setSelectedMuscle(null)}
            />
          ) : (
            <div className="glass-card" style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
              <Dumbbell size={48} style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-4)' }} />
              <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>
                Select a Muscle
              </h3>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
                Click on any muscle in the body map to see its exercises and add it to your workouts
              </p>
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Recent Workouts */}
      <div className="recent-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="panel-section-title" style={{ margin: 0 }}>
            <Dumbbell size={16} />
            Your Workouts
          </h2>
          <Link to="/workouts" className="btn btn-ghost btn-sm">
            View All <ChevronRight size={14} />
          </Link>
        </div>

        {workouts.length === 0 ? (
          <div className="glass-card" style={{ padding: 'var(--space-8)', textAlign: 'center', marginTop: 'var(--space-4)' }}>
            <p style={{ color: 'var(--text-muted)' }}>
              No workouts yet.{' '}
              <Link to="/workouts" style={{ color: 'var(--accent-primary)' }}>
                Create your first workout →
              </Link>
            </p>
          </div>
        ) : (
          <div className="recent-grid">
            {workouts.slice(0, 4).map((w) => (
              <Link key={w.id} to={`/workouts/${w.id}`} className="workout-card glass-card glass-card-hover">
                <div className="workout-card-header">
                  <span className="workout-card-title">{w.name}</span>
                  <span className={`badge badge-${w.status === 'active' ? 'success' : 'secondary'}`}>
                    {w.status}
                  </span>
                </div>
                <div className="workout-card-meta">
                  <span><Dumbbell size={12} /> {w.exercise_count} exercises</span>
                  <span><Calendar size={12} /> {w.session_count} sessions</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
