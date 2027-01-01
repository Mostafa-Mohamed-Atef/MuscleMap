import { useQuery } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { Link } from 'react-router';
import { musclesApi } from '../../api/muscles';
import { formatDate } from '../../lib/dates';
import { LEVELS } from '../../lib/heatmap';
import type { MuscleStat } from '../../types';

interface MuscleDetailPanelProps {
  muscle: MuscleStat;
  onClose: () => void;
}

export function MuscleDetailPanel({ muscle, onClose }: MuscleDetailPanelProps) {
  const { data, isLoading } = useQuery({
    queryKey: ['exercises', 'panel', muscle.slug],
    queryFn: () => musclesApi.getExercises({ muscle: muscle.slug }).then((r) => r.data),
  });
  const exercises = data?.results ?? [];

  // Show how much each exercise trains this muscle, strongest first
  const shares = exercises
    .map((ex) => ({
      ...ex,
      share: ex.muscle_targets.find((t) => t.muscle_slug === muscle.slug)?.activation_percent ?? 0,
    }))
    .sort((a, b) => b.share - a.share);

  return (
    <section className="muscle-detail-panel glass-card animate-fade-in">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">{muscle.name}</h2>
          <span className="badge badge-primary">{muscle.muscle_group}</span>
        </div>
        <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Show all muscles"><X size={18} /></button>
      </div>

      <div>
        <p className="stat-value">{muscle.weekly_sets} sets per week</p>
        <p className="stat-note">
          {LEVELS[muscle.level].label} · {muscle.last_trained ? `last trained ${formatDate(muscle.last_trained, 'd MMM yyyy')}` : 'never trained'}
        </p>
      </div>

      <div>
        <h3 className="panel-section-title">Exercises ({data?.count ?? 0})</h3>
        {isLoading ? (
          <div className="skeleton skeleton-row" />
        ) : shares.length === 0 ? (
          <p className="panel-empty">No exercises for this muscle yet.</p>
        ) : (
          <ul className="muscle-list">
            {shares.map((ex) => (
              <li key={ex.id}>
                <Link className="muscle-list-item" to={`/exercises/${ex.id}`}>
                  <span dir="auto">{ex.name}</span>
                  <span className="muscle-list-sets">{ex.share}%</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="hint">Percentages estimate how much of each set counts for this muscle.</p>
      </div>

      <div className="panel-actions">
        <Link to={`/exercises?muscle=${muscle.slug}&new=1`} className="btn btn-primary btn-sm"><Plus size={16} /> Create exercise</Link>
        <Link to={`/exercises?muscle=${muscle.slug}`} className="btn btn-secondary btn-sm">View all</Link>
      </div>
    </section>
  );
}
