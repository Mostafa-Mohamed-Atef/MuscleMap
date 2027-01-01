import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { musclesApi } from '../api/muscles';
import { statsApi } from '../api/stats';
import { MuscleBadges } from '../components/exercises/MuscleBadges';
import { formatDate } from '../lib/dates';
import type { ExerciseProgress } from '../types';
import '../components/muscle-map/Dashboard.css';

const kg = (value: number) => `${value.toLocaleString()} kg`;
const shortDate = (date: string) => formatDate(date, 'd MMM');

interface ChartTooltipProps {
  active?: boolean;
  payload?: readonly { value?: unknown; payload?: ExerciseProgress }[];
}

function ChartTooltip({ active, payload }: ChartTooltipProps) {
  const point = payload?.[0];
  if (!active || !point?.payload) return null;
  const { best_set, performed_at } = point.payload;
  return (
    <div className="chart-tooltip">
      <strong>{kg(Number(point.value))}</strong>
      {formatDate(performed_at)}<br />
      Best set: {best_set.weight_kg} kg × {best_set.reps}
    </div>
  );
}

// Called as a function, because Recharts only recognises its own components as children
const axes = () => [
  <CartesianGrid key="grid" vertical={false} stroke="var(--border)" />,
  <XAxis key="x" dataKey="performed_at" tickFormatter={shortDate} tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} tickLine={false} axisLine={{ stroke: 'var(--border)' }} minTickGap={24} />,
];
const yAxisStyle = { tick: { fill: 'var(--text-secondary)', fontSize: 12 }, tickLine: false, axisLine: false, width: 52 };

export default function ExerciseDetailPage() {
  const { id = '' } = useParams();
  const { data: exercise, isLoading } = useQuery({
    queryKey: ['exercise', id],
    queryFn: () => musclesApi.getExercise(id).then((r) => r.data),
  });
  const { data: progress = [], isLoading: isLoadingProgress } = useQuery({
    queryKey: ['stats', 'exercise', id],
    queryFn: () => statsApi.getExercise(id).then((r) => r.data),
  });

  if (isLoading || isLoadingProgress) return <div className="page-container"><div className="skeleton skeleton-page" /></div>;
  if (!exercise) return <div className="page-container"><p className="empty-state glass-card">Exercise not found.</p></div>;

  const withEstimate = progress.filter((entry) => entry.estimated_1rm !== null);
  const hasVolume = progress.some((entry) => entry.volume_kg > 0);

  return (
    <div className="page-container animate-fade-in">
      <Link to="/exercises" className="back-link"><ArrowLeft size={16} /> Back to exercises</Link>
      <div className="page-header stack">
        <h1 className="page-title" dir="auto">{exercise.name}</h1>
        {exercise.description && <p className="text-secondary" dir="auto">{exercise.description}</p>}
        <MuscleBadges targets={exercise.muscle_targets} />
        {exercise.video_url && (
          <a href={exercise.video_url} target="_blank" rel="noopener noreferrer" className="row">
            <ExternalLink size={16} /> Watch video
          </a>
        )}
      </div>

      {progress.length === 0 ? (
        <p className="empty-state glass-card">No completed sets yet. Log this exercise in a session to see your progress.</p>
      ) : (
        <div className="stack">
          <div className="chart-grid">
            {withEstimate.length > 0 && (
              <section className="glass-card section-card">
                <div>
                  <h2 className="section-title">Estimated one-rep max</h2>
                  <p className="hint">Epley formula, from sets of 1 to 12 reps</p>
                </div>
                <div className="chart">
                  <ResponsiveContainer>
                    <LineChart data={withEstimate} margin={{ top: 8, right: 12 }}>
                      {axes()}
                      <YAxis {...yAxisStyle} unit=" kg" domain={['auto', 'auto']} />
                      <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--border-light)' }} />
                      <Line
                        dataKey="estimated_1rm" stroke="var(--level-3)" strokeWidth={2} isAnimationActive={false}
                        dot={{ r: 4, fill: 'var(--level-3)', stroke: 'var(--bg-secondary)', strokeWidth: 2 }} activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}
            {hasVolume && (
              <section className="glass-card section-card">
                <div>
                  <h2 className="section-title">Volume per session</h2>
                  <p className="hint">Weight × reps, added up over all working sets</p>
                </div>
                <div className="chart">
                  <ResponsiveContainer>
                    <BarChart data={progress} margin={{ top: 8, right: 12 }}>
                      {axes()}
                      <YAxis {...yAxisStyle} />
                      <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--bg-hover)', opacity: 0.4 }} />
                      <Bar dataKey="volume_kg" fill="var(--level-3)" maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}
          </div>

          <section className="glass-card section-card">
            <h2 className="section-title">History</h2>
            <div className="table-scroll">
              <table className="data-table">
                <thead><tr><th>Date</th><th>Best set</th><th>Est. 1RM</th><th>Volume</th></tr></thead>
                <tbody>
                  {[...progress].reverse().map((entry) => (
                    <tr key={entry.session}>
                      <td><Link to={`/sessions/${entry.session}`}>{formatDate(entry.performed_at)}</Link></td>
                      <td>{entry.best_set.weight_kg} kg × {entry.best_set.reps}</td>
                      <td>{entry.estimated_1rm === null ? '–' : kg(entry.estimated_1rm)}</td>
                      <td>{kg(entry.volume_kg)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
