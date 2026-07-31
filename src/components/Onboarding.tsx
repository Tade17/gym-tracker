import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dumbbell, Feather, Flame, Zap, ArrowRight, Check, Sparkles } from 'lucide-react';
import { useTrainingData } from '../modules/training/TrainingDataContext';
import { PREDEFINED_ROUTINES, type RoutineLevel } from '../modules/training/constants/predefinedRoutines';
import { resolvePredefinedDay } from '../modules/training/utils/routineSeeder';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { STORAGE_KEYS } from '../lib/storage';
import type { UserProfile } from '../types';
import { useT } from '../i18n/I18nContext';

const DEFAULT_PROFILE: UserProfile = {
  name: '',
  weightKg: 75, heightCm: 169, age: 21,
  proteinTargetG: 150, trainingDayKcal: 2350,
  restDayKcal: 2050, creatineReminder: true,
};

type Step = 'welcome' | 'name' | 'level' | 'confirm' | 'done';

const LEVEL_ICON: Record<RoutineLevel, typeof Feather> = {
  beginner: Feather,
  intermediate: Flame,
  advanced: Zap,
};

export default function Onboarding({ onComplete }: { onComplete: () => void }) {
  const t = useT();
  const navigate = useNavigate();
  const { exercises, setTemplates } = useTrainingData();
  const [, setProfile] = useLocalStorage<UserProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE);

  const [step, setStep] = useState<Step>('welcome');
  const [name, setName] = useState('');
  const [level, setLevel] = useState<RoutineLevel | null>(null);

  const routine = level ? PREDEFINED_ROUTINES.find(r => r.level === level) ?? null : null;
  const stepIndex = ['name', 'level', 'confirm'].indexOf(step);

  function createPlan() {
    if (!routine) return;
    routine.days.forEach(day => {
      const { template } = resolvePredefinedDay(day, exercises);
      setTemplates(prev => [...prev, template]);
    });
    setProfile(prev => ({ ...prev, name: name.trim() || prev.name }));
    setStep('done');
  }

  function finish() {
    onComplete();
    navigate('/plantillas');
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 flex flex-col">
      {/* Progreso */}
      {stepIndex >= 0 && (
        <div className="flex justify-center gap-1.5 pt-8 shrink-0">
          {[0, 1, 2].map(i => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === stepIndex ? 'w-6 bg-cyan-400' : i < stepIndex ? 'w-1.5 bg-cyan-700' : 'w-1.5 bg-slate-700'
              }`}
            />
          ))}
        </div>
      )}

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        {step === 'welcome' && (
          <div className="max-w-sm w-full text-center space-y-6 animate-[fadeIn_0.4s_ease]">
            <div className="mx-auto w-20 h-20 rounded-3xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
              <Dumbbell size={36} className="text-cyan-400" />
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl font-bold">FitTrack</h1>
              <p className="text-slate-400 text-sm leading-relaxed">
                {t('onboarding.welcomeSubtitle')}
              </p>
            </div>
            <button
              onClick={() => setStep('name')}
              className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold py-3 rounded-xl transition-colors"
            >
              {t('onboarding.start')} <ArrowRight size={16} />
            </button>
          </div>
        )}

        {step === 'name' && (
          <div className="max-w-sm w-full space-y-6 animate-[fadeIn_0.4s_ease]">
            <div className="space-y-1.5 text-center">
              <h2 className="text-xl font-bold">{t('onboarding.nameTitle')}</h2>
              <p className="text-slate-400 text-sm">{t('onboarding.nameSubtitle')}</p>
            </div>
            <input
              autoFocus
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && name.trim()) setStep('level'); }}
              placeholder={t('onboarding.namePlaceholder')}
              className="w-full bg-slate-800 border border-slate-700/60 rounded-xl px-4 py-3 text-center text-lg outline-none focus:border-cyan-500"
            />
            <button
              onClick={() => setStep('level')}
              disabled={!name.trim()}
              className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-default text-slate-900 font-semibold py-3 rounded-xl transition-colors"
            >
              {t('common.continue')} <ArrowRight size={16} />
            </button>
          </div>
        )}

        {step === 'level' && (
          <div className="max-w-sm w-full space-y-5 animate-[fadeIn_0.4s_ease]">
            <div className="space-y-1.5 text-center">
              <h2 className="text-xl font-bold">{t('onboarding.levelTitle', { name: name.trim() })}</h2>
              <p className="text-slate-400 text-sm">{t('onboarding.levelSubtitle')}</p>
            </div>
            <div className="space-y-2.5">
              {PREDEFINED_ROUTINES.map(r => {
                const Icon = LEVEL_ICON[r.level];
                const selected = level === r.level;
                return (
                  <button
                    key={r.level}
                    onClick={() => setLevel(r.level)}
                    className={`w-full text-left flex items-start gap-3 p-4 rounded-2xl border transition-colors ${
                      selected
                        ? 'bg-cyan-500/10 border-cyan-500'
                        : 'bg-slate-800 border-slate-700/60 hover:border-slate-600'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      selected ? 'bg-cyan-500 text-slate-900' : 'bg-slate-700 text-slate-300'
                    }`}>
                      <Icon size={17} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm">{t(`training.routines.level.${r.level}`)}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{r.name}</div>
                    </div>
                    {selected && <Check size={16} className="text-cyan-400 shrink-0 ml-auto" />}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setStep('confirm')}
              disabled={!level}
              className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-default text-slate-900 font-semibold py-3 rounded-xl transition-colors"
            >
              {t('common.continue')} <ArrowRight size={16} />
            </button>
          </div>
        )}

        {step === 'confirm' && routine && (
          <div className="max-w-sm w-full space-y-5 animate-[fadeIn_0.4s_ease]">
            <div className="space-y-1.5 text-center">
              <h2 className="text-xl font-bold">{t('onboarding.confirmTitle')}</h2>
              <p className="text-slate-400 text-sm">{routine.description}</p>
            </div>
            <div className="bg-slate-800 border border-slate-700/40 rounded-2xl p-4 space-y-2">
              <div className="font-semibold text-sm text-cyan-400">{routine.name}</div>
              <ul className="space-y-1.5">
                {routine.days.map(d => (
                  <li key={d.id} className="flex items-center gap-2 text-sm text-slate-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 shrink-0" />
                    {d.name}
                  </li>
                ))}
              </ul>
            </div>
            <button
              onClick={createPlan}
              className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold py-3 rounded-xl transition-colors"
            >
              <Sparkles size={16} /> {t('onboarding.createPlan')}
            </button>
          </div>
        )}

        {step === 'done' && (
          <div className="max-w-sm w-full text-center space-y-6 animate-[fadeIn_0.4s_ease]">
            <div className="mx-auto w-20 h-20 rounded-3xl bg-green-500/10 border border-green-500/30 flex items-center justify-center">
              <Check size={36} className="text-green-400" strokeWidth={2.5} />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold">{t('onboarding.doneTitle', { name: name.trim() })}</h1>
              <p className="text-slate-400 text-sm leading-relaxed">{t('onboarding.doneSubtitle')}</p>
            </div>
            <button
              onClick={finish}
              className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold py-3 rounded-xl transition-colors"
            >
              {t('onboarding.finishBtn')} <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
