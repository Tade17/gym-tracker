import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, X, Check, Plus, Info, TrendingUp, BarChart2, GripVertical, Thermometer } from 'lucide-react';
import type { ExerciseEntry, SetEntry, SetType, Exercise, Session } from '../../../types';
import { buildSetTypeMeta, SET_TYPES_ORDERED, roundTo2_5 } from '../constants';
import SetTypeBadge from './SetTypeBadge';
import { uid } from '../../../lib/id';
import { findPreviousWeekEntry, setBeatsPrevious, topEffectiveSet } from '../utils/progression';
import { estimate1RM } from '../utils/oneRepMax';
import { computeWarmupSteps } from '../utils/warmup';
import { useT } from '../../../i18n/I18nContext';

interface Props {
  entry: ExerciseEntry;
  exercise: Exercise | undefined;
  sessions: Session[];
  currentDate: string;
  onUpdate: (next: ExerciseEntry) => void;
  onRemove: () => void;
  onStartRest: (seconds: number) => void;
  isDragging?: boolean;
  isDragOver?: boolean;
  onDragStart?: () => void;
  onDragEnter?: () => void;
  onDragEnd?: () => void;
}

export default function ExerciseBlock({
  entry, exercise, sessions, currentDate, onUpdate, onRemove, onStartRest,
  isDragging, isDragOver, onDragStart, onDragEnter, onDragEnd,
}: Props) {
  const t = useT();
  const SET_TYPE_META = useMemo(() => buildSetTypeMeta(t), [t]);
  const [expanded, setExpanded] = useState(false);
  const [tooltip, setTooltip] = useState<SetType | null>(null);

  const prev = useMemo(
    () => exercise ? findPreviousWeekEntry(sessions, currentDate, exercise.id) : null,
    [exercise, sessions, currentDate],
  );
  const prevTop = useMemo(() => prev ? topEffectiveSet(prev.entry) : null, [prev]);
  const currentTop = useMemo(() => topEffectiveSet(entry), [entry]);

  const beatsLastWeek = !!(prevTop && currentTop && (
    currentTop.weight > prevTop.weight ||
    (currentTop.weight === prevTop.weight && currentTop.reps > prevTop.reps)
  ));

  // ── Confirmación inteligente al borrar ─────────────────────────────────────
  // Solo pide confirmación si hay sets ya completados — si está vacío, borra directo.
  function handleRemove() {
    const hasDoneSets = entry.sets.some(s => s.done);
    if (hasDoneSets) {
      const ok = confirm(
        t('training.exerciseBlock.confirmRemoveWithSets', {
          name: exercise?.name ?? t('training.exerciseBlock.confirmRemoveWithSetsFallbackName'),
        })
      );
      if (!ok) return;
    }
    onRemove();
  }

  // ── Añadir serie ──────────────────────────────────────────────────────────
  function addSet(type: SetType) {
    const lastSimilar = [...entry.sets].reverse().find(s => s.type === type);
    const newSet: SetEntry = {
      id: uid(), type,
      weight: lastSimilar?.weight ?? 0,
      reps: lastSimilar?.reps ?? 0,
      done: false,
    };
    onUpdate({ ...entry, sets: [...entry.sets, newSet] });
  }

  // ── Calculadora de calentamiento ────────────────────────────────────────────
  // Toma el peso del Top Set y sugiere una rampa de 3 series (40%/60%/80%).
  // Si ya hay series de calentamiento sin marcar "done", actualiza esas en vez
  // de duplicar; las ya completadas quedan intactas (mismo criterio que BO/BO2).
  function calcWarmup() {
    const ts = entry.sets.find(s => s.type === 'topset');
    if (!ts || ts.weight <= 0) return;
    const steps = computeWarmupSteps(ts.weight);

    const pendingWarmups = entry.sets.filter(s => s.type === 'warmup' && !s.done);
    if (pendingWarmups.length === 0) {
      const newWarmups: SetEntry[] = steps.map(step => ({
        id: uid(), type: 'warmup', weight: step.weight, reps: step.reps, done: false,
      }));
      onUpdate({ ...entry, sets: [...newWarmups, ...entry.sets] });
      return;
    }

    let stepIdx = 0;
    const updatedSets = entry.sets.map(s => {
      if (s.type === 'warmup' && !s.done) {
        const step = steps[Math.min(stepIdx, steps.length - 1)];
        stepIdx++;
        return { ...s, weight: step.weight, reps: step.reps };
      }
      return s;
    });
    onUpdate({ ...entry, sets: updatedSets });
  }

  // ── Auto-cálculo BO/BO2 cuando cambia el peso ──────────────────────────────
  // Lógica:
  //   BO  = TS × 0.80  → redondeado al múltiplo de 2.5 kg más cercano
  //   BO2 = BO × 0.80  → redondeado igual
  // Solo rellena si el campo destino aún vale 0 (no editado manualmente).
  function handleWeightChange(changedSet: SetEntry, newWeight: number) {
    let updatedSets = entry.sets.map(s =>
      s.id === changedSet.id ? { ...s, weight: newWeight } : s
    );

    // Cuando cambia el TS, recalcula siempre BO y BO2 no completados.
    // Ya no usamos "=== 0" como guarda: si el usuario cambia el TS de 100→120 kg
    // los BO/BO2 se actualizan solos. Una vez marcados como "done" quedan bloqueados.
    if (changedSet.type === 'topset' && newWeight > 0) {
      const boWeight  = roundTo2_5(newWeight * 0.80);
      const bo2Weight = roundTo2_5(boWeight  * 0.80);
      updatedSets = updatedSets.map(s => {
        if (s.type === 'backoff'  && !s.done) return { ...s, weight: boWeight };
        if (s.type === 'backoff2' && !s.done) return { ...s, weight: bo2Weight };
        return s;
      });
    }

    if (changedSet.type === 'backoff' && newWeight > 0) {
      const bo2Weight = roundTo2_5(newWeight * 0.80);
      updatedSets = updatedSets.map(s => {
        if (s.type === 'backoff2' && !s.done) return { ...s, weight: bo2Weight };
        return s;
      });
    }

    onUpdate({ ...entry, sets: updatedSets });
  }

  function updateSet(id: string, patch: Partial<SetEntry>) {
    onUpdate({ ...entry, sets: entry.sets.map(s => s.id === id ? { ...s, ...patch } : s) });
  }

  function removeSet(id: string) {
    onUpdate({ ...entry, sets: entry.sets.filter(s => s.id !== id) });
  }

  function toggleDone(s: SetEntry) {
    const becomingDone = !s.done;
    updateSet(s.id, { done: becomingDone });
    if (becomingDone) onStartRest(SET_TYPE_META[s.type].defaultRestSec);
  }

  const doneCount = entry.sets.filter(s => s.done).length;

  return (
    <section
      className={`bg-slate-800 rounded-xl overflow-hidden border transition-all ${
        isDragging ? 'opacity-40 border-slate-600/40 scale-[0.98]' :
        isDragOver  ? 'border-cyan-500/70 shadow-lg shadow-cyan-500/10' :
                      'border-slate-700/40'
      }`}
      draggable
      onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; onDragStart?.(); }}
      onDragEnter={e => { e.preventDefault(); onDragEnter?.(); }}
      onDragOver={e => e.preventDefault()}
      onDragEnd={onDragEnd}
    >
      {/* Header */}
      <header className="flex items-center px-3 py-2.5 gap-2">
        {/* Grip handle para arrastrar */}
        <div
          className="text-slate-600 hover:text-slate-400 cursor-grab active:cursor-grabbing shrink-0 touch-none"
          aria-label={t('training.exerciseBlock.dragToReorder')}
        >
          <GripVertical size={16} />
        </div>
        <button onClick={() => setExpanded(e => !e)} className="flex-1 flex items-center gap-2 min-w-0 text-left">
          {expanded
            ? <ChevronUp size={16} className="text-slate-500 shrink-0" />
            : <ChevronDown size={16} className="text-slate-500 shrink-0" />}
          <div className="min-w-0">
            <div className="font-semibold truncate">{exercise?.name ?? t('training.exerciseBlock.deletedExercise')}</div>
            <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
              <span>{t('training.exerciseBlock.setsCount', { done: doneCount, total: entry.sets.length })}</span>
              {beatsLastWeek && (
                <span className="bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded text-[10px] font-bold">
                  {t('training.exerciseBlock.beatsLastWeek')}
                </span>
              )}
            </div>
          </div>
        </button>
        <button
          onClick={handleRemove}
          className="text-slate-500 hover:text-red-400 transition-colors p-1 rounded"
          aria-label={t('training.exerciseBlock.removeExercise')}
        >
          <X size={16} />
        </button>
      </header>

      {expanded && (
        <div className="px-3 pb-3 space-y-2 border-t border-slate-700/40 pt-2">
          {/* Referencia semana pasada */}
          {prevTop && (
            <div className="text-xs text-slate-400 bg-slate-900/60 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5">
              <BarChart2 size={12} className="text-slate-500 shrink-0" />
              {t('training.exerciseBlock.prevWeekTop')}
              <span className="font-mono font-medium text-slate-300 ml-1">
                {prevTop.weight} {t('training.exerciseBlock.weightPlaceholder')} × {prevTop.reps} {t('training.exerciseBlock.repsPlaceholder')}
              </span>
            </div>
          )}

          {/* Filas de series */}
          {entry.sets.map((s, i) => (
            <SetRow
              key={s.id}
              index={i + 1}
              set={s}
              beatsPrev={setBeatsPrevious(s, prevTop)}
              onChange={patch => {
                if ('weight' in patch) {
                  handleWeightChange(s, patch.weight as number);
                } else {
                  updateSet(s.id, patch);
                }
              }}
              onRemove={() => removeSet(s.id)}
              onToggleDone={() => toggleDone(s)}
            />
          ))}

          {/* Calculadora de calentamiento */}
          {(() => {
            const ts = entry.sets.find(s => s.type === 'topset');
            if (!ts || ts.weight <= 0) return null;
            return (
              <button
                onClick={calcWarmup}
                className="w-full flex items-center justify-center gap-1.5 bg-slate-900/60 hover:bg-slate-900 text-slate-300 text-xs font-medium py-2 rounded-lg transition-colors"
              >
                <Thermometer size={13} className="text-orange-400" />
                {t('training.exerciseBlock.calcWarmup')}
              </button>
            );
          })()}

          {/* Botones añadir serie */}
          <div className="pt-1 space-y-2">
            <p className="text-[10px] text-slate-500 uppercase tracking-wide">{t('training.exerciseBlock.addSetLabel')}</p>
            <div className="flex flex-wrap gap-1.5">
              {SET_TYPES_ORDERED.map(st => (
                <div key={st} className="relative">
                  <button
                    onClick={() => addSet(st)}
                    className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-md ${SET_TYPE_META[st].color} opacity-80 active:opacity-100`}
                  >
                    <Plus size={11} />
                    {SET_TYPE_META[st].short}
                  </button>
                  {/* Botón info para N y P — muestra tooltip con descripción */}
                  <button
                    onClick={() => setTooltip(tooltip === st ? null : st)}
                    className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-slate-600 rounded-full flex items-center justify-center"
                    aria-label={t('training.exerciseBlock.infoAbout', { label: SET_TYPE_META[st].label })}
                  >
                    <Info size={8} className="text-slate-300" />
                  </button>
                </div>
              ))}
            </div>

            {/* Tooltip descripción del tipo seleccionado */}
            {tooltip && (
              <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs text-slate-300 space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`font-bold px-2 py-0.5 rounded ${SET_TYPE_META[tooltip].color}`}>
                    {SET_TYPE_META[tooltip].short}
                  </span>
                  <span className="font-semibold">{SET_TYPE_META[tooltip].label}</span>
                  <span className="ml-auto text-slate-500">{SET_TYPE_META[tooltip].rirTarget}</span>
                </div>
                <p className="text-slate-400 leading-relaxed">{SET_TYPE_META[tooltip].description}</p>
                {(tooltip === 'backoff' || tooltip === 'backoff2') && (
                  <p className="text-cyan-400 text-[10px] flex items-center gap-1">
                    <Info size={10} className="shrink-0" />
                    {t('training.exerciseBlock.autoCalcHint')}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Notas del ejercicio */}
          <textarea
            value={entry.notes ?? ''}
            onChange={e => onUpdate({ ...entry, notes: e.target.value })}
            placeholder={t('training.exerciseBlock.notesPlaceholder')}
            rows={1}
            className="w-full bg-slate-900 border border-slate-700/60 rounded-lg px-2.5 py-1.5 text-sm text-slate-300 placeholder:text-slate-600 resize-none outline-none"
          />
        </div>
      )}
    </section>
  );
}

// ─── Fila de serie ─────────────────────────────────────────────────────────────

interface SetRowProps {
  index: number;
  set: SetEntry;
  beatsPrev: boolean;
  onChange: (patch: Partial<SetEntry>) => void;
  onRemove: () => void;
  onToggleDone: () => void;
}

function SetRow({ index, set, beatsPrev, onChange, onRemove, onToggleDone }: SetRowProps) {
  const t = useT();
  // Indicador de peso auto-calculado: muestra "calc" si el set es BO/BO2 y tiene peso > 0
  // pero aún no fue marcado como done (puede haber sido auto-rellenado).
  const isAutoCalc = (set.type === 'backoff' || set.type === 'backoff2') && set.weight > 0 && !set.done;
  const oneRepMax = set.type === 'topset' ? estimate1RM(set.weight, set.reps) : 0;

  return (
    <div className={`rounded-lg transition-colors px-2 py-1.5 ${
      set.done ? 'bg-slate-900/80' : 'bg-slate-900/30'
    }`}>
    <div className="flex items-center gap-2">
      <span className="text-slate-600 text-xs w-4 text-center">{index}</span>

      <SetTypeBadge type={set.type} />

      <div className="flex items-center gap-1.5 flex-1">
        {/* Input peso */}
        <div className="relative">
          <input
            type="number"
            inputMode="decimal"
            value={set.weight || ''}
            onChange={e => onChange({ weight: parseFloat(e.target.value) || 0 })}
            placeholder={t('training.exerciseBlock.weightPlaceholder')}
            className={`w-16 bg-slate-800 border rounded-md px-1.5 py-1 text-sm text-center focus:border-cyan-500 outline-none ${
              isAutoCalc ? 'border-amber-500/60 text-amber-300' : 'border-slate-700/60'
            }`}
          />
          {isAutoCalc && (
            <span
              className="absolute -top-1.5 -right-1 text-[8px] bg-amber-500 text-slate-900 font-bold px-0.5 rounded"
              title={t('training.exerciseBlock.autoCalcTooltip')}
            >calc</span>
          )}
        </div>

        <span className="text-slate-600 text-xs">×</span>

        {/* Input reps */}
        <input
          type="number"
          inputMode="numeric"
          value={set.reps || ''}
          onChange={e => onChange({ reps: parseInt(e.target.value) || 0 })}
          placeholder={t('training.exerciseBlock.repsPlaceholder')}
          className="w-14 bg-slate-800 border border-slate-700/60 rounded-md px-1.5 py-1 text-sm text-center focus:border-cyan-500 outline-none"
        />

        {beatsPrev && (
          <span title={t('training.exerciseBlock.beatsPrevTooltip')}>
            <TrendingUp size={14} className="text-green-400 shrink-0" />
          </span>
        )}
      </div>

      {/* Botón done */}
      <button
        onClick={onToggleDone}
        className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
          set.done
            ? 'bg-green-500 text-slate-900'
            : 'bg-slate-700 text-slate-500 hover:text-slate-300'
        }`}
        aria-label={t('training.exerciseBlock.markDone')}
      >
        <Check size={14} strokeWidth={2.5} />
      </button>

      <button
        onClick={onRemove}
        className="text-slate-600 hover:text-red-400 transition-colors p-0.5"
        aria-label={t('training.exerciseBlock.removeSet')}
      >
        <X size={13} />
      </button>
    </div>

    {oneRepMax > 0 && (
      <div className="pl-6 pt-1 text-[10px] text-slate-500">
        {t('training.exerciseBlock.oneRepMax', { value: oneRepMax })}
      </div>
    )}
    </div>
  );
}
