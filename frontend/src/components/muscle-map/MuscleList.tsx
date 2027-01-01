import type { MuscleStat } from '../../types';
import { LEVELS } from '../../lib/heatmap';

interface MuscleListProps {
  stats: MuscleStat[];
  onSelect: (slug: string) => void;
}

export function MuscleList({ stats, onSelect }: MuscleListProps) {
  const sorted = [...stats].sort((a, b) => b.weekly_sets - a.weekly_sets);
  return (
    <section className="muscle-detail-panel glass-card">
      <div>
        <h2 className="panel-title">All muscles</h2>
        <p className="hint">Choose a muscle here or on the body to see its exercises.</p>
      </div>
      <ul className="muscle-list">
        {sorted.map((muscle) => (
          <li key={muscle.slug}>
            <button className="muscle-list-item" onClick={() => onSelect(muscle.slug)}>
              <span className="swatch" style={{ background: `var(--level-${muscle.level})` }} title={LEVELS[muscle.level].label} />
              <span>{muscle.name}</span>
              <span className="muscle-list-sets">{muscle.weekly_sets} sets</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
