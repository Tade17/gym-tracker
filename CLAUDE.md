# FitTrack — Contexto del proyecto para Claude

PWA offline-first de entrenamiento y nutrición. Mobile-first, sin backend, sin autenticación.
Todo persiste en `localStorage`. Deploy en Netlify: `gleaming-marzipan-455d12.netlify.app`.

---

## Stack

- React 19 + TypeScript 6 + Vite 8
- Tailwind CSS v4 (`@tailwindcss/vite`)
- React Router v7 (`BrowserRouter`)
- `vite-plugin-pwa` v1.3 (Workbox, autoUpdate)
- Lucide React (iconos, tree-shakeable)
- Sin librerías de estado — React Context + `useLocalStorage<T>` hook propio

---

## Arquitectura clave

- **IDs**: `uid()` = `crypto.randomUUID()` — `src/lib/id.ts`
- **Fechas**: strings `"YYYY-MM-DD"` siempre. Utilidades en `src/lib/date.ts` (`toISODate`, `fromISODate`, `addDays`, `startOfWeek`, `formatShortDate`)
- **Storage keys**: centralizadas en `src/lib/storage.ts`
- **Tipos globales**: todos en `src/types.ts`
- **Layout**: `src/components/Layout.tsx` — bottom nav fijo `z-30`, `pb-4` en el main. Todos los modales/bottom sheets deben usar `z-40` mínimo + `pb-20` para no tapar el nav.

---

## Módulos

### Entrenamiento (`src/modules/training/`)
- `TrainingDataContext.tsx` — contexto con `exercises`, `sessions`, `templates`. Incluye `BASE_EXERCISES` (~55 ejercicios seed).
- `pages/SessionEditor.tsx` — registro diario. Navegación por fechas, ExerciseBlock, carga de plantillas, copiar rutina anterior, compartir sesión como texto.
- `pages/ExerciseLibrary.tsx` — CRUD ejercicios + restaurar base.
- `pages/Templates.tsx` — CRUD plantillas con sets tipados, pesos y reps de referencia.
- `pages/History.tsx` — historial + volumen semanal.
- `pages/Settings.tsx` — perfil + objetivos nutricionales + backup JSON.
- `components/ExerciseBlock.tsx` — bloque de ejercicio con sets, auto-cálculo BO/BO2, indicador progresión, botones reordenar ↑↓.
- `components/RestTimer.tsx` — temporizador de descanso con presets.
- `components/CardioSection.tsx` — cardio al final de sesión.
- `utils/progression.ts` — `findPreviousWeekEntry`, `setBeatsPrevious`, `topEffectiveSet`.
- `utils/shareText.ts` — `formatSessionsText()` para compartir sesiones como texto plano.
- `constants.ts` — `MUSCLE_GROUPS`, `MUSCLE_LABEL`, `SET_TYPE_META`, `SET_TYPES_ORDERED`, `roundTo2_5`.

### Nutrición (`src/modules/nutrition/`)
- `NutritionDataContext.tsx` — contexto con `foods`, `setFoods`, `dayLogs`, `setDayLogs`, `recipes`, `setRecipes`. Siembra alimentos y recetas base en primer arranque.
- `pages/NutritionDay.tsx` — registro diario por comida. `DayTypePrompt` (Entreno/Descanso), `RecipeBlock`, `RecipePicker`.
- `pages/FoodDatabase.tsx` — CRUD alimentos (macros por 100g).
- `pages/RecipeLibrary.tsx` — CRUD recetas con ingredientes y macros en tiempo real.
- `utils/macros.ts` — `calcDay()`, `calcRecipeUse()`, `addTotals()`, `ZERO_TOTALS`.
- `utils/recipeSeeder.ts` — `resolveRecipeSpecs()` — resuelve nombres → IDs al sembrar recetas base.
- `constants.ts` — `MEAL_CATEGORIES`, `SEED_FOODS`, `EXTRA_SEED_FOODS`, `BASE_RECIPE_SPECS`.

### Cuerpo (`src/modules/body/`)
- `BodyDataContext.tsx` — contexto con `bodyLogs`.
- `pages/BodyTracking.tsx` — registro peso/grasa, gráfico SVG puro.

