import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { workoutsApi } from '../api/workouts';
import { FinishDialog } from '../components/sessions/FinishDialog';
import { SetRow } from '../components/sessions/SetRow';
import { ConfirmDialog } from '../components/ui/Modal';
import { formatDate } from '../lib/dates';
import type { PreviousSet } from '../types';

function describe({ weight_kg, reps, performed_at }: PreviousSet) {
  const load = Number(weight_kg) ? `${Number(weight_kg)} kg × ${reps}` : `${reps} reps`;
  return `Last time: ${load} (${formatDate(performed_at, 'd MMM')})`;
}

export function SessionDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<'finish' | 'delete' | null>(null);

  const { data: session, isLoading } = useQuery({
    queryKey: ['session', id],
    queryFn: () => workoutsApi.getSession(id).then((r) => r.data),
  });
  const { data: previous = {} } = useQuery({
    queryKey: ['session-previous', id],
    queryFn: () => workoutsApi.getPrevious(id).then((r) => r.data),
  });

  const refreshHistory = () => {
    for (const key of ['sessions', 'workouts', 'stats']) queryClient.invalidateQueries({ queryKey: [key] });
  };
  const finish = useMutation({
    mutationFn: (data: { duration_min: number | null; notes: string }) =>
      workoutsApi.updateSession(id, { ...data, completed: true }),
    onSuccess: () => {
      refreshHistory();
      setDialog(null);
      return queryClient.invalidateQueries({ queryKey: ['session', id] });
    },
  });
  const reopen = useMutation({
    mutationFn: () => workoutsApi.updateSession(id, { completed: false }),
    onSuccess: () => {
      refreshHistory();
      return queryClient.invalidateQueries({ queryKey: ['session', id] });
    },
  });
  const remove = useMutation({
    mutationFn: () => workoutsApi.deleteSession(id),
    onSuccess: () => {
      refreshHistory();
      navigate('/sessions');
    },
  });
  const addSet = useMutation({
    mutationFn: (exerciseId: string) => workoutsApi.addSet(id, exerciseId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['session', id] }),
  });

  if (isLoading) return <div className="page-container"><div className="skeleton skeleton-page" /></div>;
  if (!session) return <div className="page-container"><p className="empty-state glass-card">Session not found.</p></div>;

  const openSets = session.exercises.flatMap((ex) => ex.sets).filter((s) => !s.completed).length;

  return (
    <div className="page-container animate-fade-in">
      <Link to="/sessions" className="back-link"><ArrowLeft size={16} /> Back to history</Link>

      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title" dir="auto">{session.workout_name ?? 'Deleted workout'}</h1>
          <p className="page-subtitle">
            {formatDate(session.performed_at, 'PPPP')}
            {session.duration_min && ` · ${session.duration_min} min`}
          </p>
          {session.notes && <p className="card-text" dir="auto">{session.notes}</p>}
        </div>
        <div className="row">
          <button className="btn btn-ghost btn-icon" onClick={() => setDialog('delete')} aria-label="Delete session"><Trash2 size={18} /></button>
          {session.completed ? (
            <button className="btn btn-secondary" onClick={() => reopen.mutate()} disabled={reopen.isPending}>Reopen to edit</button>
          ) : (
            <button className="btn btn-primary" onClick={() => setDialog('finish')}><CheckCircle2 size={18} /> Finish workout</button>
          )}
        </div>
      </div>

      <div className="stack">
        {session.exercises.map((ex) => (
          <section key={ex.id} className="glass-card section-card">
            <div className="row-between">
              <h2 className="section-title" dir="auto">{ex.exercise_detail.name}</h2>
              {ex.video_url && (
                <a className="btn btn-ghost btn-icon" href={ex.video_url} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${ex.exercise_detail.name}`}>
                  <ExternalLink size={16} />
                </a>
              )}
            </div>
            {previous[ex.exercise] && <p className="hint">{describe(previous[ex.exercise])}</p>}
            <div className="set-row set-head" aria-hidden>
              <span>Set</span><span>Weight (kg)</span><span>Reps</span><span>Done</span>
            </div>
            {ex.sets.map((set, index) => (
              <SetRow key={set.id} sessionId={id} exerciseId={ex.id} set={set} position={index + 1} readOnly={session.completed} />
            ))}
            {!session.completed && (
              <button className="btn btn-ghost btn-sm" onClick={() => addSet.mutate(ex.id)} disabled={addSet.isPending}>
                <Plus size={14} /> Add set
              </button>
            )}
          </section>
        ))}
      </div>

      {dialog === 'finish' && (
        <FinishDialog openSets={openSets} isPending={finish.isPending} onFinish={(data) => finish.mutate(data)} onClose={() => setDialog(null)} />
      )}
      {dialog === 'delete' && (
        <ConfirmDialog
          title="Delete this session?" message="Its sets are removed from your history and body map. This cannot be undone."
          confirmLabel="Delete" isPending={remove.isPending} onConfirm={() => remove.mutate()} onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
