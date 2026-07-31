import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { WeightEntry, ProgressPhoto, BodyMeasurement } from '../../types';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { STORAGE_KEYS } from '../../lib/storage';

interface BodyData {
  weightEntries:    WeightEntry[];
  photos:           ProgressPhoto[];
  measurements:     BodyMeasurement[];
  setWeightEntries: React.Dispatch<React.SetStateAction<WeightEntry[]>>;
  setPhotos:        React.Dispatch<React.SetStateAction<ProgressPhoto[]>>;
  setMeasurements:  React.Dispatch<React.SetStateAction<BodyMeasurement[]>>;
}

const Ctx = createContext<BodyData | null>(null);

export function BodyDataProvider({ children }: { children: ReactNode }) {
  const [weightEntries, setWeightEntries] = useLocalStorage<WeightEntry[]>(
    STORAGE_KEYS.weightEntries, [],
  );
  const [photos, setPhotos] = useLocalStorage<ProgressPhoto[]>(
    STORAGE_KEYS.photos, [],
  );
  const [measurements, setMeasurements] = useLocalStorage<BodyMeasurement[]>(
    STORAGE_KEYS.measurements, [],
  );

  const value = useMemo<BodyData>(
    () => ({ weightEntries, photos, measurements, setWeightEntries, setPhotos, setMeasurements }),
    [weightEntries, photos, measurements, setWeightEntries, setPhotos, setMeasurements],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBodyData(): BodyData {
  const v = useContext(Ctx);
  if (!v) throw new Error('useBodyData debe usarse dentro de <BodyDataProvider>');
  return v;
}
