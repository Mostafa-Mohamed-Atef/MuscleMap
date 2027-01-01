import { useState } from 'react';
import Model from 'react-body-highlighter';
import { HEATMAP_COLORS, LEVELS, heatmapData, muscleAt } from '../../lib/heatmap';
import type { MuscleStat } from '../../types';

interface BodyMapProps {
  stats: MuscleStat[];
  selectedSlug?: string;
  onSelect: (slug: string | undefined) => void;
}

export function BodyMap({ stats, selectedSlug, onSelect }: BodyMapProps) {
  const [view, setView] = useState<'front' | 'back'>('front');

  const handleClick = ({ muscle }: { muscle: string }) => {
    const slug = muscleAt(stats, muscle)?.slug;
    if (slug) onSelect(slug === selectedSlug ? undefined : slug);
  };

  return (
    <div className="body-map-container">
      <div className="view-toggle" role="group" aria-label="Side of the body">
        {(['front', 'back'] as const).map((side) => (
          <button
            key={side}
            className={`view-btn ${view === side ? 'view-btn-active' : ''}`}
            onClick={() => setView(side)}
            aria-pressed={view === side}
          >
            {side === 'front' ? 'Front' : 'Back'}
          </button>
        ))}
      </div>

      {/* The muscle list beside the map offers the same data and actions to keyboards and screen readers */}
      <div className="body-map-model-wrapper" aria-hidden>
        <Model
          data={heatmapData(stats, selectedSlug)}
          type={view === 'front' ? 'anterior' : 'posterior'}
          onClick={handleClick}
          bodyColor="var(--level-0)"
          highlightedColors={HEATMAP_COLORS}
          svgStyle={{ width: '100%', height: 'auto' }}
        />
      </div>

      <div>
        <p className="hint" id="legend-title">Sets per week (a rule of thumb, not medical advice)</p>
        <ul className="heatmap-legend" aria-labelledby="legend-title">
          {LEVELS.map(({ label, range }, level) => (
            <li key={label}>
              <span className="swatch" style={{ background: `var(--level-${level})` }} />
              {label} ({range})
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
