import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { musclesApi } from '../../api/muscles';
import { renderApp } from '../../test/render';
import { ExerciseForm } from './ExerciseForm';

vi.mock('../../api/muscles');

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(musclesApi.getMuscles).mockResolvedValue({
    data: [
      { id: 'm1', name: 'Chest', slug: 'chest' },
      { id: 'm2', name: 'Triceps', slug: 'triceps' },
    ],
  } as never);
});

it('pre-selects the muscle and sends the whole exercise', async () => {
  vi.mocked(musclesApi.createExercise).mockResolvedValue({ data: {} } as never);
  const onClose = vi.fn();
  renderApp(<ExerciseForm muscleSlug="chest" onClose={onClose} />);

  await waitFor(() => expect(screen.getByLabelText('Muscle 1')).toHaveValue('m1'));
  await userEvent.type(screen.getByLabelText('Name'), 'ضغط الصدر');
  await userEvent.click(screen.getByRole('button', { name: 'Add muscle' }));
  await userEvent.selectOptions(screen.getByLabelText('Muscle 2'), 'm2');
  await userEvent.selectOptions(screen.getByLabelText('Role 2'), 'secondary');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));

  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(musclesApi.createExercise).toHaveBeenCalledWith({
    name: 'ضغط الصدر',
    description: '',
    video_url: '',
    muscle_targets: [
      { muscle: 'm1', role: 'primary', activation_percent: 100 },
      { muscle: 'm2', role: 'secondary', activation_percent: 50 },
    ],
  });
});

it('stays open and shows the problem when saving fails', async () => {
  vi.mocked(musclesApi.createExercise).mockRejectedValue(new Error('boom'));
  const onClose = vi.fn();
  renderApp(<ExerciseForm muscleSlug="chest" onClose={onClose} />);

  await waitFor(() => expect(screen.getByLabelText('Muscle 1')).toHaveValue('m1'));
  await userEvent.type(screen.getByLabelText('Name'), 'Press');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  expect(onClose).not.toHaveBeenCalled();
});
