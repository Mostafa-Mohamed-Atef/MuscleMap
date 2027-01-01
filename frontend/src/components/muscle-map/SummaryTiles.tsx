import { Link } from 'react-router';
import { formatDate } from '../../lib/dates';
import type { MuscleStat, TrainingSummary } from '../../types';

interface SummaryTilesProps {
  summary?: TrainingSummary;
  /** Muscle levels of the last 7 days */
  week: MuscleStat[];
}

export function SummaryTiles({ summary, week }: SummaryTilesProps) {
  const untrained = week.filter((muscle) => muscle.level === 0);
  const record = summary?.records[0];
  return (
    <div className="stat-grid">
      <div className="glass-card stat-tile">
        <p className="stat-label">Sessions this week</p>
        <p className="stat-value">{summary?.sessions_this_week ?? '–'}</p>
        <p className="stat-note">Since Monday</p>
      </div>
      <div className="glass-card stat-tile">
        <p className="stat-label">Week streak</p>
        <p className="stat-value">{summary?.week_streak ?? '–'}</p>
        <p className="stat-note">Weeks in a row with a session</p>
      </div>
      <div className="glass-card stat-tile">
        <p className="stat-label">Latest record</p>
        {record ? (
          <>
            <p className="stat-value">{record.estimated_1rm} kg</p>
            <p className="stat-note">
              <Link to={`/exercises/${record.exercise}`} dir="auto">{record.exercise_name}</Link>
              {' '}estimated 1RM, +{record.improvement_kg} kg on {formatDate(record.performed_at, 'd MMM')}
            </p>
          </>
        ) : (
          <>
            <p className="stat-value">–</p>
            <p className="stat-note">No new record in the last 28 days</p>
          </>
        )}
      </div>
      <div className="glass-card stat-tile">
        <p className="stat-label">Not trained in 7 days</p>
        <p className="stat-value">{week.length ? `${untrained.length} of ${week.length}` : '–'}</p>
        <p className="stat-note">
          {untrained.slice(0, 3).map((muscle) => muscle.name).join(', ')}
          {untrained.length > 3 && ` and ${untrained.length - 3} more`}
        </p>
      </div>
    </div>
  );
}
