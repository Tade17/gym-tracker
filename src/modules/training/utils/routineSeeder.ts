import type { Exercise, Template, TemplateExercise } from '../../../types';
import { uid } from '../../../lib/id';
import type { PredefinedRoutineDay } from '../constants/predefinedRoutines';

// Convierte un día de rutina predefinida en una Template real, resolviendo
// cada nombre de ejercicio al id que tenga en la biblioteca actual del usuario.
// Si el usuario borró o renombró un ejercicio base, ese ejercicio se omite
// (se informa en `missing`) en vez de romper la creación de la plantilla.
export function resolvePredefinedDay(
  day: PredefinedRoutineDay,
  exercises: Exercise[],
): { template: Template; missing: string[] } {
  const idByName = new Map(exercises.map(e => [e.name, e.id]));
  const missing: string[] = [];

  const templateExercises: TemplateExercise[] = [];
  for (const spec of day.exercises) {
    const exerciseId = idByName.get(spec.exerciseName);
    if (!exerciseId) {
      missing.push(spec.exerciseName);
      continue;
    }
    templateExercises.push({
      exerciseId,
      plannedSets: spec.sets.map(set => ({ type: set.type, targetReps: set.targetReps })),
    });
  }

  return {
    template: { id: uid(), name: day.name, exercises: templateExercises },
    missing,
  };
}
