import type { Food, FoodEntry, Meal, DayLog, MacroTotals, Recipe } from '../../../types';

export function addTotals(a: MacroTotals, b: MacroTotals): MacroTotals {
  return {
    kcal:    a.kcal    + b.kcal,
    protein: a.protein + b.protein,
    carbs:   a.carbs   + b.carbs,
    fat:     a.fat     + b.fat,
  };
}

export const ZERO_TOTALS: MacroTotals = { kcal: 0, protein: 0, carbs: 0, fat: 0 };

// Fórmula universal:
//   totalGrams = qty × gramsPerUnit
//   macros     = totalGrams × macroPer100g / 100
//
// Ejemplos:
//   3 huevos  → 3 × 55g = 165g → 165 × 140/100 = 231 kcal
//   150g pollo → 150 × 1g = 150g → 150 × 165/100 = 247.5 kcal
//   3 cucharaditas aceite → 3 × 5g = 15g → 15 × 884/100 = 132.6 kcal
export function calcEntry(entry: FoodEntry, food: Food): MacroTotals {
  const grams = entry.qty * food.gramsPerUnit;
  const f = grams / 100;
  return {
    kcal:    Math.round(food.kcalPer100g    * f * 10) / 10,
    protein: Math.round(food.proteinPer100g * f * 10) / 10,
    carbs:   Math.round(food.carbsPer100g   * f * 10) / 10,
    fat:     Math.round(food.fatPer100g     * f * 10) / 10,
  };
}

export function calcMeal(meal: Meal, foodMap: Map<string, Food>): MacroTotals {
  return meal.entries.reduce((acc, entry) => {
    const food = foodMap.get(entry.foodId);
    if (!food) return acc;
    return addTotals(acc, calcEntry(entry, food));
  }, ZERO_TOTALS);
}

export function calcRecipeUse(
  recipe: Recipe,
  foodMap: Map<string, Food>,
  portionPct: number,
): MacroTotals {
  const factor = portionPct / 100;
  return recipe.ingredients.reduce((acc, ing) => {
    const food = foodMap.get(ing.foodId);
    if (!food) return acc;
    const m = calcEntry({ id: '', foodId: ing.foodId, qty: ing.qty * factor }, food);
    return addTotals(acc, m);
  }, ZERO_TOTALS);
}

export function calcDay(
  log: DayLog,
  foodMap: Map<string, Food>,
  recipeMap?: Map<string, Recipe>,
): MacroTotals {
  const mealsTotals = log.meals.reduce(
    (acc, meal) => addTotals(acc, calcMeal(meal, foodMap)),
    ZERO_TOTALS,
  );
  if (!recipeMap || !log.recipeUses?.length) return mealsTotals;
  return log.recipeUses.reduce((acc, ru) => {
    const recipe = recipeMap.get(ru.recipeId);
    if (!recipe) return acc;
    return addTotals(acc, calcRecipeUse(recipe, foodMap, ru.portionPct));
  }, mealsTotals);
}

export function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

// Muestra la cantidad con su unidad de forma legible.
export function displayQty(qty: number, food: Food): string {
  if (food.unit === 'gramos') return `${qty}g`;
  if (food.unit === 'ml')     return `${qty}ml`;
  return `${qty} ${food.unit}`;
}
