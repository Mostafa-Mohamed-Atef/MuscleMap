import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { workoutsApi } from '../../api/workouts';
import { errorMessage } from '../../lib/errors';
import type { Workout, WorkoutStatus } from '../../types';
import { Modal } from '../ui/Modal';

interface WorkoutFormProps {
  workout?: Workout;
  onSaved: (workout: Workout) => void;
  onClose: () => void;
}

export function WorkoutForm({ workout, onSaved, onClose }: WorkoutFormProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(workout?.name ?? '');
  const [description, setDescription] = useState(workout?.description ?? '');
  const [status, setStatus] = useState<WorkoutStatus>(workout?.status ?? 'active');

  const save = useMutation({
    mutationFn: () => {
      const data = { name: name.trim(), description, status };
      return workout ? workoutsApi.updateWorkout(workout.id, data) : workoutsApi.createWorkout(data);
    },
    meta: { showsOwnError: true },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['workouts'] });
      queryClient.invalidateQueries({ queryKey: ['workout'] });
      onSaved(response.data);
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate();
  };

  return (
    <Modal title={workout ? 'Edit workout' : 'New workout'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="form-stack">
        <label className="input-group">
          <span className="input-label">Name</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Push Day" required maxLength={200} dir="auto" />
        </label>
        <label className="input-group">
          <span className="input-label">Description (optional)</span>
          <textarea className="input" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} dir="auto" />
        </label>
        <label className="input-group">
          <span className="input-label">Status</span>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value as WorkoutStatus)}>
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </label>
        {save.isError && <p className="error-text" role="alert">{errorMessage(save.error)}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={save.isPending}>Save</button>
        </div>
      </form>
    </Modal>
  );
}
