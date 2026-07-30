import type { Food, Recipe } from '../../../types';
import type { BaseRecipeSpec } from '../constants';
import { uid } from '../../../lib/id';

// Los foodIds en BaseRecipeSpec son IDs estables que coinciden directamente
// con los IDs de SEED_FOODS — no hay fuzzy matching, referencia directa.
export function resolveRecipeSpecs(
  specs: BaseRecipeSpec[],
  existingFoods: Food[],
): { newFoods: Food[]; recipes: Recipe[] } {
  const knownIds = new Set(existingFoods.map(f => f.id));

  const recipes: Recipe[] = specs.map(spec => ({
    id: uid(),
    name: spec.name,
    ingredients: spec.ingredients
      .filter(ing => knownIds.has(ing.foodId))
      .map(ing => ({ foodId: ing.foodId, qty: ing.qty })),
  }));

  return { newFoods: [], recipes };
}
