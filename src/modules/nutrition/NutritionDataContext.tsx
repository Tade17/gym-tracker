import { createContext, useContext, useMemo, useEffect, type ReactNode } from 'react';
import type { Food, DayLog, Recipe, Meal, FoodEntry, RecipeIngredient } from '../../types';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { STORAGE_KEYS } from '../../lib/storage';
import { SEED_FOODS, DEFAULT_GOALS, BASE_RECIPE_SPECS } from './constants';
import { resolveRecipeSpecs } from './utils/recipeSeeder';

type Goals = typeof DEFAULT_GOALS;

interface NutritionData {
  foods:       Food[];
  dayLogs:     DayLog[];
  goals:       Goals;
  recipes:     Recipe[];
  setFoods:    React.Dispatch<React.SetStateAction<Food[]>>;
  setDayLogs:  React.Dispatch<React.SetStateAction<DayLog[]>>;
  setGoals:    React.Dispatch<React.SetStateAction<Goals>>;
  setRecipes:  React.Dispatch<React.SetStateAction<Recipe[]>>;
}

const Ctx = createContext<NutritionData | null>(null);

// Detecta si un alimento es del formato viejo (tenía kcalPer100g pero no gramsPerUnit).
function isOldFoodFormat(food: Food): boolean {
  return (food as unknown as Record<string, unknown>)['gramsPerUnit'] === undefined;
}

// Convierte un alimento viejo al formato nuevo sin tocar id/nombre/macros:
// en el formato viejo las cantidades siempre eran en gramos, así que
// unit='gramos' + gramsPerUnit=1 preserva exactamente el mismo comportamiento.
function migrateFood(food: Food): Food {
  if (!isOldFoodFormat(food)) return food;
  return { ...food, unit: 'gramos', gramsPerUnit: 1 };
}

// Convierte entradas viejas (`grams`) a las nuevas (`qty`) sin perder cantidades.
function migrateEntries<T extends { qty: number }>(entries: T[]): T[] {
  return entries.map(e => {
    if ((e as unknown as Record<string, unknown>)['qty'] !== undefined) return e;
    const old = e as unknown as Record<string, unknown>;
    const { grams, ...rest } = old;
    return { ...rest, qty: grams as number } as unknown as T;
  });
}

export function NutritionDataProvider({ children }: { children: ReactNode }) {
  const [foods,   setFoods]   = useLocalStorage<Food[]>(STORAGE_KEYS.foods,   SEED_FOODS);
  const [dayLogs, setDayLogs] = useLocalStorage<DayLog[]>(STORAGE_KEYS.dayLogs, []);
  const [goals,   setGoals]   = useLocalStorage<Goals>('nutrition:goals',      DEFAULT_GOALS);
  const [recipes, setRecipes] = useLocalStorage<Recipe[]>(STORAGE_KEYS.recipes, []);

  useEffect(() => {
    // ── Migración automática ────────────────────────────────────────────────
    // Si hay alimentos del formato viejo (sin gramsPerUnit), los convertimos
    // in-place (mismo id, mismos macros) en vez de reemplazar todo por el seed:
    // así no se pierden alimentos ni recetas propias del usuario, y las entradas
    // ya registradas en el historial siguen resolviendo al mismo foodId.
    if (foods.some(isOldFoodFormat)) {
      setFoods(fs => fs.map(migrateFood));
      setRecipes(rs => rs.map(r => ({ ...r, ingredients: migrateEntries<RecipeIngredient>(r.ingredients) })));
      setDayLogs(logs => logs.map(l => ({
        ...l,
        meals: l.meals.map((m: Meal) => ({ ...m, entries: migrateEntries<FoodEntry>(m.entries) })),
      })));
      return;
    }

    // ── Primer arranque (localStorage vacío) ────────────────────────────────
    if (foods.length === 0) {
      setFoods(SEED_FOODS);
      const { recipes: baseRecipes } = resolveRecipeSpecs(BASE_RECIPE_SPECS, SEED_FOODS);
      setRecipes(baseRecipes);
      return;
    }
    if (recipes.length === 0) {
      const { recipes: baseRecipes } = resolveRecipeSpecs(BASE_RECIPE_SPECS, foods);
      setRecipes(baseRecipes);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo<NutritionData>(
    () => ({ foods, dayLogs, goals, recipes, setFoods, setDayLogs, setGoals, setRecipes }),
    [foods, dayLogs, goals, recipes, setFoods, setDayLogs, setGoals, setRecipes],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useNutritionData(): NutritionData {
  const v = useContext(Ctx);
  if (!v) throw new Error('useNutritionData debe usarse dentro de <NutritionDataProvider>');
  return v;
}
