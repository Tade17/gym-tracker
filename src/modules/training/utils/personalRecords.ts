import type { Session, SetType } from '../../../types';
import type { SetTypeMeta } from '../constants';
import { estimate1RM } from './oneRepMax';

export interface ExercisePR {
  exerciseId: string;
  maxWeight?: { weight: number; reps: number; date: string };
  best1RM?: { value: number; date: string };
  maxVolume?: { volume: number; weight: number; reps: number; date: string };
}

// Recorre todas las sesiones y arma, por ejercicio, sus tres marcas personales:
// - maxWeight: el Top Set más pesado registrado.
// - best1RM: la mejor 1RM estimada (Epley) a partir de los Top Sets.
// - maxVolume: la serie individual (de cualquier tipo efectivo) con más volumen (peso × reps).
export function buildPersonalRecords(
  sessions: Session[],
  setTypeMeta: Record<SetType, SetTypeMeta>,
): Map<string, ExercisePR> {
  const map = new Map<string, ExercisePR>();
  const sorted = [...sessions].sort((a, b) => a.date.localeCompare(b.date));

  for (const s of sorted) {
    for (const entry of s.exercises) {
      let pr = map.get(entry.exerciseId);
      if (!pr) {
        pr = { exerciseId: entry.exerciseId };
        map.set(entry.exerciseId, pr);
      }

      for (const set of entry.sets) {
        if (!set.done || set.weight <= 0 || set.reps <= 0) continue;
        if (!setTypeMeta[set.type].countsAsEffective) continue;

        if (set.type === 'topset') {
          if (!pr.maxWeight || set.weight > pr.maxWeight.weight) {
            pr.maxWeight = { weight: set.weight, reps: set.reps, date: s.date };
          }
          const oneRM = estimate1RM(set.weight, set.reps);
          if (!pr.best1RM || oneRM > pr.best1RM.value) {
            pr.best1RM = { value: oneRM, date: s.date };
          }
        }

        const volume = set.weight * set.reps;
        if (!pr.maxVolume || volume > pr.maxVolume.volume) {
          pr.maxVolume = { volume, weight: set.weight, reps: set.reps, date: s.date };
        }
      }
    }
  }

  return map;
}
