// Estimación de 1RM (repetición máxima) con la fórmula de Epley — la más
// usada y razonablemente precisa hasta ~10 reps, que es el rango típico
// del Top Set (RIR 0-1) que ya registra la app.
export function estimate1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}
