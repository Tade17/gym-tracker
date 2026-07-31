import { useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ChevronLeft, ChevronRight, Dumbbell, Bed,
  Plus, Trash2, Search, UtensilsCrossed, Zap,
  ChefHat, ChevronDown, ChevronUp, BookOpen, Copy, Share2, Check, CheckCheck,
  Sparkles, Sunrise, Apple, Moon, X,
} from 'lucide-react';
import type { DayLog, Meal, FoodEntry, MealCategory, RecipeUse, Food } from '../../../types';
import { useNutritionData } from '../NutritionDataContext';
import { useTrainingData } from '../../training/TrainingDataContext';
import { formatShortDate, toISODate, addDays } from '../../../lib/date';
import { uid } from '../../../lib/id';
import { calcDay, calcMeal, calcEntry, calcRecipeUse, fmt, displayQty } from '../utils/macros';
import { formatNutritionText } from '../utils/shareText';
import { startOfWeek, addDays as addD } from '../../../lib/date';
import MacroBar from '../components/MacroBar';
import { MEAL_CATEGORIES, buildMealLabel } from '../constants';
import { useT } from '../../../i18n/I18nContext';

export default function NutritionDay() {
  const t = useT();
  const { date: dateParam } = useParams<{ date: string }>();
  const navigate = useNavigate();
  const date = dateParam ?? toISODate();
  const isToday = date === toISODate();

  const { foods, setFoods, dayLogs, setDayLogs, goals, recipes } = useNutritionData();
  const { sessions } = useTrainingData();

  const hasTrainingSession = useMemo(
    () => sessions.some(s => s.date === date),
    [sessions, date],
  );

  const log = useMemo(() => dayLogs.find(l => l.date === date), [dayLogs, date]);
  const isTrainingDay = log?.isTrainingDay ?? hasTrainingSession;
  const activeGoal    = isTrainingDay ? goals.trainingDay : goals.restDay;

  const foodMap   = useMemo(() => new Map(foods.map(f => [f.id, f])),   [foods]);
  const recipeMap = useMemo(() => new Map(recipes.map(r => [r.id, r])), [recipes]);

  const totals = useMemo(
    () => log ? calcDay(log, foodMap, recipeMap) : { kcal: 0, protein: 0, carbs: 0, fat: 0 },
    [log, foodMap, recipeMap],
  );

  function updateLog(updater: (current: DayLog) => DayLog) {
    setDayLogs(prev => {
      const existing = prev.find(l => l.date === date);
      if (existing) return prev.map(l => l.date === date ? updater(l) : l);
      const fresh: DayLog = {
        id: uid(), date,
        meals: MEAL_CATEGORIES.map(c => ({ category: c, entries: [] })),
        isTrainingDay: hasTrainingSession,
      };
      return [...prev, updater(fresh)];
    });
  }

  function toggleTrainingDay() { updateLog(l => ({ ...l, isTrainingDay: !l.isTrainingDay })); }
  function setDayType(isTraining: boolean) { updateLog(l => ({ ...l, isTrainingDay: isTraining })); }

  function addEntry(category: MealCategory, foodId: string, qty: number) {
    const entry: FoodEntry = { id: uid(), foodId, qty };
    updateLog(l => ({
      ...l,
      meals: l.meals.map(m =>
        m.category === category ? { ...m, entries: [...m.entries, entry] } : m,
      ),
    }));
  }

  function removeEntry(category: MealCategory, entryId: string) {
    updateLog(l => ({
      ...l,
      meals: l.meals.map(m =>
        m.category === category
          ? { ...m, entries: m.entries.filter(e => e.id !== entryId) }
          : m,
      ),
    }));
  }

  function updateEntry(category: MealCategory, entryId: string, foodId: string, qty: number) {
    updateLog(l => ({
      ...l,
      meals: l.meals.map(m =>
        m.category === category
          ? { ...m, entries: m.entries.map(e => e.id === entryId ? { ...e, foodId, qty } : e) }
          : m,
      ),
    }));
  }

  // Frecuencia de uso de cada alimento en todo el historial — permite mostrar
  // "frecuentes" primero en el buscador sin guardar ninguna lista aparte.
  const foodFrequency = useMemo(() => {
    const freq = new Map<string, number>();
    for (const l of dayLogs) {
      for (const m of l.meals) {
        for (const e of m.entries) {
          freq.set(e.foodId, (freq.get(e.foodId) ?? 0) + 1);
        }
      }
    }
    return freq;
  }, [dayLogs]);

  function addRecipeUse(category: MealCategory, recipeId: string, portionPct: number) {
    const use: RecipeUse = { id: uid(), recipeId, mealCategory: category, portionPct };
    updateLog(l => ({ ...l, recipeUses: [...(l.recipeUses ?? []), use] }));
  }

  function removeRecipeUse(useId: string) {
    updateLog(l => ({ ...l, recipeUses: (l.recipeUses ?? []).filter(u => u.id !== useId) }));
  }

  const [pickerCategory,       setPickerCategory]       = useState<MealCategory | null>(null);
  const [editingEntry,         setEditingEntry]         = useState<{ category: MealCategory; entry: FoodEntry } | null>(null);
  const [quickAddCategory,     setQuickAddCategory]     = useState<MealCategory | null>(null);
  const [editingQuickAdd,      setEditingQuickAdd]      = useState<{ category: MealCategory; entry: FoodEntry; food: Food } | null>(null);
  const [recipePickerCategory, setRecipePickerCategory] = useState<MealCategory | null>(null);
  const [showPastDayPicker,    setShowPastDayPicker]    = useState(false);
  const [showShareModal,       setShowShareModal]       = useState(false);

  // Al tocar una entrada ya registrada: si vino de "Cargar macros manuales"
  // abrimos ese mismo modal con sus valores, si es un alimento normal abrimos
  // el buscador de siempre en modo edición.
  function handleEditEntry(category: MealCategory, entry: FoodEntry) {
    const food = foodMap.get(entry.foodId);
    if (food?.quickAdd) {
      setEditingQuickAdd({ category, entry, food });
    } else {
      setEditingEntry({ category, entry });
    }
  }

  interface QuickMacros { kcal: number; protein: number; carbs: number; fat: number }

  function confirmQuickAdd(category: MealCategory, name: string, macros: QuickMacros) {
    const food: Food = {
      id: uid(),
      name: name.trim() || t('nutrition.nutritionDay.quickAddDefaultName'),
      unit: 'porción', gramsPerUnit: 100,
      kcalPer100g: macros.kcal, proteinPer100g: macros.protein,
      carbsPer100g: macros.carbs, fatPer100g: macros.fat,
      quickAdd: true,
    };
    setFoods(prev => [...prev, food]);
    addEntry(category, food.id, 1);
    setQuickAddCategory(null);
  }

  function confirmQuickAddEdit(foodId: string, name: string, macros: QuickMacros) {
    setFoods(prev => prev.map(f => f.id === foodId ? {
      ...f, name: name.trim() || f.name,
      kcalPer100g: macros.kcal, proteinPer100g: macros.protein,
      carbsPer100g: macros.carbs, fatPer100g: macros.fat,
    } : f));
    setEditingQuickAdd(null);
  }

  // Días pasados con al menos un alimento o receta registrada
  const pastDays = useMemo(
    () => dayLogs
      .filter(l => l.date < date && (
        l.meals.some(m => m.entries.length > 0) || (l.recipeUses ?? []).length > 0
      ))
      .sort((a, b) => b.date.localeCompare(a.date)),
    [dayLogs, date],
  );

  function copyDayFrom(source: DayLog) {
    updateLog(l => ({
      ...l,
      meals: MEAL_CATEGORIES.map(cat => {
        const existing = l.meals.find(m => m.category === cat) ?? { category: cat, entries: [] };
        const srcMeal  = source.meals.find(m => m.category === cat);
        const copied   = (srcMeal?.entries ?? []).map(e => ({ ...e, id: uid() }));
        return { ...existing, entries: [...existing.entries, ...copied] };
      }),
      recipeUses: [
        ...(l.recipeUses ?? []),
        ...(source.recipeUses ?? []).map(ru => ({ ...ru, id: uid() })),
      ],
    }));
    setShowPastDayPicker(false);
  }

  return (
    <div className="space-y-3 pb-4">
      {/* Navegación de fechas */}
      <header className="flex items-center justify-between gap-2">
        <button onClick={() => navigate(`/nutricion/${addDays(date, -1)}`)} className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors">
          <ChevronLeft size={18} />
        </button>
        <div className="flex-1 text-center">
          <div className="text-xs text-slate-400 uppercase tracking-wide">{formatShortDate(date, t)}</div>
          <div className="text-base font-bold mt-0.5">{t('nutrition.nutritionDay.title')}</div>
        </div>
        <button onClick={() => navigate(`/nutricion/${addDays(date, 1)}`)} className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors">
          <ChevronRight size={18} />
        </button>
      </header>

      {isToday && !log && (
        <DayTypePrompt trainingGoal={goals.trainingDay} restGoal={goals.restDay} onConfirm={setDayType} />
      )}

      <button
        onClick={toggleTrainingDay}
        className={`w-full flex items-center justify-center gap-2 py-2 rounded-xl text-sm font-medium transition-colors ${
          isTrainingDay
            ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
            : 'bg-slate-800 text-slate-400 border border-slate-700/40'
        }`}
      >
        {isTrainingDay
          ? <><Dumbbell size={15} /> {t('nutrition.nutritionDay.trainingDayLabel', { kcal: goals.trainingDay.kcal })}</>
          : <><Bed size={15} /> {t('nutrition.nutritionDay.restDayLabel', { kcal: goals.restDay.kcal })}</>}
      </button>

      {/* Resumen de macros */}
      <section className="bg-slate-800 border border-slate-700/40 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-sm">{t('nutrition.nutritionDay.summary')}</h2>
          <span className="text-xs text-slate-400">
            <span className={totals.kcal > activeGoal.kcal ? 'text-red-400' : 'text-orange-400'}>
              {Math.round(totals.kcal)}
            </span>
            {' / '}{activeGoal.kcal} kcal
          </span>
        </div>
        <MacroBar label={t('nutrition.nutritionDay.caloriesLabel')} current={totals.kcal}    target={activeGoal.kcal}    unit=" kcal" colorKey="kcal"    />
        <MacroBar label={t('nutrition.nutritionDay.proteinLabel')} current={totals.protein} target={activeGoal.protein} colorKey="protein" />
        <MacroBar label={t('nutrition.nutritionDay.carbsLabel')}   current={totals.carbs}   target={activeGoal.carbs}   colorKey="carbs"   />
        <MacroBar label={t('nutrition.nutritionDay.fatLabel')}   current={totals.fat}     target={activeGoal.fat}     colorKey="fat"     />
      </section>

      {MEAL_CATEGORIES.map(category => {
        const meal = log?.meals.find(m => m.category === category) ?? { category, entries: [] };
        const categoryRecipeUses = (log?.recipeUses ?? []).filter(u => u.mealCategory === category);
        return (
          <MealSection
            key={category}
            meal={meal}
            foodMap={foodMap}
            recipeMap={recipeMap}
            recipeUses={categoryRecipeUses}
            onAddEntry={() => setPickerCategory(category)}
            onAddRecipe={() => setRecipePickerCategory(category)}
            onQuickAdd={() => setQuickAddCategory(category)}
            onRemoveEntry={entryId => removeEntry(category, entryId)}
            onEditEntry={entry => handleEditEntry(category, entry)}
            onRemoveRecipeUse={removeRecipeUse}
          />
        );
      })}

      <div className="flex gap-2">
        {pastDays.length > 0 && (
          <button
            onClick={() => setShowPastDayPicker(true)}
            className="flex-1 flex items-center justify-center gap-2 border border-dashed border-slate-600 hover:border-cyan-500 hover:text-cyan-400 text-slate-500 py-2.5 rounded-xl text-sm transition-colors"
          >
            <Copy size={14} /> {t('nutrition.nutritionDay.copyDay')}
          </button>
        )}
        <button
          onClick={() => setShowShareModal(true)}
          className="flex-1 flex items-center justify-center gap-2 border border-dashed border-slate-600 hover:border-slate-400 text-slate-500 hover:text-slate-300 py-2.5 rounded-xl text-sm transition-colors"
        >
          <Share2 size={14} /> {t('nutrition.nutritionDay.share')}
        </button>
      </div>

      <div className="flex items-center justify-center gap-4 text-xs text-slate-500">
        <Link to="/recetas"   className="flex items-center gap-1 hover:text-slate-300 transition-colors py-2"><ChefHat size={13} /> {t('nutrition.nutritionDay.manageRecipes')}</Link>
        <span className="text-slate-700">·</span>
        <Link to="/alimentos" className="flex items-center gap-1 hover:text-slate-300 transition-colors py-2"><UtensilsCrossed size={13} /> {t('nutrition.nutritionDay.foodDatabaseLink')}</Link>
      </div>

      {(pickerCategory || editingEntry) && (
        <FoodPicker
          foods={foods}
          foodFrequency={foodFrequency}
          category={editingEntry?.category ?? pickerCategory!}
          initialFood={editingEntry ? foodMap.get(editingEntry.entry.foodId) : undefined}
          initialQty={editingEntry?.entry.qty}
          isEditing={!!editingEntry}
          onAdd={(foodId, qty) => {
            if (editingEntry) {
              updateEntry(editingEntry.category, editingEntry.entry.id, foodId, qty);
              setEditingEntry(null);
            } else if (pickerCategory) {
              addEntry(pickerCategory, foodId, qty);
              setPickerCategory(null);
            }
          }}
          onClose={() => { setPickerCategory(null); setEditingEntry(null); }}
        />
      )}

      {recipePickerCategory && (
        <RecipePicker
          recipes={recipes}
          foodMap={foodMap}
          category={recipePickerCategory}
          onAdd={(recipeId, pct) => { addRecipeUse(recipePickerCategory, recipeId, pct); setRecipePickerCategory(null); }}
          onClose={() => setRecipePickerCategory(null)}
        />
      )}

      {showPastDayPicker && (
        <PastDayPicker
          days={pastDays}
          foodMap={foodMap}
          recipeMap={recipeMap}
          onPick={copyDayFrom}
          onClose={() => setShowPastDayPicker(false)}
        />
      )}

      {showShareModal && (
        <ShareNutritionModal
          currentDate={date}
          dayLogs={dayLogs}
          foodMap={foodMap}
          recipeMap={recipeMap}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {quickAddCategory && (
        <QuickAddModal
          category={quickAddCategory}
          onConfirm={(name, macros) => confirmQuickAdd(quickAddCategory, name, macros)}
          onClose={() => setQuickAddCategory(null)}
        />
      )}

      {editingQuickAdd && (
        <QuickAddModal
          category={editingQuickAdd.category}
          isEditing
          initial={{
            name: editingQuickAdd.food.name,
            kcal: editingQuickAdd.food.kcalPer100g,
            protein: editingQuickAdd.food.proteinPer100g,
            carbs: editingQuickAdd.food.carbsPer100g,
            fat: editingQuickAdd.food.fatPer100g,
          }}
          onConfirm={(name, macros) => confirmQuickAddEdit(editingQuickAdd.food.id, name, macros)}
          onClose={() => setEditingQuickAdd(null)}
        />
      )}
    </div>
  );
}

// ─── DayTypePrompt ────────────────────────────────────────────────────────────

function DayTypePrompt({ trainingGoal, restGoal, onConfirm }: {
  trainingGoal: { kcal: number; protein: number };
  restGoal:     { kcal: number; protein: number };
  onConfirm: (isTraining: boolean) => void;
}) {
  const t = useT();
  return (
    <div className="bg-slate-800 border border-cyan-500/30 rounded-2xl p-4 space-y-3">
      <p className="font-semibold text-center text-sm">{t('nutrition.nutritionDay.dayTypeQuestion')}</p>
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => onConfirm(true)} className="flex flex-col items-center gap-1.5 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 rounded-xl py-3 transition-colors">
          <Dumbbell size={22} className="text-cyan-400" />
          <span className="font-semibold text-sm text-cyan-400">{t('nutrition.nutritionDay.trainingOption')}</span>
          <span className="text-xs text-slate-400">{t('nutrition.nutritionDay.goalSummary', { kcal: trainingGoal.kcal, protein: trainingGoal.protein })}</span>
        </button>
        <button onClick={() => onConfirm(false)} className="flex flex-col items-center gap-1.5 bg-slate-700/50 hover:bg-slate-700 border border-slate-600/40 rounded-xl py-3 transition-colors">
          <Bed size={22} className="text-slate-400" />
          <span className="font-semibold text-sm text-slate-300">{t('nutrition.nutritionDay.restOption')}</span>
          <span className="text-xs text-slate-400">{t('nutrition.nutritionDay.goalSummary', { kcal: restGoal.kcal, protein: restGoal.protein })}</span>
        </button>
      </div>
    </div>
  );
}

// ─── MealSection ──────────────────────────────────────────────────────────────

const MEAL_ICONS: Record<MealCategory, React.ReactNode> = {
  desayuno:   <Sunrise size={15} />,
  almuerzo:   <UtensilsCrossed size={15} />,
  merienda:   <Apple size={15} />,
  preentreno: <Zap size={15} />,
  cena:       <Moon size={15} />,
};

function MealSection({ meal, foodMap, recipeMap, recipeUses, onAddEntry, onAddRecipe, onQuickAdd, onRemoveEntry, onEditEntry, onRemoveRecipeUse }: {
  meal: Meal;
  foodMap: Map<string, import('../../../types').Food>;
  recipeMap: Map<string, import('../../../types').Recipe>;
  recipeUses: RecipeUse[];
  onAddEntry: () => void;
  onAddRecipe: () => void;
  onQuickAdd: () => void;
  onRemoveEntry: (id: string) => void;
  onEditEntry: (entry: FoodEntry) => void;
  onRemoveRecipeUse: (id: string) => void;
}) {
  const t = useT();
  const MEAL_LABEL = useMemo(() => buildMealLabel(t), [t]);
  const mealTotals = useMemo(() => calcMeal(meal, foodMap), [meal, foodMap]);

  const recipesTotals = useMemo(
    () => recipeUses.reduce(
      (acc, ru) => {
        const r = recipeMap.get(ru.recipeId);
        if (!r) return acc;
        const m = calcRecipeUse(r, foodMap, ru.portionPct);
        return { kcal: acc.kcal + m.kcal, protein: acc.protein + m.protein, carbs: acc.carbs + m.carbs, fat: acc.fat + m.fat };
      },
      { kcal: 0, protein: 0, carbs: 0, fat: 0 },
    ),
    [recipeUses, recipeMap, foodMap],
  );

  const sectionKcal = mealTotals.kcal + recipesTotals.kcal;
  const sectionProt = mealTotals.protein + recipesTotals.protein;
  const hasContent  = meal.entries.length > 0 || recipeUses.length > 0;

  return (
    <section className="bg-slate-800 border border-slate-700/40 rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-700/40">
        <div className="flex items-center gap-2 text-slate-300">
          {MEAL_ICONS[meal.category]}
          <span className="font-medium text-sm">{MEAL_LABEL[meal.category]}</span>
        </div>
        <div className="flex items-center gap-2">
          {hasContent && (
            <span className="text-xs text-slate-500">
              {Math.round(sectionKcal)} kcal · {fmt(sectionProt)}g P
            </span>
          )}
          <button onClick={onQuickAdd} className="flex items-center bg-slate-700/60 hover:bg-slate-600 text-slate-300 rounded-lg p-1.5 transition-colors" title={t('nutrition.nutritionDay.quickAddTooltip')} aria-label={t('nutrition.nutritionDay.quickAddTooltip')}>
            <Sparkles size={12} />
          </button>
          <button onClick={onAddRecipe} className="flex items-center gap-1 bg-slate-700/60 hover:bg-slate-600 text-slate-300 rounded-lg px-2 py-1 text-xs transition-colors" title={t('nutrition.nutritionDay.addRecipeTooltip')}>
            <ChefHat size={11} /> {t('nutrition.nutritionDay.recipeButton')}
          </button>
          <button onClick={onAddEntry} className="flex items-center gap-1 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg px-2 py-1 text-xs transition-colors">
            <Plus size={12} /> {t('common.add')}
          </button>
        </div>
      </div>

      {recipeUses.map(ru => (
        <RecipeBlock key={ru.id} recipeUse={ru} recipeMap={recipeMap} foodMap={foodMap} onRemove={() => onRemoveRecipeUse(ru.id)} />
      ))}

      {meal.entries.length > 0 ? (
        <ul className="divide-y divide-slate-700/30">
          {meal.entries.map(entry => {
            const food = foodMap.get(entry.foodId);
            if (!food) return null;
            const m = calcEntry(entry, food);
            const qtyStr = displayQty(entry.qty, food);
            return (
              <li key={entry.id} className="flex items-center justify-between px-3 py-2 gap-2">
                <button onClick={() => onEditEntry(entry)} className="min-w-0 flex-1 text-left">
                  <div className="text-sm font-medium truncate">{food.name}</div>
                  <div className="text-xs text-slate-500">
                    {qtyStr} · {Math.round(m.kcal)} kcal · {fmt(m.protein)}g P · {fmt(m.carbs)}g C · {fmt(m.fat)}g G
                  </div>
                </button>
                <button onClick={() => onRemoveEntry(entry.id)} className="p-1.5 text-slate-600 hover:text-red-400 transition-colors shrink-0">
                  <Trash2 size={13} />
                </button>
              </li>
            );
          })}
        </ul>
      ) : !hasContent ? (
        <div className="px-3 py-3 text-xs text-slate-600 italic">{t('nutrition.nutritionDay.noFoodsLogged')}</div>
      ) : null}
    </section>
  );
}

// ─── RecipeBlock ──────────────────────────────────────────────────────────────

function RecipeBlock({ recipeUse, recipeMap, foodMap, onRemove }: {
  recipeUse: RecipeUse;
  recipeMap: Map<string, import('../../../types').Recipe>;
  foodMap:   Map<string, import('../../../types').Food>;
  onRemove: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const recipe = recipeMap.get(recipeUse.recipeId);
  const totals = useMemo(
    () => recipe ? calcRecipeUse(recipe, foodMap, recipeUse.portionPct) : null,
    [recipe, foodMap, recipeUse.portionPct],
  );

  if (!recipe || !totals) return null;

  return (
    <div className="border-b border-slate-700/30 bg-slate-900/40">
      <div className="flex items-center px-3 py-2 gap-2">
        <button onClick={() => setExpanded(e => !e)} className="flex-1 flex items-center gap-2 min-w-0 text-left">
          <BookOpen size={13} className="text-cyan-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-sm font-medium truncate">
              {recipe.name}
              {recipeUse.portionPct !== 100 && (
                <span className="ml-1.5 text-xs bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded font-medium">
                  {recipeUse.portionPct}%
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500">{Math.round(totals.kcal)} kcal · {fmt(totals.protein)}g P</div>
          </div>
          {expanded ? <ChevronUp size={13} className="text-slate-500 shrink-0 ml-auto" />
                    : <ChevronDown size={13} className="text-slate-500 shrink-0 ml-auto" />}
        </button>
        <button onClick={onRemove} className="p-1 text-slate-600 hover:text-red-400 transition-colors shrink-0">
          <Trash2 size={13} />
        </button>
      </div>

      {expanded && (
        <ul className="pb-1">
          {recipe.ingredients.map((ing, i) => {
            const food = foodMap.get(ing.foodId);
            if (!food) return null;
            const scaledQty = ing.qty * recipeUse.portionPct / 100;
            const kcal = Math.round(food.kcalPer100g * scaledQty * food.gramsPerUnit / 100);
            const qtyStr = displayQty(parseFloat(scaledQty.toFixed(1)), food);
            return (
              <li key={i} className="flex items-center justify-between px-5 py-1 text-xs">
                <span className="text-slate-400">{food.name}</span>
                <span className="text-slate-500">{qtyStr} · {kcal} kcal</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ─── RecipePicker ─────────────────────────────────────────────────────────────

const PORTION_PRESETS = [50, 75, 80, 90, 100, 125, 150];

function RecipePicker({ recipes, foodMap, category, onAdd, onClose }: {
  recipes: import('../../../types').Recipe[];
  foodMap: Map<string, import('../../../types').Food>;
  category: MealCategory;
  onAdd: (recipeId: string, portionPct: number) => void;
  onClose: () => void;
}) {
  const t = useT();
  const MEAL_LABEL = useMemo(() => buildMealLabel(t), [t]);
  const [selected,   setSelected]   = useState<import('../../../types').Recipe | null>(null);
  const [portionPct, setPortionPct] = useState(100);
  const [customPct,  setCustomPct]  = useState('');

  const totals = useMemo(
    () => selected ? calcRecipeUse(selected, foodMap, portionPct) : null,
    [selected, foodMap, portionPct],
  );

  function applyCustomPct() {
    const v = parseInt(customPct);
    if (v > 0 && v <= 300) setPortionPct(v);
    setCustomPct('');
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-40 flex items-end justify-center px-4 pb-4" onClick={onClose}>
      <div className="bg-slate-800 rounded-2xl p-4 w-full max-w-md max-h-[85vh] flex flex-col gap-3" onClick={e => e.stopPropagation()}>
        <h2 className="text-base font-semibold shrink-0">{t('nutrition.nutritionDay.addRecipeTo', { category: MEAL_LABEL[category] })}</h2>

        {!selected ? (
          <ul className="overflow-y-auto flex-1 space-y-1.5">
            {recipes.map(recipe => {
              const rt = calcRecipeUse(recipe, foodMap, 100);
              return (
                <li key={recipe.id}>
                  <button onClick={() => setSelected(recipe)} className="w-full text-left bg-slate-900 hover:bg-slate-700 rounded-xl px-3 py-2.5 transition-colors">
                    <div className="font-medium text-sm">{recipe.name}</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      <span className="text-orange-400">{Math.round(rt.kcal)} kcal</span>
                      {' · '}{fmt(rt.protein)}g P · {fmt(rt.carbs)}g C · {fmt(rt.fat)}g G
                      {' · '}{t('nutrition.nutritionDay.ingredientsCount', { count: recipe.ingredients.length })}
                    </div>
                  </button>
                </li>
              );
            })}
            {recipes.length === 0 && (
              <li className="text-center text-slate-500 py-6 text-sm">{t('nutrition.nutritionDay.noRecipesHint')}</li>
            )}
          </ul>
        ) : (
          <div className="space-y-4 flex-1">
            <div className="bg-slate-900 rounded-xl px-3 py-2.5">
              <div className="font-medium">{selected.name}</div>
              <div className="text-xs text-slate-400 mt-0.5">{t('nutrition.nutritionDay.ingredientsCount', { count: selected.ingredients.length })}</div>
            </div>
            <div>
              <p className="text-xs text-slate-400 mb-2">{t('nutrition.nutritionDay.recipePortion')}</p>
              <div className="flex flex-wrap gap-1.5">
                {PORTION_PRESETS.map(p => (
                  <button key={p} onClick={() => setPortionPct(p)}
                    className={`px-2.5 py-1 rounded-lg text-sm font-medium transition-colors ${portionPct === p ? 'bg-cyan-500 text-slate-900' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                  >{p}%</button>
                ))}
                <div className="flex items-center gap-1">
                  <input type="number" inputMode="numeric" value={customPct}
                    onChange={e => setCustomPct(e.target.value)}
                    onBlur={applyCustomPct} onKeyDown={e => e.key === 'Enter' && applyCustomPct()}
                    placeholder="?" className="w-14 bg-slate-700 border border-slate-600/60 rounded-lg px-2 py-1 text-sm text-center outline-none focus:border-cyan-500"
                  />
                  <span className="text-xs text-slate-500">%</span>
                </div>
              </div>
            </div>
            {totals && (
              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { label: t('nutrition.macroTileLabels.kcal'),    value: Math.round(totals.kcal), color: 'text-orange-400' },
                  { label: t('nutrition.macroTileLabels.protein'), value: fmt(totals.protein),     color: 'text-blue-400'   },
                  { label: t('nutrition.macroTileLabels.carbs'),   value: fmt(totals.carbs),       color: 'text-yellow-400' },
                  { label: t('nutrition.macroTileLabels.fat'),     value: fmt(totals.fat),         color: 'text-pink-400'   },
                ].map(({ label, value, color }) => (
                  <div key={label} className="bg-slate-900 rounded-xl py-2">
                    <div className={`text-sm font-bold ${color}`}>{value}</div>
                    <div className="text-[10px] text-slate-500">{label}</div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <button onClick={() => setSelected(null)} className="flex-1 bg-slate-700 py-2.5 rounded-xl text-sm">{t('nutrition.nutritionDay.backButton')}</button>
              <button onClick={() => onAdd(selected.id, portionPct)} className="flex-1 bg-cyan-500 text-slate-900 font-semibold py-2.5 rounded-xl text-sm">
                {t('nutrition.nutritionDay.addWithPercent', { pct: portionPct })}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── FoodPicker ───────────────────────────────────────────────────────────────

function FoodPicker({ foods, foodFrequency, category, initialFood, initialQty, isEditing, onAdd, onClose }: {
  foods: import('../../../types').Food[];
  foodFrequency?: Map<string, number>;
  category: MealCategory;
  initialFood?: import('../../../types').Food;
  initialQty?: number;
  isEditing?: boolean;
  onAdd: (foodId: string, qty: number) => void;
  onClose: () => void;
}) {
  const t = useT();
  const MEAL_LABEL = useMemo(() => buildMealLabel(t), [t]);
  const [query,    setQuery]    = useState('');
  const [selected, setSelected] = useState<import('../../../types').Food | null>(initialFood ?? null);
  const [qty,      setQty]      = useState(initialQty !== undefined ? String(initialQty) : '');

  const freqOf = (id: string) => foodFrequency?.get(id) ?? 0;
  const sortedByName = (list: import('../../../types').Food[]) => [...list].sort((a, b) => a.name.localeCompare(b.name));

  const filtered = foods.filter(f => f.name.toLowerCase().includes(query.toLowerCase()));

  // Sin búsqueda: separar "frecuentes" (ya usados alguna vez) del resto, para
  // no obligar a escribir el nombre completo de lo que comés todos los días.
  const showFrequentGroup = query.trim() === '' && !!foodFrequency;
  const frequent = showFrequentGroup
    ? sortedByName(filtered.filter(f => freqOf(f.id) > 0)).sort((a, b) => freqOf(b.id) - freqOf(a.id)).slice(0, 8)
    : [];
  const frequentIds = new Set(frequent.map(f => f.id));
  const rest = showFrequentGroup
    ? sortedByName(filtered.filter(f => !frequentIds.has(f.id)))
    : sortedByName(filtered).sort((a, b) => freqOf(b.id) - freqOf(a.id) || a.name.localeCompare(b.name));

  function selectFood(food: import('../../../types').Food) {
    setSelected(food);
    setQty(food.unit === 'gramos' ? '100' : food.unit === 'ml' ? '200' : '1');
  }

  function confirmAdd() {
    if (!selected) return;
    const q = parseFloat(qty);
    if (!q || q <= 0) return;
    onAdd(selected.id, q);
  }

  // Etiqueta dinámica para el input según la unidad
  const inputLabel = selected
    ? selected.unit === 'gramos'
      ? t('nutrition.nutritionDay.qtyGrams')
      : selected.unit === 'ml'
        ? t('nutrition.nutritionDay.qtyMl')
        : t('nutrition.nutritionDay.qtyUnitQuestion', { unit: selected.unit })
    : '';

  return (
    <div className="fixed inset-0 bg-black/60 z-40 flex items-end justify-center px-4 pb-4" onClick={onClose}>
      <div className="bg-slate-800 rounded-2xl p-4 w-full max-w-md max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <h2 className="text-base font-semibold mb-1">
          {isEditing
            ? t('nutrition.nutritionDay.editIn', { category: MEAL_LABEL[category] })
            : t('nutrition.nutritionDay.addTo', { category: MEAL_LABEL[category] })}
        </h2>

        {!selected ? (
          <>
            <div className="relative mb-2">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                autoFocus value={query} onChange={e => setQuery(e.target.value)}
                placeholder={t('nutrition.nutritionDay.searchFoodPlaceholder')}
                className="w-full bg-slate-900 border border-slate-700/60 rounded-xl pl-8 pr-3 py-2 text-sm outline-none"
              />
            </div>
            <ul className="overflow-y-auto flex-1 space-y-1">
              {frequent.length > 0 && (
                <li className="text-[10px] text-slate-500 uppercase tracking-wide px-1 pt-1">
                  {t('nutrition.nutritionDay.frequentFoods')}
                </li>
              )}
              {frequent.map(food => (
                <FoodOption key={food.id} food={food} onClick={() => selectFood(food)} t={t} />
              ))}
              {frequent.length > 0 && (
                <li className="text-[10px] text-slate-500 uppercase tracking-wide px-1 pt-2">
                  {t('nutrition.nutritionDay.allFoods')}
                </li>
              )}
              {rest.map(food => (
                <FoodOption key={food.id} food={food} onClick={() => selectFood(food)} t={t} />
              ))}
              {filtered.length === 0 && <li className="text-center text-slate-500 py-6 text-sm">{t('nutrition.nutritionDay.noResults')}</li>}
            </ul>
          </>
        ) : (
          <div className="space-y-4 mt-2">
            <div className="bg-slate-900 rounded-xl px-3 py-2.5">
              <div className="font-medium">{selected.name}</div>
              <div className="text-xs text-slate-400 mt-0.5">
                {selected.kcalPer100g} kcal/100g · {selected.unit === 'gramos' ? t('nutrition.nutritionDay.enterGrams') : t('nutrition.nutritionDay.unitConversion', { unit: selected.unit, grams: selected.gramsPerUnit })}
              </div>
            </div>

            <label className="block">
              <span className="text-sm text-slate-400">{inputLabel}</span>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="number" inputMode="decimal" value={qty}
                  onChange={e => setQty(e.target.value)} autoFocus
                  className="flex-1 bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 text-center text-xl font-mono outline-none focus:border-cyan-500"
                />
                <span className="text-slate-400 font-medium text-sm min-w-[40px]">
                  {selected.unit === 'gramos' ? 'g' : selected.unit}
                </span>
              </div>
            </label>

            {parseFloat(qty) > 0 && (() => {
              const q = parseFloat(qty);
              const grams = q * selected.gramsPerUnit;
              const f = grams / 100;
              return (
                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: t('nutrition.macroTileLabels.kcal'),    value: Math.round(selected.kcalPer100g    * f), color: 'text-orange-400' },
                    { label: t('nutrition.macroTileLabels.protein'), value: fmt(selected.proteinPer100g * f),         color: 'text-blue-400'   },
                    { label: t('nutrition.macroTileLabels.carbs'),   value: fmt(selected.carbsPer100g   * f),         color: 'text-yellow-400' },
                    { label: t('nutrition.macroTileLabels.fat'),     value: fmt(selected.fatPer100g     * f),         color: 'text-pink-400'   },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="bg-slate-900 rounded-xl py-2">
                      <div className={`text-sm font-bold ${color}`}>{value}</div>
                      <div className="text-[10px] text-slate-500">{label}</div>
                    </div>
                  ))}
                </div>
              );
            })()}

            <div className="flex gap-2">
              <button onClick={() => setSelected(null)} className="flex-1 bg-slate-700 py-2.5 rounded-xl text-sm">{t('nutrition.nutritionDay.backButton')}</button>
              <button
                onClick={confirmAdd}
                disabled={!parseFloat(qty) || parseFloat(qty) <= 0}
                className="flex-1 bg-cyan-500 text-slate-900 font-semibold py-2.5 rounded-xl disabled:opacity-50"
              >
                {isEditing ? t('common.save') : t('common.add')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function FoodOption({ food, onClick, t }: {
  food: import('../../../types').Food;
  onClick: () => void;
  t: import('../../../i18n/I18nContext').T;
}) {
  return (
    <li>
      <button onClick={onClick} className="w-full text-left bg-slate-900 hover:bg-slate-700 rounded-xl px-3 py-2.5 transition-colors">
        <div className="font-medium text-sm">{food.name}</div>
        <div className="text-xs text-slate-400">
          {food.kcalPer100g} kcal/100g ·{' '}
          {food.unit === 'gramos' ? t('nutrition.nutritionDay.enterInG') : t('nutrition.nutritionDay.unitConversion', { unit: food.unit, grams: food.gramsPerUnit })}
        </div>
      </button>
    </li>
  );
}

// ─── QuickAddModal ────────────────────────────────────────────────────────────
// Cargar macros totales a mano para algo que no está (ni vale la pena meter)
// en la base de alimentos — un plato de restaurante, una excepción puntual.
// Por dentro se guarda como un Food con unit='porción'/gramsPerUnit=100 y
// qty=1, para que la fórmula de cálculo estándar dé exacto lo que se tipeó.

interface QuickAddMacros { kcal: number; protein: number; carbs: number; fat: number }

function QuickAddModal({ category, initial, isEditing, onConfirm, onClose }: {
  category: MealCategory;
  initial?: { name: string } & QuickAddMacros;
  isEditing?: boolean;
  onConfirm: (name: string, macros: QuickAddMacros) => void;
  onClose: () => void;
}) {
  const t = useT();
  const MEAL_LABEL = useMemo(() => buildMealLabel(t), [t]);
  const [name,    setName]    = useState(initial?.name ?? '');
  const [kcal,    setKcal]    = useState(initial ? String(initial.kcal) : '');
  const [protein, setProtein] = useState(initial ? String(initial.protein) : '');
  const [carbs,   setCarbs]   = useState(initial ? String(initial.carbs) : '');
  const [fat,     setFat]     = useState(initial ? String(initial.fat) : '');

  const kcalNum = parseFloat(kcal) || 0;
  const canConfirm = kcalNum > 0;

  function confirm() {
    if (!canConfirm) return;
    onConfirm(name, {
      kcal: kcalNum,
      protein: parseFloat(protein) || 0,
      carbs: parseFloat(carbs) || 0,
      fat: parseFloat(fat) || 0,
    });
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-40 flex items-end justify-center px-4 pb-4" onClick={onClose}>
      <div className="bg-slate-800 rounded-2xl p-4 w-full max-w-md space-y-3" onClick={e => e.stopPropagation()}>
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Sparkles size={16} className="text-cyan-400" />
          {isEditing
            ? t('nutrition.nutritionDay.editQuickAddIn', { category: MEAL_LABEL[category] })
            : t('nutrition.nutritionDay.quickAddTitle', { category: MEAL_LABEL[category] })}
        </h2>

        <input
          autoFocus value={name} onChange={e => setName(e.target.value)}
          placeholder={t('nutrition.nutritionDay.quickAddNamePlaceholder')}
          className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 text-sm outline-none focus:border-cyan-500"
        />

        <div className="grid grid-cols-2 gap-2">
          <QuickAddField label={t('nutrition.macroTileLabels.kcal')} value={kcal} onChange={setKcal} />
          <QuickAddField label={t('nutrition.macroTileLabels.protein')} value={protein} onChange={setProtein} />
          <QuickAddField label={t('nutrition.macroTileLabels.carbs')} value={carbs} onChange={setCarbs} />
          <QuickAddField label={t('nutrition.macroTileLabels.fat')} value={fat} onChange={setFat} />
        </div>

        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 bg-slate-700 py-2.5 rounded-xl text-sm">{t('common.cancel')}</button>
          <button
            onClick={confirm}
            disabled={!canConfirm}
            className="flex-1 bg-cyan-500 text-slate-900 font-semibold py-2.5 rounded-xl text-sm disabled:opacity-50"
          >
            {isEditing ? t('common.save') : t('common.add')}
          </button>
        </div>
      </div>
    </div>
  );
}

function QuickAddField({ label, value, onChange }: {
  label: string; value: string; onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-xs text-slate-400">{label}</span>
      <input
        type="number" inputMode="decimal" value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 text-sm outline-none focus:border-cyan-500 mt-1"
      />
    </label>
  );
}

// ─── PastDayPicker ────────────────────────────────────────────────────────────

function PastDayPicker({ days, foodMap, recipeMap, onPick, onClose }: {
  days:      import('../../../types').DayLog[];
  foodMap:   Map<string, import('../../../types').Food>;
  recipeMap: Map<string, import('../../../types').Recipe>;
  onPick:    (log: import('../../../types').DayLog) => void;
  onClose:   () => void;
}) {
  const t = useT();
  const MEAL_LABEL = useMemo(() => buildMealLabel(t), [t]);
  const [selected, setSelected] = useState<import('../../../types').DayLog | null>(null);

  // ── Vista de confirmación / preview ───────────────────────────────────────
  if (selected) {
    const totals = calcDay(selected, foodMap, recipeMap);
    const mealsWithContent = selected.meals.filter(m => m.entries.length > 0);
    const recipeUses = selected.recipeUses ?? [];

    return (
      <div className="fixed inset-0 bg-black/60 z-40 flex items-end justify-center px-4 pb-4" onClick={onClose}>
        <div className="bg-slate-800 rounded-2xl p-4 w-full max-w-md max-h-[85vh] flex flex-col gap-3 overflow-hidden" onClick={e => e.stopPropagation()}>

          {/* Header */}
          <div>
            <p className="text-xs text-cyan-400 uppercase tracking-wide font-medium">{formatShortDate(selected.date, t)}</p>
            <h2 className="text-base font-semibold mt-0.5">{t('nutrition.nutritionDay.dayPreviewTitle')}</h2>
          </div>

          {/* Totales */}
          <div className="grid grid-cols-4 gap-2 text-center shrink-0">
            {[
              { label: t('nutrition.macroTileLabels.kcal'),    value: Math.round(totals.kcal), color: 'text-orange-400' },
              { label: t('nutrition.macroTileLabels.protein'), value: fmt(totals.protein),     color: 'text-blue-400'   },
              { label: t('nutrition.macroTileLabels.carbs'),   value: fmt(totals.carbs),       color: 'text-yellow-400' },
              { label: t('nutrition.macroTileLabels.fat'),     value: fmt(totals.fat),         color: 'text-pink-400'   },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-slate-900 rounded-xl py-2">
                <div className={`text-sm font-bold ${color}`}>{value}</div>
                <div className="text-[10px] text-slate-500">{label}</div>
              </div>
            ))}
          </div>

          {/* Detalle por comida */}
          <div className="overflow-y-auto flex-1 space-y-3 min-h-0">
            {mealsWithContent.map(meal => {
              const mealTotals = calcMeal(meal, foodMap);
              return (
                <div key={meal.category} className="bg-slate-900/60 rounded-xl overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-2 border-b border-slate-700/40">
                    <span className="text-sm font-medium text-slate-300">{MEAL_LABEL[meal.category]}</span>
                    <span className="text-xs text-slate-500">
                      {Math.round(mealTotals.kcal)} kcal · {fmt(mealTotals.protein)}g P
                    </span>
                  </div>
                  <ul className="divide-y divide-slate-700/20">
                    {meal.entries.map(entry => {
                      const food = foodMap.get(entry.foodId);
                      if (!food) return null;
                      const m = calcEntry(entry, food);
                      return (
                        <li key={entry.id} className="flex items-center justify-between px-3 py-1.5">
                          <span className="text-sm text-slate-300 truncate flex-1">{food.name}</span>
                          <span className="text-xs text-slate-500 ml-2 shrink-0">
                            {displayQty(entry.qty, food)} · {Math.round(m.kcal)} kcal
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}

            {/* Recetas */}
            {recipeUses.length > 0 && (
              <div className="bg-slate-900/60 rounded-xl overflow-hidden">
                <div className="px-3 py-2 border-b border-slate-700/40">
                  <span className="text-sm font-medium text-slate-300">{t('nutrition.nutritionDay.recipesHeader')}</span>
                </div>
                <ul className="divide-y divide-slate-700/20">
                  {recipeUses.map(ru => {
                    const recipe = recipeMap.get(ru.recipeId);
                    if (!recipe) return null;
                    const m = calcRecipeUse(recipe, foodMap, ru.portionPct);
                    return (
                      <li key={ru.id} className="flex items-center justify-between px-3 py-1.5">
                        <span className="text-sm text-slate-300 truncate flex-1">
                          {recipe.name}
                          {ru.portionPct !== 100 && (
                            <span className="ml-1 text-xs text-amber-400">{ru.portionPct}%</span>
                          )}
                        </span>
                        <span className="text-xs text-slate-500 ml-2 shrink-0">{Math.round(m.kcal)} kcal</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {mealsWithContent.length === 0 && recipeUses.length === 0 && (
              <p className="text-center text-slate-500 text-sm py-4">{t('nutrition.nutritionDay.noFoodsThatDay')}</p>
            )}
          </div>

          <p className="text-xs text-slate-500 shrink-0 leading-relaxed">
            {t('nutrition.nutritionDay.copyDayNote')}
          </p>

          <div className="flex gap-2 shrink-0">
            <button onClick={() => setSelected(null)} className="flex-1 bg-slate-700 py-2.5 rounded-xl text-sm">
              {t('nutrition.nutritionDay.backButton')}
            </button>
            <button
              onClick={() => onPick(selected)}
              className="flex-1 flex items-center justify-center gap-2 bg-cyan-500 text-slate-900 font-semibold py-2.5 rounded-xl text-sm"
            >
              <Copy size={15} /> {t('nutrition.nutritionDay.copyThisDay')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Lista de días pasados ──────────────────────────────────────────────────
  return (
    <div className="fixed inset-0 bg-black/60 z-40 flex items-end justify-center px-4 pb-4" onClick={onClose}>
      <div className="bg-slate-800 rounded-2xl p-4 w-full max-w-md space-y-3" onClick={e => e.stopPropagation()}>
        <div>
          <h2 className="text-base font-semibold">{t('nutrition.nutritionDay.copyFromOtherDayTitle')}</h2>
          <p className="text-xs text-slate-400 mt-0.5">{t('nutrition.nutritionDay.copyFromOtherDaySubtitle')}</p>
        </div>

        <ul className="overflow-y-auto max-h-80 space-y-1.5">
          {days.map(l => {
            const totals = calcDay(l, foodMap, recipeMap);
            const mealCount = l.meals.filter(m => m.entries.length > 0).length
                            + (l.recipeUses?.length ?? 0);
            const preview = l.meals
              .filter(m => m.entries.length > 0)
              .map(m => MEAL_LABEL[m.category])
              .join(' · ');
            return (
              <li key={l.id}>
                <button
                  onClick={() => setSelected(l)}
                  className="w-full text-left bg-slate-900 hover:bg-slate-700 rounded-xl px-3 py-2.5 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="text-xs text-cyan-400 font-medium">{formatShortDate(l.date, t)}</span>
                    <span className="text-xs text-slate-500">{t('nutrition.nutritionDay.mealsCount', { count: mealCount })}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-orange-400">{Math.round(totals.kcal)} kcal</span>
                    <span className="text-xs text-slate-500">· {fmt(totals.protein)}g P</span>
                  </div>
                  {preview && <p className="text-xs text-slate-500 truncate mt-0.5">{preview}</p>}
                </button>
              </li>
            );
          })}
        </ul>

        <button onClick={onClose} className="w-full bg-slate-700 py-2.5 rounded-xl text-sm">
          {t('common.cancel')}
        </button>
      </div>
    </div>
  );
}

// ─── ShareNutritionModal ──────────────────────────────────────────────────────

type ShareMode = 'day' | 'week' | 'pick';

function ShareNutritionModal({ currentDate, dayLogs, foodMap, recipeMap, onClose }: {
  currentDate: string;
  dayLogs:     import('../../../types').DayLog[];
  foodMap:     Map<string, import('../../../types').Food>;
  recipeMap:   Map<string, import('../../../types').Recipe>;
  onClose:     () => void;
}) {
  const t = useT();
  const [mode,   setMode]   = useState<ShareMode>('day');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  const logsWithData = useMemo(
    () => dayLogs
      .filter(l => l.meals.some(m => m.entries.length > 0) || (l.recipeUses ?? []).length > 0)
      .sort((a, b) => b.date.localeCompare(a.date)),
    [dayLogs],
  );

  const weekLogs = useMemo(() => {
    const mon = startOfWeek(currentDate);
    const sun = addD(mon, 6);
    return logsWithData.filter(l => l.date >= mon && l.date <= sun).sort((a, b) => a.date.localeCompare(b.date));
  }, [logsWithData, currentDate]);

  const dayLog = useMemo(
    () => logsWithData.find(l => l.date === currentDate),
    [logsWithData, currentDate],
  );

  const selected = useMemo(() => {
    if (mode === 'day')  return dayLog ? [dayLog] : [];
    if (mode === 'week') return weekLogs;
    return logsWithData.filter(l => picked.has(l.id)).sort((a, b) => a.date.localeCompare(b.date));
  }, [mode, dayLog, weekLogs, logsWithData, picked]);

  const text = useMemo(
    () => formatNutritionText(selected, foodMap, recipeMap, t),
    [selected, foodMap, recipeMap, t],
  );

  function togglePick(id: string) {
    setPicked(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s; });
  }

  async function handleShare() {
    if (!text) return;
    if (navigator.share) {
      try { await navigator.share({ text }); } catch { /* cancelado */ }
    } else {
      handleCopy();
    }
  }

  async function handleCopy() {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const tabs: { id: ShareMode; label: string }[] = [
    { id: 'day',  label: t('nutrition.nutritionDay.tabDay')  },
    { id: 'week', label: t('nutrition.nutritionDay.tabWeek') },
    { id: 'pick', label: t('nutrition.nutritionDay.tabPick') },
  ];

  return (
    <div className="fixed inset-0 bg-black/60 z-40 flex items-end justify-center px-4 pb-4" onClick={onClose}>
      <div className="bg-slate-800 rounded-2xl p-4 w-full max-w-md space-y-3" onClick={e => e.stopPropagation()}>

        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Share2 size={16} className="text-cyan-400" /> {t('nutrition.nutritionDay.shareTitle')}
          </h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300 p-1" aria-label={t('common.close')}><X size={16} /></button>
        </div>

        {/* Tabs */}
        <div className="flex bg-slate-900 rounded-xl p-1 gap-1">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setMode(t.id)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                mode === t.id ? 'bg-cyan-500 text-slate-900' : 'text-slate-400 hover:text-slate-200'
              }`}
            >{t.label}</button>
          ))}
        </div>

        {/* Selector de días */}
        {mode === 'pick' && (
          <ul className="overflow-y-auto max-h-36 space-y-1">
            {logsWithData.map(l => {
              const totals = calcDay(l, foodMap, recipeMap);
              return (
                <li key={l.id}>
                  <button onClick={() => togglePick(l.id)}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-3 transition-colors ${
                      picked.has(l.id) ? 'bg-cyan-500/20 border border-cyan-500/40' : 'bg-slate-900 hover:bg-slate-700'
                    }`}
                  >
                    <span className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 ${
                      picked.has(l.id) ? 'bg-cyan-500 border-cyan-500' : 'border-slate-600'
                    }`}>
                      {picked.has(l.id) && <Check size={10} className="text-slate-900" strokeWidth={3} />}
                    </span>
                    <span className="text-xs text-cyan-400 font-medium">{formatShortDate(l.date, t)}</span>
                    <span className="text-xs text-slate-400">{Math.round(totals.kcal)} kcal · {fmt(totals.protein)}g P</span>
                  </button>
                </li>
              );
            })}
            {logsWithData.length === 0 && (
              <li className="text-center text-slate-500 text-xs py-3">{t('nutrition.nutritionDay.noDaysRegistered')}</li>
            )}
          </ul>
        )}

        {/* Preview del texto */}
        {text ? (
          <pre className="bg-slate-900 rounded-xl px-3 py-2.5 text-xs text-slate-300 font-mono whitespace-pre-wrap overflow-y-auto max-h-52 leading-relaxed">
            {text}
          </pre>
        ) : (
          <div className="bg-slate-900 rounded-xl px-3 py-6 text-center text-slate-500 text-xs">
            {mode === 'day'  && t('nutrition.nutritionDay.noFoodsToday')}
            {mode === 'week' && t('nutrition.nutritionDay.noDaysThisWeek')}
            {mode === 'pick' && t('nutrition.nutritionDay.selectAtLeastOneDay')}
          </div>
        )}

        {/* Botones */}
        <div className="flex gap-2">
          <button disabled={!text} onClick={handleCopy}
            className="flex-1 flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-40 py-2.5 rounded-xl text-sm transition-colors"
          >
            {copied
              ? <><CheckCheck size={15} className="text-green-400" /> {t('nutrition.nutritionDay.copied')}</>
              : <><Copy size={15} /> {t('nutrition.nutritionDay.copyButton')}</>}
          </button>
          <button disabled={!text} onClick={handleShare}
            className="flex-1 flex items-center justify-center gap-2 bg-cyan-500 text-slate-900 font-semibold disabled:opacity-40 py-2.5 rounded-xl text-sm transition-colors"
          >
            <Share2 size={15} /> {t('nutrition.nutritionDay.share')}
          </button>
        </div>
      </div>
    </div>
  );
}
