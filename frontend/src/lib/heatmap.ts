import type { IExerciseData, Muscle } from 'react-body-highlighter';
import type { MuscleStat } from '../types';

export const LEVELS = [
  { label: 'Not trained', range: '0' },
  { label: 'Low', range: 'under 4' },
  { label: 'Moderate', range: '4–9' },
  { label: 'High', range: '10–19' },
  { label: 'Very high', range: '20+' },
];

// react-body-highlighter picks highlightedColors[frequency - 1]
export const HEATMAP_COLORS = [
  ...[1, 2, 3, 4].map((level) => `var(--level-${level})`),
  ...[0, 1, 2, 3, 4].map((level) => `var(--level-${level}-selected)`),
];

/** The drawing splits the calves into three regions. */
function regionsOf(svgId: string): Muscle[] {
  return (svgId === 'calves' ? ['calves', 'left-soleus', 'right-soleus'] : [svgId]) as Muscle[];
}

export function heatmapData(stats: MuscleStat[], selectedSlug?: string): IExerciseData[] {
  return stats
    .map((stat) => ({
      name: stat.name,
      muscles: regionsOf(stat.svg_id),
      frequency: stat.slug === selectedSlug ? stat.level + 5 : stat.level,
    }))
    .filter((entry) => entry.frequency > 0);
}

export function muscleAt(stats: MuscleStat[], region: string): MuscleStat | undefined {
  return stats.find((stat) => regionsOf(stat.svg_id).includes(region as Muscle));
}
