import { useState, type FormEvent } from 'react';
import { Modal } from '../ui/Modal';

interface FinishDialogProps {
  openSets: number;
  isPending: boolean;
  onFinish: (data: { duration_min: number | null; notes: string }) => void;
  onClose: () => void;
}

export function FinishDialog({ openSets, isPending, onFinish, onClose }: FinishDialogProps) {
  const [duration, setDuration] = useState('');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onFinish({ duration_min: duration ? Number(duration) : null, notes });
  };

  return (
    <Modal title="Finish workout" onClose={onClose}>
      <form onSubmit={handleSubmit} className="form-stack">
        {openSets > 0 && (
          <p className="text-secondary">
            {openSets} {openSets === 1 ? 'set is' : 'sets are'} not marked as done and will not count.
          </p>
        )}
        <label className="input-group">
          <span className="input-label">Duration in minutes (optional)</span>
          <input className="input" type="number" min={1} max={600} value={duration} onChange={(e) => setDuration(e.target.value)} />
        </label>
        <label className="input-group">
          <span className="input-label">Notes (optional)</span>
          <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} dir="auto" />
        </label>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Keep training</button>
          <button type="submit" className="btn btn-primary" disabled={isPending}>Finish</button>
        </div>
      </form>
    </Modal>
  );
}
