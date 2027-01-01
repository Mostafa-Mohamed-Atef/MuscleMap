import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { workoutsApi } from '../../api/workouts';
import { renderApp } from '../../test/render';
import type { ExerciseSet } from '../../types';
import { FinishDialog } from './FinishDialog';
import { SetRow } from './SetRow';

vi.mock('../../api/workouts');

const emptySet: ExerciseSet = {
  id: 's1', set_number: 1, reps: null, weight_kg: null,
  is_warmup: false, is_dropset: false, rpe: null, notes: '', completed: false,
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(workoutsApi.updateSet).mockResolvedValue({ data: {} } as never);
});

it('sends the duration as a number, or null when empty', async () => {
  const onFinish = vi.fn();
  renderApp(<FinishDialog openSets={2} isPending={false} onFinish={onFinish} onClose={vi.fn()} />);
  expect(screen.getByText(/2 sets are not marked as done/)).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Finish' }));
  expect(onFinish).toHaveBeenLastCalledWith({ duration_min: null, notes: '' });

  await userEvent.type(screen.getByLabelText(/Duration/), '45');
  await userEvent.click(screen.getByRole('button', { name: 'Finish' }));
  expect(onFinish).toHaveBeenLastCalledWith({ duration_min: 45, notes: '' });
});

it('marks a set as done together with the typed values', async () => {
  renderApp(<SetRow sessionId="a" exerciseId="b" set={emptySet} position={1} readOnly={false} />);
  await userEvent.type(screen.getByLabelText('Set 1 weight in kg'), '62.5');
  await userEvent.type(screen.getByLabelText('Set 1 reps'), '8');
  await userEvent.click(screen.getByRole('button', { name: 'Set 1 done' }));

  expect(workoutsApi.updateSet).toHaveBeenLastCalledWith('a', 'b', 's1', {
    weight_kg: '62.5', reps: 8, completed: true,
  });
});

it('does not complete a set without reps', async () => {
  renderApp(<SetRow sessionId="a" exerciseId="b" set={emptySet} position={1} readOnly={false} />);
  await userEvent.click(screen.getByRole('button', { name: 'Set 1 done' }));
  expect(workoutsApi.updateSet).not.toHaveBeenCalled();
});
