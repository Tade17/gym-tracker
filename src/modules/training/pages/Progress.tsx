import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, TrendingDown, Minus, Search, LineChart, Trophy } from 'lucide-react';
import { useTrainingData } from '../TrainingDataContext';
import { buildMuscleLabel } from '../constants';
import ExerciseProgressChart, { type ProgressPoint } from '../components/ExerciseProgressChart';
import { estimate1RM } from '../utils/oneRepMax';
import { useT } from '../../../i18n/I18nContext';
import type { Exercise } from '../../../types';

// Historial de "Top Set" (RIR 0-1) por ejercicio a lo largo de las sesiones —
// deja ver si el peso máximo movido en ese ejercicio viene subiendo o bajando.
function buildProgressPoints(sessions: ReturnType<typeof useTrainingData>['sessions'], exerciseId: string): ProgressPoint[] {
  const points: ProgressPoint[] = [];
  const sorted = [...sessions].sort((a, b) => a.date.localeCompare(b.date));
  for (const s of sorted) {
    const entry = s.exercises.find(e => e.exerciseId === exerciseId);
    if (!entry) continue;
    const top = entry.sets.find(set => set.type === 'topset' && set.done && set.weight > 0);
    if (!top) continue;
    points.push({ date: s.date, weight: top.weight, reps: top.reps });
  }
  return points;
}

export default function Progress() {
  const t = useT();
  const MUSCLE_LABEL = useMemo(() => buildMuscleLabel(t), [t]);
  const { exercises, sessions } = useTrainingData();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const pointsByExercise = useMemo(() => {
    const map = new Map<string, ProgressPoint[]>();
    for (const ex of exercises) {
      const pts = buildProgressPoints(sessions, ex.id);
      if (pts.length > 0) map.set(ex.id, pts);
    }
    return map;
  }, [exercises, sessions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const withData = exercises.filter(ex => pointsByExercise.has(ex.id));
    const list = q ? withData.filter(ex => ex.name.toLowerCase().includes(q)) : withData;
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [exercises, pointsByExercise, query]);

  const selected: Exercise | undefined = exercises.find(ex => ex.id === selectedId);
  const selectedPoints = selectedId ? pointsByExercise.get(selectedId) ?? [] : [];

  const last = selectedPoints[selectedPoints.length - 1];
  const first = selectedPoints[0];
  const delta = last && first ? last.weight - first.weight : 0;
  const DeltaIcon = delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus;
  const deltaColor = delta > 0 ? 'text-green-400' : delta < 0 ? 'text-red-400' : 'text-slate-500';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <LineChart size={22} className="text-cyan-400" />
          <h1 className="text-2xl font-bold">{t('training.progress.title')}</h1>
        </div>
        <Link
          to="/marcas"
          className="flex items-center gap-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 px-3 py-1.5 rounded-xl text-sm transition-colors"
        >
          <Trophy size={15} /> {t('training.records.navLink')}
        </Link>
      </div>

      {selected ? (
        <section className="space-y-3">
          <button
            onClick={() => setSelectedId(null)}
            className="text-sm text-cyan-400"
          >
            {t('training.progress.backToList')}
          </button>

          <div className="bg-slate-800 border border-slate-700/40 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold">{selected.name}</h2>
                <p className="text-xs text-slate-400">{MUSCLE_LABEL[selected.muscleGroup]}</p>
              </div>
              {last && (
                <div className="text-right">
                  <div className="font-mono font-bold text-lg">{last.weight} kg</div>
                  <div className={`flex items-center gap-1 justify-end text-xs ${deltaColor}`}>
                    <DeltaIcon size={13} />
                    {delta !== 0 ? `${delta > 0 ? '+' : ''}${delta} kg` : t('training.progress.noChange')}
                  </div>
                </div>
              )}
            </div>

            {last && estimate1RM(last.weight, last.reps) > 0 && (
              <div className="text-xs text-slate-400">
                {t('training.progress.oneRepMax', { value: estimate1RM(last.weight, last.reps) })}
              </div>
            )}

            <ExerciseProgressChart points={selectedPoints} />

            <p className="text-xs text-slate-500">{t('training.progress.topSetHint')}</p>
          </div>
        </section>
      ) : (
        <>
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={t('training.progress.searchPlaceholder')}
              className="w-full bg-slate-800 border border-slate-700/60 rounded-xl pl-9 pr-3 py-2 text-sm outline-none"
              autoFocus
            />
          </div>

          <ul className="space-y-2">
            {filtered.map(ex => {
              const pts = pointsByExercise.get(ex.id) ?? [];
              const lastPt = pts[pts.length - 1];
              return (
                <li key={ex.id}>
                  <button
                    onClick={() => setSelectedId(ex.id)}
                    className="w-full flex items-center justify-between bg-slate-800 hover:bg-slate-700 border border-slate-700/40 rounded-xl px-3 py-3 transition-colors text-left"
                  >
                    <div>
                      <div className="font-medium text-sm">{ex.name}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{MUSCLE_LABEL[ex.muscleGroup]}</div>
                    </div>
                    {lastPt && (
                      <span className="font-mono text-sm text-cyan-400">{lastPt.weight} kg</span>
                    )}
                  </button>
                </li>
              );
            })}
            {filtered.length === 0 && (
              <li className="text-center text-slate-500 py-10 text-sm">
                {t('training.progress.emptyState')}
              </li>
            )}
          </ul>
        </>
      )}
    </div>
  );
}
