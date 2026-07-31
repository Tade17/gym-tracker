import { useRef, useState } from 'react';
import {
  Download, Upload, Trash2, AlertTriangle,
  Shield, User, Target, Bell, Check, Languages, Calculator,
} from 'lucide-react';
import type { UserProfile, ActivityLevel, NutritionGoal, MacroGoal } from '../../../types';
import { useLocalStorage }  from '../../../hooks/useLocalStorage';
import { STORAGE_KEYS, exportAll, importAll, storageUsageKB } from '../../../lib/storage';
import { useNutritionData } from '../../nutrition/NutritionDataContext';
import { calculateNutritionGoals } from '../../nutrition/utils/goalCalculator';
import { useT, useLocale } from '../../../i18n/I18nContext';

const DEFAULT_PROFILE: UserProfile = {
  name: '',
  weightKg: 75, heightCm: 169, age: 21,
  creatineReminder: true,
};

const ACTIVITY_LEVELS: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'active', 'veryActive'];
const NUTRITION_GOALS: NutritionGoal[] = ['cut', 'maintain', 'bulk'];

export default function Settings() {
  const t = useT();
  const { locale, setLocale } = useLocale();
  const fileRef = useRef<HTMLInputElement>(null);
  const [profile, setProfile] = useLocalStorage<UserProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE);
  const { goals, setGoals } = useNutritionData();
  const [saved, setSaved] = useState(false);

  // Form state espeja el perfil guardado
  const [form, setForm] = useState<UserProfile>(profile);
  // Los objetivos de macros viven en NutritionData, no en UserProfile — el
  // form local los edita directamente (kcal/proteína/carbos/grasas, ambos
  // tipos de día son totalmente independientes).
  const [goalsForm, setGoalsForm] = useState(goals);
  const [bmrInfo, setBmrInfo] = useState<{ bmr: number; tdee: number } | null>(null);

  function set<K extends keyof UserProfile>(key: K, value: UserProfile[K]) {
    setForm(f => ({ ...f, [key]: value }));
  }

  function setGoalField(day: 'trainingDay' | 'restDay', field: keyof MacroGoal, value: number) {
    setGoalsForm(g => ({ ...g, [day]: { ...g[day], [field]: value } }));
  }

  const canCalculate = !!(form.sex && form.activityLevel && form.nutritionGoal && form.weightKg && form.heightCm && form.age);

  function calcGoalsForMe() {
    if (!form.sex || !form.activityLevel || !form.nutritionGoal) return;
    const result = calculateNutritionGoals({
      weightKg: form.weightKg, heightCm: form.heightCm, age: form.age,
      sex: form.sex, activityLevel: form.activityLevel, nutritionGoal: form.nutritionGoal,
    });
    setGoalsForm({ trainingDay: result.trainingDay, restDay: result.restDay });
    setBmrInfo({ bmr: result.bmr, tdee: result.tdee });
  }

  function saveProfile() {
    setProfile(form);
    setGoals(goalsForm);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  // ── Backup ──────────────────────────────────────────────────────────────
  function downloadBackup() {
    const json = exportAll();
    const blob = new Blob([json], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `entrenamiento-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm(t('settings.backup.confirmImport'))) {
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importAll(reader.result as string);
        alert(t('settings.backup.importSuccess'));
        window.location.reload();
      } catch (err) {
        alert(`${t('settings.backup.invalidFile')} ${(err as Error).message}`);
      }
    };
    reader.readAsText(file);
  }

  function clearAll() {
    if (!confirm(t('settings.danger.confirm1'))) return;
    if (!confirm(t('settings.danger.confirm2'))) return;
    localStorage.clear();
    window.location.reload();
  }

  const usedKB = storageUsageKB();

  return (
    <div className="space-y-4 pb-4">
      <h1 className="text-2xl font-bold">{t('settings.title')}</h1>

      {/* ── Perfil ──────────────────────────────────────────────────────── */}
      <section className="bg-slate-800 border border-slate-700/40 rounded-2xl p-4 space-y-4">
        <div className="flex items-center gap-2">
          <User size={16} className="text-cyan-400" />
          <h2 className="font-semibold">{t('settings.profile.title')}</h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <FieldLabel>{t('settings.profile.name')}</FieldLabel>
            <input
              value={form.name}
              onChange={e => set('name', e.target.value)}
              placeholder={t('settings.profile.namePlaceholder')}
              className="field-input"
            />
          </div>
          <div>
            <FieldLabel>{t('settings.profile.weight')}</FieldLabel>
            <input type="number" inputMode="decimal"
              value={form.weightKg || ''}
              onChange={e => set('weightKg', parseFloat(e.target.value) || 0)}
              className="field-input"
            />
          </div>
          <div>
            <FieldLabel>{t('settings.profile.height')}</FieldLabel>
            <input type="number" inputMode="numeric"
              value={form.heightCm || ''}
              onChange={e => set('heightCm', parseInt(e.target.value) || 0)}
              className="field-input"
            />
          </div>
          <div>
            <FieldLabel>{t('settings.profile.age')}</FieldLabel>
            <input type="number" inputMode="numeric"
              value={form.age || ''}
              onChange={e => set('age', parseInt(e.target.value) || 0)}
              className="field-input"
            />
          </div>
        </div>

        {/* Datos para la calculadora de objetivos (opcionales, solo se usan para eso) */}
        <div className="space-y-3 pt-1 border-t border-slate-700/40">
          <p className="text-xs text-slate-400 uppercase tracking-wide pt-1">{t('settings.profile.calcDataTitle')}</p>

          <div>
            <FieldLabel>{t('settings.profile.sex')}</FieldLabel>
            <div className="grid grid-cols-2 gap-2">
              <SegmentButton active={form.sex === 'male'} onClick={() => set('sex', 'male')}>
                {t('settings.profile.male')}
              </SegmentButton>
              <SegmentButton active={form.sex === 'female'} onClick={() => set('sex', 'female')}>
                {t('settings.profile.female')}
              </SegmentButton>
            </div>
          </div>

          <div>
            <FieldLabel>{t('settings.profile.activityLevel')}</FieldLabel>
            <select
              value={form.activityLevel ?? ''}
              onChange={e => set('activityLevel', (e.target.value || undefined) as ActivityLevel)}
              className="field-input"
            >
              <option value="">{t('settings.profile.activityLevelPlaceholder')}</option>
              {ACTIVITY_LEVELS.map(level => (
                <option key={level} value={level}>{t(`settings.profile.activity.${level}`)}</option>
              ))}
            </select>
          </div>

          <div>
            <FieldLabel>{t('settings.profile.goal')}</FieldLabel>
            <div className="grid grid-cols-3 gap-2">
              {NUTRITION_GOALS.map(g => (
                <SegmentButton key={g} active={form.nutritionGoal === g} onClick={() => set('nutritionGoal', g)}>
                  {t(`settings.profile.goalOption.${g}`)}
                </SegmentButton>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Idioma ──────────────────────────────────────────────────────── */}
      <section className="bg-slate-800 border border-slate-700/40 rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Languages size={16} className="text-cyan-400" />
          <h2 className="font-semibold">{t('settings.language.title')}</h2>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setLocale('es')}
            className={`py-2.5 rounded-xl font-medium text-sm transition-colors ${
              locale === 'es'
                ? 'bg-cyan-500 text-slate-900'
                : 'bg-slate-900 text-slate-300'
            }`}
          >
            {t('settings.language.spanish')}
          </button>
          <button
            onClick={() => setLocale('en')}
            className={`py-2.5 rounded-xl font-medium text-sm transition-colors ${
              locale === 'en'
                ? 'bg-cyan-500 text-slate-900'
                : 'bg-slate-900 text-slate-300'
            }`}
          >
            {t('settings.language.english')}
          </button>
        </div>
      </section>

      {/* ── Objetivos nutricionales ─────────────────────────────────────── */}
      <section className="bg-slate-800 border border-slate-700/40 rounded-2xl p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Target size={16} className="text-cyan-400" />
          <h2 className="font-semibold">{t('settings.goals.title')}</h2>
        </div>

        <button
          onClick={calcGoalsForMe}
          disabled={!canCalculate}
          className="w-full flex items-center justify-center gap-2 bg-cyan-500/10 border border-cyan-500/40 hover:bg-cyan-500/20 disabled:opacity-40 disabled:cursor-default text-cyan-400 font-semibold py-2.5 rounded-xl transition-colors"
        >
          <Calculator size={16} /> {t('settings.goals.calcBtn')}
        </button>
        {!canCalculate && (
          <p className="text-xs text-slate-500 -mt-2">{t('settings.goals.calcHint')}</p>
        )}
        {bmrInfo && (
          <p className="text-xs text-cyan-400/80 -mt-2">
            {t('settings.goals.bmrInfo', { bmr: bmrInfo.bmr, tdee: bmrInfo.tdee })}
          </p>
        )}

        <div className="space-y-3">
          <p className="text-xs text-slate-400 uppercase tracking-wide">{t('settings.goals.trainingDay')}</p>
          <MacroGoalFields value={goalsForm.trainingDay} onChange={(f, v) => setGoalField('trainingDay', f, v)} />

          <p className="text-xs text-slate-400 uppercase tracking-wide pt-1">{t('settings.goals.restDay')}</p>
          <MacroGoalFields value={goalsForm.restDay} onChange={(f, v) => setGoalField('restDay', f, v)} />
        </div>
      </section>

      {/* ── Recordatorios ───────────────────────────────────────────────── */}
      <section className="bg-slate-800 border border-slate-700/40 rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Bell size={16} className="text-cyan-400" />
          <h2 className="font-semibold">{t('settings.reminders.title')}</h2>
        </div>
        <button
          onClick={() => set('creatineReminder', !form.creatineReminder)}
          className="w-full flex items-center justify-between px-3 py-2.5 bg-slate-900 rounded-xl"
        >
          <span className="text-sm">{t('settings.reminders.creatine')}</span>
          <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
            form.creatineReminder
              ? 'bg-cyan-500 border-cyan-500'
              : 'border-slate-600'
          }`}>
            {form.creatineReminder && <Check size={12} strokeWidth={3} className="text-slate-900" />}
          </div>
        </button>
      </section>

      {/* ── Botón guardar ───────────────────────────────────────────────── */}
      <button
        onClick={saveProfile}
        className={`w-full flex items-center justify-center gap-2 py-3 rounded-2xl font-semibold transition-all ${
          saved
            ? 'bg-green-500 text-slate-900'
            : 'bg-cyan-500 hover:bg-cyan-400 text-slate-900'
        }`}
      >
        {saved ? <><Check size={16} /> {t('settings.saved')}</> : t('settings.save')}
      </button>

      {/* ── Backup ──────────────────────────────────────────────────────── */}
      <section className="bg-slate-800 border border-slate-700/40 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield size={16} className="text-cyan-400" />
            <h2 className="font-semibold">{t('settings.backup.title')}</h2>
          </div>
          <span className="text-xs text-slate-500">{t('settings.backup.usedKB', { kb: usedKB })}</span>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          {t('settings.backup.description')}
        </p>
        <button
          onClick={downloadBackup}
          className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold py-2.5 rounded-xl transition-colors"
        >
          <Download size={16} /> {t('settings.backup.download')}
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className="w-full flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-200 py-2.5 rounded-xl transition-colors"
        >
          <Upload size={16} /> {t('settings.backup.import')}
        </button>
        <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleImport} />
      </section>

      {/* ── Zona peligrosa ──────────────────────────────────────────────── */}
      <section className="bg-slate-800 border border-red-900/40 rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <AlertTriangle size={16} className="text-red-400" />
          <h2 className="font-semibold text-red-400">{t('settings.danger.title')}</h2>
        </div>
        <button
          onClick={clearAll}
          className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 text-white font-semibold py-2.5 rounded-xl transition-colors"
        >
          <Trash2 size={16} /> {t('settings.danger.clearAll')}
        </button>
      </section>

      <p className="text-xs text-slate-600 text-center">
        {t('settings.footer.activeModules')}
      </p>
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs text-slate-400 mb-1">{children}</label>;
}

