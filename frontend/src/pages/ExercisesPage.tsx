import { useDeferredValue, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { musclesApi } from '../api/muscles';
import { ExerciseFilters } from '../components/exercises/ExerciseFilters';
import { ExerciseForm } from '../components/exercises/ExerciseForm';
import { MuscleBadges } from '../components/exercises/MuscleBadges';
import { LoadMore } from '../components/ui/LoadMore';
import { ConfirmDialog } from '../components/ui/Modal';
import { usePages } from '../hooks/usePages';
import type { Exercise } from '../types';

export function ExercisesPage() {
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const muscle = params.get('muscle') ?? '';
  const [search, setSearch] = useState('');
  const [mine, setMine] = useState(false);
  const [editing, setEditing] = useState<Exercise | null>(null);
  const [deleting, setDeleting] = useState<Exercise | null>(null);
  const isCreating = params.has('new');

  const setParam = (name: string, value: string | null) =>
    setParams((current) => {
      if (value) current.set(name, value);
      else current.delete(name);
      return current;
    }, { replace: true });

  const filters = { search: useDeferredValue(search), muscle, ...(mine && { mine }) };
  const exercises = usePages(['exercises', filters], (page) => musclesApi.getExercises({ ...filters, page }));

  const remove = useMutation({
    mutationFn: (exercise: Exercise) => musclesApi.deleteExercise(exercise.id),
    onSuccess: () => {
      for (const key of ['exercises', 'workout', 'workouts']) queryClient.invalidateQueries({ queryKey: [key] });
      toast.success('Exercise deleted');
      setDeleting(null);
    },
  });

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">Exercises</h1>
          <p className="page-subtitle">The built-in library and your own exercises</p>
        </div>
        <button className="btn btn-primary" onClick={() => setParam('new', '1')}>
          <Plus size={18} /> New exercise
        </button>
      </div>

      <div className="toolbar">
        <ExerciseFilters search={search} muscle={muscle} onSearch={setSearch} onMuscle={(slug) => setParam('muscle', slug)} />
        <label className="checkbox">
          <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> Only mine
        </label>
      </div>

      {exercises.isLoading ? (
        <div className="stack">{[1, 2, 3].map((i) => <div key={i} className="skeleton skeleton-row" />)}</div>
      ) : exercises.isError ? (
        <p className="empty-state glass-card">Could not load exercises. Refresh the page to try again.</p>
      ) : exercises.items.length === 0 ? (
        <p className="empty-state glass-card">No exercises match. Change the filters or create your own.</p>
      ) : (
        <ul className="card-grid">
          {exercises.items.map((ex) => (
            <li key={ex.id} className="glass-card exercise-card">
              <div className="row-between">
                <h2 className="card-title" dir="auto"><Link to={`/exercises/${ex.id}`}>{ex.name}</Link></h2>
                <div className="row">
                  {ex.video_url && (
                    <a className="btn btn-ghost btn-icon" href={ex.video_url} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${ex.name}`}>
                      <ExternalLink size={16} />
                    </a>
                  )}
                  {!ex.is_library && (
                    <>
                      <button className="btn btn-ghost btn-icon" onClick={() => setEditing(ex)} aria-label={`Edit ${ex.name}`}>
                        <Pencil size={16} />
                      </button>
                      <button className="btn btn-ghost btn-icon" onClick={() => setDeleting(ex)} aria-label={`Delete ${ex.name}`}>
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>
              <MuscleBadges targets={ex.muscle_targets} />
            </li>
          ))}
        </ul>
      )}
      <LoadMore {...exercises} />

      {isCreating && <ExerciseForm muscleSlug={muscle} onClose={() => setParam('new', null)} />}
      {editing && <ExerciseForm exercise={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          message="It will be removed from your workouts. Past sessions keep it."
          confirmLabel="Delete"
          isPending={remove.isPending}
          onConfirm={() => remove.mutate(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
