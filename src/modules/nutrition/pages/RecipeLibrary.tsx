import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Copy, ChefHat, RotateCcw, Search, X, Check } from 'lucide-react';
import type { Recipe, RecipeIngredient, Food } from '../../../types';
import { useNutritionData } from '../NutritionDataContext';
import { BASE_RECIPE_SPECS } from '../constants';
import { resolveRecipeSpecs } from '../utils/recipeSeeder';
import { calcRecipeUse, fmt, displayQty } from '../utils/macros';
import { uid } from '../../../lib/id';
import { useT } from '../../../i18n/I18nContext';

export default function RecipeLibrary() {
  const t = useT();
  const { recipes, setRecipes, foods } = useNutritionData();

  const [editing,  setEditing]  = useState<Recipe | null>(null);
  const [showForm, setShowForm] = useState(false);

  const foodMap = useMemo(() => new Map(foods.map(f => [f.id, f])), [foods]);

  function handleSave(data: Omit<Recipe, 'id'>) {
    if (editing) {
      setRecipes(rs => rs.map(r => r.id === editing.id ? { ...editing, ...data } : r));
    } else {
      setRecipes(rs => [...rs, { id: uid(), ...data }]);
    }
    setShowForm(false);
    setEditing(null);
  }

  function handleDuplicate(recipe: Recipe) {
    setRecipes(rs => [...rs, { ...recipe, id: uid(), name: `${recipe.name} ${t('nutrition.recipeLibrary.copySuffix')}` }]);
  }

  function handleDelete(recipe: Recipe) {
    if (!confirm(t('nutrition.recipeLibrary.confirmDelete', { name: recipe.name }))) return;
    setRecipes(rs => rs.filter(r => r.id !== recipe.id));
  }

  function handleRestoreBase() {
    const existingNames = new Set(recipes.map(r => r.name.toLowerCase().trim()));
    const missingSpecs = BASE_RECIPE_SPECS.filter(
      s => !existingNames.has(s.name.toLowerCase().trim()),
    );
    if (missingSpecs.length === 0) {
      alert(t('nutrition.recipeLibrary.allBaseRecipesExist'));
      return;
    }
    if (!confirm(t('nutrition.recipeLibrary.confirmRestore', { count: missingSpecs.length }))) return;
    const { recipes: newRecipes } = resolveRecipeSpecs(missingSpecs, foods);
    setRecipes(rs => [...rs, ...newRecipes]);
  }

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ChefHat size={22} className="text-cyan-400" />
          <h1 className="text-2xl font-bold">{t('nutrition.recipeLibrary.title')}</h1>
          <span className="text-xs text-slate-500 bg-slate-800 rounded-full px-2 py-0.5">{recipes.length}</span>
        </div>
        <button
          onClick={() => { setEditing(null); setShowForm(true); }}
          className="flex items-center gap-1.5 bg-cyan-500 text-slate-900 font-semibold px-3 py-1.5 rounded-xl text-sm"
        >
          <Plus size={16} /> {t('nutrition.recipeLibrary.newRecipe')}
        </button>
      </header>

      <div className="bg-slate-800/60 border border-slate-700/40 rounded-xl px-3 py-2.5 text-xs text-slate-400 leading-relaxed flex items-center justify-between gap-3">
        <span>{t('nutrition.recipeLibrary.intro')}</span>
        <button onClick={handleRestoreBase} className="flex items-center gap-1 bg-slate-700 hover:bg-slate-600 text-slate-300 px-2.5 py-1.5 rounded-xl text-xs shrink-0 transition-colors">
          <RotateCcw size={13} /> {t('nutrition.recipeLibrary.restoreBase')}
        </button>
      </div>

      <ul className="space-y-2">
        {recipes.map(recipe => (
          <RecipeCard
            key={recipe.id}
            recipe={recipe}
            foodMap={foodMap}
            onEdit={() => { setEditing(recipe); setShowForm(true); }}
            onDuplicate={() => handleDuplicate(recipe)}
            onDelete={() => handleDelete(recipe)}
          />
        ))}
        {recipes.length === 0 && (
          <li className="text-center text-slate-500 py-10 text-sm">
            {t('nutrition.recipeLibrary.emptyState')}
          </li>
        )}
      </ul>

      {showForm && (
        <RecipeForm
          initial={editing}
          foods={foods}
          foodMap={foodMap}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditing(null); }}
        />
      )}
    </div>
  );
}

