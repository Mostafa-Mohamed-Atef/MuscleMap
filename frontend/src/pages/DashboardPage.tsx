import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Calendar, ChevronRight, Dumbbell } from 'lucide-react';
import { statsApi } from '../api/stats';
import { workoutsApi } from '../api/workouts';
import { BodyMap } from '../components/muscle-map/BodyMap';
import { MuscleDetailPanel } from '../components/muscle-map/MuscleDetailPanel';
import { MuscleList } from '../components/muscle-map/MuscleList';
import { SummaryTiles } from '../components/muscle-map/SummaryTiles';
import '../components/muscle-map/Dashboard.css';

const RANGES = [
  { days: 7, label: 'Last 7 days' },
  { days: 28, label: 'Last 28 days' },
];

const muscleStats = (days: number) => ({
  queryKey: ['stats', 'muscles', days],
  queryFn: () => statsApi.getMuscles(days).then((r) => r.data),
});

export function DashboardPage() {
  const [days, setDays] = useState(7);
  const [selectedSlug, setSelectedSlug] = useState<string>();

  const { data: stats = [], isError } = useQuery({ ...muscleStats(days), placeholderData: keepPreviousData });
  const { data: week = [] } = useQuery(muscleStats(7));
  const { data: summary } = useQuery({
    queryKey: ['stats', 'summary'],
    queryFn: () => statsApi.getSummary().then((r) => r.data),
  });
  const { data: workouts = [] } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => workoutsApi.getWorkouts().then((r) => r.data.results),
  });
  const selected = stats.find((muscle) => muscle.slug === selectedSlug);

  return (
    <div className="dashboard animate-fade-in">
      <div className="dashboard-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">How much you trained each muscle</p>
      </div>

      <SummaryTiles summary={summary} week={week} />

      <div className="toolbar">
        <div className="view-toggle" role="group" aria-label="Time range">
          {RANGES.map((range) => (
            <button
              key={range.days}
              className={`view-btn ${days === range.days ? 'view-btn-active' : ''}`}
              onClick={() => setDays(range.days)}
              aria-pressed={days === range.days}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      {isError ? (
        <p className="empty-state glass-card">Could not load your training data. Refresh the page to try again.</p>
      ) : (
        <div className="dashboard-grid">
          <div className="glass-card heatmap-card">
            <BodyMap stats={stats} selectedSlug={selectedSlug} onSelect={setSelectedSlug} />
          </div>
          {selected
            ? <MuscleDetailPanel key={selected.slug} muscle={selected} onClose={() => setSelectedSlug(undefined)} />
            : <MuscleList stats={stats} onSelect={setSelectedSlug} />}
        </div>
      )}

      <section className="recent-section">
        <div className="row-between">
          <h2 className="section-title">Your workouts</h2>
          <Link to="/workouts" className="btn btn-ghost btn-sm">View all <ChevronRight size={14} /></Link>
        </div>
        {workouts.length === 0 ? (
          <p className="empty-state glass-card">No workouts yet. <Link to="/workouts">Create your first one</Link>.</p>
        ) : (
          <div className="recent-grid">
            {workouts.slice(0, 4).map((w) => (
              <Link key={w.id} to={`/workouts/${w.id}`} className="workout-card glass-card glass-card-hover">
                <div className="workout-card-header">
                  <h3 className="card-title" dir="auto">{w.name}</h3>
                  <span className={`badge badge-${w.status === 'active' ? 'success' : 'secondary'}`}>{w.status}</span>
                </div>
                <div className="workout-card-meta">
                  <span><Dumbbell size={12} /> {w.exercise_count} exercises</span>
                  <span><Calendar size={12} /> {w.session_count} sessions</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
