import { useMemo } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Onboarding from './components/Onboarding';
import { useLocalStorage } from './hooks/useLocalStorage';
import { STORAGE_KEYS, load } from './lib/storage';
import type { UserProfile, Session } from './types';

// ── Providers ─────────────────────────────────────────────────────────────────
import { I18nProvider }          from './i18n';
import { TrainingDataProvider }  from './modules/training/TrainingDataContext';
import { NutritionDataProvider } from './modules/nutrition/NutritionDataContext';
import { BodyDataProvider }      from './modules/body/BodyDataContext';

// ── Módulo 1 – Entrenamiento ──────────────────────────────────────────────────
import SessionEditor   from './modules/training/pages/SessionEditor';
import ExerciseLibrary from './modules/training/pages/ExerciseLibrary';
import History         from './modules/training/pages/History';
import Templates       from './modules/training/pages/Templates';
import Progress        from './modules/training/pages/Progress';
import PredefinedRoutines from './modules/training/pages/PredefinedRoutines';
import PersonalRecords from './modules/training/pages/PersonalRecords';

// ── Módulo 2 – Nutrición ──────────────────────────────────────────────────────
import NutritionDay   from './modules/nutrition/pages/NutritionDay';
import FoodDatabase   from './modules/nutrition/pages/FoodDatabase';
import RecipeLibrary  from './modules/nutrition/pages/RecipeLibrary';

// ── Módulo 3 – Seguimiento corporal ───────────────────────────────────────────
import BodyTracking from './modules/body/pages/BodyTracking';

// ── Módulo 4 – Dashboard ──────────────────────────────────────────────────────
import Dashboard from './modules/dashboard/pages/Dashboard';

// ── Global ────────────────────────────────────────────────────────────────────
import Settings from './modules/training/pages/Settings';

// Todos los providers envuelven la app entera.
// Orden importante: Training es exterior porque NutritionDay lo consume.
export default function App() {
  return (
    <I18nProvider>
      <TrainingDataProvider>
        <NutritionDataProvider>
          <BodyDataProvider>
            <AppContent />
          </BodyDataProvider>
        </NutritionDataProvider>
      </TrainingDataProvider>
    </I18nProvider>
  );
}

// Muestra el asistente de bienvenida en el primer arranque (antes de que
// exista cualquier dato de usuario); una vez completado, `app:onboarded`
// queda en true para siempre y se renderizan las rutas normales.
//
// Si la app se actualiza en un dispositivo que YA tenía datos (perfil con
// nombre o alguna sesión registrada) antes de que existiera este flag,
// se considera "ya onboardeado" desde el inicio — nunca debe interrumpir
// a alguien que ya venía usando la app.
function AppContent() {
  const wasAlreadyInUse = useMemo(() => {
    const profile = load<Partial<UserProfile>>(STORAGE_KEYS.profile, {});
    const sessions = load<Session[]>(STORAGE_KEYS.sessions, []);
    return !!profile.name?.trim() || sessions.length > 0;
  }, []);
  const [onboarded, setOnboarded] = useLocalStorage<boolean>(STORAGE_KEYS.onboarded, wasAlreadyInUse);

  if (!onboarded) {
    return <Onboarding onComplete={() => setOnboarded(true)} />;
  }

  return (
    <Routes>
      <Route element={<Layout />}>

        {/* ── Dashboard ── */}
        <Route path="/" element={<Dashboard />} />

        {/* ── Módulo 1 ── */}
        <Route path="/sesion/:date"  element={<SessionEditor />} />
        <Route path="/historial"     element={<History />} />
        <Route path="/ejercicios"    element={<ExerciseLibrary />} />
        <Route path="/plantillas"    element={<Templates />} />
        <Route path="/progreso"      element={<Progress />} />
        <Route path="/rutinas"       element={<PredefinedRoutines />} />
        <Route path="/marcas"        element={<PersonalRecords />} />

        {/* ── Módulo 2 ── */}
        <Route path="/nutricion/:date" element={<NutritionDay />} />
        <Route path="/alimentos"       element={<FoodDatabase />} />
        <Route path="/recetas"         element={<RecipeLibrary />} />

        {/* ── Módulo 3 ── */}
        <Route path="/cuerpo" element={<BodyTracking />} />

        {/* ── Global ── */}
        <Route path="/ajustes" element={<Settings />} />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Route>
    </Routes>
  );
}