// ─── Tarjeta de receta ────────────────────────────────────────────────────────

function RecipeCard({ recipe, foodMap, onEdit, onDuplicate, onDelete }: {
  recipe: Recipe;
  foodMap: Map<string, Food>;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const t = useT();
  const [expanded, setExpanded] = useState(false);
  const totals = useMemo(() => calcRecipeUse(recipe, foodMap, 100), [recipe, foodMap]);

  return (
    <li className="bg-slate-800 border border-slate-700/40 rounded-xl overflow-hidden">
      <div className="flex items-center px-3 py-2.5 gap-2">
        <button onClick={() => setExpanded(e => !e)} className="flex-1 text-left min-w-0">
          <div className="font-medium text-sm truncate">{recipe.name}</div>
          <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
            <span className="text-orange-400 font-medium">{Math.round(totals.kcal)} kcal</span>
            <span>·</span><span>{fmt(totals.protein)}g P</span>
            <span>·</span><span>{fmt(totals.carbs)}g C</span>
            <span>·</span><span>{fmt(totals.fat)}g G</span>
            <span className="text-slate-600">· {t('nutrition.recipeLibrary.ingCountShort', { count: recipe.ingredients.length })}</span>
          </div>
        </button>
        <div className="flex items-center gap-0.5 shrink-0">
          <button onClick={onEdit}      className="p-1.5 text-slate-400 hover:text-cyan-400 transition-colors"><Pencil size={14} /></button>
          <button onClick={onDuplicate} className="p-1.5 text-slate-400 hover:text-slate-200 transition-colors"><Copy size={14} /></button>
          <button onClick={onDelete}    className="p-1.5 text-slate-500 hover:text-red-400 transition-colors"><Trash2 size={14} /></button>
        </div>
      </div>

      {expanded && (
        <ul className="border-t border-slate-700/40 divide-y divide-slate-700/20">
          {recipe.ingredients.map((ing, i) => {
            const food = foodMap.get(ing.foodId);
            if (!food) return null;
            const grams = ing.qty * food.gramsPerUnit;
            const kcal = Math.round(food.kcalPer100g * grams / 100);
            const qtyStr = displayQty(ing.qty, food);
            return (
              <li key={i} className="flex items-center justify-between px-3 py-1.5">
                <span className="text-sm text-slate-300">{food.name}</span>
                <span className="text-xs text-slate-500">{qtyStr} · {kcal} kcal</span>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

// ─── Formulario de receta ─────────────────────────────────────────────────────

interface FormProps {
  initial: Recipe | null;
  foods: Food[];
  foodMap: Map<string, Food>;
  onSave: (data: Omit<Recipe, 'id'>) => void;
  onCancel: () => void;
}

function RecipeForm({ initial, foods, foodMap, onSave, onCancel }: FormProps) {
  const t = useT();
  const [name,          setName]          = useState(initial?.name ?? '');
  const [ingredients,   setIngredients]   = useState<RecipeIngredient[]>(initial?.ingredients ?? []);
  const [showSearch,    setShowSearch]    = useState(false);
  const [pendingFood,   setPendingFood]   = useState<Food | null>(null);
  const [pendingQty,    setPendingQty]    = useState('');
  const [searchQuery,   setSearchQuery]   = useState('');

  const filteredFoods = useMemo(
    () => foods.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()))
               .sort((a, b) => a.name.localeCompare(b.name)),
    [foods, searchQuery],
  );

  const totals = useMemo(
    () => ingredients.reduce(
      (acc, ing) => {
        const food = foodMap.get(ing.foodId);
        if (!food) return acc;
        const grams = ing.qty * food.gramsPerUnit;
        const f = grams / 100;
        return {
          kcal:    acc.kcal    + food.kcalPer100g    * f,
          protein: acc.protein + food.proteinPer100g * f,
          carbs:   acc.carbs   + food.carbsPer100g   * f,
          fat:     acc.fat     + food.fatPer100g     * f,
        };
      },
      { kcal: 0, protein: 0, carbs: 0, fat: 0 },
    ),
    [ingredients, foodMap],
  );

  function selectFood(food: Food) {
    setPendingFood(food);
    setPendingQty(food.unit === 'gramos' ? '100' : food.unit === 'ml' ? '200' : '1');
  }

  function confirmFood() {
    if (!pendingFood) return;
    const q = parseFloat(pendingQty);
    if (!q || q <= 0) return;
    setIngredients(prev => [...prev, { foodId: pendingFood.id, qty: q }]);
    setPendingFood(null);
    setSearchQuery('');
    setShowSearch(false);
  }

  function removeIngredient(index: number) {
    setIngredients(prev => prev.filter((_, i) => i !== index));
  }

  function updateQty(index: number, qty: number) {
    setIngredients(prev => prev.map((ing, i) => i === index ? { ...ing, qty } : ing));
  }

  return (
    <div className="fixed inset-0 bg-black/70 z-40 flex items-end justify-center px-4 pb-4" onClick={onCancel}>
      <div
        className="bg-slate-800 rounded-2xl p-4 w-full max-w-md max-h-[90vh] flex flex-col gap-3 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-base font-semibold shrink-0">
          {initial ? t('nutrition.recipeLibrary.editTitle') : t('nutrition.recipeLibrary.newTitle')}
        </h2>

        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder={t('nutrition.recipeLibrary.namePlaceholder')}
          autoFocus
          className="field-input shrink-0"
        />

        {ingredients.length > 0 && (
          <div className="grid grid-cols-4 gap-1.5 shrink-0">
            {[
              { label: t('nutrition.macroTileLabels.kcal'),    value: Math.round(totals.kcal), color: 'text-orange-400' },
              { label: t('nutrition.macroTileLabels.protein'), value: fmt(totals.protein),     color: 'text-blue-400'   },
              { label: t('nutrition.macroTileLabels.carbs'),   value: fmt(totals.carbs),       color: 'text-yellow-400' },
              { label: t('nutrition.macroTileLabels.fat'),     value: fmt(totals.fat),         color: 'text-pink-400'   },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-slate-900 rounded-xl py-1.5 text-center">
                <div className={`text-sm font-bold ${color}`}>{value}</div>
                <div className="text-[10px] text-slate-500">{label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Lista de ingredientes */}
        <div className="overflow-y-auto flex-1 space-y-1.5 min-h-0">
          {ingredients.length === 0 && (
            <p className="text-slate-500 text-sm text-center py-4">{t('nutrition.recipeLibrary.noIngredientsYet')}</p>
          )}
          {ingredients.map((ing, i) => {
            const food = foodMap.get(ing.foodId);
            if (!food) return null;
            const grams2 = ing.qty * food.gramsPerUnit;
            const kcal = Math.round(food.kcalPer100g * grams2 / 100);
            return (
              <div key={i} className="flex items-center gap-2 bg-slate-900 rounded-xl px-2.5 py-2">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{food.name}</div>
                  <div className="text-xs text-slate-500">{kcal} kcal</div>
                </div>
                <input
                  type="number" inputMode="decimal"
                  value={ing.qty}
                  onChange={e => updateQty(i, parseFloat(e.target.value) || 0)}
                  className="w-16 bg-slate-800 border border-slate-700/60 rounded-lg px-2 py-1 text-sm text-center outline-none focus:border-cyan-500"
                />
                <span className="text-xs text-slate-500 min-w-[32px]">
                  {food.unit === 'gramos' ? 'g' : food.unit}
                </span>
                <button onClick={() => removeIngredient(i)} className="p-1 text-slate-600 hover:text-red-400 transition-colors">
                  <X size={13} />
                </button>
              </div>
            );
          })}
        </div>

        {/* Añadir ingrediente */}
        {!showSearch ? (
          <button
            onClick={() => setShowSearch(true)}
            className="shrink-0 flex items-center justify-center gap-2 border border-dashed border-slate-600 hover:border-cyan-500 hover:text-cyan-400 text-slate-400 py-2 rounded-xl text-sm transition-colors"
          >
            <Plus size={14} /> {t('nutrition.recipeLibrary.addIngredient')}
          </button>
        ) : !pendingFood ? (
          <div className="shrink-0 space-y-2">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                autoFocus
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={t('nutrition.recipeLibrary.searchFoodPlaceholder')}
                className="w-full bg-slate-900 border border-slate-700/60 rounded-xl pl-8 pr-3 py-2 text-sm outline-none"
              />
            </div>
            <ul className="max-h-36 overflow-y-auto space-y-0.5">
              {filteredFoods.slice(0, 20).map(food => (
                <li key={food.id}>
                  <button
                    onClick={() => selectFood(food)}
                    className="w-full text-left bg-slate-900 hover:bg-slate-700 rounded-lg px-3 py-2 text-sm transition-colors"
                  >
                    <span className="font-medium">{food.name}</span>
                    <span className="text-slate-500 ml-2 text-xs">
                      {food.kcalPer100g} kcal/100g · {food.unit === 'gramos' ? t('nutrition.recipeLibrary.enterInG') : t('nutrition.recipeLibrary.unitConversion', { unit: food.unit, grams: food.gramsPerUnit })}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <button onClick={() => { setShowSearch(false); setSearchQuery(''); }} className="w-full text-slate-500 text-xs py-1">
              {t('common.cancel')}
            </button>
          </div>
        ) : (
          <div className="shrink-0 space-y-2">
            <div className="flex items-center gap-2 bg-slate-900 rounded-xl px-3 py-2">
              <span className="flex-1 text-sm font-medium truncate">{pendingFood.name}</span>
              <input
                type="number" inputMode="decimal"
                value={pendingQty}
                onChange={e => setPendingQty(e.target.value)}
                autoFocus
                className="w-20 bg-slate-800 border border-slate-700/60 rounded-lg px-2 py-1.5 text-sm text-center outline-none focus:border-cyan-500"
              />
              <span className="text-xs text-slate-500 min-w-[32px]">
                {pendingFood.unit === 'gramos' ? 'g' : pendingFood.unit}
              </span>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setPendingFood(null)} className="flex-1 bg-slate-700 py-2 rounded-xl text-sm">{t('nutrition.recipeLibrary.backButton')}</button>
              <button
                onClick={confirmFood}
                disabled={!parseFloat(pendingQty) || parseFloat(pendingQty) <= 0}
                className="flex-1 flex items-center justify-center gap-1.5 bg-cyan-500 text-slate-900 font-semibold py-2 rounded-xl text-sm disabled:opacity-50"
              >
                <Check size={14} /> {t('common.add')}
              </button>
            </div>
          </div>
        )}

        <div className="flex gap-2 shrink-0 pt-1 border-t border-slate-700/40">
          <button onClick={onCancel} className="flex-1 bg-slate-700 py-2.5 rounded-xl text-sm">{t('common.cancel')}</button>
          <button
            disabled={!name.trim() || ingredients.length === 0}
            onClick={() => onSave({ name: name.trim(), ingredients })}
            className="flex-1 bg-cyan-500 text-slate-900 font-semibold py-2.5 rounded-xl disabled:opacity-50 text-sm"
          >
            {t('nutrition.recipeLibrary.saveRecipe')}
          </button>
        </div>
      </div>
    </div>
  );
}
