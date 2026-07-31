import type { Session, Exercise } from '../../../types';
import { SET_TYPE_META_BASE } from '../constants';
import { formatShortDate } from '../../../lib/date';
import type { T } from '../../../i18n/I18nContext';

// Formatea una sesión como texto plano legible para WhatsApp / Telegram / etc.
function formatOneSession(session: Session, exMap: Map<string, Exercise>, t: T): string {
  const title = session.name
    ? t('training.share.dayTitleNamed', { name: session.name, date: formatShortDate(session.date, t) })
    : t('training.share.dayTitleUnnamed', { date: formatShortDate(session.date, t) });

  const exerciseBlocks = session.exercises.map(entry => {
    const name = exMap.get(entry.exerciseId)?.name ?? t('training.share.deletedExercise');
    const setLines = entry.sets.map(s => {
      const label = SET_TYPE_META_BASE[s.type].short.padEnd(4);
      const weight = s.weight ? `${s.weight} kg` : '—';
      const reps   = s.reps   ? `${s.reps} ${t('training.share.repsUnit')}` : '—';
      const check  = s.done   ? ' ✓' : '';
      return `  ${label} ${weight} × ${reps}${check}`;
    });
    return [name, ...setLines].join('\n');
  });

  const cardioLines = (session.cardio ?? []).map(c => {
    const parts: string[] = [c.type];
    if (c.durationMin) parts.push(`${c.durationMin} ${t('training.share.minUnit')}`);
    if (c.notes)       parts.push(c.notes);
    return `${t('training.share.cardioPrefix')} ${parts.join(' · ')}`;
  });

  const blocks: string[] = [title];
  if (exerciseBlocks.length) blocks.push('', ...exerciseBlocks);
  if (cardioLines.length)    blocks.push('', ...cardioLines);

  return blocks.join('\n');
}

// Formatea una o varias sesiones. Si es más de una, las separa con un divisor.
export function formatSessionsText(sessions: Session[], exMap: Map<string, Exercise>, t: T): string {
  if (sessions.length === 0) return '';
  if (sessions.length === 1) return formatOneSession(sessions[0], exMap, t);

  return sessions
    .map(s => `${t('training.share.weekDivider', { date: formatShortDate(s.date, t) })}\n${formatOneSession(s, exMap, t)}`)
    .join('\n\n');
}
