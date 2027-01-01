import { expect, it } from 'vitest';
import type { MuscleStat } from '../types';
import { HEATMAP_COLORS, heatmapData, muscleAt } from './heatmap';

const stat = (slug: string, svg_id: string, level: number): MuscleStat => ({
  slug, svg_id, level, name: slug, body_side: 'front', muscle_group: '', weekly_sets: 0, last_trained: null,
});
const stats = [stat('chest', 'chest', 2), stat('biceps', 'biceps', 0), stat('calves', 'calves', 4)];
const colorOf = (slug: string, selected?: string) => {
  const entry = heatmapData(stats, selected).find((e) => e.name === slug);
  return entry && HEATMAP_COLORS[entry.frequency! - 1];
};

it('gives each muscle the colour of its level', () => {
  expect(colorOf('chest')).toBe('var(--level-2)');
  expect(colorOf('calves')).toBe('var(--level-4)');
  expect(colorOf('biceps')).toBeUndefined(); // keeps the body colour
});

it('keeps the level colour when a muscle is selected', () => {
  expect(colorOf('chest', 'chest')).toBe('var(--level-2-selected)');
  expect(colorOf('biceps', 'biceps')).toBe('var(--level-0-selected)');
  expect(colorOf('calves', 'chest')).toBe('var(--level-4)');
});

it('treats the soleus regions as calves', () => {
  expect(muscleAt(stats, 'left-soleus')?.slug).toBe('calves');
  expect(muscleAt(stats, 'head')).toBeUndefined();
});

it('shows the inner thigh as adductors, on both sides of the body', () => {
  const thighs = [stat('abductors', 'abductors', 4), stat('adductors', 'adductor', 1)];
  expect(muscleAt(thighs, 'abductors')?.slug).toBe('adductors');
  expect(muscleAt(thighs, 'adductor')?.slug).toBe('adductors');
  expect(heatmapData(thighs).find((e) => e.name === 'abductors')?.muscles).toEqual([]);
});
