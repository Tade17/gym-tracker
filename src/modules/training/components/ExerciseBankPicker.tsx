import { useMemo, useState } from 'react';
import { Search, ChevronLeft, Check, Plus, Dumbbell, X } from 'lucide-react';
import type { Exercise, MuscleGroup, Locale } from '../../../types';
import { MUSCLE_GROUPS, buildMuscleLabel } from '../constants';
import { useExerciseBank, IMAGE_BASE_URL, buildEquipmentLabel, buildLevelLabel, pickInstructions, type BankExercise } from '../utils/exerciseBank';
import { useT, useLocale } from '../../../i18n/I18nContext';

interface Props {
  existing: Exercise[];
  onImport: (bankEx: BankExercise) => void;
  onClose: () => void;
}

// Bottom sheet que permite explorar el banco externo de ~870 ejercicios
// (free-exercise-db, dominio público) y añadirlos a la biblioteca propia.
export default function ExerciseBankPicker({ existing, onImport, onClose }: Props) {
  const t = useT();
  const { locale } = useLocale();
  const MUSCLE_LABEL = useMemo(() => buildMuscleLabel(t), [t]);
  const EQUIPMENT_LABEL = useMemo(() => buildEquipmentLabel(t), [t]);
  const LEVEL_LABEL = useMemo(() => buildLevelLabel(t), [t]);
  const { bank, loading, error } = useExerciseBank();
  const [query, setQuery]     = useState('');
  const [muscle, setMuscle]   = useState<MuscleGroup | 'todos'>('todos');
  const [detail, setDetail]   = useState<BankExercise | null>(null);

  const importedBankIds = useMemo(
    () => new Set(existing.map(e => e.bankId).filter(Boolean)),
    [existing],
  );

  const filtered = useMemo(() => {
    if (!bank) return [];
    const q = query.trim().toLowerCase();
    return bank
      .filter(e => muscle === 'todos' || e.muscleGroup === muscle)
      .filter(e => !q || e.name.toLowerCase().includes(q))
      .slice(0, 100); // limitar renderizado, hay 870+
  }, [bank, query, muscle]);

  return (
    <div className="fixed inset-0 bg-black/60 z-40 flex items-end sm:items-center justify-center px-4 pb-20" onClick={onClose}>
      <div
        className="bg-slate-800 rounded-2xl p-4 w-full max-w-md max-h-[80vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {detail ? (
          <BankExerciseDetail
            ex={detail}
            locale={locale}
            imported={importedBankIds.has(detail.id)}
            muscleLabel={MUSCLE_LABEL}
            equipmentLabel={EQUIPMENT_LABEL}
            levelLabel={LEVEL_LABEL}
            onBack={() => setDetail(null)}
            onImport={() => { onImport(detail); setDetail(null); }}
          />
        ) : (
          <>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Dumbbell size={16} className="text-cyan-400" /> {t('training.exerciseBank.title')}
              </h2>
              <button onClick={onClose} className="text-slate-500 hover:text-slate-300 p-1" aria-label={t('common.close')}><X size={16} /></button>
            </div>

            <div className="flex items-center gap-2 mb-2">
              <div className="relative flex-1">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  autoFocus
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder={t('training.exerciseBank.searchPlaceholder')}
                  className="w-full bg-slate-900 border border-slate-700/60 rounded-xl pl-8 pr-3 py-2 text-sm outline-none"
                />
              </div>
            </div>
            <select
              value={muscle}
              onChange={e => setMuscle(e.target.value as MuscleGroup | 'todos')}
              className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 text-sm outline-none mb-3"
            >
              <option value="todos">{t('training.filters.allGroups')}</option>
              {MUSCLE_GROUPS.map(g => (
                <option key={g} value={g}>{MUSCLE_LABEL[g]}</option>
              ))}
            </select>

            {loading && (
              <p className="text-center text-slate-500 text-sm py-8">{t('training.exerciseBank.loading')}</p>
            )}
            {error && (
              <p className="text-center text-red-400 text-sm py-8">
                {t('training.exerciseBank.error')}
              </p>
            )}

            {bank && (
              <ul className="overflow-y-auto flex-1 space-y-1">
                {filtered.map(ex => {
                  const already = importedBankIds.has(ex.id);
                  return (
                    <li key={ex.id}>
                      <button
                        onClick={() => setDetail(ex)}
                        className="w-full text-left bg-slate-900 hover:bg-slate-700 rounded-xl px-3 py-2.5 transition-colors flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-sm truncate">{ex.name}</div>
                          <div className="text-xs text-slate-400">
                            {MUSCLE_LABEL[ex.muscleGroup]}
                            {ex.equipment && ` · ${EQUIPMENT_LABEL[ex.equipment] ?? ex.equipment}`}
                          </div>
                        </div>
                        {already && (
                          <span className="text-[10px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded shrink-0">
                            {t('training.exerciseBank.added')}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
                {filtered.length === 0 && (
                  <li className="text-center text-slate-500 text-sm py-8">{t('training.exerciseBank.noResults')}</li>
                )}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function BankExerciseDetail({ ex, locale, imported, muscleLabel, equipmentLabel, levelLabel, onBack, onImport }: {
  ex: BankExercise;
  locale: Locale;
  imported: boolean;
  muscleLabel: Record<MuscleGroup, string>;
  equipmentLabel: Record<string, string>;
  levelLabel: Record<string, string>;
  onBack: () => void;
  onImport: () => void;
}) {
  const t = useT();
  const instructions = pickInstructions(ex, locale);
  const isTranslated = locale === 'es' && !!ex.instructionsEs?.length;
  return (
    <div className="flex flex-col overflow-hidden">
      <div className="flex items-center gap-2 mb-3">
        <button onClick={onBack} className="text-slate-400 hover:text-slate-200 p-1" aria-label={t('common.back')}>
          <ChevronLeft size={18} />
        </button>
        <h2 className="text-base font-semibold truncate">{ex.name}</h2>
      </div>

      <div className="overflow-y-auto space-y-3">
        <div className="flex flex-wrap gap-1.5 text-xs">
          <span className="bg-slate-900 text-slate-300 px-2 py-0.5 rounded-full">{muscleLabel[ex.muscleGroup]}</span>
          {ex.equipment && (
            <span className="bg-slate-900 text-slate-300 px-2 py-0.5 rounded-full">
              {equipmentLabel[ex.equipment] ?? ex.equipment}
            </span>
          )}
          {ex.level && (
            <span className="bg-slate-900 text-slate-300 px-2 py-0.5 rounded-full">
              {levelLabel[ex.level] ?? ex.level}
            </span>
          )}
        </div>

        {ex.images.length > 0 && (
          <div className="flex gap-2">
            {ex.images.map(img => (
              <img
                key={img}
                src={`${IMAGE_BASE_URL}${img}`}
                alt={ex.name}
                loading="lazy"
                className="rounded-xl bg-slate-900 w-1/2 object-cover aspect-square"
              />
            ))}
          </div>
        )}

        {instructions.length > 0 && (
          <div>
            <p className="text-xs text-slate-400 mb-1.5">
              {isTranslated ? t('training.exerciseBank.instructionsTranslated') : t('training.exerciseBank.instructionsNote')}
            </p>
            <ol className="space-y-1.5 text-sm text-slate-300 list-decimal list-inside">
              {instructions.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
        )}
      </div>

      <button
        disabled={imported}
        onClick={onImport}
        className="mt-3 w-full flex items-center justify-center gap-2 bg-cyan-500 text-slate-900 font-semibold py-2.5 rounded-xl text-sm disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
      >
        {imported ? <><Check size={15} /> {t('training.exerciseBank.alreadyInLibrary')}</> : <><Plus size={15} /> {t('training.exerciseBank.addToLibrary')}</>}
      </button>
    </div>
  );
}
