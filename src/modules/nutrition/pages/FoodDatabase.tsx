import { useState } from 'react';
import { Plus, Pencil, Trash2, Search, UtensilsCrossed } from 'lucide-react';
import type { Food } from '../../../types';
import { useNutritionData } from '../NutritionDataContext';
import { getUnitSuggestions } from '../constants';
import { uid } from '../../../lib/id';
import { useT } from '../../../i18n/I18nContext';

export default function FoodDatabase() {
  const t = useT();
  const { foods, setFoods } = useNutritionData();
  const [editing,  setEditing]  = useState<Food | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [query,    setQuery]    = useState('');

  const filtered = foods
    .filter(f => !f.quickAdd && f.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  function handleSave(data: Omit<Food, 'id'>) {
    if (editing) {
      setFoods(fs => fs.map(f => f.id === editing.id ? { ...f, ...data } : f));
    } else {
      setFoods(fs => [...fs, { id: uid(), ...data }]);
    }
    setShowForm(false);
    setEditing(null);
  }

  function handleDelete(food: Food) {
    if (!confirm(t('nutrition.foodDatabase.confirmDelete', { name: food.name }))) return;
    setFoods(fs => fs.filter(f => f.id !== food.id));
  }

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <UtensilsCrossed size={22} className="text-cyan-400" />
          <h1 className="text-2xl font-bold">{t('nutrition.foodDatabase.title')}</h1>
        </div>
        <button
          onClick={() => { setEditing(null); setShowForm(true); }}
          className="flex items-center gap-1.5 bg-cyan-500 text-slate-900 font-semibold px-3 py-1.5 rounded-xl text-sm"
        >
          <Plus size={16} /> {t('nutrition.foodDatabase.newFood')}
        </button>
      </header>

      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder={t('nutrition.foodDatabase.searchPlaceholder')}
          className="w-full bg-slate-800 border border-slate-700/60 rounded-xl pl-9 pr-3 py-2 text-sm outline-none"
        />
      </div>

      <ul className="space-y-2">
        {filtered.map(food => (
          <li key={food.id} className="bg-slate-800 border border-slate-700/40 rounded-xl px-3 py-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="font-medium text-sm truncate">{food.name}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {food.unit === 'gramos'
                    ? t('nutrition.foodDatabase.per100g')
                    : t('nutrition.foodDatabase.perUnit', { unit: food.unit, grams: food.gramsPerUnit })}
                </div>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  <MacroChip label={t('nutrition.macroAbbrev.kcal')}    value={food.kcalPer100g}    color="text-orange-400" />
                  <MacroChip label={t('nutrition.macroAbbrev.protein')} value={food.proteinPer100g} color="text-blue-400"   />
                  <MacroChip label={t('nutrition.macroAbbrev.carbs')}   value={food.carbsPer100g}   color="text-yellow-400" />
                  <MacroChip label={t('nutrition.macroAbbrev.fat')}     value={food.fatPer100g}     color="text-pink-400"   />
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => { setEditing(food); setShowForm(true); }} className="p-2 text-slate-400 hover:text-cyan-400 transition-colors">
                  <Pencil size={14} />
                </button>
                <button onClick={() => handleDelete(food)} className="p-2 text-slate-500 hover:text-red-400 transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </li>
        ))}
        {filtered.length === 0 && (
          <li className="text-center text-slate-500 py-10 text-sm">{t('nutrition.foodDatabase.noResults')}</li>
        )}
      </ul>

      {showForm && (
        <FoodForm
          initial={editing}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditing(null); }}
        />
      )}
    </div>
  );
}

function MacroChip({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <span className="text-[10px] bg-slate-900 rounded px-1.5 py-0.5">
      <span className={`font-bold ${color}`}>{label} </span>
      <span className="text-slate-300">{value}</span>
    </span>
  );
}

