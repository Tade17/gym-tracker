import { useMemo, useState } from 'react';
import { Dumbbell, ChevronDown, ChevronUp, Check } from 'lucide-react';
import { useTrainingData } from '../TrainingDataContext';
import { buildSetTypeMeta } from '../constants';
import { PREDEFINED_ROUTINES, type RoutineLevel, type PredefinedRoutineDay } from '../constants/predefinedRoutines';
import { resolvePredefinedDay } from '../utils/routineSeeder';
import { useT } from '../../../i18n/I18nContext';

const LEVELS: RoutineLevel[] = ['beginner', 'intermediate', 'advanced'];

export default function PredefinedRoutines() {
  const t = useT();
  const SET_TYPE_META = useMemo(() => buildSetTypeMeta(t), [t]);
  const { exercises, setTemplates } = useTrainingData();
  const [level, setLevel] = useState<RoutineLevel>('beginner');
  const [openDayId, setOpenDayId] = useState<string | null>(null);
  const [addedDayIds, setAddedDayIds] = useState<Set<string>>(new Set());
  const [missingByDay, setMissingByDay] = useState<Record<string, string[]>>({});

  const routine = PREDEFINED_ROUTINES.find(r => r.level === level)!;

  function addDay(day: PredefinedRoutineDay) {
    const { template, missing } = resolvePredefinedDay(day, exercises);
    setTemplates(prev => [...prev, template]);
    setAddedDayIds(prev => new Set(prev).add(day.id));
    if (missing.length > 0) {
      setMissingByDay(prev => ({ ...prev, [day.id]: missing }));
    }
  }

  function addAllDays() {
    routine.days.forEach(day => {
      if (!addedDayIds.has(day.id)) addDay(day);
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Dumbbell size={22} className="text-cyan-400" />
        <h1 className="text-2xl font-bold">{t('training.routines.title')}</h1>
      </div>

      {/* Selector de nivel */}
      <div className="flex bg-slate-900 rounded-xl p-1 gap-1">
        {LEVELS.map(lv => (
          <button
            key={lv}
            onClick={() => setLevel(lv)}
            className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              level === lv ? 'bg-cyan-500 text-slate-900' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t(`training.routines.level.${lv}`)}
          </button>
        ))}
      </div>

      {/* Rutina del nivel elegido */}
      <div className="bg-slate-800 border border-slate-700/40 rounded-2xl p-4 space-y-1">
        <h2 className="font-semibold">{routine.name}</h2>
        <p className="text-xs text-slate-400">{routine.description}</p>
      </div>

      <button
        onClick={addAllDays}
        className="w-full bg-cyan-500 text-slate-900 font-semibold py-2.5 rounded-xl text-sm"
      >
        {t('training.routines.addAllBtn')}
      </button>

      <ul className="space-y-2">
        {routine.days.map(day => {
          const isOpen = openDayId === day.id;
          const isAdded = addedDayIds.has(day.id);
          const missing = missingByDay[day.id];
          return (
            <li key={day.id} className="bg-slate-800 border border-slate-700/40 rounded-2xl overflow-hidden">
              <button
                onClick={() => setOpenDayId(isOpen ? null : day.id)}
                className="w-full flex items-center justify-between px-4 py-3"
              >
                <div className="text-left">
                  <div className="font-medium text-sm">{day.name}</div>
                  <div className="text-xs text-slate-400">
                    {t('training.routines.exercisesCount', { count: day.exercises.length })}
                  </div>
                </div>
                {isOpen ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
              </button>

              {isOpen && (
                <div className="px-4 pb-4 space-y-3">
                  <ul className="space-y-2">
                    {day.exercises.map((ex, i) => (
                      <li key={i} className="flex items-center justify-between gap-2 text-sm">
                        <span className="text-slate-200">{ex.exerciseName}</span>
                        <div className="flex gap-1 shrink-0">
                          {ex.sets.map((set, si) => (
                            <span
                              key={si}
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${SET_TYPE_META[set.type].color}`}
                            >
                              {SET_TYPE_META[set.type].short}×{set.targetReps}
                            </span>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>

                  {missing && missing.length > 0 && (
                    <p className="text-xs text-amber-400">
                      {t('training.routines.missingExercises', { names: missing.join(', ') })}
                    </p>
                  )}

                  <button
                    onClick={() => addDay(day)}
                    disabled={isAdded}
                    className="w-full flex items-center justify-center gap-1.5 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-default text-slate-200 py-2 rounded-xl text-sm transition-colors"
                  >
                    {isAdded ? (
                      <>
                        <Check size={14} className="text-green-400" /> {t('training.routines.addedBtn')}
                      </>
                    ) : (
                      t('training.routines.addDayBtn')
                    )}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <p className="text-xs text-slate-500 text-center">{t('training.routines.hint')}</p>
    </div>
  );
}
