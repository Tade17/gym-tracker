import type { BodyMeasurement } from '../../types';
import type { T } from '../../i18n/I18nContext';

// Campos de medida disponibles — todos en cm, todos opcionales por registro.
export type MeasurementField = 'waistCm' | 'chestCm' | 'hipCm' | 'armCm' | 'thighCm' | 'neckCm';

export const MEASUREMENT_FIELDS: MeasurementField[] = [
  'waistCm', 'chestCm', 'hipCm', 'armCm', 'thighCm', 'neckCm',
];

// Construye el Record<MeasurementField, string> traducido.
export function buildMeasurementLabel(t: T): Record<MeasurementField, string> {
  const result = {} as Record<MeasurementField, string>;
  MEASUREMENT_FIELDS.forEach(f => {
    result[f] = t(`body.measurementField.${f}`);
  });
  return result;
}

export function hasAnyMeasurement(m: BodyMeasurement): boolean {
  return MEASUREMENT_FIELDS.some(f => typeof m[f] === 'number');
}
