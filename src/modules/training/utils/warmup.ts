import { roundTo2_5 } from '../constants';

export interface WarmupStep {
  weight: number;
  reps: number;
}

// Rampa estándar de calentamiento antes del Top Set: 40%→60%→80% del peso
// objetivo, con reps decrecientes a medida que sube la intensidad.
const WARMUP_RAMP = [
  { pct: 0.4, reps: 8 },
  { pct: 0.6, reps: 5 },
  { pct: 0.8, reps: 3 },
];

export function computeWarmupSteps(topWeight: number): WarmupStep[] {
  if (topWeight <= 0) return [];
  return WARMUP_RAMP.map(({ pct, reps }) => ({
    weight: roundTo2_5(topWeight * pct),
    reps,
  }));
}
