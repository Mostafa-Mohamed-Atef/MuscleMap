import type { ExerciseMuscle } from '../../types';

export function MuscleBadges({ targets }: { targets: ExerciseMuscle[] }) {
  return (
    <div className="badge-row">
      {[...targets]
        .sort((a, b) => b.activation_percent - a.activation_percent)
        .map((t) => (
          <span key={t.id} className={`badge badge-${t.role === 'primary' ? 'primary' : 'secondary'}`}>
            {t.muscle_name}
          </span>
        ))}
    </div>
  );
}
