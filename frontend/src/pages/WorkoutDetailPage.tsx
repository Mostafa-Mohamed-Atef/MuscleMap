import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowLeft, ArrowUp, Pencil, Play, Plus, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { workoutsApi } from '../api/workouts';
import { ExercisePicker } from '../components/exercises/ExercisePicker';
import { MuscleBadges } from '../components/exercises/MuscleBadges';
import { ConfirmDialog } from '../components/ui/Modal';
import { WorkoutForm } from '../components/workouts/WorkoutForm';
import { todayISO } from '../lib/dates';

type Dialog = 'edit' | 'add' | 'delete' | null;

export function WorkoutDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<Dialog>(null);

  const { data: workout, isLoading } = useQuery({
    queryKey: ['workout', id],
    queryFn: () => workoutsApi.getWorkout(id).then((r) => r.data),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['workouts'] });
    return queryClient.invalidateQueries({ queryKey: ['workout', id] });
  };

  const addExercise = useMutation({
    mutationFn: (exercise: string) => workoutsApi.addExerciseToWorkout(id, { exercise }),
    onSuccess: () => {
      toast.success('Exercise added');
      return refresh();
    },
  });
  const removeExercise = useMutation({
    mutationFn: (slotId: string) => workoutsApi.removeExerciseFromWorkout(id, slotId),
    onSuccess: refresh,
  });
  const reorder = useMutation({
    mutationFn: (order: string[]) => workoutsApi.reorderExercises(id, order),
    onSuccess: refresh,
  });
  const startSession = useMutation({
    mutationFn: () => workoutsApi.startSession(id, { performed_at: todayISO() }),
    onSuccess: ({ data }) => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      refresh();
      navigate(`/sessions/${data.id}`);
    },
  });
  const deleteWorkout = useMutation({
    mutationFn: () => workoutsApi.deleteWorkout(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workouts'] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      navigate('/workouts');
    },
  });

  if (isLoading) return <div className="page-container"><div className="skeleton skeleton-page" /></div>;
  if (!workout) return <div className="page-container"><p className="empty-state glass-card">Workout not found.</p></div>;

  const move = (index: number, step: number) => {
    const order = workout.exercises.map((slot) => slot.id);
    [order[index], order[index + step]] = [order[index + step], order[index]];
    reorder.mutate(order);
  };

  return (
    <div className="page-container animate-fade-in">
      <Link to="/workouts" className="back-link"><ArrowLeft size={16} /> Back to workouts</Link>

      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title" dir="auto">{workout.name}</h1>
          {workout.description && <p className="page-subtitle" dir="auto">{workout.description}</p>}
        </div>
        <div className="row">
          <button className="btn btn-ghost btn-icon" onClick={() => setDialog('delete')} aria-label="Delete workout"><Trash2 size={18} /></button>
          <button className="btn btn-secondary" onClick={() => setDialog('edit')}><Pencil size={16} /> Edit</button>
          <button
            className="btn btn-primary"
            onClick={() => startSession.mutate()}
            disabled={startSession.isPending || workout.exercises.length === 0}
          >
            <Play size={18} /> {startSession.isPending ? 'Starting...' : 'Start session'}
          </button>
        </div>
      </div>

      <section className="glass-card section-card">
        <div className="row-between">
          <h2 className="section-title">Exercises</h2>
          <button className="btn btn-secondary btn-sm" onClick={() => setDialog('add')}><Plus size={16} /> Add exercise</button>
        </div>
        {workout.exercises.length === 0 ? (
          <p className="empty-state">Add at least one exercise to start a session.</p>
        ) : (
          <ol className="slot-list">
            {workout.exercises.map((slot, index) => {
              const { name } = slot.exercise_detail;
              return (
                <li key={slot.id} className="slot">
                  <span className="slot-number">{index + 1}</span>
                  <div className="slot-body">
                    <span className="card-title" dir="auto">{name}</span>
                    <MuscleBadges targets={slot.exercise_detail.muscle_targets} />
                  </div>
                  <div className="row">
                    <button className="btn btn-ghost btn-icon" onClick={() => move(index, -1)} disabled={index === 0 || reorder.isPending} aria-label={`Move ${name} up`}><ArrowUp size={16} /></button>
                    <button className="btn btn-ghost btn-icon" onClick={() => move(index, 1)} disabled={index === workout.exercises.length - 1 || reorder.isPending} aria-label={`Move ${name} down`}><ArrowDown size={16} /></button>
                    <button className="btn btn-ghost btn-icon" onClick={() => removeExercise.mutate(slot.id)} aria-label={`Remove ${name}`}><X size={16} /></button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {dialog === 'add' && (
        <ExercisePicker isPending={addExercise.isPending} onPick={(exercise) => addExercise.mutate(exercise)} onClose={() => setDialog(null)} />
      )}
      {dialog === 'edit' && <WorkoutForm workout={workout} onSaved={() => setDialog(null)} onClose={() => setDialog(null)} />}
      {dialog === 'delete' && (
        <ConfirmDialog
          title="Delete this workout?"
          message="Your past sessions are kept."
          confirmLabel="Delete"
          isPending={deleteWorkout.isPending}
          onConfirm={() => deleteWorkout.mutate()}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
