import { expect, test } from '@playwright/test';

test('from a new account to a coloured body map', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const id = Date.now();
  const exercise = 'ضغط الصدر';

  await page.goto('/register');
  await page.locator('#reg-email').fill(`e2e-${id}@example.com`);
  await page.locator('#reg-username').fill(`e2e${id}`);
  await page.locator('#reg-password').fill('a-long-test-pass-42');
  await page.locator('#reg-confirm').fill('a-long-test-pass-42');
  await page.getByRole('button', { name: 'Create Account' }).click();

  // Nothing is trained yet
  const chest = page.getByRole('button', { name: /Pectoralis Major/ });
  await expect(chest).toContainText('0 sets');
  const coloured = page.locator('.body-map-model-wrapper polygon[style*="--level-2"]');
  await expect(coloured).toHaveCount(0);

  // Create an exercise from the muscle panel
  await chest.click();
  await page.getByRole('link', { name: 'Create exercise' }).click();
  await expect(page.getByLabel('Muscle 1', { exact: true })).not.toHaveValue('');
  await page.getByLabel('Name').fill(exercise);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { name: exercise })).toBeVisible();

  // Build a workout
  await page.getByRole('link', { name: 'Workouts', exact: true }).click();
  await page.getByRole('button', { name: 'New workout' }).click();
  await page.getByLabel('Name').fill('Push Day');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: 'Add exercise' }).click();
  await page.getByRole('searchbox').fill(exercise);
  await page.getByRole('dialog').getByRole('button', { name: new RegExp(exercise) }).click();
  await page.getByRole('button', { name: 'Close' }).click();

  // Log four sets; a session starts with three
  await page.getByRole('button', { name: 'Start session' }).click();
  await page.getByRole('button', { name: 'Add set' }).click();
  for (const number of [1, 2, 3, 4]) {
    await page.getByLabel(`Set ${number} weight in kg`).fill('62.5');
    await page.getByLabel(`Set ${number} reps`).fill('8');
    const done = page.getByRole('button', { name: `Set ${number} done` });
    await done.click();
    await expect(done).toHaveAttribute('aria-pressed', 'true');
  }
  await page.getByRole('button', { name: 'Finish workout' }).click();
  await page.getByLabel(/Duration/).fill('45');
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Reopen to edit' })).toBeVisible();

  // Typed values survive a reload
  await page.reload();
  await expect(page.getByLabel('Set 4 weight in kg')).toHaveValue('62.5');

  // The map now shows four chest sets: level 2
  await page.getByRole('link', { name: 'Dashboard' }).click();
  await expect(chest).toContainText('4 sets');
  await expect(coloured).not.toHaveCount(0);

  // Deleting the exercise keeps it in the past session
  await page.getByRole('link', { name: 'Exercises', exact: true }).click();
  await page.getByLabel('Only mine').check();
  await page.getByRole('button', { name: `Delete ${exercise}` }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('No exercises match')).toBeVisible();
  await page.getByRole('link', { name: 'Sessions' }).click();
  await page.getByRole('link', { name: /Push Day/ }).click();
  await expect(page.getByRole('heading', { name: exercise })).toBeVisible();

  expect(errors).toEqual([]);
});
