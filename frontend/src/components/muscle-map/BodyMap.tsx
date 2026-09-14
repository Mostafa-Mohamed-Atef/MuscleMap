import { useState, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import Model from 'react-body-highlighter';
import type { IMuscleStats } from 'react-body-highlighter';
import { musclesApi } from '../../api/muscles';
import type { MuscleMapEntry, Exercise } from '../../types';
import { RotateCcw, Search, ExternalLink, Plus, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import './Dashboard.css';

/*
  Body map powered by react-body-highlighter.
  The library's muscle slugs (chest, biceps, quadriceps, etc.)
  match the Muscle.svg_id values seeded in the Django backend.
*/

interface BodyMapProps {
  onMuscleSelect: (muscle: MuscleMapEntry | null) => void;
  selectedMuscle: MuscleMapEntry | null;
}

export function BodyMap({ onMuscleSelect, selectedMuscle }: BodyMapProps) {
  const [view, setView] = useState<'front' | 'back'>('front');
  const [hoveredMuscle, setHoveredMuscle] = useState<string | null>(null);

  const { data: muscleMap = [] } = useQuery({
    queryKey: ['muscle-map'],
    queryFn: () => musclesApi.getMap().then((r) => r.data),
    staleTime: 1000 * 60 * 60, // 1h cache
  });

  // Build lookup: svg_id → MuscleMapEntry
  const muscleIndex = useMemo(() => {
    const map = new Map<string, MuscleMapEntry>();
    muscleMap.forEach((m) => map.set(m.svg_id, m));
    return map;
  }, [muscleMap]);

  // Build the data array for react-body-highlighter.
  // Selected muscle gets highlighted, hovered gets a different intensity.
  const highlightData = useMemo(() => {
    const data: { name: string; muscles: string[]; frequency?: number }[] = [];

    if (selectedMuscle) {
      data.push({
        name: 'selected',
        muscles: [selectedMuscle.svg_id],
        frequency: 2,
      });
    }

    if (hoveredMuscle && hoveredMuscle !== selectedMuscle?.svg_id) {
      data.push({
        name: 'hovered',
        muscles: [hoveredMuscle],
        frequency: 1,
      });
    }

    return data;
  }, [selectedMuscle, hoveredMuscle]);

  const handleMuscleClick = useCallback(
    (stats: IMuscleStats) => {
      const svgId = stats.muscle;
      const muscle = muscleIndex.get(svgId);
      if (muscle) {
        onMuscleSelect(selectedMuscle?.svg_id === svgId ? null : muscle);
      }
    },
    [muscleIndex, onMuscleSelect, selectedMuscle],
  );

  const getMuscleLabel = (svgId: string) => {
    return muscleIndex.get(svgId)?.name || svgId;
  };

  return (
    <div className="body-map-container">
      <div className="body-map-controls">
        <div className="view-toggle">
          <button
            className={`view-btn ${view === 'front' ? 'view-btn-active' : ''}`}
            onClick={() => setView('front')}
          >
            Front
          </button>
          <button
            className={`view-btn ${view === 'back' ? 'view-btn-active' : ''}`}
            onClick={() => setView('back')}
          >
            Back
          </button>
        </div>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => { onMuscleSelect(null); setView('front'); }}
          title="Reset view"
        >
          <RotateCcw size={16} />
        </button>
      </div>

      <div className="body-map-model-wrapper">
        <Model
          data={highlightData}
          type={view === 'front' ? 'anterior' : 'posterior'}
          onClick={handleMuscleClick}
          bodyColor="hsla(225, 20%, 22%, 0.9)"
          highlightedColors={[
            'hsla(245, 80%, 65%, 0.45)',   // frequency 1: hover
            'hsla(245, 80%, 65%, 0.85)',   // frequency 2: selected
          ]}
          style={{ width: '100%', maxWidth: '350px', margin: '0 auto' }}
          svgStyle={{ width: '100%', height: 'auto' }}
        />

        {/* Hover tooltip */}
        <AnimatePresence>
          {hoveredMuscle && muscleIndex.has(hoveredMuscle) && (
            <motion.div
              className="muscle-tooltip"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 5 }}
              transition={{ duration: 0.15 }}
            >
              <span className="tooltip-name">{getMuscleLabel(hoveredMuscle)}</span>
              <span className="tooltip-group">{muscleIndex.get(hoveredMuscle)?.muscle_group.name}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p className="body-map-hint">
        {view === 'front' ? 'Front View' : 'Back View'} — Click a muscle to explore
      </p>
    </div>
  );
}


/* ─── Muscle Detail Panel ────────────────────────────────────── */

interface MuscleDetailPanelProps {
  muscle: MuscleMapEntry;
  onClose: () => void;
}

export function MuscleDetailPanel({ muscle, onClose }: MuscleDetailPanelProps) {
  const { data: exercises = [], isLoading } = useQuery({
    queryKey: ['muscle-exercises', muscle.slug],
    queryFn: () => musclesApi.getMuscleExercises(muscle.slug).then((r) => r.data.results),
  });

  return (
    <motion.div
      className="muscle-detail-panel glass-card"
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 30 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      <div className="panel-header">
        <div>
          <h2 className="panel-title">{muscle.name}</h2>
          <span className="badge badge-primary">{muscle.muscle_group.name}</span>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
      </div>

      <div className="panel-section">
        <h3 className="panel-section-title">
          <Search size={16} />
          Exercises ({exercises.length})
        </h3>

        {isLoading ? (
          <div className="panel-loading">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton" style={{ height: 52, marginBottom: 8 }} />
            ))}
          </div>
        ) : exercises.length === 0 ? (
          <p className="panel-empty">
            No exercises yet for this muscle. Create one below!
          </p>
        ) : (
          <div className="exercise-list">
            {exercises.map((ex: Exercise) => (
              <div key={ex.id} className="exercise-item glass-card-hover">
                <div className="exercise-info">
                  <span className="exercise-name">{ex.name}</span>
                  {ex.video_url && (
                    <a
                      href={ex.video_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="exercise-link"
                      title="Watch on YouTube"
                    >
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
                <div className="exercise-muscles-tags">
                  {ex.muscle_targets.map((mt) => (
                    <span key={mt.id} className={`badge badge-${mt.role === 'primary' ? 'primary' : 'secondary'}`}>
                      {mt.role}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="panel-actions">
        <a href="/exercises" className="btn btn-primary btn-sm">
          <Plus size={16} />
          Create Exercise
        </a>
        <a href="/workouts" className="btn btn-secondary btn-sm">
          <ChevronRight size={16} />
          View Workouts
        </a>
      </div>
    </motion.div>
  );
}
