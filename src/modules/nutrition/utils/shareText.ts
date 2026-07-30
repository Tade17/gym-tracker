import type { DayLog, Food, Recipe } from '../../../types';
import { formatShortDate } from '../../../lib/date';
import { calcDay, calcMeal, calcEntry, calcRecipeUse, fmt, displayQty } from './macros';
import { buildMealLabel } from '../constants';
import type { T } from '../../../i18n/I18nContext';

function formatOneDayText(
  log: DayLog,
  foodMap: Map<string, Food>,
  recipeMap: Map<string, Recipe>,
  t: T,
): string {
  const MEAL_LABEL = buildMealLabel(t);
  const dayType  = log.isTrainingDay ? t('nutrition.shareText.trainingDay') : t('nutrition.shareText.restDay');
  const totals   = calcDay(log, foodMap, recipeMap);
  const lines: string[] = [];

  lines.push(t('nutrition.shareText.dayHeader', { date: formatShortDate(log.date, t), dayType }));
  lines.push('');

  // ── Comidas individuales por categoría ───────────────────────────────────
  for (const meal of log.meals) {
    const ruForMeal = (log.recipeUses ?? []).filter(ru => ru.mealCategory === meal.category);
    const hasContent = meal.entries.length > 0 || ruForMeal.length > 0;
    if (!hasContent) continue;

    lines.push(`${MEAL_LABEL[meal.category].toUpperCase()}`);

    // Alimentos sueltos
    for (const entry of meal.entries) {
      const food = foodMap.get(entry.foodId);
      if (!food) continue;
      const m = calcEntry(entry, food);
      lines.push(t('nutrition.shareText.foodLine', {
        name: food.name, qty: displayQty(entry.qty, food), kcal: Math.round(m.kcal), protein: fmt(m.protein),
      }));
    }

    // Recetas de esta comida
    for (const ru of ruForMeal) {
      const recipe = recipeMap.get(ru.recipeId);
      if (!recipe) continue;
      const m = calcRecipeUse(recipe, foodMap, ru.portionPct);
      const pct = ru.portionPct !== 100 ? ` (${ru.portionPct}%)` : '';
      lines.push(t('nutrition.shareText.recipeLine', {
        name: recipe.name, pct, kcal: Math.round(m.kcal), protein: fmt(m.protein),
      }));
      for (const ing of recipe.ingredients) {
        const food = foodMap.get(ing.foodId);
        if (!food) continue;
        const scaledQty = ing.qty * ru.portionPct / 100;
        lines.push(t('nutrition.shareText.ingredientLine', {
          name: food.name, qty: displayQty(parseFloat(scaledQty.toFixed(1)), food),
        }));
      }
    }

    // Total de la comida
    const mealTotals = calcMeal(meal, foodMap);
    const mealKcal   = mealTotals.kcal + ruForMeal.reduce((acc, ru) => {
      const r = recipeMap.get(ru.recipeId);
      return r ? acc + calcRecipeUse(r, foodMap, ru.portionPct).kcal : acc;
    }, 0);
    lines.push(t('nutrition.shareText.mealTotal', { kcal: Math.round(mealKcal) }));
    lines.push('');
  }

  // ── Total día ────────────────────────────────────────────────────────────
  lines.push(t('nutrition.shareText.separator'));
  lines.push(
    t('nutrition.shareText.dayTotal', {
      kcal: Math.round(totals.kcal), protein: fmt(totals.protein), carbs: fmt(totals.carbs), fat: fmt(totals.fat),
    }),
  );

  return lines.join('\n');
}

export function formatNutritionText(
  logs: DayLog[],
  foodMap: Map<string, Food>,
  recipeMap: Map<string, Recipe>,
  t: T,
): string {
  if (logs.length === 0) return '';
  if (logs.length === 1) return formatOneDayText(logs[0], foodMap, recipeMap, t);
  return logs
    .map(l => formatOneDayText(l, foodMap, recipeMap, t))
    .join(`\n\n${t('nutrition.shareText.multiDaySeparator')}\n\n`);
}