function FoodForm({ initial, onSave, onCancel }: {
  initial: Food | null;
  onSave: (data: Omit<Food, 'id'>) => void;
  onCancel: () => void;
}) {
  const t = useT();
  const unitSuggestions = getUnitSuggestions(t);
  const [name,         setName]         = useState(initial?.name          ?? '');
  const [unit,         setUnit]         = useState(initial?.unit          ?? 'gramos');
  const [gramsPerUnit, setGramsPerUnit] = useState(initial?.gramsPerUnit  ?? 1);
  const [kcal,         setKcal]         = useState(initial?.kcalPer100g    ?? 0);
  const [protein,      setProtein]      = useState(initial?.proteinPer100g ?? 0);
  const [carbs,        setCarbs]        = useState(initial?.carbsPer100g   ?? 0);
  const [fat,          setFat]          = useState(initial?.fatPer100g     ?? 0);
  const [showSugg,     setShowSugg]     = useState(false);

  const isGrams = unit === 'gramos';
  const valid   = name.trim() && gramsPerUnit > 0 && kcal >= 0 && protein >= 0 && carbs >= 0 && fat >= 0;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-end justify-center z-40 px-4 pb-4" onClick={onCancel}>
      <div className="bg-slate-800 rounded-2xl p-4 w-full max-w-md max-h-[88vh] overflow-y-auto space-y-3" onClick={e => e.stopPropagation()}>
        <h2 className="text-base font-semibold">{initial ? t('nutrition.foodDatabase.editFood') : t('nutrition.foodDatabase.newFoodTitle')}</h2>

        {/* Nombre */}
        <label className="block text-sm">
          <span className="text-slate-400">{t('nutrition.foodDatabase.nameLabel')}</span>
          <input
            value={name} onChange={e => setName(e.target.value)}
            placeholder={t('nutrition.foodDatabase.namePlaceholder')}
            autoFocus
            className="mt-1 w-full bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 outline-none focus:border-cyan-500"
          />
        </label>

        {/* Unidad de medida */}
        <div className="space-y-1.5">
          <label className="text-sm text-slate-400 block">{t('nutrition.foodDatabase.unitLabel')}</label>
          <div className="relative">
            <input
              value={unit} onChange={e => setUnit(e.target.value)}
              onFocus={() => setShowSugg(true)}
              onBlur={() => setTimeout(() => setShowSugg(false), 150)}
              placeholder={t('nutrition.foodDatabase.unitPlaceholder')}
              className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 text-sm outline-none focus:border-cyan-500"
            />
            {showSugg && (
              <div className="absolute top-full left-0 right-0 z-10 mt-1 bg-slate-900 border border-slate-700/60 rounded-xl overflow-hidden shadow-xl">
                {unitSuggestions.filter(s => s.includes(unit.toLowerCase()) || unit === '').map(s => (
                  <button key={s} onMouseDown={() => { setUnit(s); setGramsPerUnit(s === 'gramos' ? 1 : gramsPerUnit === 1 ? 100 : gramsPerUnit); }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-slate-700 transition-colors"
                  >{s}</button>
                ))}
              </div>
            )}
          </div>

          {/* Gramos por unidad */}
          {isGrams ? (
            <p className="text-xs text-slate-500 bg-slate-900/60 rounded-xl px-3 py-2">
              {t('nutrition.foodDatabase.gramsHintPrefix')} · <strong className="text-slate-400">{t('nutrition.foodDatabase.gramsHintStrong')}</strong>
            </p>
          ) : (
            <label className="block text-sm">
              <span className="text-slate-400">{t('nutrition.foodDatabase.gramsPerUnitQuestion', { unit: unit || 'unidad' })}</span>
              <input
                type="number" inputMode="decimal"
                value={gramsPerUnit || ''}
                onChange={e => setGramsPerUnit(parseFloat(e.target.value) || 0)}
                placeholder={t('nutrition.foodDatabase.gramsPerUnitPlaceholder')}
                className="mt-1 w-full bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 outline-none focus:border-cyan-500"
              />
              <span className="text-xs text-slate-600 mt-1 block">
                {t('nutrition.foodDatabase.gramsPerUnitExample')}
              </span>
            </label>
          )}
        </div>

        {/* Macros por 100g */}
        <p className="text-xs text-slate-400 font-medium">{t('nutrition.foodDatabase.macrosPer100g')}</p>
        <div className="grid grid-cols-2 gap-3">
          <NumField label={t('nutrition.foodDatabase.kcalLabel')}    value={kcal}    onChange={setKcal}    />
          <NumField label={t('nutrition.foodDatabase.proteinLabel')} value={protein} onChange={setProtein} />
          <NumField label={t('nutrition.foodDatabase.carbsLabel')}   value={carbs}   onChange={setCarbs}   />
          <NumField label={t('nutrition.foodDatabase.fatLabel')}     value={fat}     onChange={setFat}     />
        </div>

        <div className="flex gap-2 pt-1">
          <button onClick={onCancel} className="flex-1 bg-slate-700 py-2.5 rounded-xl text-sm">{t('common.cancel')}</button>
          <button
            disabled={!valid}
            onClick={() => onSave({ name: name.trim(), unit, gramsPerUnit: isGrams ? 1 : gramsPerUnit, kcalPer100g: kcal, proteinPer100g: protein, carbsPer100g: carbs, fatPer100g: fat })}
            className="flex-1 bg-cyan-500 text-slate-900 font-semibold py-2.5 rounded-xl disabled:opacity-50"
          >
            {t('common.save')}
          </button>
        </div>
      </div>
    </div>
  );
}

function NumField({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <label className="block text-xs">
      <span className="text-slate-400">{label}</span>
      <input
        type="number" inputMode="decimal"
        value={value || ''}
        onChange={e => onChange(parseFloat(e.target.value) || 0)}
        placeholder="0"
        className="mt-1 w-full bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 outline-none focus:border-cyan-500"
      />
    </label>
  );
}
