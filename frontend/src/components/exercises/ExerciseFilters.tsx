import { useQuery } from '@tanstack/react-query';
import { musclesApi } from '../../api/muscles';

interface ExerciseFiltersProps {
  search: string;
  muscle: string;
  onSearch: (value: string) => void;
  onMuscle: (slug: string) => void;
}

export function ExerciseFilters({ search, muscle, onSearch, onMuscle }: ExerciseFiltersProps) {
  const { data: muscles = [] } = useQuery({
    queryKey: ['muscles'],
    queryFn: () => musclesApi.getMuscles().then((r) => r.data),
  });
  return (
    <div className="filters">
      <input
        className="input"
        type="search"
        placeholder="Search exercises"
        aria-label="Search exercises"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
      />
      <select className="input" aria-label="Filter by muscle" value={muscle} onChange={(e) => onMuscle(e.target.value)}>
        <option value="">All muscles</option>
        {muscles.map((m) => <option key={m.id} value={m.slug}>{m.name}</option>)}
      </select>
    </div>
  );
}
