import type { SetType, MuscleGroup } from '../../types';
import type { T } from '../../i18n/I18nContext';

export interface SetTypeMeta {
  label: string;
  short: string;
  description: string;   // explicación para el usuario nuevo
  rirTarget: string;
  color: string;
  countsAsEffective: boolean;
  defaultRestSec: number;
}

// Datos no traducibles (short/color/countsAsEffective/defaultRestSec). El texto
// (label/description/rirTarget) sale de los diccionarios de i18n vía buildSetTypeMeta().
interface SetTypeMetaBase {
  short: string;
  color: string;
  countsAsEffective: boolean;
  defaultRestSec: number;
}

export const SET_TYPE_META_BASE: Record<SetType, SetTypeMetaBase> = {
  warmup: {
    short: 'W',
    color: 'bg-slate-600 text-slate-200',
    countsAsEffective: false,
    defaultRestSec: 75,
  },
  topset: {
    short: 'TS',
    color: 'bg-red-500 text-white',
    countsAsEffective: true,
    defaultRestSec: 210,
  },
  backoff: {
    short: 'BO',
    color: 'bg-orange-500 text-white',
    countsAsEffective: true,
    defaultRestSec: 165,
  },
  backoff2: {
    short: 'BO2',
    color: 'bg-amber-500 text-slate-900',
    countsAsEffective: true,
    defaultRestSec: 120,
  },
  normal: {
    short: '3×',
    color: 'bg-cyan-500 text-slate-900',
    countsAsEffective: true,
    defaultRestSec: 90,
  },
  pump: {
    short: 'P',
    color: 'bg-fuchsia-500 text-white',
    countsAsEffective: true,
    defaultRestSec: 60,
  },
};

// Construye el Record<SetType, SetTypeMeta> completo, combinando los datos no traducibles
// de SET_TYPE_META_BASE con el copy traducido (label/description/rirTarget) via t().
export function buildSetTypeMeta(t: T): Record<SetType, SetTypeMeta> {
  const result = {} as Record<SetType, SetTypeMeta>;
  (Object.keys(SET_TYPE_META_BASE) as SetType[]).forEach(type => {
    result[type] = {
      ...SET_TYPE_META_BASE[type],
      label: t(`training.setTypeMeta.${type}.label`),
      description: t(`training.setTypeMeta.${type}.description`),
      rirTarget: t(`training.setTypeMeta.${type}.rirTarget`),
    };
  });
  return result;
}

export const SET_TYPES_ORDERED: SetType[] = [
  'warmup', 'topset', 'backoff', 'backoff2', 'normal', 'pump',
];

// Redondea al múltiplo de 2.5 más cercano (incremento estándar de discos).
// Ej: 84 → 82.5, 86 → 85, 80.1 → 80
export function roundTo2_5(kg: number): number {
  return Math.round(kg / 2.5) * 2.5;
}

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'pecho', 'espalda', 'hombros', 'cuadriceps', 'isquios', 'gluteos',
  'biceps', 'triceps', 'pantorrillas', 'core', 'antebrazo', 'otro',
];

// Construye el Record<MuscleGroup, string> traducido.
export function buildMuscleLabel(t: T): Record<MuscleGroup, string> {
  const result = {} as Record<MuscleGroup, string>;
  MUSCLE_GROUPS.forEach(g => {
    result[g] = t(`training.muscleLabel.${g}`);
  });
  return result;
}

export interface TimerPreset {
  label: string;
  seconds: number;
}

const TIMER_PRESET_IDS = ['rampUp', 'postTS', 'postBO', 'postBO2', 'isolation'] as const;
const TIMER_PRESET_SECONDS: Record<(typeof TIMER_PRESET_IDS)[number], number> = {
  rampUp: 75,
  postTS: 210,
  postBO: 165,
  postBO2: 120,
  isolation: 90,
};

// Construye la lista de presets del temporizador con el label traducido.
export function buildTimerPresets(t: T): TimerPreset[] {
  return TIMER_PRESET_IDS.map(id => ({
    label: t(`training.timerPresets.${id}`),
    seconds: TIMER_PRESET_SECONDS[id],
  }));
}

export const CARDIO_TYPES = [
  'Cinta de correr',
  'Bicicleta estática',
  'Elíptica',
  'Remo (máquina)',
  'Stepper',
  'Saltar a la comba',
  'Natación',
  'Correr al aire libre',
  'Bici al aire libre',
  'HIIT',
  'Otro',
] as const;
