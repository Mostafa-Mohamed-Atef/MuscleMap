import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { workoutsApi } from '../../api/workouts';
import type { ExerciseSet, WorkoutSession } from '../../types';

interface SetRowProps {
  sessionId: string;
  exerciseId: string;
  set: ExerciseSet;
  position: number;
  readOnly: boolean;
}

type SetChange = Partial<Pick<ExerciseSet, 'weight_kg' | 'reps' | 'completed' | 'is_warmup'>>;

export function SetRow({ sessionId, exerciseId, set, position, readOnly }: SetRowProps) {
  const queryClient = useQueryClient();
  const [weight, setWeight] = useState(set.weight_kg === null ? '' : String(Number(set.weight_kg)));
  const [reps, setReps] = useState(set.reps?.toString() ?? '');

  const update = useMutation({
    mutationFn: (change: SetChange) => workoutsApi.updateSet(sessionId, exerciseId, set.id, change),
    scope: { id: `set-${set.id}` }, // send changes to one set in order
    onSuccess: (_response, change) => {
      // Merge only what was sent, so text typed meanwhile is never replaced
      queryClient.setQueryData<WorkoutSession>(['session', sessionId], (session) => session && {
        ...session,
        exercises: session.exercises.map((ex) => ex.id !== exerciseId ? ex : {
          ...ex,
          sets: ex.sets.map((s) => (s.id === set.id ? { ...s, ...change } : s)),
        }),
      });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });
  const remove = useMutation({
    mutationFn: () => workoutsApi.deleteSet(sessionId, exerciseId, set.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['session', sessionId] }),
  });

  const values = () => ({ weight_kg: weight || null, reps: reps ? Number(reps) : null });

  const saveIfChanged = () => {
    const next = values();
    const sameWeight = next.weight_kg === null ? set.weight_kg === null : Number(next.weight_kg) === Number(set.weight_kg ?? NaN);
    if (!sameWeight || next.reps !== set.reps) update.mutate(next);
  };

  const toggleDone = () => {
    if (!set.completed && !reps) {
      toast.error('Enter the reps first');
      return;
    }
    update.mutate({ ...values(), completed: !set.completed });
  };

  const locked = readOnly || set.completed;
  const label = `Set ${position}`;

  return (
    <div className={`set-row ${set.completed ? 'set-row-done' : ''}`}>
      <button
        type="button"
        className={`set-number ${set.is_warmup ? 'set-number-warmup' : ''}`}
        onClick={() => update.mutate({ is_warmup: !set.is_warmup })}
        disabled={locked}
        aria-pressed={set.is_warmup}
        aria-label={`${label} warm-up`}
        title={set.is_warmup ? 'Warm-up set (does not count)' : 'Mark as warm-up'}
      >
        {set.is_warmup ? 'W' : position}
      </button>
      <input
        type="number" inputMode="decimal" min={0} step="any" className="input" aria-label={`${label} weight in kg`}
        value={weight} onChange={(e) => setWeight(e.target.value)} onBlur={saveIfChanged} disabled={locked}
      />
      <input
        type="number" inputMode="numeric" min={0} className="input" aria-label={`${label} reps`}
        value={reps} onChange={(e) => setReps(e.target.value)} onBlur={saveIfChanged} disabled={locked}
      />
      <button
        type="button" className={`btn btn-icon ${set.completed ? 'btn-done' : 'btn-secondary'}`}
        onClick={toggleDone} disabled={readOnly} aria-pressed={set.completed} aria-label={`${label} done`}
      >
        <Check size={16} />
      </button>
      {!readOnly && (
        <button type="button" className="btn btn-ghost btn-icon" onClick={() => remove.mutate()} disabled={remove.isPending} aria-label={`Delete ${label.toLowerCase()}`}>
          <Trash2 size={16} />
        </button>
      )}
    </div>
  );
}
