import { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, ClipboardList, Timer, ChevronLeft, ChevronRight, FileText, Check, Copy, Share2, CheckCheck, Search, X } from 'lucide-react';
import type { Session, ExerciseEntry, Template, CardioEntry, MuscleGroup } from '../../../types';
import { useTrainingData } from '../TrainingDataContext';
import { formatShortDate, toISODate, addDays, startOfWeek } from '../../../lib/date';
import { formatSessionsText } from '../utils/shareText';
import { uid } from '../../../lib/id';
import ExerciseBlock from '../components/ExerciseBlock';
import RestTimer from '../components/RestTimer';
import CardioSection from '../components/CardioSection';
import ExerciseBankPicker from '../components/ExerciseBankPicker';
import type { BankExercise } from '../utils/exerciseBank';
import { buildMuscleLabel, MUSCLE_GROUPS } from '../constants';
import { useT } from '../../../i18n/I18nContext';

export default function SessionEditor() {
  const t = useT();
  const { date: dateParam } = useParams<{ date: string }>();
  const navigate = useNavigate();
  const date = dateParam ?? toISODate();

  const { exercises, sessions, setSessions, templates } = useTrainingData();
  const session = useMemo(() => sessions.find(s => s.date === date), [sessions, date]);

  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [timerSeconds,       setTimerSeconds]       = useState<number | null>(null);
  const [showPastPicker,     setShowPastPicker]     = useState(false);
  const [showShareModal,     setShowShareModal]     = useState(false);
  const [dragIdx,            setDragIdx]            = useState<number | null>(null);
  const [dragOverIdx,        setDragOverIdx]        = useState<number | null>(null);

  function updateSession(updater: (current: Session) => Session) {
    setSessions(prev => {
      const existing = prev.find(s => s.date === date);
      if (existing) return prev.map(s => s.date === date ? updater(s) : s);
      const fresh: Session = { id: uid(), date, exercises: [] };
      return [...prev, updater(fresh)];
    });
  }

  function addExercise(exerciseId: string) {
    updateSession(s => ({
      ...s,
      exercises: [...s.exercises, { id: uid(), exerciseId, sets: [] }],
    }));
    setShowExercisePicker(false);
  }

  function loadTemplate(tpl: Template) {
    if (session && session.exercises.length > 0) {
      if (!confirm(t('training.sessionEditor.confirmLoadTemplate'))) return;
    }
    const newEntries: ExerciseEntry[] = tpl.exercises.map(te => ({
      id: uid(),
      exerciseId: te.exerciseId,
      sets: te.plannedSets.map(ps => ({
        id: uid(), type: ps.type,
        weight: ps.referenceWeight ?? 0,
        reps:   ps.targetReps    ?? 0,
        done: false,
      })),
    }));
    updateSession(s => ({ ...s, name: s.name ?? tpl.name, exercises: [...s.exercises, ...newEntries] }));
    setShowTemplatePicker(false);
  }

  function updateEntry(entryId: string, next: ExerciseEntry) {
    updateSession(s => ({ ...s, exercises: s.exercises.map(e => e.id === entryId ? next : e) }));
  }

  function removeEntry(entryId: string) {
    updateSession(s => ({ ...s, exercises: s.exercises.filter(e => e.id !== entryId) }));
  }

  function reorderEntry(fromIdx: number, toIdx: number) {
    if (fromIdx === toIdx) return;
    updateSession(s => {
      const arr = [...s.exercises];
      const [item] = arr.splice(fromIdx, 1);
      arr.splice(toIdx, 0, item);
      return { ...s, exercises: arr };
    });
  }

  // Copia una sesión pasada AL día actual (todos los sets se marcan como pendientes).
  function copySessionFrom(sourceSession: Session) {
    const copiedExercises: ExerciseEntry[] = sourceSession.exercises.map(e => ({
      ...e,
      id:   uid(),
      sets: e.sets.map(s => ({ ...s, id: uid(), done: false })),
    }));
    updateSession(s => ({
      ...s,
      name: s.name ?? sourceSession.name,
      exercises: [...s.exercises, ...copiedExercises],
    }));
    setShowPastPicker(false);
  }

  const exMap = useMemo(() => new Map(exercises.map(e => [e.id, e])), [exercises]);

  // Sesiones pasadas con ejercicios (para el picker de copiar rutina)
  const pastSessions = useMemo(
    () => sessions
      .filter(s => s.date < date && s.exercises.length > 0)
      .sort((a, b) => b.date.localeCompare(a.date)),
    [sessions, date],
  );

  return (
    <div className="space-y-3">
      {/* Navegación entre días */}
      <header className="flex items-center justify-between gap-2">
        <button
          onClick={() => navigate(`/sesion/${addDays(date, -1)}`)}
          className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          aria-label={t('training.sessionEditor.prevDay')}
        >
          <ChevronLeft size={18} />
        </button>
        <div className="flex-1 text-center">
          <div className="text-xs text-slate-400 uppercase tracking-wide">{formatShortDate(date, t)}</div>
          <input
            value={session?.name ?? ''}
            onChange={e => updateSession(s => ({ ...s, name: e.target.value }))}
            placeholder={t('training.sessionEditor.namePlaceholder')}
            className="text-lg font-bold bg-transparent text-center border-b border-transparent focus:border-slate-600 outline-none w-full max-w-[200px]"
          />
        </div>
        <button
          onClick={() => navigate(`/sesion/${addDays(date, 1)}`)}
          className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          aria-label={t('training.sessionEditor.nextDay')}
        >
          <ChevronRight size={18} />
        </button>
      </header>

      {!session || session.exercises.length === 0 ? (
        <EmptyState
          hasTemplates={templates.length > 0}
          hasPastSessions={pastSessions.length > 0}
          onPickExercise={() => setShowExercisePicker(true)}
          onPickTemplate={() => setShowTemplatePicker(true)}
          onCopyFromPast={() => setShowPastPicker(true)}
        />
      ) : (
        <div className="space-y-3">
          {session.exercises.map((entry, idx) => (
            <ExerciseBlock
              key={entry.id}
              entry={entry}
              exercise={exMap.get(entry.exerciseId)}
              sessions={sessions}
              currentDate={date}
              onUpdate={next => updateEntry(entry.id, next)}
              onRemove={() => removeEntry(entry.id)}
              onStartRest={secs => setTimerSeconds(secs)}
              isDragging={dragIdx === idx}
              isDragOver={dragOverIdx === idx && dragIdx !== idx}
              onDragStart={() => setDragIdx(idx)}
              onDragEnter={() => setDragOverIdx(idx)}
              onDragEnd={() => {
                if (dragIdx !== null && dragOverIdx !== null) reorderEntry(dragIdx, dragOverIdx);
                setDragIdx(null);
                setDragOverIdx(null);
              }}
            />
          ))}

          <div className="flex gap-2 pt-1">
            <button
              onClick={() => setShowExercisePicker(true)}
              className="flex-1 flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold py-2.5 rounded-xl transition-colors"
            >
              <Plus size={18} /> {t('training.sessionEditor.addExercise')}
            </button>
            {templates.length > 0 && (
              <button
                onClick={() => setShowTemplatePicker(true)}
                className="flex items-center gap-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 px-4 py-2.5 rounded-xl text-sm transition-colors"
              >
                <ClipboardList size={16} /> {t('training.sessionEditor.addTemplate')}
              </button>
            )}
          </div>

          <CardioSection
            cardio={session.cardio ?? []}
            onChange={(next: CardioEntry[]) => updateSession(s => ({ ...s, cardio: next }))}
          />

          <label className="block">
            <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1.5">
              <FileText size={13} /> {t('training.sessionEditor.sessionNotesLabel')}
            </div>
            <textarea
              value={session.notes ?? ''}
              onChange={e => updateSession(s => ({ ...s, notes: e.target.value }))}
              placeholder={t('training.sessionEditor.sessionNotesPlaceholder')}
              rows={2}
              className="w-full bg-slate-800 border border-slate-700/60 rounded-xl px-3 py-2 text-sm placeholder:text-slate-600 resize-none outline-none focus:border-slate-500"
            />
          </label>

          <button
            onClick={() => setShowShareModal(true)}
            className="w-full flex items-center justify-center gap-2 border border-dashed border-slate-600 hover:border-slate-400 text-slate-500 hover:text-slate-300 py-2 rounded-xl text-sm transition-colors"
          >
            <Share2 size={14} /> {t('training.sessionEditor.shareSession')}
          </button>
        </div>
      )}

      {showExercisePicker && (
        <ExercisePicker
          exercises={exercises}
          onPick={addExercise}
          onClose={() => setShowExercisePicker(false)}
        />
      )}
      {showTemplatePicker && (
        <TemplatePicker
          templates={templates}
          onPick={loadTemplate}
          onClose={() => setShowTemplatePicker(false)}
        />
      )}

      <RestTimer
        isOpen={timerSeconds !== null}
        initialSeconds={timerSeconds ?? 0}
        onClose={() => setTimerSeconds(null)}
      />

      {showPastPicker && (
        <PastSessionPicker
          sessions={pastSessions}
          exMap={exMap}
          onPick={copySessionFrom}
          onClose={() => setShowPastPicker(false)}
        />
      )}

      {showShareModal && (
        <ShareModal
          currentDate={date}
          sessions={sessions}
          exMap={exMap}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {/* Botón flotante para abrir timer manualmente */}
      <button
        onClick={() => setTimerSeconds(90)}
        className="fixed right-4 bottom-24 bg-slate-700 hover:bg-slate-600 text-slate-200 w-12 h-12 rounded-2xl shadow-lg flex items-center justify-center transition-colors"
        aria-label={t('training.sessionEditor.openTimer')}
      >
        <Timer size={20} />
      </button>
    </div>
  );
}

// ─── Componentes locales ──────────────────────────────────────────────────────

function EmptyState({ hasTemplates, hasPastSessions, onPickExercise, onPickTemplate, onCopyFromPast }: {
  hasTemplates: boolean;
  hasPastSessions: boolean;
  onPickExercise: () => void;
  onPickTemplate: () => void;
  onCopyFromPast: () => void;
}) {
  const t = useT();
  return (
    <div className="text-center py-16 space-y-4">
      <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mx-auto">
        <Plus size={32} className="text-slate-500" />
      </div>
      <div>
        <p className="font-semibold text-slate-300">{t('training.sessionEditor.emptyTitle')}</p>
        <p className="text-sm text-slate-500 mt-1">{t('training.sessionEditor.emptySubtitle')}</p>
      </div>
      <div className="flex flex-col gap-2 max-w-xs mx-auto">
        <button
          onClick={onPickExercise}
          className="flex items-center justify-center gap-2 bg-cyan-500 text-slate-900 font-semibold py-2.5 rounded-xl"
        >
          <Plus size={18} /> {t('training.sessionEditor.emptyAddExercise')}
        </button>
        {hasTemplates && (
          <button
            onClick={onPickTemplate}
            className="flex items-center justify-center gap-2 bg-slate-700 text-slate-200 py-2.5 rounded-xl"
          >
            <ClipboardList size={16} /> {t('training.sessionEditor.emptyLoadTemplate')}
          </button>
        )}
        {hasPastSessions && (
          <button
            onClick={onCopyFromPast}
            className="flex items-center justify-center gap-2 border border-dashed border-slate-600 hover:border-cyan-500 hover:text-cyan-400 text-slate-400 py-2.5 rounded-xl text-sm transition-colors"
          >
            <Copy size={16} /> {t('training.sessionEditor.emptyCopyPast')}
          </button>
        )}
      </div>
    </div>
  );
}

function BottomSheet({ title, onClose, children }: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 bg-black/60 z-40 flex items-end justify-center px-4 pb-4"
      onClick={onClose}
    >
      <div
        className="bg-slate-800 rounded-2xl p-4 w-full max-w-md max-h-[80vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-base font-semibold mb-3">{title}</h2>
        {children}
      </div>
    </div>
  );
}

function ExercisePicker({ exercises, onPick, onClose }: {
  exercises: { id: string; name: string; muscleGroup: MuscleGroup }[];
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const t = useT();
  const MUSCLE_LABEL = useMemo(() => buildMuscleLabel(t), [t]);
  const { exercises: allExercises, setExercises } = useTrainingData();
  const [query, setQuery]       = useState('');
  const [creating, setCreating] = useState(false);
  const [showBank, setShowBank] = useState(false);
  const [newName, setNewName]   = useState('');
  const [newGroup, setNewGroup] = useState<MuscleGroup>('pecho');

  function importFromBank(bankEx: BankExercise) {
    const newId = uid();
    setExercises(exs => [...exs, {
      id: newId,
      name: bankEx.name,
      muscleGroup: bankEx.muscleGroup,
      bankId: bankEx.id,
      instructions: bankEx.instructions,
      instructionsEs: bankEx.instructionsEs,
      equipment: bankEx.equipment,
      level: bankEx.level,
    }]);
    onPick(newId);
  }

  const filtered = exercises
    .filter(e => e.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  function openCreate(prefill = '') {
    setNewName(prefill);
    setNewGroup('pecho');
    setCreating(true);
  }

  function saveNew() {
    const name = newName.trim();
    if (!name) return;
    const newId = uid();
    setExercises(exs => [...exs, { id: newId, name, muscleGroup: newGroup }]);
    onPick(newId);
  }

  return (
    <BottomSheet title={t('training.sessionEditor.pickExerciseTitle')} onClose={onClose}>
      {!creating ? (
        <>
          <input
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t('training.sessionEditor.searchExercisePlaceholder')}
            className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 mb-3 text-sm outline-none"
          />
          <ul className="overflow-y-auto max-h-60 space-y-1">
            {filtered.map(ex => (
              <li key={ex.id}>
                <button
                  onClick={() => onPick(ex.id)}
                  className="w-full text-left bg-slate-900 hover:bg-slate-700 rounded-xl px-3 py-2.5 transition-colors"
                >
                  <div className="font-medium text-sm">{ex.name}</div>
                  <div className="text-xs text-slate-400">{MUSCLE_LABEL[ex.muscleGroup]}</div>
                </button>
              </li>
            ))}
            {filtered.length === 0 && (
              <li className="py-4 text-center space-y-2">
                <p className="text-slate-500 text-sm">{t('training.sessionEditor.noResultsFor', { query })}</p>
                <button
                  onClick={() => openCreate(query)}
                  className="text-cyan-400 text-sm font-medium underline underline-offset-2"
                >
                  {t('training.sessionEditor.createNamed', { query })}
                </button>
              </li>
            )}
          </ul>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => openCreate('')}
              className="flex-1 flex items-center justify-center gap-2 border border-dashed border-slate-600 hover:border-cyan-500 hover:text-cyan-400 text-slate-400 py-2.5 rounded-xl text-sm transition-colors"
            >
              <Plus size={15} /> {t('training.sessionEditor.createNew')}
            </button>
            <button
              onClick={() => setShowBank(true)}
              className="flex-1 flex items-center justify-center gap-2 border border-dashed border-slate-600 hover:border-cyan-500 hover:text-cyan-400 text-slate-400 py-2.5 rounded-xl text-sm transition-colors"
            >
              <Search size={15} /> {t('training.sessionEditor.exploreBank')}
            </button>
          </div>
          {showBank && (
            <ExerciseBankPicker
              existing={allExercises}
              onImport={importFromBank}
              onClose={() => setShowBank(false)}
            />
          )}
        </>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-slate-400">{t('training.sessionEditor.createHint')}</p>
          <input
            autoFocus
            value={newName}
            onChange={e => setNewName(e.target.value)}
            placeholder={t('training.sessionEditor.newExerciseNamePlaceholder')}
            className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-cyan-500"
          />
          <select
            value={newGroup}
            onChange={e => setNewGroup(e.target.value as MuscleGroup)}
            className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2.5 text-sm outline-none"
          >
            {MUSCLE_GROUPS.map(g => (
              <option key={g} value={g}>{MUSCLE_LABEL[g]}</option>
            ))}
          </select>
          <div className="flex gap-2 pt-1">
            <button
              onClick={() => setCreating(false)}
              className="flex-1 bg-slate-700 py-2.5 rounded-xl text-sm"
            >
              {t('common.back')}
            </button>
            <button
              disabled={!newName.trim()}
              onClick={saveNew}
              className="flex-1 flex items-center justify-center gap-2 bg-cyan-500 text-slate-900 font-semibold py-2.5 rounded-xl text-sm disabled:opacity-50"
            >
              <Check size={15} /> {t('training.sessionEditor.createAndAdd')}
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}

function TemplatePicker({ templates, onPick, onClose }: {
  templates: Template[];
  onPick: (t: Template) => void;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <BottomSheet title={t('training.sessionEditor.loadTemplateTitle')} onClose={onClose}>
      <ul className="overflow-y-auto max-h-72 space-y-1">
        {templates.map(tpl => (
          <li key={tpl.id}>
            <button
              onClick={() => onPick(tpl)}
              className="w-full text-left bg-slate-900 hover:bg-slate-700 rounded-xl px-3 py-2.5 transition-colors"
            >
              <div className="font-medium text-sm">{tpl.name}</div>
              <div className="text-xs text-slate-400">{t('training.sessionEditor.exercisesCount', { count: tpl.exercises.length })}</div>
            </button>
          </li>
        ))}
      </ul>
    </BottomSheet>
  );
}

// ─── PastSessionPicker ─────────────────────────────────────────────────────────

function PastSessionPicker({ sessions, exMap, onPick, onClose }: {
  sessions: Session[];
  exMap: Map<string, { id: string; name: string }>;
  onPick: (s: Session) => void;
  onClose: () => void;
}) {
  const t = useT();
  const [selected, setSelected] = useState<Session | null>(null);

  // ── Vista de confirmación ──────────────────────────────────────────────────
  if (selected) {
    const names = selected.exercises
      .map(e => exMap.get(e.exerciseId)?.name ?? t('training.sessionEditor.unknownExercise'))
      .slice(0, 6);

    return (
      <div
        className="fixed inset-0 bg-black/60 z-40 flex items-end justify-center px-4 pb-4"
        onClick={onClose}
      >
        <div
          className="bg-slate-800 rounded-2xl p-4 w-full max-w-md space-y-4"
          onClick={e => e.stopPropagation()}
        >
          <div>
            <p className="text-xs text-cyan-400 uppercase tracking-wide font-medium">
              {formatShortDate(selected.date, t)}
            </p>
            <h2 className="text-base font-semibold mt-0.5">
              {selected.name || t('training.sessionEditor.unnamedSession')}
            </h2>
          </div>

          <div>
            <p className="text-xs text-slate-400 mb-2">{t('training.sessionEditor.exercisesToCopy')}</p>
            <ul className="space-y-1.5">
              {names.map((n, i) => (
                <li key={i} className="text-sm text-slate-200 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                  {n}
                </li>
              ))}
              {selected.exercises.length > 6 && (
                <li className="text-xs text-slate-500 pl-3.5">
                  {t('training.sessionEditor.moreCount', { count: selected.exercises.length - 6 })}
                </li>
              )}
            </ul>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            {t('training.sessionEditor.copyDisclaimer')}
          </p>

          <div className="flex gap-2">
            <button
              onClick={() => setSelected(null)}
              className="flex-1 bg-slate-700 py-2.5 rounded-xl text-sm"
            >
              {t('common.back')}
            </button>
            <button
              onClick={() => onPick(selected)}
              className="flex-1 flex items-center justify-center gap-2 bg-cyan-500 text-slate-900 font-semibold py-2.5 rounded-xl text-sm"
            >
              <Copy size={15} /> {t('training.sessionEditor.copyRoutine')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Lista de sesiones pasadas ──────────────────────────────────────────────
  return (
    <div
      className="fixed inset-0 bg-black/60 z-40 flex items-end justify-center px-4 pb-4"
      onClick={onClose}
    >
      <div
        className="bg-slate-800 rounded-2xl p-4 w-full max-w-md space-y-3"
        onClick={e => e.stopPropagation()}
      >
        <div>
          <h2 className="text-base font-semibold">{t('training.sessionEditor.pastPickerTitle')}</h2>
          <p className="text-xs text-slate-400 mt-0.5">{t('training.sessionEditor.pastPickerSubtitle')}</p>
        </div>

        <ul className="overflow-y-auto max-h-72 space-y-1.5">
          {sessions.map(s => {
            const preview = s.exercises
              .slice(0, 3)
              .map(e => exMap.get(e.exerciseId)?.name ?? '...')
              .join(' · ');
            const extra = s.exercises.length - 3;
            return (
              <li key={s.id}>
                <button
                  onClick={() => setSelected(s)}
                  className="w-full text-left bg-slate-900 hover:bg-slate-700 rounded-xl px-3 py-2.5 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="text-xs text-cyan-400 font-medium">{formatShortDate(s.date, t)}</span>
                    {s.name && (
                      <span className="text-xs text-slate-400 truncate max-w-[120px]">{s.name}</span>
                    )}
                  </div>
                  <p className="text-sm text-slate-200 truncate">
                    {preview}{extra > 0 ? ` +${extra}` : ''}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>

        <button onClick={onClose} className="w-full bg-slate-700 py-2.5 rounded-xl text-sm">
          {t('common.cancel')}
        </button>
      </div>
    </div>
  );
}

// ─── ShareModal ────────────────────────────────────────────────────────────────

type ShareMode = 'day' | 'week' | 'pick';

function ShareModal({ currentDate, sessions, exMap, onClose }: {
  currentDate: string;
  sessions: Session[];
  exMap: Map<string, { id: string; name: string }>;
  onClose: () => void;
}) {
  const t = useT();
  const [mode, setMode]         = useState<ShareMode>('day');
  const [picked, setPicked]     = useState<Set<string>>(new Set());
  const [copied, setCopied]     = useState(false);

  // Todas las sesiones con ejercicios, ordenadas desc
  const allWithEx = useMemo(
    () => sessions.filter(s => s.exercises.length > 0).sort((a, b) => b.date.localeCompare(a.date)),
    [sessions],
  );

  // Sesiones de la semana actual (lun→dom) con ejercicios
  const weekSessions = useMemo(() => {
    const mon = startOfWeek(currentDate);
    const sun = addDays(mon, 6);
    return allWithEx.filter(s => s.date >= mon && s.date <= sun).sort((a, b) => a.date.localeCompare(b.date));
  }, [allWithEx, currentDate]);

  // Sesión del día actual
  const daySession = useMemo(
    () => sessions.find(s => s.date === currentDate && s.exercises.length > 0),
    [sessions, currentDate],
  );

  // Texto a compartir según modo
  const text = useMemo(() => {
    // exMap real para el formateador
    const fullMap = exMap as Map<string, { id: string; name: string }>;
    let selected: Session[] = [];
    if (mode === 'day')  selected = daySession ? [daySession] : [];
    if (mode === 'week') selected = weekSessions;
    if (mode === 'pick') selected = allWithEx.filter(s => picked.has(s.id)).sort((a, b) => a.date.localeCompare(b.date));
    return formatSessionsText(selected, fullMap as never, t);
  }, [mode, daySession, weekSessions, allWithEx, picked, exMap, t]);

  function togglePick(id: string) {
    setPicked(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function handleShare() {
    if (!text) return;
    if (navigator.share) {
      try { await navigator.share({ text }); } catch { /* cancelado */ }
    } else {
      handleCopy();
    }
  }

  async function handleCopy() {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const tabs: { id: ShareMode; label: string }[] = [
    { id: 'day',  label: t('training.share.tabDay')  },
    { id: 'week', label: t('training.share.tabWeek') },
    { id: 'pick', label: t('training.share.tabPick') },
  ];

  return (
    <div
      className="fixed inset-0 bg-black/60 z-40 flex items-end justify-center px-4 pb-4"
      onClick={onClose}
    >
      <div
        className="bg-slate-800 rounded-2xl p-4 w-full max-w-md space-y-3"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Share2 size={16} className="text-cyan-400" /> {t('training.share.title')}
          </h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300 p-1" aria-label={t('common.close')}><X size={16} /></button>
        </div>

        {/* Tabs */}
        <div className="flex bg-slate-900 rounded-xl p-1 gap-1">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setMode(tab.id)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                mode === tab.id
                  ? 'bg-cyan-500 text-slate-900'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Selector de días (modo pick) */}
        {mode === 'pick' && (
          <ul className="overflow-y-auto max-h-36 space-y-1">
            {allWithEx.map(s => (
              <li key={s.id}>
                <button
                  onClick={() => togglePick(s.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-3 transition-colors ${
                    picked.has(s.id) ? 'bg-cyan-500/20 border border-cyan-500/40' : 'bg-slate-900 hover:bg-slate-700'
                  }`}
                >
                  <span className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                    picked.has(s.id) ? 'bg-cyan-500 border-cyan-500' : 'border-slate-600'
                  }`}>
                    {picked.has(s.id) && <Check size={10} className="text-slate-900" strokeWidth={3} />}
                  </span>
                  <span className="text-xs text-cyan-400 font-medium">{formatShortDate(s.date, t)}</span>
                  {s.name && <span className="text-xs text-slate-400 truncate">{s.name}</span>}
                </button>
              </li>
            ))}
            {allWithEx.length === 0 && (
              <li className="text-center text-slate-500 text-xs py-4">{t('training.sessionEditor.noSessionsRegistered')}</li>
            )}
          </ul>
        )}

        {/* Vista previa del texto */}
        {text ? (
          <pre className="bg-slate-900 rounded-xl px-3 py-2.5 text-xs text-slate-300 font-mono whitespace-pre-wrap overflow-y-auto max-h-48 leading-relaxed">
            {text}
          </pre>
        ) : (
          <div className="bg-slate-900 rounded-xl px-3 py-6 text-center text-slate-500 text-xs">
            {mode === 'day'  && t('training.share.noneToday')}
            {mode === 'week' && t('training.share.noneWeek')}
            {mode === 'pick' && t('training.share.pickAtLeastOne')}
          </div>
        )}

        {/* Botones */}
        <div className="flex gap-2">
          <button
            disabled={!text}
            onClick={handleCopy}
            className="flex-1 flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-40 py-2.5 rounded-xl text-sm transition-colors"
          >
            {copied
              ? <><CheckCheck size={15} className="text-green-400" /> {t('training.share.copied')}</>
              : <><Copy size={15} /> {t('training.share.copy')}</>
            }
          </button>
          <button
            disabled={!text}
            onClick={handleShare}
            className="flex-1 flex items-center justify-center gap-2 bg-cyan-500 text-slate-900 font-semibold disabled:opacity-40 py-2.5 rounded-xl text-sm transition-colors"
          >
            <Share2 size={15} /> {t('training.share.shareBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
