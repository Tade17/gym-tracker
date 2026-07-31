import { useMemo, useState } from 'react';
import { Trophy, Zap, BarChart2, Search } from 'lucide-react';
import { useTrainingData } from '../TrainingDataContext';
import { buildMuscleLabel, buildSetTypeMeta } from '../constants';
import { buildPersonalRecords } from '../utils/personalRecords';
import { formatShortDate } from '../../../lib/date';
import { useT } from '../../../i18n/I18nContext';

export default function PersonalRecords() {
  const t = useT();
  const MUSCLE_LABEL = useMemo(() => buildMuscleLabel(t), [t]);
  const SET_TYPE_META = useMemo(() => buildSetTypeMeta(t), [t]);
  const { exercises, sessions } = useTrainingData();
  const [query, setQuery] = useState('');

  const prsByExercise = useMemo(
    () => buildPersonalRecords(sessions, SET_TYPE_META),
    [sessions, SET_TYPE_META],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const withPRs = exercises.filter(ex => prsByExercise.has(ex.id));
    const list = q ? withPRs.filter(ex => ex.name.toLowerCase().includes(q)) : withPRs;
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [exercises, prsByExercise, query]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Trophy size={22} className="text-cyan-400" />
        <h1 className="text-2xl font-bold">{t('training.records.title')}</h1>
      </div>

      {exercises.some(ex => prsByExercise.has(ex.id)) && (
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t('training.records.searchPlaceholder')}
            className="w-full bg-slate-800 border border-slate-700/60 rounded-xl pl-9 pr-3 py-2 text-sm outline-none"
            autoFocus
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="text-center text-slate-500 py-10 text-sm">
          {t('training.records.emptyState')}
        </p>
      ) : (
        <ul className="space-y-2">
          {filtered.map(ex => {
            const pr = prsByExercise.get(ex.id)!;
            return (
              <li key={ex.id} className="bg-slate-800 border border-slate-700/40 rounded-2xl p-4 space-y-2.5">
                <div>
                  <div className="font-semibold text-sm">{ex.name}</div>
                  <div className="text-xs text-slate-400">{MUSCLE_LABEL[ex.muscleGroup]}</div>
                </div>

                <div className="space-y-1.5">
                  {pr.maxWeight && (
                    <div className="flex items-center gap-2 text-sm">
                      <Trophy size={14} className="text-amber-400 shrink-0" />
                      <span className="text-slate-300">{t('training.records.maxWeight')}</span>
                      <span className="font-mono font-semibold ml-auto">
                        {pr.maxWeight.weight} kg × {pr.maxWeight.reps}
                      </span>
                      <span className="text-xs text-slate-500 w-16 text-right shrink-0">
                        {formatShortDate(pr.maxWeight.date, t)}
                      </span>
                    </div>
                  )}
                  {pr.best1RM && (
                    <div className="flex items-center gap-2 text-sm">
                      <Zap size={14} className="text-cyan-400 shrink-0" />
                      <span className="text-slate-300">{t('training.records.best1RM')}</span>
                      <span className="font-mono font-semibold ml-auto">{pr.best1RM.value} kg</span>
                      <span className="text-xs text-slate-500 w-16 text-right shrink-0">
                        {formatShortDate(pr.best1RM.date, t)}
                      </span>
                    </div>
                  )}
                  {pr.maxVolume && (
                    <div className="flex items-center gap-2 text-sm">
                      <BarChart2 size={14} className="text-fuchsia-400 shrink-0" />
                      <span className="text-slate-300">{t('training.records.maxVolume')}</span>
                      <span className="font-mono font-semibold ml-auto">{pr.maxVolume.volume} kg</span>
                      <span className="text-xs text-slate-500 w-16 text-right shrink-0">
                        {formatShortDate(pr.maxVolume.date, t)}
                      </span>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
