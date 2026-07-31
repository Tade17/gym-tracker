import type { ActivityLevel, MacroGoal, NutritionGoal, Sex } from '../../../types';

// Multiplicadores estándar de actividad sobre el BMR (Harris-Benedict/Mifflin).
const ACTIVITY_MULTIPLIER: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  veryActive: 1.9,
};

// Ajuste sobre el mantenimiento (TDEE) según el objetivo del usuario.
// -20% es un déficit sostenible sin sacrificar demasiado rendimiento;
// +12% es un superávit conservador para minimizar ganancia de grasa.
const GOAL_ADJUSTMENT: Record<NutritionGoal, number> = {
  cut: -0.20,
  maintain: 0,
  bulk: 0.12,
};

export interface GoalCalculatorInput {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: Sex;
  activityLevel: ActivityLevel;
  nutritionGoal: NutritionGoal;
}

// Fórmula de Mifflin-St Jeor — la más precisa entre las ecuaciones clásicas
// de gasto basal para población general (sin necesidad de % de grasa corporal).
export function calcBMR(input: Pick<GoalCalculatorInput, 'weightKg' | 'heightCm' | 'age' | 'sex'>): number {
  const base = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age;
  return input.sex === 'male' ? base + 5 : base - 161;
}

export function calcTDEE(input: GoalCalculatorInput): number {
  return calcBMR(input) * ACTIVITY_MULTIPLIER[input.activityLevel];
}

export interface CalculatedGoals {
  bmr: number;
  tdee: number;
  trainingDay: MacroGoal;
  restDay: MacroGoal;
}

// Reparto de macros: proteína fija por kg de peso corporal (más alta en
// déficit para preservar masa muscular), grasa fija por kg (mínimo hormonal
// razonable), y los carbohidratos absorben el resto de las calorías del día.
// El día de entreno se calcula un 10% por encima del día de descanso para
// rendir mejor en la sesión, dentro del mismo objetivo calórico general.
export function calculateNutritionGoals(input: GoalCalculatorInput): CalculatedGoals {
  const bmr = calcBMR(input);
  const tdee = calcTDEE(input);
  const restKcal = Math.round(tdee * (1 + GOAL_ADJUSTMENT[input.nutritionGoal]));
  const trainingKcal = Math.round(restKcal * 1.10);

  const proteinPerKg = input.nutritionGoal === 'cut' ? 2.2 : 1.8;
  const protein = Math.round(input.weightKg * proteinPerKg);
  const fat = Math.round(input.weightKg * 0.8);

  function macrosFor(kcal: number): MacroGoal {
    const carbsKcal = Math.max(kcal - protein * 4 - fat * 9, 0);
    return { kcal, protein, fat, carbs: Math.round(carbsKcal / 4) };
  }

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    trainingDay: macrosFor(trainingKcal),
    restDay: macrosFor(restKcal),
  };
}
