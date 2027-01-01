import { useDeferredValue, useState } from 'react';
import { Link } from 'react-router';
import { Plus } from 'lucide-react';
import { musclesApi } from '../../api/muscles';
import { usePages } from '../../hooks/usePages';
import { LoadMore } from '../ui/LoadMore';
import { Modal } from '../ui/Modal';
import { ExerciseFilters } from './ExerciseFilters';
import { MuscleBadges } from './MuscleBadges';

interface ExercisePickerProps {
  isPending: boolean;
  onPick: (exerciseId: string) => void;
  onClose: () => void;
}

export function ExercisePicker({ isPending, onPick, onClose }: ExercisePickerProps) {
  const [search, setSearch] = useState('');
  const [muscle, setMuscle] = useState('');
  const filters = { search: useDeferredValue(search), muscle };
  const exercises = usePages(['exercises', filters], (page) => musclesApi.getExercises({ ...filters, page }));

  return (
    <Modal title="Add exercise" onClose={onClose}>
      <ExerciseFilters search={search} muscle={muscle} onSearch={setSearch} onMuscle={setMuscle} />
      <ul className="picker-list">
        {exercises.items.map((ex) => (
          <li key={ex.id}>
            <button className="picker-item" onClick={() => onPick(ex.id)} disabled={isPending}>
              <span>
                <span className="card-title" dir="auto">{ex.name}</span>
                <MuscleBadges targets={ex.muscle_targets} />
              </span>
              <Plus size={18} aria-hidden />
            </button>
          </li>
        ))}
        {!exercises.isLoading && exercises.items.length === 0 && (
          <li className="empty-state">
            Nothing found. <Link to="/exercises?new=1">Create an exercise</Link>
          </li>
        )}
      </ul>
      <LoadMore {...exercises} />
    </Modal>
  );
}
