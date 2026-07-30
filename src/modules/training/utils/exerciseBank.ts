import { useEffect, useState } from 'react';
import type { MuscleGroup, Locale } from '../../../types';
import type { T } from '../../../i18n/I18nContext';

// Ejercicio del banco externo (free-exercise-db, dominio público — Unlicense).
// Fuente: https://github.com/yuhonas/free-exercise-db
export interface BankExercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment?: string;
  level?: 'beginner' | 'intermediate' | 'expert';
  instructions: string[];
  instructionsEs?: string[]; // traducción, puede faltar si no se tradujo aún
  images: string[]; // rutas relativas, ver IMAGE_BASE_URL
}

// Elige las instrucciones en el idioma activo, con fallback a inglés si falta la traducción.
export function pickInstructions(ex: BankExercise, locale: Locale): string[] {
  if (locale === 'es' && ex.instructionsEs?.length) return ex.instructionsEs;
  return ex.instructions;
}

export const IMAGE_BASE_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

// Mapa clave-original (dataset en inglés) → clave del diccionario i18n.
const EQUIPMENT_KEY_MAP: Record<string, string> = {
  'body only': 'bodyOnly',
  machine: 'machine',
  other: 'other',
  'foam roll': 'foamRoll',
  kettlebells: 'kettlebells',
  dumbbell: 'dumbbell',
  cable: 'cable',
  barbell: 'barbell',
  bands: 'bands',
  'medicine ball': 'medicineBall',
  'exercise ball': 'exerciseBall',
  'e-z curl bar': 'ezCurlBar',
};

const LEVEL_KEY_MAP: Record<string, string> = {
  beginner: 'beginner',
  intermediate: 'intermediate',
  expert: 'expert',
};

// Construye Record<string, string> traducido para equipment/level a partir de t().
// Las claves siguen siendo las originales del dataset (en inglés), solo el valor se traduce.
export function buildEquipmentLabel(t: T): Record<string, string> {
  const result: Record<string, string> = {};
  Object.entries(EQUIPMENT_KEY_MAP).forEach(([original, key]) => {
    result[original] = t(`training.exerciseBank.equipment.${key}`);
  });
  return result;
}

export function buildLevelLabel(t: T): Record<string, string> {
  const result: Record<string, string> = {};
  Object.entries(LEVEL_KEY_MAP).forEach(([original, key]) => {
    result[original] = t(`training.exerciseBank.level.${key}`);
  });
  return result;
}

let cache: Promise<BankExercise[]> | null = null;

function loadBank(): Promise<BankExercise[]> {
  cache ??= fetch('/data/exercise-bank.json').then(r => r.json());
  return cache;
}

// Carga perezosa del banco de ejercicios (~750KB), cacheado en memoria tras la primera vez
// y por el service worker para uso offline.
export function useExerciseBank() {
  const [bank, setBank] = useState<BankExercise[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadBank()
      .then(data => { if (!cancelled) setBank(data); })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, []);

  return { bank, loading: !bank && !error, error };
}
