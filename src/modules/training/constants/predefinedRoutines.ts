import type { SetType } from '../../../types';

// Rutinas completas predefinidas por nivel. Los nombres de ejercicio deben
// coincidir exactamente con los de BASE_EXERCISES (TrainingDataContext.tsx)
// para que routineSeeder.ts los resuelva a IDs reales — si el usuario borró
// o renombró alguno, ese ejercicio simplemente se omite al crear la plantilla.

export type RoutineLevel = 'beginner' | 'intermediate' | 'advanced';

export interface PredefinedSetSpec {
  type: SetType;
  targetReps: number;
}

export interface PredefinedExerciseSpec {
  exerciseName: string;
  sets: PredefinedSetSpec[];
}

export interface PredefinedRoutineDay {
  id: string;
  name: string;
  exercises: PredefinedExerciseSpec[];
}

export interface PredefinedRoutine {
  level: RoutineLevel;
  name: string;
  description: string;
  days: PredefinedRoutineDay[];
}

const s = (type: SetType, targetReps: number): PredefinedSetSpec => ({ type, targetReps });

export const PREDEFINED_ROUTINES: PredefinedRoutine[] = [
  {
    level: 'beginner',
    name: 'Full Body — 3 días',
    description: 'Cuerpo completo cada sesión, pocos ejercicios, técnica y progresión simple. Ideal para los primeros meses.',
    days: [
      {
        id: 'beginner-a',
        name: 'Día 1 — Full Body A',
        exercises: [
          { exerciseName: 'Sentadilla con barra', sets: [s('topset', 10), s('backoff', 12)] },
          { exerciseName: 'Press banca con barra', sets: [s('topset', 10), s('backoff', 12)] },
          { exerciseName: 'Remo con barra', sets: [s('topset', 10), s('backoff', 12)] },
          { exerciseName: 'Press militar con barra', sets: [s('topset', 10), s('backoff', 12)] },
          { exerciseName: 'Curl bíceps con mancuernas', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Elevación de piernas en barra', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
        ],
      },
      {
        id: 'beginner-b',
        name: 'Día 2 — Full Body B',
        exercises: [
          { exerciseName: 'Peso muerto convencional', sets: [s('topset', 8), s('backoff', 10)] },
          { exerciseName: 'Press inclinado con mancuernas', sets: [s('topset', 10), s('backoff', 12)] },
          { exerciseName: 'Jalón al pecho en polea', sets: [s('topset', 10), s('backoff', 12)] },
          { exerciseName: 'Elevaciones laterales', sets: [s('normal', 15), s('normal', 15), s('normal', 15)] },
          { exerciseName: 'Extensión tríceps en polea alta', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Curl femoral tumbado', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
        ],
      },
      {
        id: 'beginner-c',
        name: 'Día 3 — Full Body C',
        exercises: [
          { exerciseName: 'Sentadilla goblet', sets: [s('topset', 12), s('backoff', 12)] },
          { exerciseName: 'Press banca con mancuernas', sets: [s('topset', 10), s('backoff', 12)] },
          { exerciseName: 'Remo con mancuerna', sets: [s('topset', 10), s('backoff', 12)] },
          { exerciseName: 'Hip thrust con barra', sets: [s('topset', 10), s('backoff', 12)] },
          { exerciseName: 'Curl martillo', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Crunch en polea', sets: [s('normal', 15), s('normal', 15), s('normal', 15)] },
        ],
      },
    ],
  },
  {
    level: 'intermediate',
    name: 'Upper / Lower — 4 días',
    description: 'Torso y pierna alternados, con estructura completa de Top Set / Back-off / Back-off 2 en los básicos.',
    days: [
      {
        id: 'intermediate-upper-a',
        name: 'Día 1 — Torso A',
        exercises: [
          { exerciseName: 'Press banca con barra', sets: [s('topset', 8), s('backoff', 10), s('backoff2', 12)] },
          { exerciseName: 'Remo con barra', sets: [s('topset', 8), s('backoff', 10), s('backoff2', 12)] },
          { exerciseName: 'Press militar con barra', sets: [s('topset', 8), s('backoff', 10), s('backoff2', 12)] },
          { exerciseName: 'Jalón al pecho en polea', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Curl bíceps con barra', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Extensión tríceps en polea alta', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Elevaciones laterales', sets: [s('normal', 15), s('normal', 15), s('normal', 15)] },
        ],
      },
      {
        id: 'intermediate-lower-a',
        name: 'Día 2 — Pierna A',
        exercises: [
          { exerciseName: 'Sentadilla con barra', sets: [s('topset', 6), s('backoff', 8), s('backoff2', 10)] },
          { exerciseName: 'Peso muerto rumano', sets: [s('topset', 8), s('backoff', 10), s('backoff2', 12)] },
          { exerciseName: 'Prensa de piernas', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Curl femoral tumbado', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Elevación de talones de pie', sets: [s('normal', 15), s('normal', 15), s('normal', 15), s('normal', 15)] },
          { exerciseName: 'Elevación de piernas en barra', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
        ],
      },
      {
        id: 'intermediate-upper-b',
        name: 'Día 3 — Torso B',
        exercises: [
          { exerciseName: 'Press inclinado con mancuernas', sets: [s('topset', 8), s('backoff', 10), s('backoff2', 12)] },
          { exerciseName: 'Dominadas (agarre prono)', sets: [s('topset', 8), s('backoff', 10), s('backoff2', 12)] },
          { exerciseName: 'Press Arnold', sets: [s('topset', 8), s('backoff', 10), s('backoff2', 12)] },
          { exerciseName: 'Remo en polea baja sentado', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Curl martillo', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Fondos de tríceps en banco', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Pájaro (posterior)', sets: [s('normal', 15), s('normal', 15), s('normal', 15)] },
        ],
      },
      {
        id: 'intermediate-lower-b',
        name: 'Día 4 — Pierna B',
        exercises: [
          { exerciseName: 'Peso muerto convencional', sets: [s('topset', 5), s('backoff', 8), s('backoff2', 10)] },
          { exerciseName: 'Sentadilla búlgara', sets: [s('topset', 8), s('backoff', 10), s('backoff2', 12)] },
          { exerciseName: 'Hip thrust con barra', sets: [s('topset', 8), s('backoff', 10), s('backoff2', 12)] },
          { exerciseName: 'Extensión de cuádriceps', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Curl femoral sentado', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Elevación de talones sentado', sets: [s('normal', 15), s('normal', 15), s('normal', 15), s('normal', 15)] },
        ],
      },
    ],
  },
  {
    level: 'advanced',
    name: 'Push / Pull / Legs + Torso / Pierna — 5 días',
    description: 'Mayor volumen y frecuencia por grupo muscular, con series pump al final de los ejercicios de aislamiento.',
    days: [
      {
        id: 'advanced-push',
        name: 'Día 1 — Push',
        exercises: [
          { exerciseName: 'Press banca con barra', sets: [s('topset', 6), s('backoff', 8), s('backoff2', 10)] },
          { exerciseName: 'Press inclinado con mancuernas', sets: [s('topset', 8), s('backoff', 10), s('backoff2', 12)] },
          { exerciseName: 'Press militar con barra', sets: [s('topset', 6), s('backoff', 8), s('backoff2', 10)] },
          { exerciseName: 'Elevaciones laterales', sets: [s('normal', 15), s('normal', 15), s('normal', 15), s('normal', 15)] },
          { exerciseName: 'Fondos en paralelas (pecho)', sets: [s('normal', 10), s('normal', 10), s('normal', 10)] },
          { exerciseName: 'Extensión tríceps en polea alta', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Pushdown con cuerda', sets: [s('pump', 20)] },
        ],
      },
      {
        id: 'advanced-pull',
        name: 'Día 2 — Pull',
        exercises: [
          { exerciseName: 'Peso muerto convencional', sets: [s('topset', 5), s('backoff', 8), s('backoff2', 10)] },
          { exerciseName: 'Dominadas (agarre prono)', sets: [s('topset', 8), s('backoff', 10), s('backoff2', 12)] },
          { exerciseName: 'Remo con barra', sets: [s('topset', 8), s('backoff', 10), s('backoff2', 12)] },
          { exerciseName: 'Remo Pendlay', sets: [s('normal', 10), s('normal', 10), s('normal', 10)] },
          { exerciseName: 'Face pull en polea', sets: [s('normal', 15), s('normal', 15), s('normal', 15)] },
          { exerciseName: 'Curl bíceps con barra', sets: [s('normal', 10), s('normal', 10), s('normal', 10)] },
          { exerciseName: 'Curl araña', sets: [s('pump', 20)] },
        ],
      },
      {
        id: 'advanced-legs',
        name: 'Día 3 — Legs',
        exercises: [
          { exerciseName: 'Sentadilla con barra', sets: [s('topset', 5), s('backoff', 8), s('backoff2', 10)] },
          { exerciseName: 'Peso muerto rumano', sets: [s('topset', 8), s('backoff', 10), s('backoff2', 12)] },
          { exerciseName: 'Prensa de piernas', sets: [s('normal', 12), s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Sentadilla búlgara', sets: [s('normal', 10), s('normal', 10), s('normal', 10)] },
          { exerciseName: 'Extensión de cuádriceps', sets: [s('normal', 15), s('normal', 15), s('normal', 15)] },
          { exerciseName: 'Curl femoral tumbado', sets: [s('normal', 15), s('normal', 15), s('normal', 15)] },
          { exerciseName: 'Elevación de talones de pie', sets: [s('pump', 20)] },
        ],
      },
      {
        id: 'advanced-upper',
        name: 'Día 4 — Torso (accesorio)',
        exercises: [
          { exerciseName: 'Press banca con mancuernas', sets: [s('topset', 8), s('backoff', 10), s('backoff2', 12)] },
          { exerciseName: 'Jalón al pecho en polea', sets: [s('topset', 8), s('backoff', 10), s('backoff2', 12)] },
          { exerciseName: 'Press Arnold', sets: [s('normal', 10), s('normal', 10), s('normal', 10)] },
          { exerciseName: 'Remo en polea baja sentado', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Curl martillo', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Extensión tríceps sobre cabeza', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Pájaro (posterior)', sets: [s('pump', 20)] },
        ],
      },
      {
        id: 'advanced-lower',
        name: 'Día 5 — Pierna (glúteo/accesorio)',
        exercises: [
          { exerciseName: 'Hip thrust con barra', sets: [s('topset', 8), s('backoff', 10), s('backoff2', 12)] },
          { exerciseName: 'Zancada con mancuernas', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Patada de glúteo en polea', sets: [s('normal', 15), s('normal', 15), s('normal', 15)] },
          { exerciseName: 'Abducción en máquina', sets: [s('normal', 15), s('normal', 15), s('normal', 15)] },
          { exerciseName: 'Curl femoral sentado', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
          { exerciseName: 'Elevación de talones sentado', sets: [s('pump', 20)] },
          { exerciseName: 'Rueda abdominal (ab wheel)', sets: [s('normal', 12), s('normal', 12), s('normal', 12)] },
        ],
      },
    ],
  },
];