function SegmentButton({ active, onClick, children }: {
  active: boolean; onClick: () => void; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`py-2.5 rounded-xl font-medium text-sm transition-colors ${
        active ? 'bg-cyan-500 text-slate-900' : 'bg-slate-900 text-slate-300'
      }`}
    >
      {children}
    </button>
  );
}

function MacroGoalFields({ value, onChange }: {
  value: MacroGoal;
  onChange: (field: keyof MacroGoal, v: number) => void;
}) {
  const t = useT();
  return (
    <div className="grid grid-cols-2 gap-3">
      <div>
        <FieldLabel>{t('settings.goals.kcal')}</FieldLabel>
        <input type="number" inputMode="numeric"
          value={value.kcal || ''}
          onChange={e => onChange('kcal', parseInt(e.target.value) || 0)}
          className="field-input"
        />
      </div>
      <div>
        <FieldLabel>{t('settings.goals.protein')}</FieldLabel>
        <input type="number" inputMode="numeric"
          value={value.protein || ''}
          onChange={e => onChange('protein', parseInt(e.target.value) || 0)}
          className="field-input"
        />
      </div>
      <div>
        <FieldLabel>{t('settings.goals.carbs')}</FieldLabel>
        <input type="number" inputMode="numeric"
          value={value.carbs || ''}
          onChange={e => onChange('carbs', parseInt(e.target.value) || 0)}
          className="field-input"
        />
      </div>
      <div>
        <FieldLabel>{t('settings.goals.fat')}</FieldLabel>
        <input type="number" inputMode="numeric"
          value={value.fat || ''}
          onChange={e => onChange('fat', parseInt(e.target.value) || 0)}
          className="field-input"
        />
      </div>
    </div>
  );
}
