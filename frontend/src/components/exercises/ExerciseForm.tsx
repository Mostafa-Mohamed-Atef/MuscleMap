import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { musclesApi } from '../../api/muscles';
import { errorMessage } from '../../lib/errors';
import type { Exercise, MuscleRole } from '../../types';
import { Modal } from '../ui/Modal';

const ROLE_ACTIVATION: Record<MuscleRole, number> = { primary: 100, secondary: 50, stabilizer: 20 };

interface Target {
  muscle: string;
  role: MuscleRole;
  activation_percent: number;
}

interface ExerciseFormProps {
  exercise?: Exercise;
  /** Slug of the muscle to pre-select for a new exercise. */
  muscleSlug?: string;
  onClose: () => void;
}

const newTarget = (muscle = ''): Target => ({ muscle, role: 'primary', activation_percent: 100 });

export function ExerciseForm({ exercise, muscleSlug, onClose }: ExerciseFormProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(exercise?.name ?? '');
  const [description, setDescription] = useState(exercise?.description ?? '');
  const [videoUrl, setVideoUrl] = useState(exercise?.video_url ?? '');
  const [edited, setEdited] = useState<Target[] | null>(
    exercise
      ? exercise.muscle_targets.map(({ muscle, role, activation_percent }) => ({ muscle, role, activation_percent }))
      : null,
  );

  const { data: muscles = [] } = useQuery({
    queryKey: ['muscles'],
    queryFn: () => musclesApi.getMuscles().then((r) => r.data),
  });

  // Until the user changes something, follow the pre-selected muscle
  const targets = edited ?? [newTarget(muscles.find((m) => m.slug === muscleSlug)?.id)];
  const updateTarget = (index: number, change: Partial<Target>) =>
    setEdited(targets.map((t, i) => (i === index ? { ...t, ...change } : t)));

  const save = useMutation({
    mutationFn: () => {
      const data = {
        name: name.trim(),
        description,
        video_url: videoUrl,
        muscle_targets: targets.filter((t) => t.muscle),
      };
      return exercise ? musclesApi.updateExercise(exercise.id, data) : musclesApi.createExercise(data);
    },
    meta: { showsOwnError: true },
    onSuccess: () => {
      for (const key of ['exercises', 'exercise', 'workout', 'session', 'stats']) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      onClose();
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate();
  };

  return (
    <Modal title={exercise ? 'Edit exercise' : 'New exercise'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="form-stack">
        <label className="input-group">
          <span className="input-label">Name</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={200} dir="auto" />
        </label>

        <fieldset className="target-list">
          <legend className="input-label">Muscles worked</legend>
          {targets.map((target, index) => (
            <div key={index} className="target-row">
              <select
                className="input"
                aria-label={`Muscle ${index + 1}`}
                value={target.muscle}
                onChange={(e) => updateTarget(index, { muscle: e.target.value })}
                required
              >
                <option value="">Choose a muscle</option>
                {muscles.map((m) => (
                  <option
                    key={m.id}
                    value={m.id}
                    disabled={m.id !== target.muscle && targets.some((t) => t.muscle === m.id)}
                  >
                    {m.name}
                  </option>
                ))}
              </select>
              <select
                className="input"
                aria-label={`Role ${index + 1}`}
                value={target.role}
                onChange={(e) => {
                  const role = e.target.value as MuscleRole;
                  updateTarget(index, { role, activation_percent: ROLE_ACTIVATION[role] });
                }}
              >
                <option value="primary">Primary</option>
                <option value="secondary">Secondary</option>
                <option value="stabilizer">Stabilizer</option>
              </select>
              <input
                className="input"
                type="number"
                min={1}
                max={100}
                aria-label={`Effort share ${index + 1} (%)`}
                value={target.activation_percent || ''}
                onChange={(e) => updateTarget(index, { activation_percent: Number(e.target.value) })}
                required
              />
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                aria-label={`Remove muscle ${index + 1}`}
                onClick={() => setEdited(targets.filter((_, i) => i !== index))}
                disabled={targets.length === 1}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEdited([...targets, newTarget()])}>
            <Plus size={14} /> Add muscle
          </button>
          <p className="hint">The percentage is a rough estimate of how hard each muscle works. It feeds the body map.</p>
        </fieldset>

        <label className="input-group">
          <span className="input-label">Notes (optional)</span>
          <textarea className="input" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} dir="auto" />
        </label>
        <label className="input-group">
          <span className="input-label">Video link (optional)</span>
          <input className="input" type="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://" />
        </label>

        {save.isError && <p className="error-text" role="alert">{errorMessage(save.error)}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={save.isPending}>
            {save.isPending ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