### Dashboard (`src/modules/dashboard/`)
- `pages/Dashboard.tsx` — resumen del día (macros, sesión activa, racha).
- `utils/streak.ts`, `utils/nextSession.ts`.

---

## Tipos importantes (`src/types.ts`)

```ts
SetType = 'warmup' | 'topset' | 'backoff' | 'backoff2' | 'normal' | 'pump'
MuscleGroup = 'pecho' | 'espalda' | 'hombros' | 'biceps' | 'triceps' | 'piernas' | 'gluteos' | 'core' | 'trapecio' | 'antebrazos'
MealCategory = 'desayuno' | 'almuerzo' | 'cena' | 'snack'

interface SetEntry    { id; type: SetType; weight; reps; done; }
interface TemplateSet { type: SetType; targetReps?; referenceWeight?; }
interface ExerciseEntry { id; exerciseId; sets: SetEntry[]; notes?; }
interface Session     { id; date; name?; exercises: ExerciseEntry[]; cardio?: CardioEntry[]; notes?; }
interface Template    { id; name; exercises: TemplateExercise[]; }
interface CardioEntry { id; type: string; durationMin: number; notes?; }
interface Food        { id; name; kcalPer100g; proteinPer100g; carbsPer100g; fatPer100g; }
interface Recipe      { id; name; ingredients: RecipeIngredient[]; }
interface RecipeIngredient { foodId; grams; }
interface RecipeUse   { id; recipeId; mealCategory; portionPct; }
interface DayLog      { id; date; meals: Meal[]; recipeUses?: RecipeUse[]; isTrainingDay; }
interface BodyLog     { id; date; weight?; fatPct?; notes?; }
```

---

## Lógica BO/BO2

- BO = TS × 0.80, redondeado a múltiplo de 2.5 kg (`roundTo2_5`)
- BO2 = BO × 0.80, redondeado igual
- Se recalculan automáticamente si el set destino no está `done`
- Una vez marcado `done`, el peso queda bloqueado

---

## Rutas (`src/App.tsx`)

```
/           → Dashboard
/sesion/:date → SessionEditor
/ejercicios → ExerciseLibrary
/plantillas → Templates
/historial  → History
/nutricion/:date → NutritionDay
/alimentos  → FoodDatabase
/recetas    → RecipeLibrary
/cuerpo     → BodyTracking
/ajustes    → Settings
```

---

## Reglas de UI

- Bottom nav: `fixed bottom-0 z-30`
- Todos los modales/overlays: `fixed inset-0 bg-black/60 z-40 flex items-end sm:items-center justify-center px-4 pb-20`
- Panel del modal: `bg-slate-800 rounded-2xl p-4 w-full max-w-md`
- Colores macro: kcal=`text-orange-400`, proteína=`text-blue-400`, carbos=`text-yellow-400`, grasas=`text-pink-400`
- Teclado móvil: `interactive-widget=resizes-content` en el viewport meta (index.html)

---

## Deploy

```bash
npm run build   # genera dist/
# Arrastrar dist/ a Netlify drop
```

- `public/_redirects` tiene `/* /index.html 200` para SPA routing en Netlify
- Service worker detecta nuevo build y actualiza automáticamente

---

## Estado actual (último deploy pendiente)

Cambios listos para deployar (build ✅ limpio):
1. **Copiar rutina anterior** — en día vacío aparece botón; picker con preview de ejercicios + confirmación
2. **Reordenar ejercicios ↑↓** — en sesión y en plantillas
3. **Buscador en picker de plantillas** — con autoFocus y filtro en tiempo real
4. **Teclado no tapa modales** — `interactive-widget=resizes-content` en viewport
5. **Compartir sesión** — modal con tabs (este día / esta semana / elegir días), Web Share API + fallback clipboard
6. **README.md** y **CLAUDE.md** añadidos al repo
7. **FoodDatabase modal** — z-index corregido (`z-40 pb-20`)

## Ideas a implementar en el futuro
- Voz para dictar comidas (Web Speech API, gratis, sin backend)
- Planes alimenticios con IA (requiere Netlify Function como proxy + API key)
- Sugerencias de comidas según macros restantes del día
